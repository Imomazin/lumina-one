import { useEffect, useState } from 'react'
import { z } from 'zod'
import { Link } from 'react-router-dom'
import { useDraft } from './useDraft'
import { NumberField } from './FinanceStatements'
import { useWorkspaceRecords } from '../auth/useWorkspaceRecords'
import { useOrganisation } from '../auth/OrganisationContext'
import { useStrategyStore } from '../store/strategyStore'
import { actionAdapter } from './WorkflowStudio'
import { selectPortfolio, type Portfolio } from '../core/calc/options'
import {
  emptyExecution, initiativeStatuses, reviewCycles, progress, measureState, nextRef, schedule, reviewDue, firedTriggers, summariseExecution, isDone, live, milestoneCycle,
  type Execution, type Initiative, type Measure, type Milestone,
} from '../core/calc/execution'

const input = 'block w-full bg-[#10171b] border border-[#3b4c52] rounded p-2 mt-1'
const cellIn = 'bg-[#10171b] border border-[#3b4c52] rounded p-1 w-full'
const card = 'border border-[#3b4c52] rounded-xl p-4'
const primary = 'bg-[#c9ded7] text-[#10171b] rounded px-4 py-2 disabled:opacity-40'
const uid = () => Math.random().toString(36).slice(2, 10)
const todayIso = () => { const d = new Date(); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-') }
const num = z.number().finite()
const nonNeg = z.number().finite().min(0)
const pct = (p: number | null) => p === null ? 'n/a' : Math.round(p * 100) + '%'
const stateColour: Record<string, string> = { Met: 'text-emerald-300', 'In progress': 'text-slate-200', Missed: 'text-rose-300', 'No data': 'text-slate-400' }

function Text({ label, value, onChange, max = 160, fallback }: { label: string; value: string; onChange: (v: string) => void; max?: number; fallback?: string }) {
  return <input aria-label={label} className={cellIn} value={value} maxLength={max} onChange={e => onChange(e.target.value)} onBlur={() => { if (fallback && !value.trim()) onChange(fallback) }} />
}
function DateIn({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return <input aria-label={label} type="date" className={cellIn} value={value} onChange={e => onChange(e.target.value)} />
}

function Timeline({ i, today, taskStatus }: { i: Initiative; today: string; taskStatus: Record<string, string> }) {
  const dated = i.milestones.filter(m => m.due)
  if (!dated.length) return <p className="text-slate-400 mt-2">Add due dates to see the timeline.</p>
  const days = (d: string) => Date.parse(d) / 864e5
  const lo = Math.min(days(today), ...dated.map(m => days(m.due)), ...(i.start ? [days(i.start)] : [])) - 7
  const hi = Math.max(days(today), ...dated.map(m => days(m.due)), ...(i.end ? [days(i.end)] : [])) + 7
  const x = (d: string) => 150 + (days(d) - lo) / (hi - lo) * 430
  const row = new Map(dated.map((m, j) => [m.id, j]))
  const h = 30 + dated.length * 24
  return <svg viewBox={`0 0 600 ${h}`} className="w-full mt-2" role="img" aria-label={'Milestones by due date: ' + dated.map(m => m.title + ' ' + m.due + (isDone(m, taskStatus) ? ' done' : '')).join(', ')}>
    <line x1={x(today)} x2={x(today)} y1="10" y2={h - 6} stroke="#f1c57b" strokeDasharray="4 3" /><text x={x(today)} y="9" fill="#f1c57b" fontSize="10" textAnchor="middle">today</text>
    {dated.map((m, j) => m.dependsOn.filter(d => row.has(d)).map(d => { const from = dated[row.get(d)!]; return <path key={m.id + d} d={`M${x(from.due)} ${24 + row.get(d)! * 24} L${x(m.due)} ${24 + j * 24}`} stroke={m.due < from.due ? '#ff978c' : '#64748b'} fill="none" /> }))}
    {dated.map((m, j) => { const done = isDone(m, taskStatus), late = !done && m.due < today; return <g key={m.id}>
      <text x="145" y={28 + j * 24} fill="#cbd5e1" fontSize="11" textAnchor="end">{m.title.length > 22 ? m.title.slice(0, 21) + '…' : m.title}</text>
      <rect x={x(m.due) - 6} y={18 + j * 24} width="12" height="12" transform={`rotate(45 ${x(m.due)} ${24 + j * 24})`} fill={done ? '#65cdbe' : late ? '#ff978c' : '#c9ded7'} /></g> })}
  </svg>
}

export default function StrategyExecution() {
  const [e, setE] = useDraft<Execution | null>('strategy.execution', null)
  const [portfolio] = useDraft<Portfolio | null>('strategy.portfolio', null)
  const [selected, setSelected] = useState<string | null>(null)
  const [notice, setNotice] = useState('')
  const scenario = useStrategyStore(s => s.scenario)
  const { activeCloud } = useOrganisation()
  const workflow = useWorkspaceRecords(actionAdapter)
  const today = todayIso()
  const taskStatus = Object.fromEntries(workflow.records.map(t => [t.id, t.status]))

  // Record workflow completions in the register so saved versions, ONE and the report agree with the page
  const completedKey = workflow.records.filter(t => t.status === 'Completed').map(t => t.id).sort().join('|')
  useEffect(() => {
    if (!e || !completedKey) return
    const completed = new Set(completedKey.split('|'))
    if (!e.initiatives.some(i => i.milestones.some(m => !m.done && m.taskId && completed.has(m.taskId)))) return
    setE({ ...e, initiatives: e.initiatives.map(i => ({ ...i, milestones: i.milestones.map(m => !m.done && m.taskId && completed.has(m.taskId) ? { ...m, done: true } : m) })) })
  }, [completedKey, e, setE])

  if (!e) return <section className="lr-register px-4 py-6 md:px-8 text-[#eeeae2] text-sm max-w-3xl">
    <h2 className="text-2xl">Strategic execution</h2>
    <p className="mt-2 text-slate-300">Track objectives and their measures, the initiatives that deliver them, and each initiative's milestones, funding, benefits, delivery risks, review cycle and recalibration triggers. Milestones of approved initiatives can be sent to the workflow as actions.</p>
    <div className="flex flex-wrap gap-3 mt-5">
      <button className={primary} onClick={() => setE(emptyExecution())}>Start the execution register</button>
      {portfolio && portfolio.options.length > 0 && <button className="border rounded px-4 py-2" onClick={() => {
        const chosen = selectPortfolio(portfolio).chosen
        const x = emptyExecution()
        x.fundingUnit = portfolio.resourceUnit
        x.initiatives = chosen.map((cid, j) => { const o = portfolio.options.find(p => p.id === cid)!; return { id: uid(), ref: 'I-' + String(j + 1).padStart(3, '0'), title: o.name, optionId: o.id, objectiveIds: [], owner: '', status: 'Proposed', fundingRequired: o.resources, fundingApproved: 0, fte: 0, start: '', end: '', reviewCycle: 'Quarterly', lastReview: '', milestones: [], benefits: [], risks: [], triggers: [] } })
        setE(x)
      }}>Start from the recommended portfolio</button>}
    </div>
  </section>

  const s = summariseExecution(e, today, taskStatus)
  const fired = firedTriggers(e)
  const current = e.initiatives.find(i => i.id === selected)
  const setInitiative = (i: Initiative) => setE({ ...e, initiatives: e.initiatives.map(x => x.id === i.id ? i : x) })
  const setMeasure = (m: Measure) => setE({ ...e, measures: e.measures.map(x => x.id === m.id ? m : x) })
  const measureName = (mid: string | null) => e.measures.find(m => m.id === mid)?.name ?? ''
  const optionName = (oid: string | null) => portfolio?.options.find(o => o.id === oid)?.name

  // Measures in tree order with depth
  const ordered: { m: Measure; depth: number }[] = []
  const walk = (parent: string | null, depth: number) => e.measures.filter(m => m.parentId === parent).forEach(m => { ordered.push({ m, depth }); if (depth < 8) walk(m.id, depth + 1) })
  walk(null, 0)

  const addInitiative = () => {
    const i: Initiative = { id: uid(), ref: nextRef('I', e.initiatives.map(x => x.ref), 3), title: 'New initiative', optionId: null, objectiveIds: [], owner: '', status: 'Proposed', fundingRequired: 0, fundingApproved: 0, fte: 0, start: '', end: '', reviewCycle: 'Quarterly', lastReview: '', milestones: [], benefits: [], risks: [], triggers: [] }
    setE({ ...e, initiatives: [...e.initiatives, i] }); setSelected(i.id)
  }

  const sendToWorkflow = async (i: Initiative) => {
    const pending = i.milestones.filter(m => !m.taskId && !m.done)
    const missing = pending.filter(m => !m.owner.trim() || !m.due)
    if (missing.length) { setNotice('Give every milestone an owner and a due date first: ' + missing.map(m => m.title).join(', ') + '.'); return }
    const scenarioId = workflow.cloud ? (scenario?.id === activeCloud?.id ? activeCloud?.id ?? null : null) : scenario?.id ?? null
    let next = i, sent = 0
    for (const m of pending) {
      const taskId = crypto.randomUUID()
      if (!await workflow.save({ id: taskId, title: `${i.ref} ${i.title}: ${m.title}`, owner: m.owner.trim(), due: m.due, scenarioId, status: 'Open', assignedUserId: null })) break
      next = { ...next, milestones: next.milestones.map(x => x.id === m.id ? { ...x, taskId } : x) }
      sent++
    }
    setInitiative(next)
    setNotice(sent === pending.length ? `${sent} milestone${sent === 1 ? '' : 's'} sent to the workflow.` : `${sent} of ${pending.length} milestones sent. ${workflow.error || 'The workflow could not save the rest.'}`)
  }

  return <section className="lr-register px-4 py-6 md:px-8 text-[#eeeae2] text-sm">
    <div className="flex flex-wrap items-end gap-3">
      <div><h2 className="text-2xl">Strategic execution</h2><p className="text-slate-400">All figures are user-entered · reviewed as at {today}</p></div>
      <label className="text-sm w-24 ml-auto">Funding unit<input className={input} value={e.fundingUnit} maxLength={20} onChange={x => setE({ ...e, fundingUnit: x.target.value })} onBlur={() => { if (!e.fundingUnit.trim()) setE({ ...e, fundingUnit: 'units' }) }} /></label>
      <button className={primary} disabled={e.initiatives.length >= 40} onClick={addInitiative}>New initiative</button>
      <button className="border rounded px-3 py-2 text-rose-300" onClick={() => { if (window.confirm('Remove the execution register from this draft? Workflow actions already sent are kept.')) setE(null) }}>Remove register</button>
    </div>
    {notice && <p role="status" className="mt-3 text-emerald-300">{notice}</p>}

    <div className="grid sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-4">{[
      ['Live initiatives', `${s.liveInitiatives} of ${e.initiatives.length}`],
      ['Funding approved', `${s.fundingApproved} of ${s.fundingRequired} ${e.fundingUnit}`],
      ['Milestones done', `${s.milestonesDone} of ${s.milestones}`],
      ['Overdue milestones', String(s.overdueMilestones)],
      ['Reviews overdue', String(s.reviewsOverdue.length)],
      ['Benefits realised', `${s.benefitsRealised} of ${s.benefitsExpected}`],
    ].map(([n, v]) => <div key={n} className={card}><p className="text-xs uppercase tracking-wider text-slate-400">{n}</p><p className="text-xl mt-1 tabular-nums">{v}</p></div>)}</div>

    {(fired.length > 0 || s.reviewsOverdue.length > 0) && <div className={card + ' mt-4 border-amber-600'}>
      {fired.map((f, j) => <p key={j} className="text-amber-300">Recalibration trigger · {f.initiative}: {f.measure} is {f.current}, {f.comparator} {f.threshold}.{f.action && ' Agreed response: ' + f.action}</p>)}
      {s.reviewsOverdue.length > 0 && <p className="text-amber-300">Review overdue for {s.reviewsOverdue.join(', ')}.</p>}
    </div>}

    <div className="grid xl:grid-cols-[1fr_2fr] gap-4 mt-4">
      <div className={card}><h3 className="text-lg">Objectives</h3>
        {e.objectives.map(o => { const op = s.objectiveProgress.find(x => x.ref === o.ref); return <div key={o.id} className="border-t border-[#3b4c52] py-2 grid grid-cols-[3rem_1fr_auto] gap-2 items-center">
          <span className="text-slate-400">{o.ref}</span>
          <div><Text label={'Objective ' + o.ref} value={o.title} fallback="Untitled objective" onChange={v => setE({ ...e, objectives: e.objectives.map(x => x.id === o.id ? { ...x, title: v } : x) })} />
            <Text label={'Owner of ' + o.ref} value={o.owner} max={120} onChange={v => setE({ ...e, objectives: e.objectives.map(x => x.id === o.id ? { ...x, owner: v } : x) })} />
            <p className="text-xs text-slate-400 mt-1">{op?.keyResults ? `${op.keyResults} key result${op.keyResults > 1 ? 's' : ''} · average progress ${pct(op.progress)}` : 'No key results yet: link measures below'}</p></div>
          <button className="underline text-xs" onClick={() => { if (window.confirm('Delete objective ' + o.ref + '? Linked measures and initiatives are kept and unlinked.')) setE({ ...e, objectives: e.objectives.filter(x => x.id !== o.id), measures: e.measures.map(m => m.objectiveId === o.id ? { ...m, objectiveId: null } : m), initiatives: e.initiatives.map(i => ({ ...i, objectiveIds: i.objectiveIds.filter(x => x !== o.id) })) }) }}>Delete</button></div> })}
        <button className="border rounded px-3 py-1 mt-2 disabled:opacity-40" disabled={e.objectives.length >= 20} onClick={() => setE({ ...e, objectives: [...e.objectives, { id: uid(), ref: nextRef('O', e.objectives.map(o => o.ref), 1), title: 'New objective', description: '', owner: '' }] })}>Add objective</button>
      </div>

      <div className={card + ' overflow-x-auto'}><h3 className="text-lg">Measures and key results</h3>
        <p className="text-xs text-slate-400">Indented measures sit under a parent in the KPI tree. A measure linked to an objective is one of its key results. Progress is the share of the way from baseline to target.</p>
        <table className="w-full min-w-[64rem] mt-2 tabular-nums"><thead><tr className="text-left text-slate-300 whitespace-nowrap"><th className="p-1">Measure</th><th>Unit</th><th>Baseline</th><th>Target</th><th>Current</th><th>Due</th><th>Parent</th><th>Objective</th><th>Source of current value</th><th>Progress</th><th /></tr></thead>
          <tbody>{ordered.map(({ m, depth }) => { const st = measureState(m, today); return <tr key={m.id} className="border-t border-[#3b4c52] align-top">
            <td className="p-1" style={{ paddingLeft: 4 + depth * 16 }}><Text label="Measure name" value={m.name} fallback="Untitled measure" onChange={v => setMeasure({ ...m, name: v })} /></td>
            <td className="w-16"><Text label={'Unit of ' + m.name} value={m.unit} max={20} onChange={v => setMeasure({ ...m, unit: v })} /></td>
            <td className="w-20"><NumberField hideLabel label={'Baseline of ' + m.name} value={m.baseline} schema={num} onCommit={v => setMeasure({ ...m, baseline: v })} /></td>
            <td className="w-20"><NumberField hideLabel label={'Target of ' + m.name} value={m.target} schema={num} onCommit={v => setMeasure({ ...m, target: v })} /></td>
            <td className="w-20"><input aria-label={'Current value of ' + m.name} className={cellIn} inputMode="decimal" defaultValue={m.current ?? ''} onBlur={x => { const t = x.target.value.trim(), n = Number(t); if (t === '') setMeasure({ ...m, current: null }); else if (Number.isFinite(n)) setMeasure({ ...m, current: n }); else x.target.value = m.current === null ? '' : String(m.current) }} /></td>
            <td className="w-36"><DateIn label={'Due date of ' + m.name} value={m.due} onChange={v => setMeasure({ ...m, due: v })} /></td>
            <td><select aria-label={'Parent of ' + m.name} className={cellIn} value={m.parentId ?? ''} onChange={x => { const parentId = x.target.value || null; const next = e.measures.map(y => y.id === m.id ? { ...y, parentId } : y); let loop = false; for (let at: string | null = parentId; at; at = next.find(y => y.id === at)?.parentId ?? null) if (at === m.id) { loop = true; break } if (loop) setNotice('That parent would create a loop in the measure tree.'); else setE({ ...e, measures: next }) }}><option value="">None</option>{e.measures.filter(y => y.id !== m.id).map(y => <option key={y.id} value={y.id}>{y.name}</option>)}</select></td>
            <td><select aria-label={'Objective of ' + m.name} className={cellIn} value={m.objectiveId ?? ''} onChange={x => setMeasure({ ...m, objectiveId: x.target.value || null })}><option value="">None</option>{e.objectives.map(o => <option key={o.id} value={o.id}>{o.ref}</option>)}</select></td>
            <td><Text label={'Source of ' + m.name} value={m.source} max={300} onChange={v => setMeasure({ ...m, source: v })} /></td>
            <td className={'whitespace-nowrap ' + stateColour[st]}>{pct(progress(m))}<span className="block text-xs">{st}</span></td>
            <td><button className="underline text-xs" onClick={() => { if (window.confirm('Delete measure ' + m.name + '? Child measures move up a level and linked benefits and triggers are removed.')) setE({ ...e, measures: e.measures.filter(y => y.id !== m.id).map(y => y.parentId === m.id ? { ...y, parentId: m.parentId } : y), initiatives: e.initiatives.map(i => ({ ...i, benefits: i.benefits.map(b => b.measureId === m.id ? { ...b, measureId: null } : b), triggers: i.triggers.filter(t => t.measureId !== m.id) })) }) }}>Delete</button></td></tr> })}</tbody></table>
        {!e.measures.length && <p className="text-slate-400 mt-2">No measures yet.</p>}
        <button className="border rounded px-3 py-1 mt-2 disabled:opacity-40" disabled={e.measures.length >= 60} onClick={() => setE({ ...e, measures: [...e.measures, { id: uid(), name: 'New measure', unit: '', parentId: null, objectiveId: null, baseline: 0, target: 100, current: null, due: '', owner: '', source: '' }] })}>Add measure</button>
      </div>
    </div>

    <div className={card + ' mt-4 overflow-x-auto'}><h3 className="text-lg">Initiative register</h3>
      {!e.initiatives.length ? <p className="text-slate-400 mt-2">No initiatives yet.</p> :
        <table className="w-full min-w-[56rem] mt-2 tabular-nums"><thead><tr className="text-left text-slate-300 whitespace-nowrap"><th className="p-1">Ref</th><th>Initiative</th><th>Status</th><th>Owner</th><th>Funding ({e.fundingUnit})</th><th>Milestones</th><th>Next review</th><th>Flags</th></tr></thead>
          <tbody>{e.initiatives.map(i => { const sc = schedule(i, today, taskStatus), rv = reviewDue(i, today), flags = [sc.overdue.length && sc.overdue.length + ' overdue', sc.conflicts.length && 'date conflict', rv.overdue && 'review overdue', fired.some(f => f.initiative === i.ref) && 'trigger fired', i.fundingApproved < i.fundingRequired && live(i) && 'funding gap'].filter(Boolean); return <tr key={i.id} className={'border-t border-[#3b4c52] ' + (selected === i.id ? 'bg-[#1b262b]' : '')}>
            <td className="p-1">{i.ref}</td><td><button className="underline text-left" onClick={() => setSelected(i.id)}>{i.title}</button>{i.optionId && optionName(i.optionId) && <span className="block text-xs text-slate-400">Option: {optionName(i.optionId)}</span>}</td>
            <td>{i.status}</td><td>{i.owner || 'Unassigned'}</td><td>{i.fundingApproved} / {i.fundingRequired}</td><td>{sc.done} of {i.milestones.length}</td>
            <td>{rv.due ?? (live(i) ? 'Not scheduled' : 'n/a')}</td><td className="text-amber-300">{flags.join(' · ')}</td></tr> })}</tbody></table>}
    </div>

    {current && <div className={card + ' mt-4'}>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <label className="text-sm lg:col-span-2">Initiative {current.ref}<Text label="Initiative title" value={current.title} fallback="Untitled initiative" onChange={v => setInitiative({ ...current, title: v })} /></label>
        <label className="text-sm">Status<select className={input} value={current.status} onChange={x => setInitiative({ ...current, status: x.target.value as Initiative['status'] })}>{initiativeStatuses.map(st => <option key={st}>{st}</option>)}</select></label>
        <label className="text-sm">Owner<Text label="Initiative owner" value={current.owner} max={120} onChange={v => setInitiative({ ...current, owner: v })} /></label>
        <NumberField label="Funding required" suffix={e.fundingUnit} value={current.fundingRequired} schema={nonNeg} onCommit={v => setInitiative({ ...current, fundingRequired: v })} />
        <NumberField label="Funding approved" suffix={e.fundingUnit} value={current.fundingApproved} schema={nonNeg} onCommit={v => setInitiative({ ...current, fundingApproved: v })} />
        <NumberField label="People" suffix="FTE" value={current.fte} schema={nonNeg} onCommit={v => setInitiative({ ...current, fte: v })} />
        <label className="text-sm">Strategic option<select className={input} value={current.optionId ?? ''} onChange={x => setInitiative({ ...current, optionId: x.target.value || null })}><option value="">None</option>{portfolio?.options.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}</select></label>
        <label className="text-sm">Start<DateIn label="Start date" value={current.start} onChange={v => setInitiative({ ...current, start: v })} /></label>
        <label className="text-sm">End<DateIn label="End date" value={current.end} onChange={v => setInitiative({ ...current, end: v })} /></label>
        <label className="text-sm">Review cycle<select className={input} value={current.reviewCycle} onChange={x => setInitiative({ ...current, reviewCycle: x.target.value as Initiative['reviewCycle'] })}>{reviewCycles.map(c => <option key={c}>{c}</option>)}</select></label>
        <label className="text-sm">Last review<DateIn label="Last review date" value={current.lastReview} onChange={v => setInitiative({ ...current, lastReview: v })} /></label>
      </div>
      {e.objectives.length > 0 && <fieldset className="mt-3"><legend className="text-sm">Objectives served</legend><div className="flex flex-wrap gap-3">{e.objectives.map(o => <label key={o.id}><input type="checkbox" checked={current.objectiveIds.includes(o.id)} onChange={x => setInitiative({ ...current, objectiveIds: x.target.checked ? [...current.objectiveIds, o.id] : current.objectiveIds.filter(y => y !== o.id) })} /> {o.ref} {o.title}</label>)}</div></fieldset>}

      <div className="flex flex-wrap items-center gap-3 mt-4"><h4 className="font-semibold">Milestones</h4>
        <button className="border rounded px-3 py-1 disabled:opacity-40" disabled={current.milestones.length >= 40} onClick={() => setInitiative({ ...current, milestones: [...current.milestones, { id: uid(), title: 'Milestone ' + (current.milestones.length + 1), owner: current.owner, due: '', dependsOn: [], done: false, taskId: null }] })}>Add milestone</button>
        <button className={primary} disabled={!live(current) || !workflow.ready || !workflow.canWrite || workflow.busy || !current.milestones.some(m => !m.taskId && !m.done)} onClick={() => void sendToWorkflow(current)}>Send milestones to workflow</button>
        <Link to="/app/workflow" className="underline">Open workflow ↗</Link>
        {!live(current) && <span className="text-xs text-slate-400">Set the status to Approved or In delivery to send milestones.</span>}</div>
      <div className="overflow-x-auto"><table className="w-full min-w-[52rem] mt-2"><thead><tr className="text-left text-slate-300 whitespace-nowrap"><th className="p-1">Milestone</th><th>Owner</th><th>Due</th><th>Depends on</th><th>Done</th><th>Workflow</th><th /></tr></thead>
        <tbody>{current.milestones.map(m => { const setM = (x: Milestone) => setInitiative({ ...current, milestones: current.milestones.map(y => y.id === x.id ? x : y) }); const task = m.taskId ? taskStatus[m.taskId] : undefined; return <tr key={m.id} className="border-t border-[#3b4c52] align-top">
          <td className="p-1"><Text label="Milestone title" value={m.title} fallback="Untitled milestone" onChange={v => setM({ ...m, title: v })} /></td>
          <td className="w-36"><Text label={'Owner of ' + m.title} value={m.owner} max={120} onChange={v => setM({ ...m, owner: v })} /></td>
          <td className="w-36"><DateIn label={'Due date of ' + m.title} value={m.due} onChange={v => setM({ ...m, due: v })} /></td>
          <td><select multiple aria-label={'Dependencies of ' + m.title} className={cellIn + ' h-16'} value={m.dependsOn} onChange={x => { const dependsOn = [...x.target.selectedOptions].map(o => o.value); const next = current.milestones.map(y => y.id === m.id ? { ...y, dependsOn } : y); if (milestoneCycle(next)) setNotice('That dependency would create a loop.'); else setM({ ...m, dependsOn }) }}>{current.milestones.filter(y => y.id !== m.id).map(y => <option key={y.id} value={y.id}>{y.title}</option>)}</select></td>
          <td><input aria-label={'Done: ' + m.title} type="checkbox" checked={isDone(m, taskStatus)} disabled={task === 'Completed'} onChange={x => setM({ ...m, done: x.target.checked })} /></td>
          <td className="text-xs">{m.taskId ? (task ?? 'Not found in this workspace') : 'Not sent'}</td>
          <td><button className="underline text-xs" onClick={() => { if (window.confirm('Delete milestone ' + m.title + '?')) setInitiative({ ...current, milestones: current.milestones.filter(y => y.id !== m.id).map(y => ({ ...y, dependsOn: y.dependsOn.filter(d => d !== m.id) })) }) }}>Delete</button></td></tr> })}</tbody></table></div>
      {(() => { const sc = schedule(current, today, taskStatus), title = (mid: string) => current.milestones.find(m => m.id === mid)?.title; return <>
        {sc.conflicts.map(c => <p key={c.id + c.dependsOn} className="text-amber-300">{title(c.id)} is due before {title(c.dependsOn)}, which it depends on.</p>)}
        {sc.blocked.length > 0 && <p className="text-slate-300">Waiting on dependencies: {sc.blocked.map(b => `${title(b.id)} (on ${b.waitingOn.map(title).join(', ')})`).join('; ')}</p>}</> })()}
      <Timeline i={current} today={today} taskStatus={taskStatus} />

      <div className="grid lg:grid-cols-3 gap-4 mt-4">
        <div><div className="flex items-center gap-2"><h4 className="font-semibold">Benefits</h4><button className="border rounded px-2 py-0.5 text-xs disabled:opacity-40" disabled={current.benefits.length >= 20} onClick={() => setInitiative({ ...current, benefits: [...current.benefits, { id: uid(), description: 'New benefit', measureId: null, expected: 0, realised: null, due: '' }] })}>Add</button></div>
          {current.benefits.map(b => { const setB = (x: typeof b) => setInitiative({ ...current, benefits: current.benefits.map(y => y.id === x.id ? x : y) }); return <div key={b.id} className="border-t border-[#3b4c52] py-2 space-y-1">
            <Text label="Benefit" value={b.description} max={300} fallback="Untitled benefit" onChange={v => setB({ ...b, description: v })} />
            <div className="grid grid-cols-2 gap-2"><NumberField label="Expected" value={b.expected} schema={nonNeg} onCommit={v => setB({ ...b, expected: v })} />
              <label className="text-sm">Realised<input aria-label={'Realised: ' + b.description} className={input} inputMode="decimal" defaultValue={b.realised ?? ''} onBlur={x => { const t = x.target.value.trim(), n = Number(t); if (t === '') setB({ ...b, realised: null }); else if (Number.isFinite(n) && n >= 0) setB({ ...b, realised: n }); else x.target.value = b.realised === null ? '' : String(b.realised) }} /></label></div>
            <select aria-label={'Measure for ' + b.description} className={cellIn} value={b.measureId ?? ''} onChange={x => setB({ ...b, measureId: x.target.value || null })}><option value="">No linked measure</option>{e.measures.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
            <button className="underline text-xs" onClick={() => setInitiative({ ...current, benefits: current.benefits.filter(y => y.id !== b.id) })}>Remove</button></div> })}</div>
        <div><div className="flex items-center gap-2"><h4 className="font-semibold">Delivery risks</h4><button className="border rounded px-2 py-0.5 text-xs disabled:opacity-40" disabled={current.risks.length >= 20} onClick={() => setInitiative({ ...current, risks: [...current.risks, { id: uid(), description: 'New risk', likelihood: 3, impact: 3, owner: '', mitigation: '' }] })}>Add</button></div>
          {current.risks.map(r => { const setR = (x: typeof r) => setInitiative({ ...current, risks: current.risks.map(y => y.id === x.id ? x : y) }); return <div key={r.id} className="border-t border-[#3b4c52] py-2 space-y-1">
            <Text label="Delivery risk" value={r.description} max={300} fallback="Untitled risk" onChange={v => setR({ ...r, description: v })} />
            <div className="grid grid-cols-2 gap-2">{(['likelihood', 'impact'] as const).map(k => <label key={k} className="text-sm">{k === 'likelihood' ? 'Likelihood' : 'Impact'}<select className={input} value={r[k]} onChange={x => setR({ ...r, [k]: Number(x.target.value) })}>{[1, 2, 3, 4, 5].map(n => <option key={n}>{n}</option>)}</select></label>)}</div>
            <p className={'text-xs ' + (r.likelihood * r.impact >= 15 ? 'text-rose-300' : 'text-slate-400')}>Score {r.likelihood * r.impact} of 25 (ordinal)</p>
            <Text label={'Mitigation for ' + r.description} value={r.mitigation} max={500} onChange={v => setR({ ...r, mitigation: v })} />
            <button className="underline text-xs" onClick={() => setInitiative({ ...current, risks: current.risks.filter(y => y.id !== r.id) })}>Remove</button></div> })}</div>
        <div><div className="flex items-center gap-2"><h4 className="font-semibold">Recalibration triggers</h4><button className="border rounded px-2 py-0.5 text-xs disabled:opacity-40" disabled={!e.measures.length || current.triggers.length >= 10} onClick={() => setInitiative({ ...current, triggers: [...current.triggers, { id: uid(), measureId: e.measures[0].id, comparator: 'below', threshold: 0, action: '' }] })}>Add</button></div>
          {!e.measures.length && <p className="text-xs text-slate-400">Add a measure first.</p>}
          {current.triggers.map(t => { const setT = (x: typeof t) => setInitiative({ ...current, triggers: current.triggers.map(y => y.id === x.id ? x : y) }); return <div key={t.id} className="border-t border-[#3b4c52] py-2 space-y-1">
            <select aria-label="Trigger measure" className={cellIn} value={t.measureId} onChange={x => setT({ ...t, measureId: x.target.value })}>{e.measures.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
            <div className="grid grid-cols-2 gap-2"><select aria-label="Trigger direction" className={cellIn} value={t.comparator} onChange={x => setT({ ...t, comparator: x.target.value as 'below' | 'above' })}><option value="below">falls below</option><option value="above">rises above</option></select>
              <NumberField hideLabel label={'Threshold for ' + measureName(t.measureId)} value={t.threshold} schema={num} onCommit={v => setT({ ...t, threshold: v })} /></div>
            <Text label="Agreed response" value={t.action} max={300} onChange={v => setT({ ...t, action: v })} />
            <button className="underline text-xs" onClick={() => setInitiative({ ...current, triggers: current.triggers.filter(y => y.id !== t.id) })}>Remove</button></div> })}</div>
      </div>
      <div className="flex gap-3 mt-4"><button className="border rounded px-3 py-2" onClick={() => setSelected(null)}>Close</button>
        <button className="border rounded px-3 py-2 text-rose-300" onClick={() => { if (window.confirm('Delete initiative ' + current.ref + '? Workflow actions already sent are kept.')) { setE({ ...e, initiatives: e.initiatives.filter(i => i.id !== current.id) }); setSelected(null) } }}>Delete initiative</button></div>
    </div>}
    <p className="text-xs text-slate-400 mt-4">The register is part of this scenario's Strategy draft: save a version to keep it and approve it to use it in Lumina ONE. Workflow actions are separate records and stay in the workflow if the register changes.</p>
  </section>
}
