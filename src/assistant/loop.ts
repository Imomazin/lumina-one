/**
 * Provider-neutral tool loop for the Lumina AI Assistant.
 *
 * One call answers one question. Earlier turns arrive as plain text. Within the
 * call the message list is append-only: each model response is added whole and
 * followed by its tool results. Tools run only when the model stops for tool use,
 * and every tool input is validated before it runs.
 */
import { executeTool, toolSchemas, type Proposal, type ToolResult } from './tools'
import { SYSTEM_PROMPT, contextBlock, type PageContext } from './prompt'
import { untracedFigures } from './trace'
import type { WorkspaceContext } from './context'

export type Block =
  | { type: 'text'; text: string }
  | { type: 'tool_use'; id: string; name: string; input: unknown }
  | { type: 'tool_result'; tool_use_id: string; content: string; is_error?: boolean }
  | { type: string; [key: string]: unknown }

export interface Message { role: 'user' | 'assistant'; content: string | Block[] }

export interface Usage { inputTokens: number; outputTokens: number; cacheReadTokens: number; cacheWriteTokens: number }

export interface ModelTurn {
  content: Block[]
  stopReason: string
  usage: Usage
  /** Model that produced the turn, which differs from the requested model after a server-side fallback. */
  model: string
}

export interface ModelRequest {
  system: { stable: string; context: string }
  messages: Message[]
  tools: ReturnType<typeof toolSchemas>
}

export interface ModelProvider {
  id: string
  /** Sends one request and streams text deltas through `onText`. Resolves with the complete turn. */
  turn(request: ModelRequest, onText: (delta: string) => void, signal: AbortSignal): Promise<ModelTurn>
}

export type AssistantEvent =
  | { type: 'text'; delta: string }
  | { type: 'tool'; id: string; name: string; input: unknown; result: ToolResult }
  | { type: 'proposal'; proposal: Proposal }
  | { type: 'notice'; message: string }
  | { type: 'done'; answer: string; untraced: string[]; usage: Usage; model: string; rounds: number; stopReason: string }
  | { type: 'error'; message: string; code: string }

export interface HistoryTurn { role: 'user' | 'assistant'; text: string }

export interface RunOptions {
  provider: ModelProvider
  ctx: WorkspaceContext
  history: HistoryTurn[]
  question: string
  page?: PageContext
  emit: (event: AssistantEvent) => void
  signal: AbortSignal
  /** Stop starting new model rounds once this many tokens (input plus output) have been used. */
  tokenBudget?: number
  maxRounds?: number
}

const zero = (): Usage => ({ inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0 })
const add = (a: Usage, b: Usage): Usage => ({ inputTokens: a.inputTokens + b.inputTokens, outputTokens: a.outputTokens + b.outputTokens, cacheReadTokens: a.cacheReadTokens + b.cacheReadTokens, cacheWriteTokens: a.cacheWriteTokens + b.cacheWriteTokens })
const total = (u: Usage) => u.inputTokens + u.outputTokens + u.cacheReadTokens + u.cacheWriteTokens

/** Earlier turns as alternating plain-text messages, ending before the new question. */
export function historyMessages(history: HistoryTurn[]): Message[] {
  const out: Message[] = []
  for (const h of history) {
    const text = h.text.trim()
    if (!text) continue
    const last = out[out.length - 1]
    if (last && last.role === h.role) last.content = (last.content as string) + '\n\n' + text
    else out.push({ role: h.role, content: text })
  }
  while (out.length && out[0].role !== 'user') out.shift()
  if (out.length && out[out.length - 1].role === 'user') out.pop()
  return out
}

export async function runAssistant(o: RunOptions): Promise<void> {
  const maxRounds = o.maxRounds ?? 8
  const budget = o.tokenBudget ?? 400_000
  const messages: Message[] = [...historyMessages(o.history), { role: 'user', content: o.question }]
  const request: ModelRequest = {
    system: { stable: SYSTEM_PROMPT, context: contextBlock(o.ctx.label, o.ctx.organisation, o.ctx.scenarioId, o.ctx.asOf, o.page) },
    messages, tools: toolSchemas(),
  }
  const sources: unknown[] = [o.question, ...o.history.filter(h => h.role === 'user').map(h => h.text)]
  let usage = zero(), answer = '', model = o.provider.id, stopReason = '', rounds = 0

  while (rounds < maxRounds) {
    if (o.signal.aborted) { o.emit({ type: 'error', code: 'cancelled', message: 'Stopped.' }); return }
    if (total(usage) >= budget) { o.emit({ type: 'notice', message: 'The token budget for this question was reached before the answer finished.' }); break }
    rounds++
    let turn: ModelTurn
    try {
      turn = await o.provider.turn(request, delta => { answer += delta; o.emit({ type: 'text', delta }) }, o.signal)
    } catch (e) {
      if (o.signal.aborted) { o.emit({ type: 'error', code: 'cancelled', message: 'Stopped.' }); return }
      const err = e as { code?: string; message?: string }
      o.emit({ type: 'error', code: err.code ?? 'provider_error', message: err.message ?? 'The assistant could not reach the model provider.' })
      return
    }
    usage = add(usage, turn.usage)
    model = turn.model
    stopReason = turn.stopReason

    if (turn.stopReason === 'refusal') {
      o.emit({ type: 'error', code: 'refusal', message: 'The model declined to answer this request.' })
      return
    }
    if (turn.stopReason === 'schema_enforcement_failed') {
      // The response did not match a tool schema. Its tool calls are discarded and nothing is added to the history.
      o.emit({ type: 'notice', message: 'A tool request did not match its schema and was discarded. Retrying.' })
      continue
    }
    messages.push({ role: 'assistant', content: turn.content })
    if (turn.stopReason === 'pause_turn') continue
    if (turn.stopReason === 'max_tokens') { o.emit({ type: 'notice', message: 'The answer reached its length limit and may be incomplete.' }); break }
    if (turn.stopReason !== 'tool_use') break

    const results: Block[] = []
    for (const block of turn.content) {
      if (block.type !== 'tool_use') continue
      const use = block as { id: string; name: string; input: unknown }
      const result = executeTool(use.name, use.input, o.ctx)
      o.emit({ type: 'tool', id: use.id, name: use.name, input: use.input, result })
      if (result.ok) {
        sources.push(result.data)
        const proposal = (result.data as { proposal?: Proposal }).proposal
        if (use.name === 'propose_intervention' && proposal) o.emit({ type: 'proposal', proposal })
      }
      results.push({ type: 'tool_result', tool_use_id: use.id, content: JSON.stringify(result), ...(result.ok ? {} : { is_error: true }) })
    }
    messages.push({ role: 'user', content: results })
    answer += '\n\n'
  }
  if (rounds >= maxRounds && stopReason === 'tool_use') o.emit({ type: 'notice', message: 'The assistant reached its step limit for one question.' })
  const finalText = answer.trim()
  o.emit({ type: 'done', answer: finalText, untraced: untracedFigures(finalText, sources), usage, model, rounds, stopReason })
}
