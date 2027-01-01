/**
 * Hosted model provider through Vercel AI Gateway, using the AI SDK.
 *
 * Runs only on the server. On Vercel the gateway authenticates with the
 * project's OIDC token, so no provider key is stored. Elsewhere it reads
 * AI_GATEWAY_API_KEY. The model is a gateway model ID such as openai/gpt-5-mini,
 * so another provider can be chosen by configuration alone.
 */
import { streamText, jsonSchema, tool, type LanguageModel, type ModelMessage, type ToolSet, type JSONSchema7 } from 'ai'
import { createGateway } from '@ai-sdk/gateway'
import type { Block, Message, ModelProvider, ModelRequest, ModelTurn } from './loop'
import { ProviderError } from './errors'

export const DEFAULT_GATEWAY_MODEL = 'openai/gpt-5-mini'
export type Reasoning = 'minimal' | 'low' | 'medium' | 'high'

export interface GatewayOptions {
  model?: string
  reasoning?: Reasoning
  maxOutputTokens?: number
  apiKey?: string
  /** Test seam: a model to use in place of the gateway. */
  languageModel?: LanguageModel
}

type ToolUse = { type: 'tool_use'; id: string; name: string; input: unknown }
type ToolResultBlock = { type: 'tool_result'; tool_use_id: string; content: string; is_error?: boolean }

/** Converts the provider-neutral conversation into AI SDK messages. Tool results need their tool name, taken from the matching call. */
export function toModelMessages(messages: Message[]): ModelMessage[] {
  const names = new Map<string, string>()
  const out: ModelMessage[] = []
  for (const m of messages) {
    if (typeof m.content === 'string') { out.push(m.role === 'user' ? { role: 'user', content: m.content } : { role: 'assistant', content: m.content }); continue }
    if (m.role === 'assistant') {
      const parts: ({ type: 'text'; text: string } | { type: 'tool-call'; toolCallId: string; toolName: string; input: unknown })[] = []
      for (const b of m.content) {
        if (b.type === 'text' && typeof (b as { text?: unknown }).text === 'string' && (b as { text: string }).text) parts.push({ type: 'text', text: (b as { text: string }).text })
        if (b.type === 'tool_use') { const u = b as ToolUse; names.set(u.id, u.name); parts.push({ type: 'tool-call', toolCallId: u.id, toolName: u.name, input: u.input }) }
      }
      out.push({ role: 'assistant', content: parts })
      continue
    }
    const results = m.content.filter((b): b is ToolResultBlock => b.type === 'tool_result')
    const texts = m.content.filter(b => b.type === 'text').map(b => (b as { text: string }).text)
    if (results.length) out.push({ role: 'tool', content: results.map(r => ({ type: 'tool-result' as const, toolCallId: r.tool_use_id, toolName: names.get(r.tool_use_id) ?? 'unknown', output: { type: 'text' as const, value: r.content } })) })
    if (texts.length) out.push({ role: 'user', content: texts.join('\n\n') })
  }
  return out
}

export function stopReasonOf(finish: string): string {
  switch (finish) {
    case 'tool-calls': return 'tool_use'
    case 'length': return 'max_tokens'
    case 'content-filter': return 'refusal'
    default: return 'end_turn'
  }
}

function classify(e: unknown): ProviderError {
  const err = e as { statusCode?: number; name?: string; message?: string; type?: string }
  const status = err.statusCode
  const text = (err.message ?? '').toLowerCase()
  if (status === 401 || status === 403 || err.name === 'GatewayAuthenticationError') return new ProviderError('provider_auth', 'AI Gateway rejected the server credential. Check that OIDC is enabled for the Vercel project, or set AI_GATEWAY_API_KEY outside Vercel.', status)
  if (status === 402 || text.includes('insufficient') || text.includes('credit')) return new ProviderError('allowance_exhausted', 'The AI Gateway credit allowance is used up. The assistant is paused until it renews.', 402)
  if (status === 429) return new ProviderError('provider_rate_limit', 'AI Gateway is rate limiting requests. Try again shortly.', 429)
  if (status === 400 || status === 404) return new ProviderError('provider_bad_request', 'AI Gateway rejected the request: ' + (err.message ?? 'bad request'), status)
  return new ProviderError('provider_unavailable', 'AI Gateway is unavailable. Try again shortly.', status)
}

export function gatewayProvider(o: GatewayOptions = {}): ModelProvider {
  const gw = createGateway(o.apiKey ? { apiKey: o.apiKey } : {})
  const model = o.model ?? DEFAULT_GATEWAY_MODEL
  return {
    id: model,
    async turn(req: ModelRequest, onText, signal): Promise<ModelTurn> {
      const tools: ToolSet = Object.fromEntries(req.tools.map(t => [t.name, tool({ description: t.description, inputSchema: jsonSchema(t.input_schema as JSONSchema7) })]))
      let failure: unknown = null
      try {
        const result = streamText({
          model: o.languageModel ?? gw(model),
          instructions: req.system.stable + '\n\n' + req.system.context,
          messages: toModelMessages(req.messages),
          tools,
          toolChoice: 'auto',
          maxOutputTokens: o.maxOutputTokens ?? 4000,
          reasoning: o.reasoning ?? 'low',
          maxRetries: 1,
          abortSignal: signal,
          onError: ({ error }) => { failure = error },
        })
        for await (const delta of result.textStream) onText(delta)
        if (failure) throw classify(failure)
        const [text, toolCalls, finish, usage, response] = await Promise.all([result.text, result.toolCalls, result.finishReason, result.usage, result.response])
        const content: Block[] = []
        if (text) content.push({ type: 'text', text })
        for (const c of toolCalls) content.push({ type: 'tool_use', id: c.toolCallId, name: c.toolName, input: c.input })
        if (finish === 'error') throw new ProviderError('provider_unavailable', 'The model stream ended with an error.')
        const cacheRead = usage.inputTokenDetails.cacheReadTokens ?? 0
        return {
          content,
          stopReason: stopReasonOf(finish),
          model: response.modelId || model,
          usage: { inputTokens: (usage.inputTokens ?? 0) - cacheRead, outputTokens: usage.outputTokens ?? 0, cacheReadTokens: cacheRead, cacheWriteTokens: usage.inputTokenDetails.cacheWriteTokens ?? 0 },
        }
      } catch (e) {
        if (signal.aborted) throw new ProviderError('cancelled', 'Stopped.')
        if (e instanceof ProviderError) throw e
        throw classify(e)
      }
    },
  }
}

/** Remaining gateway credit in US dollars, or null when it cannot be read. */
export async function gatewayBalance(apiKey?: string): Promise<number | null> {
  try {
    const credits = await createGateway(apiKey ? { apiKey } : {}).getCredits()
    const n = Number(credits.balance)
    return Number.isFinite(n) ? n : null
  } catch { return null }
}
