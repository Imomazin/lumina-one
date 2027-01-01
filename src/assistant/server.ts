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
import { anthropicProvider, DEFAULT_MODEL, type Effort } from './anthropic'
import type { WorkspaceContext } from './context'

export interface Env {
  ANTHROPIC_API_KEY?: string
  LUMINA_AI_MODEL?: string
  LUMINA_AI_EFFORT?: string
  LUMINA_AI_WORKSPACE_DATA?: string
  LUMINA_AI_TOKEN_BUDGET?: string
  LUMINA_AI_REQUESTS_PER_HOUR?: string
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

export interface Status {
  hosted: { configured: boolean; model: string | null }
  workspaceData: boolean
  datasets: ('demo' | 'cloud' | 'guest')[]
  limits: { requestsPerHour: number; tokenBudget: number }
}

const intFrom = (v: string | undefined, fallback: number, lo: number, hi: number) => { const n = Number(v); return Number.isInteger(n) && n >= lo && n <= hi ? n : fallback }
const efforts: Effort[] = ['low', 'medium', 'high', 'xhigh', 'max']

export function status(env: Env): Status {
  const configured = !!env.ANTHROPIC_API_KEY
  const workspaceData = env.LUMINA_AI_WORKSPACE_DATA === 'enabled'
  return {
    hosted: { configured, model: configured ? env.LUMINA_AI_MODEL || DEFAULT_MODEL : null },
    workspaceData,
    datasets: workspaceData ? ['demo', 'cloud', 'guest'] : ['demo'],
    limits: { requestsPerHour: intFrom(env.LUMINA_AI_REQUESTS_PER_HOUR, 30, 1, 1000), tokenBudget: intFrom(env.LUMINA_AI_TOKEN_BUDGET, 400_000, 10_000, 2_000_000) },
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

export interface HandlerDeps { env: Env; provider?: (env: Env) => ModelProvider; now?: () => Date }

export function createHandler(deps: HandlerDeps) {
  return async function handler(req: Req, res: Res) {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Cache-Control', 'no-store')
    const env = deps.env
    const st = status(env)
    if (req.method === 'GET') return json(res, 200, st)
    if (req.method !== 'POST') return json(res, 405, { error: 'method_not_allowed' })
    if (!st.hosted.configured && !deps.provider) return json(res, 503, { error: 'hosted_model_not_configured', message: 'The hosted assistant is not configured on this deployment. An administrator must set ANTHROPIC_API_KEY as a server environment variable.' })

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
    if (!allow(resolved.callerKey, st.limits.requestsPerHour, now.getTime())) return json(res, 429, { error: 'rate_limited', message: `The limit of ${st.limits.requestsPerHour} questions an hour has been reached. Try again later.` })

    const provider = deps.provider ? deps.provider(env) : anthropicProvider({ apiKey: env.ANTHROPIC_API_KEY!, model: env.LUMINA_AI_MODEL || DEFAULT_MODEL, effort: efforts.includes(env.LUMINA_AI_EFFORT as Effort) ? env.LUMINA_AI_EFFORT as Effort : 'medium' })
    res.statusCode = 200
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8')
    res.setHeader('Connection', 'keep-alive')
    res.flushHeaders?.()
    const controller = new AbortController()
    req.on('close', () => { if (!res.writableEnded) controller.abort() })
    const send = (event: AssistantEvent | { type: 'context'; dataset: string; label: string; organisation: string; scenarioId: string | null }) => { if (!res.writableEnded) res.write('data: ' + JSON.stringify(event) + '\n\n') }
    send({ type: 'context', dataset: resolved.ctx.dataset, label: resolved.ctx.label, organisation: resolved.ctx.organisation, scenarioId: resolved.ctx.scenarioId })
    try {
      await runAssistant({ provider, ctx: resolved.ctx, history: parsed.data.history, question: parsed.data.question, page: parsed.data.page, emit: send, signal: controller.signal, tokenBudget: st.limits.tokenBudget })
    } catch {
      send({ type: 'error', code: 'internal', message: 'The assistant stopped unexpectedly.' })
    }
    res.end()
  }
}
