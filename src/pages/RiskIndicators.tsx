import { useState } from 'react'
import { useDraft } from './useDraft'
import { emptyRegister, type Register } from '../core/calc/risk'
import { indicatorSchema, emptyIndicators, classify, status, summariseIndicators, levels, type Indicator, type Indicators, type Level } from '../core/calc/indicators'

const field = 'block w-full bg-[#10171b] border border-[#3b4c52] rounded p-2 mt-1'
const colour: Record<Level, string> = { 'Within appetite': '#34d399', 'Early warning': '#fbbf24', 'Above appetite': '#fb923c', 'Above tolerance': '#f43f5e', 'Capacity breached': '#e879f9' }
const shape: Record<Level, string> = { 'Within appetite': '●', 'Early warning': '▲', 'Above appetite': '■', 'Above tolerance': '◆', 'Capacity breached': '✖' }
const opt = (v: string) => (v.trim() === '' ? null : Number(v))

function Series({ k }: { k: Indicator }) {
  const rs = [...k.readings].sort((a, b) => a.date.localeCompare(b.date))
  if (rs.length < 1) return <p className="text-slate-400">No readings yet.</p>
  const W = 640, H = 240, L = 48, B = 30
  const ts = rs.map(r => Date.parse(r.date)), t0 = ts[0], t1 = Math.max(ts[ts.length - 1], t0 + 86400000)
  const lines = ([['Early warning', k.warning], ['Appetite', k.appetite], ['Tolerance', k.tolerance], ['Capacity', k.capacity]] as const).filter(([, v]) => v !== null) as [string, number][]
  const vals = [...rs.map(r => r.value), ...lines.map(([, v]) => v)], lo = Math.min(...vals), hi = Math.max(...vals), pad = (hi - lo || 1) * 0.1
  const x = (t: number) => L + (W - L - 90) * (t - t0) / (t1 - t0), y = (v: number) => 10 + (H - B - 10) * (1 - (v - (lo - pad)) / (hi - lo + 2 * pad))
  return <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-3xl" role="img" aria-label={`${k.name}: ${rs.length} readings from ${rs[0].date} to ${rs[rs.length - 1].date}, latest ${rs[rs.length - 1].value}${k.unit}, ${classify(k, rs[rs.length - 1].value)}`}>
    {lines.map(([n, v]) => <g key={n}><line x1={L} x2={W - 90} y1={y(v)} y2={y(v)} stroke={n === 'Appetite' ? '#fb923c' : n === 'Early warning' ? '#fbbf24' : n === 'Tolerance' ? '#f43f5e' : '#e879f9'} strokeDasharray="5 4" /><text x={W - 86} y={y(v) + 4} fill="#cbd5e1" fontSize={10}>{n} {v}{k.unit}</text></g>)}
    <text x={L - 6} y={y(hi) + 4} fill="#94a3b8" fontSize={10} textAnchor="end">{+hi.toFixed(2)}</text><text x={L - 6} y={y(lo) + 4} fill="#94a3b8" fontSize={10} textAnchor="end">{+lo.toFixed(2)}</text>
    <text x={L} y={H - 8} fill="#94a3b8" fontSize={10}>{rs[0].date}</text><text x={W - 90} y={H - 8} fill="#94a3b8" fontSize={10} textAnchor="end">{rs[rs.length - 1].date}</text>
    <polyline fill="none" stroke="#7dd3fc" strokeWidth={2} points={rs.map((r, i) => x(ts[i]) + ',' + y(r.value)).join(' ')} />
    {rs.map((r, i) => { const l = classify(k, r.value); return <text key={r.date} x={x(ts[i])} y={y(r.value) + 4} fill={colour[l]} fontSize={12} textAnchor="middle"><title>{`${r.date}: ${r.value}${k.unit}, ${l}${r.note ? '. ' + r.note : ''}`}</title>{shape[l]}</text> })}
  </svg>
}

const blank = (): Indicator => ({ id: crypto.randomUUID(), name: '', definition: '', owner: '', unit: '', source: '', riskIds: [], direction: 'Higher is worse', warning: null, appetite: 0, tolerance: null, capacity: null, allowedBreachDays: 30, escalateTo: '', reportFrom: 'Above appetite', readings: [] })

export default function RiskIndicators() {
  const [data, setData] = useDraft<Indicators>('risk.indicators', emptyIndicators())
  const [register] = useDraft<Register>('risk.register', emptyRegister())
  const [editing, setEditing] = useState<Indicator | null>(null)
  const [selectedId, setSelectedId] = useState('')
  const [reading, setReading] = useState({ date: new Date().toISOString().slice(0, 10), value: '', note: '' })
  const [errors, setErrors] = useState<string[]>([])
  const today = new Date(), sum = summariseIndicators(data, today)
  const selected = data.indicators.find(k => k.id === selectedId) ?? data.indicators[0] ?? null

  function save() {
    if (!editing) return
    const p = indicatorSchema.safeParse(editing)
    if (!p.success) { setErrors(p.error.issues.map(i => (i.path.join('.') || 'value') + ': ' + i.message)); return }
    setData(d => ({ indicators: d.indicators.some(k => k.id === editing.id) ? d.indicators.map(k => k.id === editing.id ? p.data : k) : [...d.indicators, p.data] }))
    setSelectedId(editing.id); setEditing(null); setErrors([])
  }
  function addReading() {
    if (!selected) return
    const v = Number(reading.value)
    if (reading.value.trim() === '' || !Number.isFinite(v)) { setErrors(['Enter a numeric reading.']); return }
    const next = { ...selected, readings: [...selected.readings.filter(r => r.date !== reading.date), { date: reading.date, value: v, note: reading.note.trim() }] }
    const p = indicatorSchema.safeParse(next)
    if (!p.success) { setErrors(p.error.issues.map(i => i.message)); return }
    setData(d => ({ indicators: d.indicators.map(k => k.id === selected.id ? p.data : k) })); setReading(r => ({ ...r, value: '', note: '' })); setErrors([])
  }

  return <section className="px-4 py-6 md:px-8 text-[#eeeae2] text-sm">
    <p className="text-slate-300 max-w-3xl">Set thresholds for each key risk indicator in order of severity: early warning, appetite, tolerance and capacity. Breach duration runs from the first consecutive reading beyond appetite. Escalation is due once it reaches the allowed days, or at once beyond tolerance.</p>
    <div className="grid grid-cols-2 md:grid-cols-6 gap-3 mt-4">
      {[...levels.map(l => [l, sum.byLevel[l]] as const), ['Escalations due', sum.escalationsDue] as const].map(([n, v]) =>
        <div key={n} className="border border-[#3b4c52] rounded-xl p-3"><p className="text-xs uppercase tracking-widest text-slate-400">{n in colour && <span style={{ color: colour[n as Level] }}>{shape[n as Level]} </span>}{n}</p><p className="text-2xl tabular-nums">{v}</p></div>)}
    </div>
    {sum.noReadings > 0 && <p className="text-xs text-slate-400 mt-2">{sum.noReadings} indicator{sum.noReadings > 1 ? 's have' : ' has'} no readings.</p>}

    <div className="overflow-x-auto mt-4"><table className="w-full tabular-nums">
      <thead><tr className="text-left border-b border-[#3b4c52]"><th className="p-2">Indicator</th><th>Owner</th><th>Latest</th><th>Level</th><th>Trend</th><th>Breach</th><th>Escalation</th></tr></thead>
      <tbody>{data.indicators.map(k => { const s = status(k, today); return <tr key={k.id} className={'border-b border-[#24343a] ' + (selected?.id === k.id ? 'bg-[#19272b]' : '')}>
        <td className="p-2"><button className="underline" onClick={() => setSelectedId(k.id)}>{k.name}</button></td><td>{k.owner || '—'}</td>
        <td>{s.latest ? `${s.latest.value}${k.unit} · ${s.latest.date}` : '—'}{s.stale && s.latest && <span className="text-xs text-amber-300"> stale</span>}</td>
        <td style={{ color: s.level ? colour[s.level] : undefined }}>{s.level ? shape[s.level] + ' ' + s.level : 'No readings'}</td><td>{s.trend ?? '—'}</td>
        <td>{s.breachSince ? `${s.breachDays} days since ${s.breachSince}` : '—'}</td><td>{s.escalationDue ? <span className="text-rose-300">Due{k.escalateTo ? ' to ' + k.escalateTo : ''}</span> : '—'}</td></tr> })}</tbody></table>
      {!data.indicators.length && <p className="text-slate-400 mt-2">No indicators yet.</p>}
    </div>
    <button className="bg-[#c9ded7] text-[#10171b] rounded px-4 py-2 mt-3" onClick={() => { setEditing(blank()); setErrors([]) }}>New indicator</button>

    {selected && !editing && <div className="mt-6">
      <div className="flex justify-between items-baseline gap-2"><h2 className="text-lg">{selected.name}</h2><button className="underline" onClick={() => { setEditing(selected); setErrors([]) }}>Edit indicator</button></div>
      <p className="text-xs text-slate-400">{selected.direction}. {selected.definition} {selected.source && 'Source: ' + selected.source + '.'} Reported from “{selected.reportFrom}”. Allowed breach {selected.allowedBreachDays} days.</p>
      <Series k={selected} />
      <div className="flex flex-wrap gap-2 items-end mt-2">
        <label>Reading date<input type="date" className={field} value={reading.date} onChange={e => setReading({ ...reading, date: e.target.value })} /></label>
        <label>Value{selected.unit && ' (' + selected.unit + ')'}<input type="number" className={field} value={reading.value} onChange={e => setReading({ ...reading, value: e.target.value })} /></label>
        <label className="flex-1 min-w-[10rem]">Note<input className={field} value={reading.note} onChange={e => setReading({ ...reading, note: e.target.value })} /></label>
        <button className="border rounded px-4 py-2" onClick={addReading}>Add reading</button>
      </div>
      {errors.length > 0 && <ul role="alert" className="text-rose-300 mt-2 list-disc pl-5">{errors.map(e => <li key={e}>{e}</li>)}</ul>}
      <details className="mt-3"><summary className="cursor-pointer">Readings ({selected.readings.length})</summary>
        <ul className="mt-1">{[...selected.readings].sort((a, b) => b.date.localeCompare(a.date)).map(r => <li key={r.date}>{r.date}: {r.value}{selected.unit} · {classify(selected, r.value)}{r.note && ' · ' + r.note} <button className="underline text-xs" onClick={() => setData(d => ({ indicators: d.indicators.map(k => k.id === selected.id ? { ...k, readings: k.readings.filter(x => x.date !== r.date) } : k) }))}>Remove</button></li>)}</ul></details>
    </div>}

    {editing && <div className="mt-6 border border-[#c9ded7] rounded-xl p-5" role="dialog" aria-label="Indicator">
      <div className="grid md:grid-cols-4 gap-3">
        <label className="md:col-span-2">Indicator<input className={field} value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} /></label>
        <label>Indicator owner<input className={field} value={editing.owner} onChange={e => setEditing({ ...editing, owner: e.target.value })} /></label>
        <label>Unit<input className={field} value={editing.unit} maxLength={20} onChange={e => setEditing({ ...editing, unit: e.target.value })} /></label>
        <label className="md:col-span-2">Definition<input className={field} value={editing.definition} onChange={e => setEditing({ ...editing, definition: e.target.value })} /></label>
        <label className="md:col-span-2">Data source<input className={field} value={editing.source} onChange={e => setEditing({ ...editing, source: e.target.value })} /></label>
        <label>Direction<select className={field} value={editing.direction} onChange={e => setEditing({ ...editing, direction: e.target.value as Indicator['direction'] })}><option>Higher is worse</option><option>Lower is worse</option></select></label>
        <label>Early warning<input type="number" className={field} value={editing.warning ?? ''} onChange={e => setEditing({ ...editing, warning: opt(e.target.value) })} /></label>
        <label>Appetite limit<input type="number" className={field} value={editing.appetite} onChange={e => setEditing({ ...editing, appetite: Number(e.target.value) })} /></label>
        <label>Tolerance<input type="number" className={field} value={editing.tolerance ?? ''} onChange={e => setEditing({ ...editing, tolerance: opt(e.target.value) })} /></label>
        <label>Capacity<input type="number" className={field} value={editing.capacity ?? ''} onChange={e => setEditing({ ...editing, capacity: opt(e.target.value) })} /></label>
        <label>Allowed breach (days)<input type="number" min={0} max={365} className={field} value={editing.allowedBreachDays} onChange={e => setEditing({ ...editing, allowedBreachDays: Math.round(Number(e.target.value) || 0) })} /></label>
        <label>Escalate to<input className={field} value={editing.escalateTo} onChange={e => setEditing({ ...editing, escalateTo: e.target.value })} /></label>
        <label>Report to the board from<select className={field} value={editing.reportFrom} onChange={e => setEditing({ ...editing, reportFrom: e.target.value as Level })}>{levels.slice(1).map(l => <option key={l}>{l}</option>)}</select></label>
      </div>
      <fieldset className="mt-3"><legend>Risks this indicator monitors</legend><div className="flex flex-wrap gap-3 mt-1 max-h-32 overflow-auto">{register.risks.map(r => <label key={r.id} className="flex items-center gap-1"><input type="checkbox" checked={editing.riskIds.includes(r.id)} onChange={e => setEditing({ ...editing, riskIds: e.target.checked ? [...editing.riskIds, r.id] : editing.riskIds.filter(x => x !== r.id) })} />{r.ref} {r.title}</label>)}{!register.risks.length && <span className="text-slate-400">The risk register is empty.</span>}</div></fieldset>
      {errors.length > 0 && <ul role="alert" className="text-rose-300 mt-2 list-disc pl-5">{errors.map(e => <li key={e}>{e}</li>)}</ul>}
      <div className="flex gap-2 mt-4"><button className="bg-[#c9ded7] text-[#10171b] rounded px-4 py-2" onClick={save}>Save indicator</button><button className="border rounded px-4 py-2" onClick={() => { setEditing(null); setErrors([]) }}>Cancel</button>
        {data.indicators.some(k => k.id === editing.id) && <button className="border rounded px-4 py-2 text-rose-300" onClick={() => { setData(d => ({ indicators: d.indicators.filter(k => k.id !== editing.id) })); setEditing(null) }}>Delete indicator</button>}</div>
    </div>}
  </section>
}
