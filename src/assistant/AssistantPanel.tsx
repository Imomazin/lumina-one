import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Send, Square, RotateCcw, Trash2, ShieldCheck, Cpu, Cloud, ChevronDown, AlertTriangle, CheckCircle2, XCircle, Maximize2, X } from 'lucide-react'
import { useAssistant, type Turn } from './store'
import { askHosted, askLocal, fetchStatus, localAvailability, type ClientEvent } from './client'
import { Markdown } from './Markdown'
import { DEMO_WORKSPACES, demoWorkspace, DEMO_PROVENANCE } from './fixtures'
import type { WorkspaceContext } from './context'
import type { Status } from './server'
import { useAuth, supabase } from '../auth/AuthContext'
import { useOrganisation } from '../auth/OrganisationContext'
import { useWorkspaceRecords } from '../auth/useWorkspaceRecords'
import { dossierAdapter } from '../pages/EnterpriseWorkspaceData'
import { actionAdapter } from '../pages/WorkflowStudioData'
import { useStrategyStore } from '../store/strategyStore'

const TOOL_LABELS: Record<string, string> = {
  get_workspace_overview: 'Workspace overview',
  get_strategy_analysis: 'Strategy ranking',
  get_risk_analysis: 'Risk register analysis',
  run_loss_simulation: 'Loss simulation',
  get_finance_analysis: 'Investment appraisal',
  appraise_cash_flows: 'Cash-flow appraisal',
  appraisal_sensitivity: 'NPV sensitivity',
  propose_intervention: 'Intervention proposal',
}

const SUGGESTIONS: Record<string, string[]> = {
  risk: ['Which risks exceed appetite, and what would bring them back within it?', 'Run the loss simulation with severity doubled. How much does value at risk change?'],
  finance: ['Which projects should we fund within the capital budget, and why?', 'What fall in inflows would make the leading project lose money?'],
  strategy: ['How stable is the ranking of our strategic options?', 'Which option is strongest once risk and finance are taken into account?'],
  one: ['Give me a board summary of strategy, risk and finance for this scenario.', 'What is the single most important decision to make now, and what evidence supports it?'],
}
const pillarOf = (path: string) => path.includes('risk') ? 'risk' : path.includes('financ') ? 'finance' : path.includes('strateg') ? 'strategy' : 'one'

function ToolCard({ call }: { call: Turn['tools'][number] }) {
  const r = call.result
  return <li className="rounded-lg border border-slate-700 bg-slate-950/60 p-3 text-xs">
    <div className="flex items-center gap-2 font-medium text-slate-100">{r.ok ? <CheckCircle2 size={14} className="text-emerald-300" aria-hidden /> : <XCircle size={14} className="text-rose-300" aria-hidden />}{TOOL_LABELS[call.name] ?? call.name}</div>
    {r.ok ? <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-slate-300">
      <dt>Source</dt><dd className="break-all">{r.provenance.source ?? 'Conversation inputs only'}{r.provenance.versionState ? ' · ' + r.provenance.versionState : ''}</dd>
      <dt>Engine</dt><dd className="break-all">{r.provenance.engine}</dd>
      {r.provenance.assumptions.length > 0 && <><dt>Assumptions</dt><dd>{r.provenance.assumptions.join('; ')}</dd></>}
    </dl> : <p className="mt-2 text-rose-200">{r.error}</p>}
    {r.missing.length > 0 && <ul className="mt-2 list-disc pl-4 text-amber-200">{r.missing.map(m => <li key={m}>{m}</li>)}</ul>}
    <details className="mt-2"><summary className="cursor-pointer text-slate-400">Result data</summary><pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap break-all text-[11px] text-slate-300">{JSON.stringify(r.ok ? r.data : r, null, 1)}</pre></details>
  </li>
}

function TurnView({ turn, onDecide, canSave }: { turn: Turn; onDecide: (turnId: string, proposalId: string, approve: boolean) => void; canSave: boolean }) {
  const tokens = turn.usage ? turn.usage.inputTokens + turn.usage.cacheReadTokens + turn.usage.cacheWriteTokens : 0
  return <article className="space-y-3" aria-busy={turn.state === 'streaming'}>
    <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-slate-700/70 px-4 py-2.5 text-sm whitespace-pre-wrap break-words">{turn.question}</div>
    <div className="rounded-2xl rounded-bl-sm border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-slate-200">
      {turn.datasetLabel && <p className="text-[11px] text-slate-400 mb-2">{turn.provider === 'local' ? 'On-device model' : 'Hosted model'} · {turn.datasetLabel}</p>}
      {turn.tools.length > 0 && <details className="mb-3"><summary className="cursor-pointer text-xs text-slate-300 flex items-center gap-1"><ChevronDown size={14} aria-hidden />Evidence and calculations ({turn.tools.length})</summary><ul className="mt-2 space-y-2">{turn.tools.map(c => <ToolCard key={c.id} call={c} />)}</ul></details>}
      {turn.answer ? <Markdown text={turn.answer} /> : turn.state === 'streaming' && <p className="text-slate-400">{turn.tools.length ? 'Analysing the results…' : 'Reading the workspace…'}</p>}
      {turn.notices.map(n => <p key={n} className="mt-2 text-xs text-amber-200">{n}</p>)}
      {turn.untraced.length > 0 && <p className="mt-3 flex gap-2 rounded-lg border border-amber-700 bg-amber-950/50 p-2 text-xs text-amber-100"><AlertTriangle size={14} className="shrink-0 mt-0.5" aria-hidden /><span>These figures could not be traced to a calculation or record in this answer: {turn.untraced.join(', ')}. Treat them as unverified.</span></p>}
      {turn.error && <p role="alert" className="mt-2 text-rose-200">{turn.error.message}</p>}
      {turn.proposals.map(p => <div key={p.id} className="mt-3 rounded-xl border border-sky-700 bg-sky-950/40 p-3">
        <p className="text-xs uppercase tracking-wide text-sky-200">Proposed intervention · awaiting your decision</p>
        <p className="mt-1 font-medium text-slate-50">{p.title}</p>
        <p className="mt-1 text-slate-300">{p.problem}</p>
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs text-slate-300">
          <dt>Owner</dt><dd>{p.owner}</dd><dt>Due</dt><dd>{p.due}</dd><dt>Measure</dt><dd>{p.measure}</dd><dt>Baseline</dt><dd>{p.baseline}</dd><dt>Target</dt><dd>{p.target}</dd><dt>Review</dt><dd>{p.reviewDate}</dd><dt>Evidence</dt><dd className="break-all">{p.evidence.join('; ')}</dd>
        </dl>
        {p.decision ? <p className="mt-2 text-xs text-slate-200">{p.decision}{p.note ? ' · ' + p.note : ''}</p> : <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => onDecide(turn.id, p.id, true)} className="rounded-lg bg-sky-200 px-3 py-1.5 text-xs font-medium text-slate-950">{canSave ? 'Approve and create action' : 'Approve'}</button>
          <button type="button" onClick={() => onDecide(turn.id, p.id, false)} className="rounded-lg border border-slate-500 px-3 py-1.5 text-xs">Dismiss</button>
        </div>}
      </div>)}
      {turn.state === 'done' && turn.model && <p className="mt-3 text-[11px] text-slate-500">{turn.model}{tokens ? ` · ${tokens.toLocaleString('en-GB')} input and ${turn.usage!.outputTokens.toLocaleString('en-GB')} output tokens` : ''}</p>}
    </div>
  </article>
}

export function AssistantPanel({ variant }: { variant: 'drawer' | 'page' }) {
  const { source, provider, consent, turns, setSource, setProvider, setConsent, start, apply, decide, drop, clear, setOpen } = useAssistant()
  const { pathname } = useLocation()
  const { user } = useAuth()
  const { organisationId, canWrite } = useOrganisation()
  const scenario = useStrategyStore(s => s.scenario)
  const dossiers = useWorkspaceRecords(dossierAdapter)
  const actions = useWorkspaceRecords(actionAdapter)
  const [status, setStatus] = useState<Status | null | undefined>(undefined)
  const [local, setLocal] = useState<'available' | 'downloadable' | 'unavailable' | 'checking'>('checking')
  const [question, setQuestion] = useState('')
  const draft = useAssistant(s => s.draft)
  const input = useRef<HTMLTextAreaElement>(null)
  // A question prepared elsewhere (for example from the command centre) is placed in the input for review, not sent.
  useEffect(() => { if (!draft) return; setQuestion(draft); useAssistant.getState().setDraft(''); input.current?.focus() }, [draft])
  const running = useRef<AbortController | null>(null)
  const end = useRef<HTMLDivElement>(null)
  const busy = turns.some(t => t.state === 'streaming')

  useEffect(() => {
    const c = new AbortController()
    void fetchStatus(c.signal).then(s => { if (!c.signal.aborted) setStatus(s) })
    void localAvailability().then(a => { if (!c.signal.aborted) setLocal(a) })
    return () => { c.abort(); running.current?.abort() }
  }, [])
  useEffect(() => { end.current?.scrollIntoView?.({ block: 'end' }) }, [turns])

  const hostedPaused = status?.allowance === 'low' || status?.allowance === 'paused'
  const hostedReady = !!status?.hosted.configured && !hostedPaused
  const workspaceHosted = !!status?.workspaceData
  const effectiveProvider: 'hosted' | 'local' = provider === 'local' && local !== 'unavailable' ? 'local' : hostedReady ? 'hosted' : local !== 'unavailable' && local !== 'checking' ? 'local' : provider
  const needsConsent = source.kind === 'workspace' && effectiveProvider === 'hosted'
  const blocked = effectiveProvider === 'hosted' ? (!hostedReady ? (hostedPaused ? 'allowance' : 'hosted_off') : needsConsent && !workspaceHosted ? 'workspace_off' : needsConsent && !consent ? 'consent' : null) : local === 'unavailable' ? 'local_off' : null
  const suggestions = SUGGESTIONS[pillarOf(pathname)]

  const localContext = useMemo((): WorkspaceContext => {
    if (source.kind === 'demo') {
      const w = demoWorkspace(source.id) ?? DEMO_WORKSPACES[0]
      return { dataset: 'demo', label: `${w.organisation}. ${DEMO_PROVENANCE}`, organisation: w.organisation, scenarioId: w.scenarioId, records: w.records, asOf: new Date() }
    }
    return { dataset: user ? 'cloud' : 'guest', label: user ? 'Your workspace (records read with your permissions)' : 'Records from this device', organisation: user ? 'Your workspace' : 'Guest workspace', scenarioId: scenario?.id ?? null, records: dossiers.records, asOf: new Date() }
  }, [source, user, scenario?.id, dossiers.records])

  async function ask(text: string, replaceId?: string) {
    const q = text.trim()
    if (!q || busy || blocked) return
    if (replaceId) drop(replaceId)
    const history = useAssistant.getState().turns.filter(t => t.state === 'done').flatMap(t => [{ role: 'user' as const, text: t.question }, { role: 'assistant' as const, text: t.answer }])
    const id = crypto.randomUUID()
    start({ id, question: q, provider: effectiveProvider })
    setQuestion('')
    const controller = new AbortController()
    running.current = controller
    const onEvent = (e: ClientEvent) => apply(id, e)
    try {
      if (effectiveProvider === 'local') await askLocal(localContext, q, history, onEvent, controller.signal)
      else {
        const token = user ? (await supabase.auth.getSession()).data.session?.access_token ?? null : null
        await askHosted({
          dataset: source.kind === 'demo' ? 'demo' : user ? 'cloud' : 'guest',
          demoId: source.kind === 'demo' ? source.id : undefined,
          organisationId: source.kind === 'workspace' && user ? organisationId ?? null : undefined,
          scenarioId: source.kind === 'workspace' ? scenario?.id ?? null : undefined,
          question: q, history, page: { route: pathname }, consent: source.kind === 'workspace' ? consent : undefined,
          guestRecords: source.kind === 'workspace' && !user ? dossiers.records : undefined,
        }, token, onEvent, controller.signal)
      }
    } finally {
      if (useAssistant.getState().turns.find(t => t.id === id)?.state === 'streaming') apply(id, { type: 'error', code: 'incomplete', message: 'The answer ended without completing.' })
      if (running.current === controller) running.current = null
    }
  }

  async function onDecide(turnId: string, proposalId: string, approve: boolean) {
    const turn = useAssistant.getState().turns.find(t => t.id === turnId)
    const p = turn?.proposals.find(x => x.id === proposalId)
    if (!p) return
    if (!approve) return decide(turnId, proposalId, 'Dismissed')
    if (source.kind === 'demo') return decide(turnId, proposalId, 'Approved', 'Demonstration workspace: nothing was saved.')
    if (!canWrite) return decide(turnId, proposalId, 'Approved', 'You do not have permission to create actions in this workspace, so nothing was saved.')
    const title = `${p.title} · target ${p.target} · review ${p.reviewDate}`.slice(0, 300)
    const ok = await actions.save({ id: crypto.randomUUID(), title, owner: p.owner, due: p.due, scenarioId: p.scenarioId, status: 'Open' })
    decide(turnId, proposalId, ok ? 'Saved' : 'Approved', ok ? 'Action created in Workflow.' : 'The action could not be saved. ' + (actions.error || ''))
  }

  const pick = (value: string) => setSource(value === 'workspace' ? { kind: 'workspace' } : { kind: 'demo', id: value })
  const sourceValue = source.kind === 'demo' ? source.id : 'workspace'
  const lastDone = [...turns].reverse().find(t => t.state !== 'streaming')

  return <div className={'flex flex-col min-h-0 ' + (variant === 'page' ? 'h-full' : 'h-full')}>
    <header className="flex flex-wrap items-center gap-2 border-b border-slate-800 px-4 py-3">
      <h2 className={variant === 'page' ? 'text-xl mr-auto' : 'text-base mr-auto'}>Lumina Assistant</h2>
      {variant === 'drawer' && <Link to="/app/assistant" onClick={() => setOpen(false)} className="p-1.5 rounded hover:bg-slate-800" aria-label="Open the full assistant workspace"><Maximize2 size={16} /></Link>}
      {turns.length > 0 && <button type="button" onClick={() => { running.current?.abort(); clear() }} className="p-1.5 rounded hover:bg-slate-800" aria-label="Clear conversation"><Trash2 size={16} /></button>}
      {variant === 'drawer' && <button type="button" onClick={() => setOpen(false)} className="p-1.5 rounded hover:bg-slate-800" aria-label="Close assistant"><X size={16} /></button>}
    </header>
    <div className="flex flex-wrap items-center gap-3 px-4 py-2 text-xs border-b border-slate-800">
      <label className="flex items-center gap-1.5">Data
        <select value={sourceValue} onChange={e => pick(e.target.value)} disabled={busy} className="bg-slate-950 border border-slate-600 rounded px-2 py-1">
          {DEMO_WORKSPACES.map(w => <option key={w.id} value={w.id}>Demo: {w.organisation}</option>)}
          <option value="workspace">{user ? 'My workspace' : 'Records on this device'}</option>
        </select>
      </label>
      <div role="radiogroup" aria-label="Model" className="flex rounded border border-slate-600 overflow-hidden">
        <button type="button" role="radio" aria-checked={effectiveProvider === 'hosted'} disabled={!hostedReady || busy} onClick={() => setProvider('hosted')} className={'flex items-center gap-1 px-2 py-1 disabled:opacity-40 ' + (effectiveProvider === 'hosted' ? 'bg-slate-700' : '')}><Cloud size={12} aria-hidden />Hosted</button>
        <button type="button" role="radio" aria-checked={effectiveProvider === 'local'} disabled={local === 'unavailable' || local === 'checking' || busy} onClick={() => setProvider('local')} className={'flex items-center gap-1 px-2 py-1 disabled:opacity-40 ' + (effectiveProvider === 'local' ? 'bg-slate-700' : '')}><Cpu size={12} aria-hidden />On this device</button>
      </div>
      {source.kind === 'workspace' && <span className="text-slate-400">Scenario: {scenario?.name ?? 'none selected'}</span>}
    </div>
    {needsConsent && workspaceHosted && <label className="flex items-start gap-2 px-4 py-2 text-xs border-b border-slate-800 bg-slate-900/60"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} className="mt-0.5" /><span><ShieldCheck size={12} className="inline mr-1" aria-hidden />Send the records needed to answer to the hosted model for this session. They are read with your permissions and are not stored by Lumina after the answer.</span></label>}

    <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4 space-y-6">
      {turns.length === 0 && <div className="text-sm text-slate-300 space-y-4">
        <p>Ask about strategy, risk and finance. Every figure comes from a Lumina engine run on the selected records, and each answer shows which records and calculations it used.</p>
        {source.kind === 'demo' && <p className="text-xs text-slate-400">{demoWorkspace(source.id)?.summary} {DEMO_PROVENANCE}</p>}
        <ul className="space-y-2">{suggestions.map(s => <li key={s}><button type="button" disabled={!!blocked} onClick={() => void ask(s)} className="text-left w-full rounded-lg border border-slate-700 px-3 py-2 hover:bg-slate-800 disabled:opacity-50">{s}</button></li>)}</ul>
      </div>}
      {turns.map(t => <TurnView key={t.id} turn={t} onDecide={(a, b, c) => void onDecide(a, b, c)} canSave={source.kind === 'workspace' && canWrite} />)}
      <div ref={end} />
    </div>

    <div className="border-t border-slate-800 p-3">
      {blocked && status !== undefined && <p className="mb-2 text-xs text-amber-200" role="status">{
        blocked === 'allowance' ? 'The free AI allowance for this deployment is used up or paused, so the hosted model is unavailable until it renews.' + (local !== 'unavailable' && local !== 'checking' ? ' The on-device model still works.' : '')
          : blocked === 'hosted_off' ? (local !== 'unavailable' && local !== 'checking' ? 'The hosted model is not configured on this deployment. Use the on-device model.' : 'The hosted model is not configured on this deployment, and this browser has no built-in model. An administrator must connect AI Gateway.')
          : blocked === 'workspace_off' ? 'Sending your workspace records to the hosted model has not been approved for this deployment. Use a demonstration workspace, or the on-device model, which keeps records on this device.'
            : blocked === 'consent' ? 'Tick the box above to send your records to the hosted model, or switch to the on-device model.'
              : 'This browser has no built-in model.'}</p>}
      <form onSubmit={e => { e.preventDefault(); void ask(question) }} className="flex items-end gap-2">
        <textarea ref={input} aria-label="Question for the assistant" value={question} onChange={e => setQuestion(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void ask(question) } }} maxLength={4000} rows={variant === 'page' ? 3 : 2} placeholder="What would reverse the investment decision?" className="flex-1 resize-none rounded-xl border border-slate-600 bg-slate-950 p-2.5 text-sm" />
        {busy ? <button type="button" onClick={() => running.current?.abort()} className="rounded-xl border border-slate-500 p-2.5" aria-label="Stop generating"><Square size={18} /></button>
          : <button type="submit" disabled={!question.trim() || !!blocked} className="rounded-xl bg-slate-200 p-2.5 text-slate-950 disabled:opacity-40" aria-label="Send question"><Send size={18} /></button>}
        {!busy && lastDone && <button type="button" disabled={!!blocked} onClick={() => void ask(lastDone.question, lastDone.id)} className="rounded-xl border border-slate-600 p-2.5 disabled:opacity-40" aria-label="Regenerate the last answer"><RotateCcw size={18} /></button>}
      </form>
    </div>
  </div>
}
