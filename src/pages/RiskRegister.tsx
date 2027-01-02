import { useMemo, useRef, useState } from 'react'
import { useDraft } from './useDraft'
import { emptyIncidentLog, feedbackForRisks, type IncidentLog } from '../core/calc/incidents'
import {
  categories, velocities, proximities, treatments, statuses, controlTypes, effectiveness,
  emptyRegister, score, band, limitFor, aboveAppetite, assurance, reviewOverdue, summarise, nextRef, heat,
  assessmentWarnings, toCsv, importCsv, csvTemplate, riskSchema,
  type Register, type Risk, type Control, type Position,
} from '../core/calc/risk'

type Which = 'inherent' | 'residual' | 'target'
const today = () => new Date()
const stamp = () => new Date().toISOString()
const field = 'block w-full bg-[#000000] border border-[#3b4c52] rounded p-2 mt-1'
const bandColour: Record<string, string> = { Low: '#1f5f4a', Moderate: '#7a6a1f', High: '#8a4a1f', Severe: '#7f1d1d' }

function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type })); const a = document.createElement('a')
  a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function blank(risks: Risk[]): Risk {
  const p = { l: 3, i: 3 }
  return { id: crypto.randomUUID(), ref: nextRef(risks), title: '', category: 'Operational', businessUnit: '', objective: '', cause: '', event: '', consequence: '', owner: '',
    inherent: p, residual: p, target: p, velocity: 'Moderate', proximity: '3 to 12 months', treatment: 'Reduce', status: 'Open', reviewDate: '', controls: [], history: [] }
}

function PositionInput({ label, value, onChange }: { label: string; value: Position; onChange: (p: Position) => void }) {
  return <fieldset className="border border-[#3b4c52] rounded p-3"><legend className="px-1 text-sm">{label} · score {score(value)} ({band(score(value))})</legend>
    <div className="grid grid-cols-2 gap-3">
      {(['l', 'i'] as const).map(k => <label key={k} className="text-sm">{k === 'l' ? 'Likelihood' : 'Impact'}
        <select className={field} value={value[k]} onChange={e => onChange({ ...value, [k]: Number(e.target.value) })}>{[1, 2, 3, 4, 5].map(n => <option key={n}>{n}</option>)}</select></label>)}
    </div></fieldset>
}

function Heat({ register, which, cell, onCell }: { register: Register; which: Which; cell: string; onCell: (c: string) => void }) {
  const grid = heat(register.risks, which)
  return <div>
    <div className="grid grid-cols-[1.5rem_repeat(5,1fr)] gap-1" role="group" aria-label={'Filter live risks by ' + which + ' likelihood and impact'}>
      {[5, 4, 3, 2, 1].map(l => <div key={l} className="contents">
        <span aria-hidden="true" className="text-xs self-center text-center text-slate-400">{l}</span>
        {[1, 2, 3, 4, 5].map(i => {
          const n = grid[l - 1][i - 1], key = l + '-' + i, s = l * i
          return <button key={key} type="button" aria-pressed={cell === key} aria-label={`Likelihood ${l}, impact ${i}, score ${s}: ${n} risks`}
            onClick={() => onCell(cell === key ? '' : key)}
            className={'aspect-square rounded text-sm tabular-nums ' + (cell === key ? 'ring-2 ring-white' : '')}
            style={{ background: bandColour[band(s)], opacity: n ? 1 : 0.45 }}>{n || ''}</button>
        })}
      </div>)}
      <span />{[1, 2, 3, 4, 5].map(i => <span key={i} aria-hidden="true" className="text-xs text-center text-slate-400">{i}</span>)}
    </div>
    <p className="text-xs text-slate-400 mt-2">Likelihood upwards, impact to the right. Cell colour is the ordinal band of the cell score; numbers count live risks.</p>
  </div>
}

function ControlEditor({ risk, onChange }: { risk: Risk; onChange: (controls: Control[], event: string) => void }) {
  const [draft, setDraft] = useState<Control>({ id: '', description: '', type: 'Preventive', owner: '', design: 'Not assessed', operating: 'Not assessed', lastTested: '' })
  const now = today()
  const set = (id: string, patch: Partial<Control>) => onChange(risk.controls.map(c => c.id === id ? { ...c, ...patch } : c), 'Control updated')
  return <section className="mt-5">
    <h3 className="text-lg">Controls · {risk.controls.filter(c => assurance(c, now).state === 'Assured').length} of {risk.controls.length} assured</h3>
    <p className="text-xs text-slate-400">A control counts as assured only when design and operation are both rated effective, it has an owner and it was tested in the last 12 months.</p>
    <div className="overflow-x-auto"><table className="w-full min-w-[56rem] text-sm mt-2">
      <thead><tr className="text-left text-slate-300 whitespace-nowrap"><th className="p-1">Control</th><th>Type</th><th>Owner</th><th>Design</th><th>Operation</th><th>Last tested</th><th>Assurance</th><th /></tr></thead>
      <tbody>{risk.controls.map(c => { const a = assurance(c, now); return <tr key={c.id} className="border-t border-[#3b4c52] align-top">
        <td className="p-1">{c.description}</td>
        <td><select aria-label="Control type" className="bg-[#000000] border rounded p-1" value={c.type} onChange={e => set(c.id, { type: e.target.value as Control['type'] })}>{controlTypes.map(t => <option key={t}>{t}</option>)}</select></td>
        <td><input aria-label="Control owner" className="bg-[#000000] border rounded p-1 w-32" value={c.owner} onChange={e => set(c.id, { owner: e.target.value })} /></td>
        {(['design', 'operating'] as const).map(k => <td key={k}><select aria-label={k === 'design' ? 'Design effectiveness' : 'Operating effectiveness'} className="bg-[#000000] border rounded p-1" value={c[k]} onChange={e => set(c.id, { [k]: e.target.value })}>{effectiveness.map(t => <option key={t}>{t}</option>)}</select></td>)}
        <td><input aria-label="Last tested" type="date" className="bg-[#000000] border rounded p-1" value={c.lastTested} onChange={e => set(c.id, { lastTested: e.target.value })} /></td>
        <td className={a.state === 'Assured' ? 'text-emerald-300' : 'text-amber-300'}>{a.state}{a.reasons.length > 0 && <span className="block text-xs text-slate-400">{a.reasons.join('; ')}</span>}</td>
        <td><button className="underline text-xs" onClick={() => { if (window.confirm('Remove this control?')) onChange(risk.controls.filter(x => x.id !== c.id), 'Control removed: ' + c.description) }}>Remove</button></td>
      </tr> })}</tbody></table></div>
    {!risk.controls.length && <p className="text-sm text-slate-400 mt-2">No controls recorded.</p>}
    <div className="grid md:grid-cols-[2fr_1fr_1fr_auto] gap-2 mt-3 items-end">
      <label className="text-sm">New control<input className={field} value={draft.description} onChange={e => setDraft({ ...draft, description: e.target.value })} /></label>
      <label className="text-sm">Type<select className={field} value={draft.type} onChange={e => setDraft({ ...draft, type: e.target.value as Control['type'] })}>{controlTypes.map(t => <option key={t}>{t}</option>)}</select></label>
      <label className="text-sm">Owner<input className={field} value={draft.owner} onChange={e => setDraft({ ...draft, owner: e.target.value })} /></label>
      <button disabled={!draft.description.trim()} className="bg-[#c9ded7] text-[#10171b] rounded px-4 py-2 disabled:opacity-40"
        onClick={() => { onChange([...risk.controls, { ...draft, id: crypto.randomUUID(), description: draft.description.trim() }], 'Control added: ' + draft.description.trim()); setDraft({ ...draft, description: '', owner: '' }) }}>Add control</button>
    </div>
  </section>
}

export default function RiskRegister() {
  const [register, setRegister] = useDraft<Register>('risk.register', emptyRegister())
  const [incidentLog] = useDraft<IncidentLog>('risk.incidents', emptyIncidentLog())
  const [which, setWhich] = useState<Which>('residual')
  const [cell, setCell] = useState('')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [status, setStatus] = useState('Live')
  const [breachOnly, setBreachOnly] = useState(false)
  const [editing, setEditing] = useState<Risk | null>(null)
  const [errors, setErrors] = useState<string[]>([])
  const [selectedId, setSelectedId] = useState('')
  const [notice, setNotice] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const now = today()
  const summary = summarise(register, now)
  const selected = register.risks.find(r => r.id === selectedId) ?? null

  const visible = useMemo(() => register.risks.filter(r => {
    if (status === 'Live' ? r.status === 'Closed' : status && r.status !== status) return false
    if (category && r.category !== category) return false
    if (breachOnly && !aboveAppetite(register, r)) return false
    if (cell && `${r[which].l}-${r[which].i}` !== cell) return false
    const q = query.trim().toLowerCase()
    return !q || [r.ref, r.title, r.owner, r.businessUnit, r.cause, r.event, r.consequence].some(x => x.toLowerCase().includes(q))
  }).sort((a, b) => score(b[which]) - score(a[which]) || a.ref.localeCompare(b.ref)), [register, status, category, breachOnly, cell, which, query])

  function upsert(risk: Risk, event: string) {
    const entry = { date: stamp(), event, at: { inherent: risk.inherent, residual: risk.residual, target: risk.target } }
    setRegister(r => ({ ...r, risks: r.risks.some(x => x.id === risk.id) ? r.risks.map(x => x.id === risk.id ? { ...risk, history: [...risk.history, entry] } : x) : [...r.risks, { ...risk, history: [entry] }] }))
  }

  function save() {
    if (!editing) return
    const trimmed = { ...editing, title: editing.title.trim(), owner: editing.owner.trim() }
    const parsed = riskSchema.safeParse(trimmed)
    const duplicate = register.risks.some(r => r.ref === trimmed.ref && r.id !== trimmed.id)
    if (!parsed.success || duplicate) { setErrors([...(parsed.success ? [] : parsed.error.issues.map(i => (i.path.join('.') || 'value') + ': ' + i.message)), ...(duplicate ? ['Reference ' + trimmed.ref + ' is already used.'] : [])]); return }
    const existing = register.risks.find(r => r.id === trimmed.id)
    const moved = existing && score(existing.residual) !== score(trimmed.residual) ? ` (residual ${score(existing.residual)} → ${score(trimmed.residual)})` : ''
    upsert(parsed.data, existing ? 'Risk updated' + moved : 'Risk created')
    setSelectedId(trimmed.id); setEditing(null); setErrors([])
  }

  function onImport(text: string) {
    const result = importCsv(text, register.risks, stamp(), () => crypto.randomUUID())
    if (result.errors.length) { setErrors(result.errors); setNotice('Nothing was imported. Correct the rows below and try again.'); return }
    setRegister(r => ({ ...r, risks: [...r.risks, ...result.risks] })); setErrors([]); setNotice(result.risks.length === 1 ? '1 risk imported.' : result.risks.length + ' risks imported.')
  }

  return <section className="lr-register px-4 py-6 md:px-8 text-[#eeeae2] text-sm">
    <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
      {[['Live risks', summary.open], ['Above appetite', summary.aboveAppetite], ['Reviews overdue', summary.overdueReviews], ['Controls assured', summary.assuredControls + ' / ' + summary.controls], ['Highest residual', summary.highestResidual ? summary.highestResidual.ref + ' · ' + summary.highestResidual.score : '—']].map(([n, v]) =>
        <div key={n} className="border border-[#3b4c52] rounded-xl p-4"><p className="text-xs uppercase tracking-widest text-slate-400">{n}</p><p className="text-2xl mt-1 tabular-nums">{v}</p></div>)}
    </div>

    <div className="grid lg:grid-cols-[minmax(0,320px)_1fr] gap-6 mt-6">
      <div>
        <div className="flex gap-1 mb-3" role="group" aria-label="Exposure shown">{(['inherent', 'residual', 'target'] as const).map(w =>
          <button key={w} aria-pressed={which === w} onClick={() => { setWhich(w); setCell('') }} className={'px-3 py-1 rounded border text-sm capitalize ' + (which === w ? 'bg-[#c9ded7] text-[#10171b]' : 'border-[#3b4c52]')}>{w}</button>)}</div>
        <Heat register={register} which={which} cell={cell} onCell={setCell} />
        <details className="mt-4 border border-[#3b4c52] rounded p-3"><summary className="cursor-pointer text-sm">Risk appetite · default limit {register.defaultLimit}</summary>
          <p className="text-xs text-slate-400 mt-2">A live risk is above appetite when its residual score exceeds the limit for its category.</p>
          <label className="text-sm block mt-2">Default limit<input type="number" min={1} max={25} className={field} value={register.defaultLimit} onChange={e => { const v = Math.round(Number(e.target.value)); if (v >= 1 && v <= 25) setRegister(r => ({ ...r, defaultLimit: v })) }} /></label>
          {categories.map(c => <label key={c} className="text-sm flex items-center justify-between gap-2 mt-2">{c}
            <input type="number" min={1} max={25} placeholder={String(register.defaultLimit)} aria-label={c + ' appetite limit'} className="w-20 bg-[#000000] border border-[#3b4c52] rounded p-1"
              value={register.limits[c] ?? ''} onChange={e => { const raw = e.target.value; setRegister(r => { const limits = { ...r.limits }; const v = Math.round(Number(raw)); if (raw === '') delete limits[c]; else if (v >= 1 && v <= 25) limits[c] = v; return { ...r, limits } }) }} /></label>)}
        </details>
      </div>

      <div>
        <div className="flex flex-wrap gap-2 items-end">
          <label className="text-sm flex-1 min-w-[12rem]">Search<input className={field} value={query} onChange={e => setQuery(e.target.value)} placeholder="Reference, title, owner, cause…" /></label>
          <label className="text-sm">Filter by category<select className={field} value={category} onChange={e => setCategory(e.target.value)}><option value="">All</option>{categories.map(c => <option key={c}>{c}</option>)}</select></label>
          <label className="text-sm">Filter by status<select className={field} value={status} onChange={e => setStatus(e.target.value)}><option value="Live">Live</option><option value="">All</option>{statuses.map(s => <option key={s}>{s}</option>)}</select></label>
          <label className="text-sm flex items-center gap-2 pb-2"><input type="checkbox" checked={breachOnly} onChange={e => setBreachOnly(e.target.checked)} /> Above appetite</label>
        </div>
        <div className="flex flex-wrap gap-2 mt-3">
          <button className="bg-[#c9ded7] text-[#10171b] rounded px-4 py-2" onClick={() => { setEditing(blank(register.risks)); setErrors([]) }}>New risk</button>
          <button className="border rounded px-4 py-2" disabled={!register.risks.length} onClick={() => download('lumina-risk-register.csv', toCsv(register.risks), 'text/csv;charset=utf-8')}>Export CSV</button>
          <button className="border rounded px-4 py-2" onClick={() => file.current?.click()}>Import CSV</button>
          <button className="border rounded px-4 py-2" onClick={() => download('lumina-risk-register-template.csv', csvTemplate(), 'text/csv;charset=utf-8')}>Download template</button>
          <input ref={file} type="file" accept=".csv,text/csv" className="hidden" aria-label="Risk register CSV file" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; if (f.size > 1_000_000) { setErrors(['The file is larger than 1 MB.']); return } void f.text().then(onImport) }} />
        </div>
        {notice && <p role="status" className="text-sm mt-3">{notice}</p>}
        {errors.length > 0 && !editing && <ul role="alert" className="text-sm text-rose-300 mt-2 list-disc pl-5">{errors.slice(0, 20).map(e => <li key={e}>{e}</li>)}{errors.length > 20 && <li>{errors.length - 20} more</li>}</ul>}

        <div className="overflow-x-auto mt-4"><table className="w-full text-sm">
          <caption className="text-left text-xs text-slate-400 pb-2">{visible.length} of {register.risks.length} risks · sorted by {which} score</caption>
          <thead><tr className="text-left text-slate-300 border-b border-[#3b4c52]"><th className="p-2">Ref</th><th>Risk</th><th>Category</th><th>Owner</th><th className="text-right">Inherent</th><th className="text-right">Residual</th><th className="text-right">Target</th><th className="pl-3">Appetite</th><th>Status</th></tr></thead>
          <tbody>{visible.map(r => { const over = aboveAppetite(register, r); return <tr key={r.id} className={'border-b border-[#24343a] cursor-pointer hover:bg-[#111111] ' + (selectedId === r.id ? 'bg-[#111111]' : '')} onClick={() => setSelectedId(r.id)}>
            <td className="p-2 font-mono"><button className="underline" onClick={() => setSelectedId(r.id)}>{r.ref}</button></td><td>{r.title}{reviewOverdue(r, now) && <span className="ml-2 text-xs text-amber-300">review overdue</span>}</td><td>{r.category}</td><td>{r.owner || <span className="text-amber-300">Unassigned</span>}</td>
            {(['inherent', 'residual', 'target'] as const).map(k => <td key={k} className="text-right tabular-nums">{score(r[k])}</td>)}
            <td className={'pl-3 ' + (over ? 'text-rose-300' : 'text-emerald-300')}>{r.status === 'Closed' ? '—' : over ? 'Above ' + limitFor(register, r.category) : 'Within ' + limitFor(register, r.category)}</td><td>{r.status}</td>
          </tr> })}</tbody></table>
          {!register.risks.length && <p className="text-slate-400 mt-4">The register is empty. Add a risk or import a CSV file using the template.</p>}
        </div>
      </div>
    </div>

    {editing && <div className="mt-6 border border-[#c9ded7] rounded-xl p-5" role="dialog" aria-label={'Edit ' + editing.ref}>
      <h2 className="text-xl">{register.risks.some(r => r.id === editing.id) ? 'Edit ' + editing.ref : 'New risk ' + editing.ref}</h2>
      <div className="grid md:grid-cols-3 gap-3 mt-3">
        <label className="text-sm md:col-span-2">Title<input className={field} value={editing.title} onChange={e => setEditing({ ...editing, title: e.target.value })} /></label>
        <label className="text-sm">Reference<input className={field} value={editing.ref} onChange={e => setEditing({ ...editing, ref: e.target.value })} /></label>
        {([['category', categories], ['velocity', velocities], ['proximity', proximities], ['treatment', treatments], ['status', statuses]] as const).map(([k, opts]) =>
          <label key={k} className="text-sm capitalize">{k}<select className={field} value={editing[k]} onChange={e => setEditing({ ...editing, [k]: e.target.value })}>{opts.map(o => <option key={o}>{o}</option>)}</select></label>)}
        {(['owner', 'businessUnit', 'objective'] as const).map(k => <label key={k} className="text-sm">{k === 'businessUnit' ? 'Business unit' : k === 'objective' ? 'Strategic objective' : 'Risk owner'}<input className={field} value={editing[k]} onChange={e => setEditing({ ...editing, [k]: e.target.value })} /></label>)}
        <label className="text-sm">Next review<input type="date" className={field} value={editing.reviewDate} onChange={e => setEditing({ ...editing, reviewDate: e.target.value })} /></label>
        {(['cause', 'event', 'consequence'] as const).map(k => <label key={k} className="text-sm capitalize">{k}<textarea rows={3} className={field} value={editing[k]} onChange={e => setEditing({ ...editing, [k]: e.target.value })} /></label>)}
      </div>
      <div className="grid md:grid-cols-3 gap-3 mt-3">
        {(['inherent', 'residual', 'target'] as const).map(k => <PositionInput key={k} label={k[0].toUpperCase() + k.slice(1)} value={editing[k]} onChange={p => setEditing({ ...editing, [k]: p })} />)}
      </div>
      {assessmentWarnings(editing).length > 0 && <ul className="text-sm text-amber-300 mt-3 list-disc pl-5">{assessmentWarnings(editing).map(w => <li key={w}>{w}</li>)}</ul>}
      {errors.length > 0 && <ul role="alert" className="text-sm text-rose-300 mt-3 list-disc pl-5">{errors.map(e => <li key={e}>{e}</li>)}</ul>}
      <div className="flex gap-2 mt-4"><button className="bg-[#c9ded7] text-[#10171b] rounded px-4 py-2" onClick={save}>Save risk</button><button className="border rounded px-4 py-2" onClick={() => { setEditing(null); setErrors([]) }}>Cancel</button></div>
    </div>}

    {selected && !editing && <article className="mt-6 border border-[#3b4c52] rounded-xl p-5" aria-label={'Risk ' + selected.ref}>
      <div className="flex flex-wrap justify-between gap-3"><div><p className="text-xs uppercase tracking-widest text-slate-400">{selected.ref} · {selected.category}{selected.businessUnit && ' · ' + selected.businessUnit}</p><h2 className="text-2xl mt-1">{selected.title}</h2></div>
        <div className="flex gap-2 items-start"><button className="border rounded px-3 py-1" onClick={() => { setEditing(selected); setErrors([]) }}>Edit</button>
          {selected.status !== 'Closed' && <button className="border rounded px-3 py-1" onClick={() => upsert({ ...selected, status: 'Closed' }, 'Risk closed')}>Close</button>}
          <button className="border border-rose-400 text-rose-300 rounded px-3 py-1" onClick={() => { if (window.confirm(`Delete ${selected.ref}? Its history is deleted with it. Closing keeps the record.`)) { setRegister(r => ({ ...r, risks: r.risks.filter(x => x.id !== selected.id) })); setSelectedId('') } }}>Delete</button></div></div>
      <div className="grid md:grid-cols-3 gap-4 mt-4 text-sm">
        {(['cause', 'event', 'consequence'] as const).map(k => <div key={k}><p className="text-xs uppercase tracking-widest text-slate-400">{k}</p><p className="mt-1 whitespace-pre-wrap">{selected[k] || 'Not recorded'}</p></div>)}
      </div>
      <svg viewBox="0 0 520 90" className="w-full max-w-xl mt-4" role="img" aria-label={`Exposure moves from inherent ${score(selected.inherent)} to residual ${score(selected.residual)} to target ${score(selected.target)}; appetite limit ${limitFor(register, selected.category)}`}>
        <line x1="20" x2="500" y1="50" y2="50" stroke="#3b4c52" strokeWidth="6" strokeLinecap="round" />
        {(() => { const x = (s: number) => 20 + (s - 1) / 24 * 480, lim = x(limitFor(register, selected.category)); return <>
          <line x1={lim} x2={lim} y1="28" y2="72" stroke="#fda4af" strokeDasharray="3 3" /><text x={lim} y="86" textAnchor="middle" fill="#fda4af" fontSize="10">appetite {limitFor(register, selected.category)}</text>
          {(['inherent', 'residual', 'target'] as const).map((k, j) => <g key={k}><circle cx={x(score(selected[k]))} cy="50" r="9" fill={['#94a3b8', '#f59e0b', '#6ee7b7'][j]} /><text x={x(score(selected[k]))} y={j === 1 ? 24 : 18 - j * 0} dy={j === 2 ? -0 : 0} textAnchor="middle" fill="#e2e8f0" fontSize="10">{k} {score(selected[k])}</text></g>)}
        </> })()}
      </svg>
      <p className="text-sm mt-2">Owner {selected.owner || 'unassigned'} · treatment {selected.treatment.toLowerCase()} · velocity {selected.velocity.toLowerCase()} · {selected.proximity.toLowerCase()} · next review {selected.reviewDate || 'not set'}</p>
      {assessmentWarnings(selected).length > 0 && <ul className="text-sm text-amber-300 mt-2 list-disc pl-5">{assessmentWarnings(selected).map(w => <li key={w}>{w}</li>)}</ul>}
      <ControlEditor risk={selected} onChange={(controls, event) => upsert({ ...selected, controls }, event)} />
      {(() => { const f = feedbackForRisks(incidentLog, now).get(selected.id); return f && <div className="mt-4 border border-[#3b4c52] rounded p-3 text-sm"><p className="text-xs uppercase tracking-widest text-slate-400">Incidents in the last 12 months</p>
        <p className="mt-1">{f.incidents} {f.incidents === 1 ? 'incident' : 'incidents'}, {f.nearMisses} {f.nearMisses === 1 ? 'near miss' : 'near misses'}, {f.open} open, actual loss {f.actualLoss.toLocaleString('en-GB')}, latest {f.latest}{f.controlsFailed ? `, ${f.controlsFailed} control ${f.controlsFailed === 1 ? 'failure' : 'failures'} found` : ''}. Consider these when reassessing likelihood and residual exposure.</p>
        {f.lessons.map(l => <p key={l.ref} className="text-xs text-slate-300 mt-1">{l.ref}: {l.text}</p>)}</div> })()}
      <details className="mt-4"><summary className="cursor-pointer text-sm">History · {selected.history.length} entries</summary>
        <ol className="text-sm mt-2">{[...selected.history].reverse().map((h, j) => <li key={j} className="border-b border-[#24343a] py-1"><span className="text-slate-400 tabular-nums">{new Date(h.date).toLocaleString('en-GB')}</span> · {h.event}</li>)}</ol></details>
    </article>}
    <p className="text-xs text-slate-400 mt-6">Scores are ordinal ratings on a 5 × 5 scale and are not loss estimates. The register is part of this scenario's Risk draft: save a version to keep it and approve it to use it in Lumina ONE.</p>
  </section>
}
