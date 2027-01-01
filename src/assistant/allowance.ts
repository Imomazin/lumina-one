/**
 * Usage controls that keep the hosted assistant inside a free credit allowance.
 *
 * 1. Balance floor: the remaining gateway credit is read (cached for a minute)
 *    and new questions are refused below a floor. With no payment method or
 *    automatic top-up the gateway cannot spend beyond the credit it holds, so
 *    this floor stops the allowance running out mid-answer.
 * 2. Daily spend cap: estimated cost of answers from token counts and the
 *    configured prices, per function instance, reset at 00:00 UTC.
 * 3. Answer cache: identical opening questions on a demonstration workspace
 *    are answered from a cache for a day, with the cache time shown.
 *
 * Per-question token budgets, output limits and hourly caller limits are in
 * server.ts and loop.ts.
 */
import type { AssistantEvent, Usage } from './loop'

export interface Prices { inputPerMillion: number; outputPerMillion: number; cacheReadPerMillion: number }

/** Estimated cost in US dollars. Prices are configuration and must be confirmed against the gateway's published prices. */
export function estimateCost(u: Usage, p: Prices): number {
  return (u.inputTokens + u.cacheWriteTokens) / 1e6 * p.inputPerMillion + u.cacheReadTokens / 1e6 * p.cacheReadPerMillion + u.outputTokens / 1e6 * p.outputPerMillion
}

export class DailySpend {
  private day = ''
  private spent = 0
  constructor(private now: () => Date = () => new Date()) {}
  private roll() { const d = this.now().toISOString().slice(0, 10); if (d !== this.day) { this.day = d; this.spent = 0 } }
  add(usd: number) { this.roll(); this.spent += usd }
  total() { this.roll(); return this.spent }
  allows(capUsd: number) { return this.total() < capUsd }
}

export class BalanceCache {
  private value: number | null = null
  private at = Number.NEGATIVE_INFINITY
  constructor(private read: () => Promise<number | null>, private ttlMs = 60_000) {}
  async get(now = Date.now()): Promise<number | null> {
    if (now - this.at < this.ttlMs) return this.value
    this.value = await this.read()
    this.at = now
    return this.value
  }
  /** Lowers the cached balance by the estimated cost of an answer until the next read. */
  spend(usd: number) { if (this.value !== null) this.value -= usd }
}

interface Cached { events: AssistantEvent[]; at: string }
export class AnswerCache {
  private entries = new Map<string, Cached>()
  constructor(private ttlMs = 86_400_000, private max = 200) {}
  static key(model: string, demoId: string, question: string) { return model + '|' + demoId + '|' + question.trim().toLowerCase().replace(/\s+/g, ' ') }
  get(key: string, now = Date.now()): Cached | null {
    const e = this.entries.get(key)
    if (!e) return null
    if (now - Date.parse(e.at) > this.ttlMs) { this.entries.delete(key); return null }
    return e
  }
  set(key: string, events: AssistantEvent[], now = new Date()) {
    if (this.entries.size >= this.max) this.entries.delete(this.entries.keys().next().value!)
    this.entries.set(key, { events, at: now.toISOString() })
  }
}
