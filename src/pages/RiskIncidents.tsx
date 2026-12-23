import { useState } from 'react'
import { useDraft } from './useDraft'
import { emptyRegister, categories, type Register } from '../core/calc/risk'
import { emptyControls, type ControlRegister } from '../core/calc/controls'
import {
  incidentSchema, ruleSchema, emptyIncidentLog, closureGaps, escalation, feedbackForRisks, summariseIncidents, nextIncidentRef, kinds, stages, rcaMethods,
  type Incident, type IncidentLog,
} from '../core/calc/incidents'

const field = 'block w-full bg-[#10171b] border border-[#3b4c52] rounded p-2 mt-1'
const iso = () => new Date().toISOString().slice(0, 10)
const escTone: Record<string, string> = { Overdue: 'text-rose-300', Due: 'text-amber-300', 'Escalated late': 'text-amber-300', Escalated: 'text-emerald-300', 'Not required': 'text-slate-400' }

function blank(xs: Incident[], kind: Incident['kind']): Incident {
  return { id: crypto.randomUUID(), ref: nextIncidentRef(xs), kind, title: '', description: '', category: 'Operational', businessUnit: '', occurred: iso(), reported: iso(), reporter: '', owner: '', severity: 2, actualLoss: null, riskIds: [], controlIds: [], stage: 'Reported', escalatedTo: '', escalatedOn: '',
    rca: { method: 'Five whys', immediateCause: '', rootCauses: [], factors: '' }, actions: [], reassessments: [], lessons: '', closure: { by: '', date: '', evidence: '' }, history: [] }
}

export default function RiskIncidents() {
  const [log, setLog] = useDraft<IncidentLog>('risk.incidents', emptyIncidentLog())
  const [register] = useDraft<Register>('risk.register', emptyRegister())
  const [controls] = useDraft<ControlRegister>('risk.controls', emptyControls())
  const [editing, setEditing] = useState<Incident | null>(null)
  const [errors, setErrors] = useState<string[]>([])
  const [show, setShow] = useState('Open')
  const [rootCause, setRootCause] = useState('')
  const today = new Date(), sum = summariseIncidents(log, today), feedback = feedbackForRisks(log, today)
  const visible = log.incidents.filter(x => show === 'All' || (show === 'Open' ? x.stage !== 'Closed' : x.stage === show)).sort((a, b) => b.reported.localeCompare(a.reported))
  const riskName = (id: string) => { const r = register.risks.find(x => x.id === id); return r ? r.ref + ' ' + r.title : 'Removed risk' }
  const controlName = (id: string) => { const c = controls.controls.find(x => x.id === id); return c ? c.ref + ' ' + c.name : 'Removed control' }

  function save() {
    if (!editing) return
    const prev = log.incidents.find(x => x.id === editing.id)
    const event = !prev ? editing.kind + ' reported' : prev.stage !== editing.stage ? 'Stage ' + prev.stage + ' → ' + editing.stage : 'Updated'
    const next = { ...editing, title: editing.title.trim(), history: [...editing.history, { date: new Date().toISOString(), event }] }
    const p = incidentSchema.safeParse(next)
    if (!p.success) { setErrors(p.error.issues.map(i => i.message)); return }
    setLog(l => ({ ...l, incidents: prev ? l.incidents.map(x => x.id === next.id ? p.data : x) : [...l.incidents, p.data] }))
    setEditing(null); setErrors([])
  }
  const e = editing, esc = e ? escalation(e, log.rules, today) : null, gaps = e ? closureGaps(e) : []

  return <section className="px-4 py-6 md:px-8 text-[#eeeae2] text-sm">
    <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
      {[['Open', sum.open], ['Near misses (12 months)', sum.nearMisses], ['Escalations overdue', sum.escalationsOverdue], ['Actions overdue', sum.actionsOverdue], ['Closed (12 months)', sum.closed12m], ['Actual loss (12 months)', sum.actualLoss12m.toLocaleString('en-GB')]].map(([n, v]) =>
        <div key={n} className="border border-[#3b4c52] rounded-xl p-3"><p className="text-xs uppercase tracking-widest text-slate-400">{n}</p><p className="text-2xl tabular-nums">{v}</p></div>)}
    </div>
    <div className="flex flex-wrap gap-2 items-end mt-4">
      <button className="bg-[#c9ded7] text-[#10171b] rounded px-4 py-2" onClick={() => { setEditing(blank(log.incidents, 'Incident')); setErrors([]) }}>Report incident</button>
      <button className="border rounded px-4 py-2" onClick={() => { setEditing(blank(log.incidents, 'Near miss')); setErrors([]) }}>Report near miss</button>
      <label>Show<select className={field} value={show} onChange={ev => setShow(ev.target.value)}><option>Open</option><option>All</option>{stages.map(s => <option key={s}>{s}</option>)}</select></label>
    </div>
    <div className="overflow-x-auto mt-3"><table className="w-full">
      <thead><tr className="text-left border-b border-[#3b4c52]"><th className="p-2">Ref</th><th>Type</th><th>Title</th><th>Reported</th><th>Severity</th><th>Stage</th><th>Escalation</th><th>Actions open</th></tr></thead>
      <tbody>{visible.map(x => { const s = escalation(x, log.rules, today); return <tr key={x.id} className="border-b border-[#24343a]">
        <td className="p-2 font-mono"><button className="underline" onClick={() => { setEditing(x); setErrors([]) }}>{x.ref}</button></td><td>{x.kind}</td><td>{x.title}</td><td>{x.reported}</td><td>{x.severity}</td><td>{x.stage}</td>
        <td className={escTone[s.state]}>{s.state}{s.rule && s.state !== 'Escalated' ? ' · ' + s.rule.to : ''}</td><td>{x.actions.filter(a => !a.done).length}</td></tr> })}</tbody></table>
      {!visible.length && <p className="text-slate-400 mt-3">No incidents to show.</p>}
    </div>

    {e && esc && <div className="mt-6 border border-[#c9ded7] rounded-xl p-5" role="dialog" aria-label={e.ref}>
      <h2 className="text-lg">{e.ref} · {e.kind}</h2>
      <div className="grid md:grid-cols-4 gap-3 mt-2">
        <label className="md:col-span-2">Title<input className={field} value={e.title} onChange={ev => setEditing({ ...e, title: ev.target.value })} /></label>
        <label>Type<select className={field} value={e.kind} onChange={ev => setEditing({ ...e, kind: ev.target.value as Incident['kind'], actualLoss: ev.target.value === 'Near miss' ? null : e.actualLoss })}>{kinds.map(k => <option key={k}>{k}</option>)}</select></label>
        <label>Category<select className={field} value={e.category} onChange={ev => setEditing({ ...e, category: ev.target.value as Incident['category'] })}>{categories.map(c => <option key={c}>{c}</option>)}</select></label>
        <label className="md:col-span-4">What happened<textarea className={field} rows={3} value={e.description} onChange={ev => setEditing({ ...e, description: ev.target.value })} /></label>
        <label>Occurred on<input type="date" className={field} value={e.occurred} onChange={ev => setEditing({ ...e, occurred: ev.target.value })} /></label>
        <label>Reported on<input type="date" className={field} value={e.reported} onChange={ev => setEditing({ ...e, reported: ev.target.value })} /></label>
        <label>Reported by<input className={field} value={e.reporter} onChange={ev => setEditing({ ...e, reporter: ev.target.value })} /></label>
        <label>Incident owner<input className={field} value={e.owner} onChange={ev => setEditing({ ...e, owner: ev.target.value })} /></label>
        <label>Business unit<input className={field} value={e.businessUnit} onChange={ev => setEditing({ ...e, businessUnit: ev.target.value })} /></label>
        <label>Potential severity (1 to 5)<input type="number" min={1} max={5} className={field} value={e.severity} onChange={ev => setEditing({ ...e, severity: Math.min(5, Math.max(1, Math.round(Number(ev.target.value) || 1))) })} /></label>
        {e.kind === 'Incident' && <label>Actual loss<input type="number" min={0} className={field} value={e.actualLoss ?? ''} onChange={ev => setEditing({ ...e, actualLoss: ev.target.value === '' ? null : Math.max(0, Number(ev.target.value)) })} /></label>}
        <label>Stage<select className={field} value={e.stage} onChange={ev => setEditing({ ...e, stage: ev.target.value as Incident['stage'] })}>{stages.map(s => <option key={s} disabled={s === 'Closed' && gaps.length > 0}>{s}</option>)}</select></label>
      </div>

      <h3 className="mt-4">Escalation</h3>
      <p className={escTone[esc.state]}>{esc.rule ? `Severity ${e.severity} goes to ${esc.rule.to} within ${esc.rule.withinHours} hours of reporting (by ${esc.dueBy} UTC): ${esc.state.toLowerCase()}.` : 'No escalation rule applies at this severity.'}</p>
      <div className="grid md:grid-cols-3 gap-3"><label>Escalated to<input className={field} value={e.escalatedTo} placeholder={esc.rule?.to} onChange={ev => setEditing({ ...e, escalatedTo: ev.target.value })} /></label>
        <label>Escalated on<input type="date" className={field} value={e.escalatedOn} onChange={ev => setEditing({ ...e, escalatedOn: ev.target.value })} /></label></div>

      <fieldset className="mt-4"><legend>Linked risks and controls</legend>
        <div className="flex flex-wrap gap-3 mt-1 max-h-28 overflow-auto">{register.risks.map(r => <label key={r.id} className="flex items-center gap-1"><input type="checkbox" checked={e.riskIds.includes(r.id)} onChange={ev => setEditing({ ...e, riskIds: ev.target.checked ? [...e.riskIds, r.id] : e.riskIds.filter(x => x !== r.id) })} />{r.ref} {r.title}</label>)}{!register.risks.length && <span className="text-slate-400">The risk register is empty.</span>}</div>
        <div className="flex flex-wrap gap-3 mt-2 max-h-28 overflow-auto">{controls.controls.map(c => <label key={c.id} className="flex items-center gap-1"><input type="checkbox" checked={e.controlIds.includes(c.id)} onChange={ev => setEditing({ ...e, controlIds: ev.target.checked ? [...e.controlIds, c.id] : e.controlIds.filter(x => x !== c.id), reassessments: ev.target.checked ? e.reassessments : e.reassessments.filter(r => r.controlId !== c.id) })} />{c.ref} {c.name}</label>)}{!controls.controls.length && <span className="text-slate-400">The control register is empty.</span>}</div>
      </fieldset>

      <h3 className="mt-4">Root cause assessment</h3>
      <div className="grid md:grid-cols-3 gap-3">
        <label>Method<select className={field} value={e.rca.method} onChange={ev => setEditing({ ...e, rca: { ...e.rca, method: ev.target.value as Incident['rca']['method'] } })}>{rcaMethods.map(m => <option key={m}>{m}</option>)}</select></label>
        <label className="md:col-span-2">Immediate cause<input className={field} value={e.rca.immediateCause} onChange={ev => setEditing({ ...e, rca: { ...e.rca, immediateCause: ev.target.value } })} /></label>
        <label className="md:col-span-3">Contributing factors<input className={field} value={e.rca.factors} onChange={ev => setEditing({ ...e, rca: { ...e.rca, factors: ev.target.value } })} /></label>
      </div>
      <ul className="list-disc pl-5 mt-2">{e.rca.rootCauses.map((c, k) => <li key={k}>{c} <button className="underline text-xs" onClick={() => setEditing({ ...e, rca: { ...e.rca, rootCauses: e.rca.rootCauses.filter((_, j) => j !== k) } })}>Remove</button></li>)}</ul>
      <div className="flex gap-2 mt-1"><input aria-label="Root cause" placeholder="Root cause" className={field + ' mt-0'} value={rootCause} onChange={ev => setRootCause(ev.target.value)} /><button className="border rounded px-3" onClick={() => { if (rootCause.trim()) { setEditing({ ...e, rca: { ...e.rca, rootCauses: [...e.rca.rootCauses, rootCause.trim()] } }); setRootCause('') } }}>Add root cause</button></div>

      <h3 className="mt-4">Corrective actions</h3>
      {e.actions.map((a, k) => { const up = (p: Partial<typeof a>) => setEditing({ ...e, actions: e.actions.map((x, j) => j === k ? { ...x, ...p } : x) }); return <div key={a.id} className="grid md:grid-cols-[2fr_1fr_1fr_2fr_auto_auto] gap-2 items-end mt-1">
        <label>Action<input className={field} value={a.action} onChange={ev => up({ action: ev.target.value })} /></label>
        <label>Action owner<input className={field} value={a.owner} onChange={ev => up({ owner: ev.target.value })} /></label>
        <label>Due date<input type="date" className={field} value={a.due} onChange={ev => up({ due: ev.target.value })} /></label>
        <label>Completion evidence<input className={field} value={a.evidence} onChange={ev => up({ evidence: ev.target.value })} /></label>
        <label className="flex items-center gap-1 pb-2"><input type="checkbox" checked={a.done} onChange={ev => up({ done: ev.target.checked, closedOn: ev.target.checked ? iso() : '' })} /> Done</label>
        <button className="underline text-xs pb-2" onClick={() => setEditing({ ...e, actions: e.actions.filter((_, j) => j !== k) })}>Remove</button></div> })}
      <button className="border rounded px-3 py-1 mt-2" onClick={() => setEditing({ ...e, actions: [...e.actions, { id: crypto.randomUUID(), action: 'New action', owner: '', due: '', done: false, closedOn: '', evidence: '' }], stage: e.stage === 'Reported' || e.stage === 'Under investigation' ? 'Actions in progress' : e.stage })}>Add corrective action</button>

      {e.controlIds.length > 0 && <><h3 className="mt-4">Control reassessment</h3>
        {e.controlIds.map(cid => { const r = e.reassessments.find(x => x.controlId === cid); const set = (p: Partial<NonNullable<typeof r>>) => setEditing({ ...e, reassessments: [...e.reassessments.filter(x => x.controlId !== cid), { controlId: cid, date: iso(), outcome: 'Still effective', note: '', ...r, ...p }] })
          return <div key={cid} className="grid md:grid-cols-[2fr_1fr_1fr_2fr] gap-2 items-end mt-1"><span className="pb-2">{controlName(cid)}</span>
            <label>Outcome<select className={field} value={r?.outcome ?? ''} onChange={ev => set({ outcome: ev.target.value as 'Failed' })}><option value="" disabled>Not reassessed</option><option>Still effective</option><option>Needs improvement</option><option>Failed</option></select></label>
            <label>Reassessed on<input type="date" className={field} value={r?.date ?? ''} onChange={ev => ev.target.value && set({ date: ev.target.value })} /></label>
            <label>Reassessment note<input className={field} value={r?.note ?? ''} onChange={ev => set({ note: ev.target.value })} /></label></div> })}
        <p className="text-xs text-slate-400 mt-1">Record the outcome here and update the control's test record in Control assurance.</p></>}

      <h3 className="mt-4">Lessons and closure</h3>
      <label>Lessons learned<textarea className={field} rows={2} value={e.lessons} onChange={ev => setEditing({ ...e, lessons: ev.target.value })} /></label>
      <div className="grid md:grid-cols-3 gap-3 mt-2">
        <label>Closed by<input className={field} value={e.closure.by} onChange={ev => setEditing({ ...e, closure: { ...e.closure, by: ev.target.value } })} /></label>
        <label>Closure date<input type="date" className={field} value={e.closure.date} onChange={ev => setEditing({ ...e, closure: { ...e.closure, date: ev.target.value } })} /></label>
        <label>Closure evidence<input className={field} value={e.closure.evidence} onChange={ev => setEditing({ ...e, closure: { ...e.closure, evidence: ev.target.value } })} /></label>
      </div>
      {gaps.length > 0 && <div className="mt-2 text-amber-300"><p>Before closing:</p><ul className="list-disc pl-5">{gaps.map(g => <li key={g}>{g}</li>)}</ul></div>}
      {errors.length > 0 && <ul role="alert" className="text-rose-300 mt-2 list-disc pl-5">{errors.map(x => <li key={x}>{x}</li>)}</ul>}
      <div className="flex gap-2 mt-4"><button className="bg-[#c9ded7] text-[#10171b] rounded px-4 py-2" onClick={save}>Save</button><button className="border rounded px-4 py-2" onClick={() => { setEditing(null); setErrors([]) }}>Cancel</button></div>
      {e.history.length > 0 && <details className="mt-3"><summary className="cursor-pointer">History · {e.history.length}</summary><ol>{[...e.history].reverse().map((h, k) => <li key={k}>{new Date(h.date).toLocaleString('en-GB')} · {h.event}</li>)}</ol></details>}
    </div>}

    <h2 className="text-lg mt-8">For risk reviews</h2>
    <p className="text-xs text-slate-400">Incidents and near misses in the last 12 months by linked risk, with lessons from closed records. The same summary appears on each risk in the register.</p>
    {feedback.size ? <ul className="mt-2">{[...feedback.values()].map(f => <li key={f.riskId} className="border-b border-[#24343a] py-2"><strong>{riskName(f.riskId)}</strong>: {f.incidents} {f.incidents === 1 ? 'incident' : 'incidents'}, {f.nearMisses} {f.nearMisses === 1 ? 'near miss' : 'near misses'}, {f.open} open, actual loss {f.actualLoss.toLocaleString('en-GB')}, latest {f.latest}{f.controlsFailed ? `, ${f.controlsFailed} control ${f.controlsFailed === 1 ? 'failure' : 'failures'} found` : ''}.
      {f.lessons.map(l => <div key={l.ref} className="text-slate-300 text-xs mt-1">{l.ref}: {l.text}</div>)}</li>)}</ul> : <p className="text-slate-400 mt-2">No incidents are linked to register risks yet.</p>}

    <details className="mt-6 border border-[#3b4c52] rounded p-3"><summary className="cursor-pointer">Escalation rules</summary>
      <p className="text-xs text-slate-400 mt-1">Starting rules. Replace them with your own policy. The highest rule an incident's potential severity meets applies.</p>
      {log.rules.map((r, k) => <div key={k} className="grid grid-cols-[1fr_2fr_1fr_auto] gap-2 items-end mt-1">
        <label>From severity<input type="number" min={1} max={5} className={field} value={r.minSeverity} onChange={ev => { const v = { ...r, minSeverity: Math.round(Number(ev.target.value)) }; if (ruleSchema.safeParse(v).success) setLog(l => ({ ...l, rules: l.rules.map((x, j) => j === k ? v : x) })) }} /></label>
        <label>Escalate to<input className={field} value={r.to} onChange={ev => { const v = { ...r, to: ev.target.value }; if (ruleSchema.safeParse(v).success) setLog(l => ({ ...l, rules: l.rules.map((x, j) => j === k ? v : x) })) }} /></label>
        <label>Within hours<input type="number" min={1} className={field} value={r.withinHours} onChange={ev => { const v = { ...r, withinHours: Math.round(Number(ev.target.value)) }; if (ruleSchema.safeParse(v).success) setLog(l => ({ ...l, rules: l.rules.map((x, j) => j === k ? v : x) })) }} /></label>
        <button className="underline text-xs pb-2" onClick={() => setLog(l => ({ ...l, rules: l.rules.filter((_, j) => j !== k) }))}>Remove</button></div>)}
      <button className="border rounded px-3 py-1 mt-2" disabled={log.rules.length >= 10} onClick={() => setLog(l => ({ ...l, rules: [...l.rules, { minSeverity: 5, to: 'Board', withinHours: 24 }] }))}>Add rule</button>
    </details>
  </section>
}
