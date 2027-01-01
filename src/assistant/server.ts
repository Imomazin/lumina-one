/**
 * HTTP handler for /api/assistant (Vercel Node function).
 *
 * GET  returns the assistant's configuration state. It never returns secrets.
 * POST answers one question as a server-sent event stream.
 *
 * Datasets:
 *   demo   synthetic fixtures built into the server; needs no sign-in
 *   cloud  the signed-in user's workspace, read with their own token so
 *          row-level security applies; needs LUMINA_AI_WORKSPACE_DATA=enabled
 *   guest  records held in the requesting browser, sent with the question;
 *          needs the same setting and the person's consent
 *
 * Workspace records are sent to the model provider only when the operator has
 * approved that provider for workspace data (LUMINA_AI_WORKSPACE_DATA) and the
 * person has ticked consent for the session.
 */
import { z } from 'zod'
import { createClient } from '@supabase/supabase-js'
import { dossierAdapter, type Project } from '../pages/EnterpriseWorkspaceData'
import { demoWorkspace, DEMO_PROVENANCE } from './fixtures'
import { runAssistant, type AssistantEvent, type ModelProvider } from './loop'
import { anthropicProvider, DEFAULT_MODEL as DEFAULT_ANTHROPIC_MODEL, type Effort } from './anthropic'
import { gatewayProvider, gatewayBalance, DEFAULT_GATEWAY_MODEL, type Reasoning } from './gateway'
import { AnswerCache, BalanceCache, DailySpend, estimateCost, type Prices } from './allowance'
import type { WorkspaceContext } from './context'

export interface Env {
  /** gateway (default) or anthropic */
  LUMINA_AI_PROVIDER?: string
  LUMINA_AI_MODEL?: string
  LUMINA_AI_DISABLED?: string
  LUMINA_AI_REASONING?: string
  LUMINA_AI_EFFORT?: string
  LUMINA_AI_WORKSPACE_DATA?: string
  LUMINA_AI_TOKEN_BUDGET?: string
  LUMINA_AI_REQUESTS_PER_HOUR?: string
  LUMINA_AI_ANONYMOUS_REQUESTS_PER_HOUR?: string
  LUMINA_AI_DAILY_BUDGET_USD?: string
  LUMINA_AI_MIN_BALANCE_USD?: string
  LUMINA_AI_PRICE_INPUT_PER_M?: string
  LUMINA_AI_PRICE_OUTPUT_PER_M?: string
  LUMINA_AI_PRICE_CACHED_INPUT_PER_M?: string
  AI_GATEWAY_API_KEY?: string
  VERCEL?: string
  VERCEL_OIDC_TOKEN?: string
  ANTHROPIC_API_KEY?: string
  SUPABASE_URL?: string
  SUPABASE_PUBLISHABLE_KEY?: string
  VITE_SUPABASE_URL?: string
  VITE_SUPABASE_PUBLISHABLE_KEY?: string
  VITE_SUPABASE_ANON_KEY?: string
}

const text = (max: number) => z.string().max(max)
export const requestSchema = z.strictObject({
  dataset: z.enum(['demo', 'cloud', 'guest']),
  demoId: z.string().max(40).optional(),
  organisationId: z.string().uuid().nullable().optional(),
  scenarioId: z.string().max(200).nullable().optional(),
  question: text(4000).trim().min(1),
  history: z.array(z.strictObject({ role: z.enum(['user', 'assistant']), text: text(20000) })).max(40).default([]),
  page: z.strictObject({ route: text(200).optional(), selection: text(600).optional() }).optional(),
  consent: z.boolean().optional(),
  guestRecords: z.array(z.unknown()).max(200).optional(),
})
export type AssistantRequest = z.infer<typeof requestSchema>

export interface Config {
  provider: 'gateway' | 'anthropic'
  model: string
  auth: 'oidc' | 'api-key' | null
  disabled: boolean
  workspaceData: boolean
  requestsPerHour: number
  anonymousRequestsPerHour: number
  tokenBudget: number
  maxRounds: number
  maxOutputTokens: number
  dailyBudgetUsd: number
  minBalanceUsd: number
  prices: Prices
}

const intFrom = (v: string | undefined, fallback: number, lo: number, hi: number) => { const n = Number(v); return v !== undefined && v !== '' && Number.isInteger(n) && n >= lo && n <= hi ? n : fallback }
const numFrom = (v: string | undefined, fallback: number, lo: number, hi: number) => { const n = Number(v); return v !== undefined && v !== '' && Number.isFinite(n) && n >= lo && n <= hi ? n : fallback }
const efforts: Effort[] = ['low', 'medium', 'high', 'xhigh', 'max']
const reasonings: Reasoning[] = ['minimal', 'low', 'medium', 'high']

export function config(env: Env): Config {
  const provider = env.LUMINA_AI_PROVIDER === 'anthropic' ? 'anthropic' : 'gateway'
  const auth = provider === 'anthropic' ? (env.ANTHROPIC_API_KEY ? 'api-key' : null)
    : env.AI_GATEWAY_API_KEY ? 'api-key' : env.VERCEL === '1' || env.VERCEL_OIDC_TOKEN ? 'oidc' : null
  return {
    provider, auth,
    model: env.LUMINA_AI_MODEL || (provider === 'anthropic' ? DEFAULT_ANTHROPIC_MODEL : DEFAULT_GATEWAY_MODEL),
    disabled: env.LUMINA_AI_DISABLED === 'true',
    workspaceData: env.LUMINA_AI_WORKSPACE_DATA === 'enabled',
    requestsPerHour: intFrom(env.LUMINA_AI_REQUESTS_PER_HOUR, 30, 1, 1000),
    anonymousRequestsPerHour: intFrom(env.LUMINA_AI_ANONYMOUS_REQUESTS_PER_HOUR, 10, 1, 1000),
    tokenBudget: intFrom(env.LUMINA_AI_TOKEN_BUDGET, 60_000, 5_000, 2_000_000),
    maxRounds: 6,
    maxOutputTokens: 4000,
    dailyBudgetUsd: numFrom(env.LUMINA_AI_DAILY_BUDGET_USD, 0.25, 0, 1000),
    minBalanceUsd: numFrom(env.LUMINA_AI_MIN_BALANCE_USD, 0.5, 0, 1000),
    prices: {
      inputPerMillion: numFrom(env.LUMINA_AI_PRICE_INPUT_PER_M, 0.25, 0, 1000),
      outputPerMillion: numFrom(env.LUMINA_AI_PRICE_OUTPUT_PER_M, 2, 0, 1000),
      cacheReadPerMillion: numFrom(env.LUMINA_AI_PRICE_CACHED_INPUT_PER_M, 0.025, 0, 1000),
    },
  }
}

export interface Status {
  hosted: { configured: boolean; provider: 'gateway' | 'anthropic'; model: string | null; auth: 'oidc' | 'api-key' | null }
  /** ok, low (below the floor), paused (switched off or daily cap reached) or unknown (balance not readable) */
  allowance: 'ok' | 'low' | 'paused' | 'unknown'
  workspaceData: boolean
  datasets: ('demo' | 'cloud' | 'guest')[]
  limits: { requestsPerHour: number; anonymousRequestsPerHour: number; tokenBudget: number }
}

export function status(env: Env, allowance: Status['allowance'] = 'unknown'): Status {
  const c = config(env)
  const configured = !!c.auth && !c.disabled
  return {
    hosted: { configured, provider: c.provider, model: configured ? c.model : null, auth: c.auth },
    allowance: c.disabled ? 'paused' : allowance,
    workspaceData: c.workspaceData,
    datasets: c.workspaceData ? ['demo', 'cloud', 'guest'] : ['demo'],
    limits: { requestsPerHour: c.requestsPerHour, anonymousRequestsPerHour: c.anonymousRequestsPerHour, tokenBudget: c.tokenBudget },
  }
}

/** Fixed-window limiter held in the function instance. It limits bursts from one caller; it is not a durable quota across instances. */
const windows = new Map<string, { start: number; count: number }>()
export function allow(key: string, perHour: number, now = Date.now()): boolean {
  const w = windows.get(key)
  if (!w || now - w.start >= 3_600_000) { windows.set(key, { start: now, count: 1 }); if (windows.size > 5000) windows.clear(); return true }
  if (w.count >= perHour) return false
  w.count++
  return true
}

export class RequestError extends Error { constructor(public status: number, public code: string, message: string) { super(message) } }

export interface Resolved { ctx: WorkspaceContext; callerKey: string }

/** Builds the workspace context for a request, enforcing sign-in, consent and the provider approval setting. */
export async function resolveContext(body: AssistantRequest, env: Env, bearer: string | null, ip: string, asOf: Date): Promise<Resolved> {
  if (body.dataset === 'demo') {
    const w = demoWorkspace(body.demoId ?? 'calder')
    if (!w) throw new RequestError(404, 'unknown_demo', 'Unknown demonstration workspace.')
    return { callerKey: 'ip:' + ip, ctx: { dataset: 'demo', label: `${w.organisation}. ${DEMO_PROVENANCE}`, organisation: w.organisation, scenarioId: w.scenarioId, records: w.records, asOf } }
  }
  if (env.LUMINA_AI_WORKSPACE_DATA !== 'enabled') throw new RequestError(403, 'workspace_data_not_approved', 'Sending workspace records to the hosted model has not been approved for this deployment. The demonstration workspaces remain available.')
  if (body.consent !== true) throw new RequestError(403, 'consent_required', 'Confirm that your workspace records may be sent to the hosted model for this session.')

  if (body.dataset === 'guest') {
    const records = (body.guestRecords ?? []).filter((x): x is Project => dossierAdapter.validate(x))
    if (JSON.stringify(records).length > 1_500_000) throw new RequestError(413, 'too_large', 'These device records are too large to send with one question.')
    return { callerKey: 'ip:' + ip, ctx: { dataset: 'guest', label: 'Records from this device. Entered by the user and not verified by the server.', organisation: 'Guest workspace', scenarioId: body.scenarioId ?? null, records, asOf } }
  }

  const url = env.SUPABASE_URL || env.VITE_SUPABASE_URL
  const key = env.SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_ANON_KEY
  if (!url || !key) throw new RequestError(503, 'cloud_not_configured', 'Cloud workspaces are not configured on this deployment.')
  if (!bearer) throw new RequestError(401, 'sign_in_required', 'Sign in to use the assistant with your workspace.')
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { Authorization: 'Bearer ' + bearer } } })
  const { data: who, error: authError } = await db.auth.getUser(bearer)
  if (authError || !who.user) throw new RequestError(401, 'sign_in_required', 'Your session has expired. Sign in again.')
  const query = db.from('lumina_dossiers').select('*')
  const scoped = body.organisationId ? query.eq('organisation_id', body.organisationId) : query.eq('owner_id', who.user.id).is('organisation_id', null)
  const { data, error } = await (body.scenarioId ? scoped.eq('scenario_id', body.scenarioId) : scoped).order('created_at').limit(500)
  if (error) throw new RequestError(502, 'records_unavailable', 'Your workspace records could not be read.')
  const records: Project[] = []
  for (const row of data ?? []) { try { const p = dossierAdapter.decode(row as Record<string, unknown>); if (dossierAdapter.validate(p)) records.push(p) } catch { /* malformed rows are skipped */ } }
  let organisation = 'Private workspace'
  if (body.organisationId) {
    const { data: org } = await db.from('lumina_organisations').select('name').eq('id', body.organisationId).maybeSingle<{ name: string }>()
    if (!org) throw new RequestError(403, 'not_a_member', 'You are not a member of that organisation.')
    organisation = org.name
  }
  return { callerKey: 'user:' + who.user.id, ctx: { dataset: 'cloud', label: `${organisation} workspace (records read with your permissions)`, organisation, scenarioId: body.scenarioId ?? null, records, asOf } }
}

interface Req { method?: string; headers: Record<string, string | string[] | undefined>; body?: unknown; on(event: 'close', cb: () => void): void; socket?: { remoteAddress?: string } }
interface Res { statusCode: number; setHeader(k: string, v: string): void; write(chunk: string): boolean; end(chunk?: string): void; writableEnded?: boolean; flushHeaders?: () => void }

const header = (req: Req, name: string) => { const v = req.headers[name]; return Array.isArray(v) ? v[0] : v }
function json(res: Res, code: number, payload: unknown) {
  res.statusCode = code
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(payload))
}

export interface HandlerDeps {
  env: Env
  provider?: (env: Env) => ModelProvider
  now?: () => Date
  /** Remaining credit in US dollars. Defaults to the gateway balance when the gateway is the provider. */
  balance?: () => Promise<number | null>
}

export function createHandler(deps: HandlerDeps) {
  const spend = new DailySpend(() => deps.now?.() ?? new Date())
  const cache = new AnswerCache()
  const readBalance = deps.balance ?? (() => config(deps.env).provider === 'gateway' && config(deps.env).auth ? gatewayBalance(deps.env.AI_GATEWAY_API_KEY) : Promise.resolve(null))
  const balance = new BalanceCache(readBalance)

  async function allowanceOf(c: Config): Promise<Status['allowance']> {
    if (c.disabled || !spend.allows(c.dailyBudgetUsd)) return 'paused'
    const b = await balance.get((deps.now?.() ?? new Date()).getTime())
    return b === null ? 'unknown' : b < c.minBalanceUsd ? 'low' : 'ok'
  }

  return async function handler(req: Req, res: Res) {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Cache-Control', 'no-store')
    const env = deps.env
    const c = config(env)
    if (req.method === 'GET') return json(res, 200, status(env, c.auth ? await allowanceOf(c) : 'unknown'))
    if (req.method !== 'POST') return json(res, 405, { error: 'method_not_allowed' })
    if (c.disabled) return json(res, 503, { error: 'assistant_paused', message: 'The hosted assistant is switched off on this deployment.' })
    if (!c.auth && !deps.provider) return json(res, 503, { error: 'hosted_model_not_configured', message: c.provider === 'gateway' ? 'The hosted assistant has no AI Gateway credential. On Vercel it uses the project OIDC token; elsewhere set AI_GATEWAY_API_KEY as a server environment variable.' : 'The hosted assistant is set to use Anthropic directly but ANTHROPIC_API_KEY is not set.' })

    let raw = req.body
    if (typeof raw === 'string') { if (raw.length > 2_000_000) return json(res, 413, { error: 'too_large' }); try { raw = JSON.parse(raw) } catch { return json(res, 400, { error: 'invalid_json' }) } }
    const parsed = requestSchema.safeParse(raw)
    if (!parsed.success) return json(res, 400, { error: 'invalid_request', message: parsed.error.issues.map(i => `${i.path.join('.') || 'body'}: ${i.message}`).slice(0, 5).join('; ') })

    const auth = header(req, 'authorization')
    const bearer = auth?.startsWith('Bearer ') ? auth.slice(7) : null
    const ip = (header(req, 'x-forwarded-for') ?? req.socket?.remoteAddress ?? 'unknown').split(',')[0].trim()
    const now = deps.now?.() ?? new Date()
    let resolved: Resolved
    try { resolved = await resolveContext(parsed.data, env, bearer, ip, now) } catch (e) {
      if (e instanceof RequestError) return json(res, e.status, { error: e.code, message: e.message })
      return json(res, 500, { error: 'context_failed', message: 'The workspace could not be prepared.' })
    }

    const cacheKey = resolved.ctx.dataset === 'demo' && parsed.data.history.length === 0 ? AnswerCache.key(c.model, parsed.data.demoId ?? 'calder', parsed.data.question) : null
    const cached = cacheKey ? cache.get(cacheKey, now.getTime()) : null

    if (!cached) {
      const perHour = resolved.callerKey.startsWith('user:') ? c.requestsPerHour : c.anonymousRequestsPerHour
      if (!allow(resolved.callerKey, perHour, now.getTime())) return json(res, 429, { error: 'rate_limited', message: `The limit of ${perHour} questions an hour has been reached. Try again later.` })
      if (!spend.allows(c.dailyBudgetUsd)) return json(res, 429, { error: 'daily_budget_reached', message: 'The assistant has reached its daily usage limit. It resets at midnight UTC.' })
      const left = await balance.get(now.getTime())
      if (left !== null && left < c.minBalanceUsd) return json(res, 503, { error: 'allowance_low', message: 'The free AI allowance is nearly used up, so the assistant is paused until it renews.' })
    }

    res.statusCode = 200
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8')
    res.setHeader('Connection', 'keep-alive')
    res.flushHeaders?.()
    const controller = new AbortController()
    req.on('close', () => { if (!res.writableEnded) controller.abort() })
    type Sent = AssistantEvent | { type: 'context'; dataset: string; label: string; organisation: string; scenarioId: string | null }
    const send = (event: Sent) => { if (!res.writableEnded) res.write('data: ' + JSON.stringify(event) + '\n\n') }
    send({ type: 'context', dataset: resolved.ctx.dataset, label: resolved.ctx.label, organisation: resolved.ctx.organisation, scenarioId: resolved.ctx.scenarioId })

    if (cached) {
      send({ type: 'notice', message: `Saved answer from ${cached.at.slice(0, 16).replace('T', ' ')} UTC for this demonstration question. Ask a follow-up for a new answer.` })
      for (const e of cached.events) send(e)
      res.end()
      return
    }

    const provider = deps.provider ? deps.provider(env)
      : c.provider === 'anthropic' ? anthropicProvider({ apiKey: env.ANTHROPIC_API_KEY!, model: c.model, effort: efforts.includes(env.LUMINA_AI_EFFORT as Effort) ? env.LUMINA_AI_EFFORT as Effort : 'medium', maxTokens: c.maxOutputTokens })
        : gatewayProvider({ model: c.model, apiKey: env.AI_GATEWAY_API_KEY, maxOutputTokens: c.maxOutputTokens, reasoning: reasonings.includes(env.LUMINA_AI_REASONING as Reasoning) ? env.LUMINA_AI_REASONING as Reasoning : 'low' })
    const recorded: AssistantEvent[] = []
    let ok = false
    try {
      await runAssistant({
        provider, ctx: resolved.ctx, history: parsed.data.history, question: parsed.data.question, page: parsed.data.page, signal: controller.signal, tokenBudget: c.tokenBudget, maxRounds: c.maxRounds,
        emit: e => {
          send(e)
          recorded.push(e)
          if (e.type === 'done') { const cost = estimateCost(e.usage, c.prices); spend.add(cost); balance.spend(cost); ok = !recorded.some(x => x.type === 'error') }
        },
      })
    } catch {
      send({ type: 'error', code: 'internal', message: 'The assistant stopped unexpectedly.' })
    }
    if (ok && cacheKey) cache.set(cacheKey, recorded, now)
    res.end()
  }
}
