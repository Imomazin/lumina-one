/**
 * Hosted model provider: Claude through the Anthropic Messages API.
 *
 * Runs only on the server. The key is read from ANTHROPIC_API_KEY in the
 * server environment and is never sent to the browser.
 */
import Anthropic from '@anthropic-ai/sdk'
import type { Block, ModelProvider, ModelRequest, ModelTurn } from './loop'

export const DEFAULT_MODEL = 'claude-opus-5-6'
export type Effort = 'low' | 'medium' | 'high' | 'xhigh' | 'max'

export interface AnthropicOptions {
  apiKey: string
  model?: string
  effort?: Effort
  maxTokens?: number
  /** Server-side fallback to another model when a request is declined. On by default. */
  fallbacks?: boolean
}

export class ProviderError extends Error {
  constructor(public code: string, message: string, public status?: number) { super(message) }
}

/**
 * Content to send back in the next request. After a mid-output fallback, thinking,
 * redacted thinking and tool-use blocks before the last fallback block are omitted,
 * and the fallback block stays where it appeared.
 */
export function echoable(content: Block[]): Block[] {
  const last = content.map(b => b.type).lastIndexOf('fallback')
  if (last < 0) return content
  return content.filter((b, i) => i >= last || !['thinking', 'redacted_thinking', 'tool_use', 'server_tool_use'].includes(b.type))
}

export function anthropicProvider(o: AnthropicOptions): ModelProvider {
  const client = new Anthropic({ apiKey: o.apiKey, maxRetries: 2, timeout: 120_000 })
  const model = o.model ?? DEFAULT_MODEL
  return {
    id: model,
    async turn(req: ModelRequest, onText, signal): Promise<ModelTurn> {
      const tools = req.tools.map((t, i) => ({
        name: t.name, description: t.description, input_schema: t.input_schema as Anthropic.Beta.BetaTool.InputSchema, eager_input_streaming: true,
        ...(i === req.tools.length - 1 ? { cache_control: { type: 'ephemeral' as const } } : {}),
      }))
      const messages = req.messages.map(m => ({ role: m.role, content: typeof m.content === 'string' ? m.content : echoable(m.content) })) as Anthropic.Beta.BetaMessageParam[]
      try {
        const stream = client.beta.messages.stream({
          model,
          max_tokens: o.maxTokens ?? 16000,
          thinking: { type: 'adaptive' },
          output_config: { effort: o.effort ?? 'medium' },
          system: [
            { type: 'text', text: req.system.stable, cache_control: { type: 'ephemeral' } },
            { type: 'text', text: req.system.context },
          ],
          tools,
          tool_choice: { type: 'auto' },
          messages,
          ...(o.fallbacks === false ? {} : { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const }),
        }, { signal })
        stream.on('text', delta => onText(delta))
        const final = await stream.finalMessage()
        const u = final.usage
        return {
          content: final.content as unknown as Block[],
          stopReason: final.stop_reason ?? 'end_turn',
          model: final.model,
          usage: { inputTokens: u.input_tokens, outputTokens: u.output_tokens, cacheReadTokens: u.cache_read_input_tokens ?? 0, cacheWriteTokens: u.cache_creation_input_tokens ?? 0 },
        }
      } catch (e) {
        if (e instanceof Anthropic.AuthenticationError) throw new ProviderError('provider_auth', 'The model provider rejected the server credential. An administrator must check ANTHROPIC_API_KEY.', 401)
        if (e instanceof Anthropic.PermissionDeniedError) throw new ProviderError('provider_permission', 'The model provider account does not permit this model or feature.', 403)
        if (e instanceof Anthropic.RateLimitError) throw new ProviderError('provider_rate_limit', 'The model provider is rate limiting requests. Try again shortly.', 429)
        if (e instanceof Anthropic.BadRequestError) throw new ProviderError('provider_bad_request', 'The model provider rejected the request: ' + e.message, 400)
        if (e instanceof Anthropic.APIError) throw new ProviderError('provider_unavailable', 'The model provider is unavailable. Try again shortly.', typeof e.status === 'number' ? e.status : undefined)
        if (signal.aborted) throw new ProviderError('cancelled', 'Stopped.')
        throw new ProviderError('provider_stream', 'The model response could not be read.')
      }
    },
  }
}
