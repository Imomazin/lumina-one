import { useState } from 'react'
import { useDraft } from './useDraft'
import { emptyRegister, type Register } from '../core/calc/risk'
import {
  controlSchema, testSchema, emptyControls, assess, summariseControls, nextControlRef, testMethods, conclusions, designRatings, cycles,
  type ControlRegister, type LibraryControl, type ControlTest, type AssuranceStatus,
} from '../core/calc/controls'

const field = 'block w-full bg-[#10171b] border border-[#3b4c52] rounded p-2 mt-1'
const tone: Record<AssuranceStatus, string> = { Assured: 'text-emerald-300', 'Design gap': 'text-rose-300', 'Not tested': 'text-slate-300', 'Test overdue': 'text-amber-300', 'Operating gap': 'text-rose-300', 'Remediation overdue': 'text-rose-300', 'Review outstanding': 'text-amber-300' }
const iso = () => new Date().toISOString().slice(0, 10)
const int = (v: string) => Math.max(0, Math.round(Number(v) || 0))
const issues = (e: { issues: { path: PropertyKey[]; message: string }[] }) => e.issues.map(i => (i.path.join('.') || 'value') + ': ' + i.message)

function blank(controls: LibraryControl[]): LibraryControl {
  return { id: crypto.randomUUID(), ref: nextControlRef(controls), name: '', objective: '', owner: '', riskIds: [], design: 'Not assessed', cycle: 'Annual', reviewRequired: false, review: { by: '', date: '', agrees: false, note: '' }, tests: [], remediation: [] }
}
const blankTest = (): ControlTest => ({ id: crypto.randomUUID(), date: iso(), method: 'Inspection', population: 0, sample: 0, exceptions: 0, evidence: '', tester: '', independent: false, conclusion: 'Effective', rationale: '' })

export default function RiskControls() {
  const [reg, setReg] = useDraft<ControlRegister>('risk.controls', emptyControls())
  const [register] = useDraft<Register>('risk.register', emptyRegister())
  const [editing, setEditing] = useState<LibraryControl | null>(null)
  const [draftTest, setDraftTest] = useState<ControlTest | null>(null)
  const [errors, setErrors] = useState<string[]>([])
  const [filter, setFilter] = useState('')
  const today = new Date()
  const summary = summariseControls(reg, today)
  const rows = reg.controls.map(c => ({ c, a: assess(c, today) })).filter(x => !filter || x.a.status === filter)

  function save() {
    if (!editing) return
    const p = controlSchema.safeParse({ ...editing, name: editing.name.trim(), objective: editing.objective.trim() })
    const dup = reg.controls.some(c => c.ref === editing.ref && c.id !== editing.id)
    if (!p.success || dup) { setErrors([...(p.success ? [] : issues(p.error)), ...(dup ? ['Reference ' + editing.ref + ' is already used.'] : [])]); return }
    setReg(r => ({ controls: r.controls.some(c => c.id === editing.id) ? r.controls.map(c => c.id === editing.id ? p.data : c) : [...r.controls, p.data] }))
    setEditing(null); setDraftTest(null); setErrors([])
  }
  function addTest() {
    if (!editing || !draftTest) return
    const p = testSchema.safeParse(draftTest)
    if (!p.success) { setErrors(issues(p.error)); return }
    setEditing({ ...editing, tests: [...editing.tests, p.data] }); setDraftTest(null); setErrors([])
  }
  const a = editing ? assess(editing, today) : null

  return <section className="px-4 py-6 md:px-8 text-[#eeeae2] text-sm">
    <p className="text-slate-300 max-w-3xl">A control is assured only when its design is rated effective, its latest test concluded effective with evidence inside the test cycle, no remediation is overdue and any required independent review agrees. Recording a control does not count as assurance.</p>
    <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mt-4">
      {[['Controls', summary.total], ['Assured', summary.assured + ' / ' + summary.total], ['Tests due in 30 days', summary.testsDue30], ['Remediation overdue', summary.overdueRemediation], ['Effective with exceptions', summary.effectiveWithExceptions]].map(([n, v]) =>
        <div key={n} className="border border-[#3b4c52] rounded-xl p-3"><p className="text-xs uppercase tracking-widest text-slate-400">{n}</p><p className="text-2xl tabular-nums">{v}</p></div>)}
    </div>
    <div className="flex flex-wrap gap-2 items-end mt-4">
      <label>Filter by status<select className={field} value={filter} onChange={e => setFilter(e.target.value)}><option value="">All</option>{(Object.keys(summary.byStatus) as AssuranceStatus[]).map(s => <option key={s} value={s}>{s} ({summary.byStatus[s]})</option>)}</select></label>
      <button className="bg-[#c9ded7] text-[#10171b] rounded px-4 py-2" onClick={() => { setEditing(blank(reg.controls)); setErrors([]) }}>New control</button>
    </div>
    <div className="overflow-x-auto mt-3"><table className="w-full">
      <thead><tr className="text-left border-b border-[#3b4c52]"><th className="p-2">Ref</th><th>Control</th><th>Owner</th><th>Design</th><th>Latest test</th><th>Next test</th><th>Status</th></tr></thead>
      <tbody>{rows.map(({ c, a }) => <tr key={c.id} className="border-b border-[#24343a]">
        <td className="p-2 font-mono"><button className="underline" onClick={() => { setEditing(c); setErrors([]) }}>{c.ref}</button></td><td>{c.name}<div className="text-xs text-slate-400">{c.riskIds.map(id => register.risks.find(r => r.id === id)?.ref).filter(Boolean).join(', ')}</div></td><td>{c.owner || '—'}</td><td>{c.design}</td>
        <td>{a.latest ? `${a.latest.date} · ${a.latest.conclusion}${a.latest.sample ? ` · ${a.latest.exceptions}/${a.latest.sample}` : ''}` : '—'}</td><td>{a.nextTestDue ?? '—'}</td>
        <td className={tone[a.status]} title={a.reasons.join('; ')}>{a.status}</td></tr>)}</tbody></table>
      {!reg.controls.length && <p className="text-slate-400 mt-3">No controls recorded. Add a control with its objective, then record tests as they are performed.</p>}
    </div>

    {editing && a && <div className="mt-6 border border-[#c9ded7] rounded-xl p-5" role="dialog" aria-label={'Control ' + editing.ref}>
      <h2 className="text-lg">{editing.ref} · <span className={tone[a.status]}>{a.status}</span></h2>
      {a.reasons.length > 0 && <p className="text-xs text-slate-400">{a.reasons.join('; ')}</p>}
      <div className="grid md:grid-cols-3 gap-3 mt-3">
        <label className="md:col-span-2">Control<input className={field} value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} /></label>
        <label>Owner<input className={field} value={editing.owner} onChange={e => setEditing({ ...editing, owner: e.target.value })} /></label>
        <label className="md:col-span-3">Control objective<input className={field} value={editing.objective} onChange={e => setEditing({ ...editing, objective: e.target.value })} /></label>
        <label>Design effectiveness<select className={field} value={editing.design} onChange={e => setEditing({ ...editing, design: e.target.value as LibraryControl['design'] })}>{designRatings.map(d => <option key={d}>{d}</option>)}</select></label>
        <label>Test cycle<select className={field} value={editing.cycle} onChange={e => setEditing({ ...editing, cycle: e.target.value as LibraryControl['cycle'] })}>{Object.keys(cycles).map(c => <option key={c}>{c}</option>)}</select></label>
        <label className="flex items-center gap-2 mt-6"><input type="checkbox" checked={editing.reviewRequired} onChange={e => setEditing({ ...editing, reviewRequired: e.target.checked })} /> Independent review required</label>
      </div>
      <fieldset className="mt-3"><legend>Risks this control addresses</legend><div className="flex flex-wrap gap-3 mt-1 max-h-32 overflow-auto">{register.risks.map(r => <label key={r.id} className="flex items-center gap-1"><input type="checkbox" checked={editing.riskIds.includes(r.id)} onChange={e => setEditing({ ...editing, riskIds: e.target.checked ? [...editing.riskIds, r.id] : editing.riskIds.filter(x => x !== r.id) })} />{r.ref} {r.title}</label>)}{!register.risks.length && <span className="text-slate-400">The risk register is empty.</span>}</div></fieldset>

      <h3 className="mt-4">Operating tests</h3>
      <table className="w-full tabular-nums mt-1"><thead><tr className="text-left border-b border-[#3b4c52]"><th className="p-1">Date</th><th>Method</th><th>Population</th><th>Sample</th><th>Exceptions</th><th>Tester</th><th>Conclusion</th><th>Evidence</th><th></th></tr></thead>
        <tbody>{[...editing.tests].sort((x, y) => y.date.localeCompare(x.date)).map(t => <tr key={t.id} className="border-b border-[#24343a]"><td className="p-1">{t.date}</td><td>{t.method}</td><td>{t.population}</td><td>{t.sample}</td><td>{t.exceptions}</td><td>{t.tester}{t.independent ? ' (independent)' : ''}</td><td>{t.conclusion}{t.rationale && <div className="text-xs text-slate-400">{t.rationale}</div>}</td><td>{t.evidence || '—'}</td><td><button className="underline text-xs" onClick={() => setEditing({ ...editing, tests: editing.tests.filter(x => x.id !== t.id) })}>Remove</button></td></tr>)}</tbody></table>
      {!draftTest ? <button className="border rounded px-3 py-1 mt-2" onClick={() => setDraftTest(blankTest())}>Record a test</button> :
        <div className="grid md:grid-cols-4 gap-2 mt-2 border border-[#3b4c52] rounded p-3">
          <label>Test date<input type="date" className={field} value={draftTest.date} onChange={e => setDraftTest({ ...draftTest, date: e.target.value })} /></label>
          <label>Testing method<select className={field} value={draftTest.method} onChange={e => setDraftTest({ ...draftTest, method: e.target.value as ControlTest['method'] })}>{testMethods.map(m => <option key={m}>{m}</option>)}</select></label>
          <label>Test population<input type="number" min={0} className={field} value={draftTest.population} onChange={e => setDraftTest({ ...draftTest, population: int(e.target.value) })} /></label>
          <label>Sample size<input type="number" min={0} className={field} value={draftTest.sample} onChange={e => setDraftTest({ ...draftTest, sample: int(e.target.value) })} /></label>
          <label>Exceptions<input type="number" min={0} className={field} value={draftTest.exceptions} onChange={e => setDraftTest({ ...draftTest, exceptions: int(e.target.value) })} /></label>
          <label>Tester<input className={field} value={draftTest.tester} onChange={e => setDraftTest({ ...draftTest, tester: e.target.value })} /></label>
          <label className="flex items-center gap-2 mt-6"><input type="checkbox" checked={draftTest.independent} onChange={e => setDraftTest({ ...draftTest, independent: e.target.checked })} /> Independent of the control owner</label>
          <label>Conclusion<select className={field} value={draftTest.conclusion} onChange={e => setDraftTest({ ...draftTest, conclusion: e.target.value as ControlTest['conclusion'] })}>{conclusions.map(c => <option key={c}>{c}</option>)}</select></label>
          <label className="md:col-span-2">Test evidence<input className={field} placeholder="Working paper or document reference" value={draftTest.evidence} onChange={e => setDraftTest({ ...draftTest, evidence: e.target.value })} /></label>
          <label className="md:col-span-2">Rationale for the conclusion<input className={field} value={draftTest.rationale} onChange={e => setDraftTest({ ...draftTest, rationale: e.target.value })} /></label>
          <div className="flex gap-2 md:col-span-4"><button className="border rounded px-3 py-1" onClick={addTest}>Add test</button><button className="border rounded px-3 py-1" onClick={() => setDraftTest(null)}>Cancel test</button></div>
        </div>}

      <h3 className="mt-4">Remediation</h3>
      {editing.remediation.map((r, k) => <div key={r.id} className="grid md:grid-cols-[2fr_1fr_1fr_auto_auto] gap-2 mt-1 items-end">
        <label>Action<input className={field} value={r.action} onChange={e => setEditing({ ...editing, remediation: editing.remediation.map((x, j) => j === k ? { ...x, action: e.target.value } : x) })} /></label>
        <label>Action owner<input className={field} value={r.owner} onChange={e => setEditing({ ...editing, remediation: editing.remediation.map((x, j) => j === k ? { ...x, owner: e.target.value } : x) })} /></label>
        <label>Due date<input type="date" className={field} value={r.due} onChange={e => setEditing({ ...editing, remediation: editing.remediation.map((x, j) => j === k ? { ...x, due: e.target.value } : x) })} /></label>
        <label className="flex items-center gap-1 pb-2"><input type="checkbox" checked={r.done} onChange={e => setEditing({ ...editing, remediation: editing.remediation.map((x, j) => j === k ? { ...x, done: e.target.checked, closedOn: e.target.checked ? iso() : '' } : x) })} /> Done{r.closedOn && ' ' + r.closedOn}</label>
        <button className="underline text-xs pb-2" onClick={() => setEditing({ ...editing, remediation: editing.remediation.filter((_, j) => j !== k) })}>Remove</button></div>)}
      <button className="border rounded px-3 py-1 mt-2" onClick={() => setEditing({ ...editing, remediation: [...editing.remediation, { id: crypto.randomUUID(), action: 'New action', owner: '', due: '', done: false, closedOn: '' }] })}>Add remediation action</button>

      {editing.reviewRequired && <><h3 className="mt-4">Independent review</h3><div className="grid md:grid-cols-4 gap-2">
        <label>Reviewer<input className={field} value={editing.review.by} onChange={e => setEditing({ ...editing, review: { ...editing.review, by: e.target.value } })} /></label>
        <label>Review date<input type="date" className={field} value={editing.review.date} onChange={e => setEditing({ ...editing, review: { ...editing.review, date: e.target.value } })} /></label>
        <label className="flex items-center gap-2 mt-6"><input type="checkbox" checked={editing.review.agrees} onChange={e => setEditing({ ...editing, review: { ...editing.review, agrees: e.target.checked } })} /> Reviewer agrees with the conclusion</label>
        <label>Review note<input className={field} value={editing.review.note} onChange={e => setEditing({ ...editing, review: { ...editing.review, note: e.target.value } })} /></label></div></>}

      {errors.length > 0 && <ul role="alert" className="text-rose-300 mt-3 list-disc pl-5">{errors.map(e => <li key={e}>{e}</li>)}</ul>}
      <div className="flex gap-2 mt-4"><button className="bg-[#c9ded7] text-[#10171b] rounded px-4 py-2" onClick={save}>Save control</button><button className="border rounded px-4 py-2" onClick={() => { setEditing(null); setDraftTest(null); setErrors([]) }}>Cancel</button>
        {reg.controls.some(c => c.id === editing.id) && <button className="border rounded px-4 py-2 text-rose-300" onClick={() => { setReg(r => ({ controls: r.controls.filter(c => c.id !== editing.id) })); setEditing(null) }}>Delete control</button>}</div>
    </div>}
  </section>
}
