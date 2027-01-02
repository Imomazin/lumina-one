import { useState } from 'react'
import {
  workspaceFor, type WorkspaceName, type Bcg, type Ansoff, type Scorecard, type SevenS, type ScenarioSet, type Perspective, type Fit, type Response,
  summariseBcg, bcgCell, ansoffCell, summariseAnsoff, perspectives, checkScorecard, progress, sevenS, pairs, fitLevels, summariseSevenS,
  responseLevels, classifyOption,
} from '../core/calc/workspaces'

const newId = () => Math.random().toString(36).slice(2, 10)
const field = 'block w-full bg-[#110e19] border border-[#30283e] rounded p-2 mt-1 text-sm'
const btn = 'border border-[#30283e] rounded px-3 py-1.5 text-sm disabled:opacity-40'
const box = 'border border-[#30283e] rounded-xl p-3'

function Num({ label, value, onCommit, min, max, className = '' }: { label: string; value: number | null; onCommit: (v: number | null) => void; min?: number; max?: number; className?: string }) {
  const [text, setText] = useState(value === null ? '' : String(value))
  const [err, setErr] = useState('')
  const commit = () => {
    const t = text.trim()
    if (!t) { if (value === null) return; onCommit(null); return }
    const x = Number(t)
    if (!Number.isFinite(x) || (min !== undefined && x < min) || (max !== undefined && x > max)) { setErr(`Enter a number${min !== undefined ? ' from ' + min : ''}${max !== undefined ? ' to ' + max : ''}`); return }
    setErr(''); onCommit(x)
  }
  return <label className={'text-xs ' + className}>{label}<input inputMode="decimal" className={field} value={text} onChange={e => setText(e.target.value)} onBlur={commit} aria-invalid={Boolean(err)} />{err && <span role="alert" className="text-rose-300">{err}</span>}</label>
}

// ---------------- BCG ----------------
const cellColour: Record<string, string> = { Star: '#f1c57b', 'Question mark': 'var(--l1-strategy-accent)', 'Cash cow': '#65cdbe', Dog: '#94a3b8' }
function BcgWorkspace({ w, set }: { w: Bcg; set: (w: Bcg) => void }) {
  const s = summariseBcg(w)
  const maxRev = Math.max(1e-9, ...w.units.map(u => u.revenue))
  const lg = (x: number) => Math.log10(Math.min(10, Math.max(0.1, x)))
  const X = (share: number) => 60 + (1 - lg(share)) / 2 * 500 // high share on the left, as in the original matrix
  const gs = [...w.units.map(u => u.growth), w.growthCut]
  const lo = Math.min(0, ...gs) - 2, hi = Math.max(w.growthCut * 2, ...gs) + 2
  const Y = (g: number) => 330 - (g - lo) / (hi - lo) * 300
  const put = (i: number, patch: Partial<Bcg['units'][number]>) => set({ ...w, units: w.units.map((u, k) => k === i ? { ...u, ...patch } : u) })
  return <div className="space-y-3">
    <div className="flex flex-wrap gap-3 items-end">
      <Num className="w-44" label="High-share cut-off (relative share ×)" value={w.shareCut} min={0.01} max={100} onCommit={v => v !== null && v > 0 && set({ ...w, shareCut: v })} />
      <Num className="w-44" label="High-growth cut-off (% a year)" value={w.growthCut} min={-100} max={1000} onCommit={v => v !== null && set({ ...w, growthCut: v })} />
      <button className={btn} disabled={w.units.length >= 25} onClick={() => set({ ...w, units: [...w.units, { id: newId(), name: 'Business ' + (w.units.length + 1), revenue: 10, share: 1, growth: 5 }] })}>Add business unit</button>
    </div>
    <p className="text-xs text-slate-400">Relative share is the unit's share divided by the largest competitor's. The cut-offs are yours: 1.0× and 10% are common conventions, not rules.</p>
    {w.units.length > 0 && <div className="relative overflow-x-auto"><table className="w-full min-w-[40rem] text-sm tabular-nums"><thead><tr className="text-left text-slate-300"><th className="p-1">Unit</th><th>Revenue</th><th>Relative share ×</th><th>Market growth %</th><th>Cell</th><th /></tr></thead>
      <tbody>{w.units.map((u, i) => <tr key={u.id} className="border-t border-[#30283e]">
        <td className="p-1"><input aria-label={'Name of unit ' + (i + 1)} className={field} value={u.name} maxLength={120} onChange={e => put(i, { name: e.target.value })} onBlur={() => !u.name.trim() && put(i, { name: 'Unit ' + (i + 1) })} /></td>
        <td><Num label="" value={u.revenue} min={0} onCommit={v => v !== null && put(i, { revenue: v })} /></td>
        <td><Num label="" value={u.share} min={0.001} max={100} onCommit={v => v !== null && v > 0 && put(i, { share: v })} /></td>
        <td><Num label="" value={u.growth} min={-100} max={1000} onCommit={v => v !== null && put(i, { growth: v })} /></td>
        <td style={{ color: cellColour[bcgCell(u, w)] }}>{bcgCell(u, w)}</td>
        <td><button className="text-rose-300 text-xs" onClick={() => set({ ...w, units: w.units.filter(x => x.id !== u.id) })}>Remove</button></td></tr>)}</tbody></table></div>}
    <svg viewBox="0 0 600 370" className="w-full max-w-3xl" role="img" aria-label={'Growth-share matrix. ' + s.rows.map(r => `${r.name}: ${r.cell}`).join('; ')}>
      <rect x="60" y="30" width="500" height="300" fill="none" stroke="#30283e" />
      <line x1={X(w.shareCut)} x2={X(w.shareCut)} y1="30" y2="330" stroke="#ffffff55" strokeDasharray="4 3" />
      <line x1="60" x2="560" y1={Y(w.growthCut)} y2={Y(w.growthCut)} stroke="#ffffff55" strokeDasharray="4 3" /><text x="56" y={Y(w.growthCut) + 4} textAnchor="end" fill="#bbb1ca" fontSize="10">{w.growthCut}%</text><text x={X(w.shareCut)} y="26" textAnchor="middle" fill="#bbb1ca" fontSize="10">{w.shareCut}×</text>
      {([['Star', 70, 46], ['Question mark', 550, 46], ['Cash cow', 70, 322], ['Dog', 550, 322]] as const).map(([t, x, y]) => <text key={t} x={x} y={y} textAnchor={x > 300 ? 'end' : 'start'} fill={cellColour[t]} fontSize="12" opacity="0.8">{t}</text>)}
      {s.rows.map(r => { const rad = 4 + Math.sqrt(r.revenue / maxRev) * 26; return <g key={r.id}><circle cx={X(r.share)} cy={Y(r.growth)} r={rad} fill={cellColour[r.cell]} fillOpacity="0.35" stroke={cellColour[r.cell]} /><text x={X(r.share)} y={Y(r.growth) + 4} textAnchor="middle" fill="#f4effb" fontSize="11">{r.name}</text></g> })}
      <text x="310" y="362" textAnchor="middle" fill="#bbb1ca" fontSize="11">Relative market share (log scale, high on the left): 10× · 1× · 0.1×</text>
      <text x="16" y="180" fill="#bbb1ca" fontSize="11" transform="rotate(-90 16 180)" textAnchor="middle">Market growth %</text>
    </svg>
    {w.units.length > 0 && <p className="text-sm">{s.byCell.filter(c => c.count).map(c => `${c.cell}: ${c.count} (${(c.weight * 100).toFixed(0)}% of revenue)`).join(' · ')}</p>}
    {s.notes.map(n => <p key={n} className="text-amber-300 text-sm">{n}</p>)}
    <p className="text-xs text-slate-400">Bubble area shows revenue. Shares outside 0.1× to 10× are drawn at the edge. The cell names describe position only; check profitability, cash needs and links between units before acting.</p>
  </div>
}

// ---------------- Ansoff ----------------
function AnsoffWorkspace({ w, set }: { w: Ansoff; set: (w: Ansoff) => void }) {
  const s = summariseAnsoff(w)
  const put = (i: number, patch: Partial<Ansoff['options'][number]>) => set({ ...w, options: w.options.map((o, k) => k === i ? { ...o, ...patch } : o) })
  const grid: [string, string][] = [['Market penetration', 'Existing markets · existing products'], ['Product development', 'Existing markets · new products'], ['Market development', 'New markets · existing products'], ['Diversification', 'New markets · new products']]
  return <div className="space-y-3">
    <button className={btn} disabled={w.options.length >= 25} onClick={() => set({ ...w, options: [...w.options, { id: newId(), name: 'Growth option ' + (w.options.length + 1), product: 'Existing', market: 'Existing', investment: 0, note: '' }] })}>Add growth option</button>
    {w.options.map((o, i) => <div key={o.id} className="flex flex-wrap gap-2 items-end border-t border-[#30283e] pt-2">
      <label className="text-xs grow">Option<input className={field} value={o.name} maxLength={120} onChange={e => put(i, { name: e.target.value })} onBlur={() => !o.name.trim() && put(i, { name: 'Option ' + (i + 1) })} /></label>
      <label className="text-xs">Products<select className={field} value={o.product} onChange={e => put(i, { product: e.target.value as 'Existing' | 'New' })}><option>Existing</option><option>New</option></select></label>
      <label className="text-xs">Markets<select className={field} value={o.market} onChange={e => put(i, { market: e.target.value as 'Existing' | 'New' })}><option>Existing</option><option>New</option></select></label>
      <Num className="w-32" label="Investment" value={o.investment} min={0} onCommit={v => v !== null && put(i, { investment: v })} />
      <button className="text-rose-300 text-xs pb-2" onClick={() => set({ ...w, options: w.options.filter(x => x.id !== o.id) })}>Remove</button>
    </div>)}
    <div className="grid grid-cols-2 gap-2 max-w-3xl" role="img" aria-label={'Ansoff matrix. ' + s.byCell.map(c => `${c.cell}: ${c.count}`).join('; ')}>
      {grid.map(([cell, sub]) => { const c = s.byCell.find(x => x.cell === cell)!; return <div key={cell} className={box + ' min-h-28'} style={{ background: `rgba(167,139,250,${0.06 + c.share * 0.4})` }}>
        <p className="font-semibold">{cell}</p><p className="text-xs text-slate-400">{sub}</p>
        <ul className="mt-1 text-sm">{w.options.filter(o => ansoffCell(o) === cell).map(o => <li key={o.id}>{o.name}{o.investment ? ' · ' + o.investment : ''}</li>)}</ul>
        {c.count > 0 && <p className="text-xs mt-1 text-slate-300">{c.count} option{c.count > 1 ? 's' : ''} · {(c.share * 100).toFixed(0)}% of investment</p>}
      </div> })}
    </div>
    {s.notes.map(n => <p key={n} className="text-amber-300 text-sm">{n}</p>)}
    <p className="text-xs text-slate-400">Ansoff described risk as rising with distance from current products and markets; the matrix does not measure it. Rank the options in Options and portfolio.</p>
  </div>
}

// ---------------- Balanced Scorecard ----------------
function ScorecardWorkspace({ w, set }: { w: Scorecard; set: (w: Scorecard) => void }) {
  const [sel, setSel] = useState<string | null>(w.objectives[0]?.id ?? null)
  const issues = checkScorecard(w)
  const cur = w.objectives.find(o => o.id === sel)
  const pos = new Map<string, { x: number; y: number }>()
  perspectives.forEach((p, row) => { const os = w.objectives.filter(o => o.perspective === p); os.forEach((o, k) => pos.set(o.id, { x: 130 + (k + 0.5) * (460 / Math.max(1, os.length)), y: 40 + row * 80 })) })
  const addObjective = (p: Perspective) => { const o = { id: newId(), perspective: p, title: 'New ' + p.toLowerCase() + ' objective', owner: '' }; set({ ...w, objectives: [...w.objectives, o] }); setSel(o.id) }
  const putObj = (patch: Partial<Scorecard['objectives'][number]>) => cur && set({ ...w, objectives: w.objectives.map(o => o.id === cur.id ? { ...o, ...patch } : o) })
  return <div className="space-y-3">
    <div className="flex flex-wrap gap-2">{perspectives.map(p => <button key={p} className={btn} disabled={w.objectives.length >= 30} onClick={() => addObjective(p)}>Add {p.toLowerCase()} objective</button>)}</div>
    <svg viewBox="0 0 600 340" className="w-full max-w-3xl" role="img" aria-label={'Strategy map. ' + w.links.map(l => `${w.objectives.find(o => o.id === l.from)?.title} leads to ${w.objectives.find(o => o.id === l.to)?.title}`).join('; ')}>
      <defs><marker id="bsc-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="var(--l1-strategy-accent)" /></marker></defs>
      {perspectives.map((p, row) => <g key={p}><rect x="0" y={10 + row * 80} width="600" height="70" fill={row % 2 ? '#ffffff05' : 'none'} /><text x="8" y={45 + row * 80} fill="#bbb1ca" fontSize="11">{p}</text></g>)}
      {w.links.map((l, k) => { const a = pos.get(l.from), b = pos.get(l.to); return a && b ? <line key={k} x1={a.x} y1={a.y - 14} x2={b.x} y2={b.y + 16} stroke="var(--l1-strategy-accent)" markerEnd="url(#bsc-arrow)" /> : null })}
      {w.objectives.map(o => { const p = pos.get(o.id)!; const ms = w.measures.filter(m => m.objectiveId === o.id).map(progress).filter((x): x is number => x !== null); const avg = ms.length ? ms.reduce((a, b) => a + b, 0) / ms.length : null
        return <g key={o.id} onClick={() => setSel(o.id)} style={{ cursor: 'pointer' }}><rect x={p.x - 62} y={p.y - 14} width="124" height="30" rx="6" fill={o.id === sel ? '#2a2140' : '#1a1424'} stroke={avg === null ? '#30283e' : avg >= 1 ? '#65cdbe' : '#f1c57b'} /><text x={p.x} y={p.y + 5} textAnchor="middle" fill="#f4effb" fontSize="10">{o.title.length > 22 ? o.title.slice(0, 21) + '…' : o.title}</text></g> })}
    </svg>
    <p className="text-xs text-slate-400">Select an objective on the map to edit it. Arrows show the cause-and-effect links you record. A box outlined in teal has met every target; amber is under way.</p>
    {cur && <div className={box + ' space-y-2'}>
      <div className="flex flex-wrap gap-2 items-end">
        <label className="text-xs grow">Objective<input className={field} value={cur.title} maxLength={160} onChange={e => putObj({ title: e.target.value })} onBlur={() => !cur.title.trim() && putObj({ title: 'Untitled objective' })} /></label>
        <label className="text-xs">Perspective<select className={field} value={cur.perspective} onChange={e => putObj({ perspective: e.target.value as Perspective })}>{perspectives.map(p => <option key={p}>{p}</option>)}</select></label>
        <label className="text-xs">Owner<input className={field} value={cur.owner} maxLength={120} onChange={e => putObj({ owner: e.target.value })} /></label>
        <label className="text-xs">Leads to<select className={field} value="" onChange={e => e.target.value && set({ ...w, links: [...w.links, { from: cur.id, to: e.target.value }] })}><option value="">Add a link…</option>{w.objectives.filter(o => o.id !== cur.id && !w.links.some(l => l.from === cur.id && l.to === o.id)).map(o => <option key={o.id} value={o.id}>{o.title}</option>)}</select></label>
        <button className="text-rose-300 text-xs pb-2" onClick={() => { set({ objectives: w.objectives.filter(o => o.id !== cur.id), measures: w.measures.filter(m => m.objectiveId !== cur.id), initiatives: w.initiatives.filter(m => m.objectiveId !== cur.id), links: w.links.filter(l => l.from !== cur.id && l.to !== cur.id) }); setSel(null) }}>Delete objective</button>
      </div>
      {w.links.filter(l => l.from === cur.id).map(l => <p key={l.to} className="text-xs">Leads to {w.objectives.find(o => o.id === l.to)?.title} <button className="text-rose-300" onClick={() => set({ ...w, links: w.links.filter(x => !(x.from === l.from && x.to === l.to)) })}>Remove link</button></p>)}
      <h4 className="font-semibold text-sm">Measures</h4>
      {w.measures.filter(m => m.objectiveId === cur.id).map(m => { const put = (patch: Partial<typeof m>) => set({ ...w, measures: w.measures.map(x => x.id === m.id ? { ...x, ...patch } : x) }); const pr = progress(m)
        return <div key={m.id} className="flex flex-wrap gap-2 items-end"><label className="text-xs grow">Measure<input className={field} value={m.name} maxLength={120} onChange={e => put({ name: e.target.value })} onBlur={() => !m.name.trim() && put({ name: 'Measure' })} /></label><label className="text-xs w-16">Unit<input className={field} value={m.unit} maxLength={20} onChange={e => put({ unit: e.target.value })} /></label><Num className="w-24" label="Baseline" value={m.baseline} onCommit={v => v !== null && put({ baseline: v })} /><Num className="w-24" label="Target" value={m.target} onCommit={v => v !== null && put({ target: v })} /><Num className="w-24" label="Current" value={m.current} onCommit={v => put({ current: v })} /><span className="text-xs pb-2 w-20">{pr === null ? 'No progress yet' : (pr * 100).toFixed(0) + '% of the way'}</span><button className="text-rose-300 text-xs pb-2" onClick={() => set({ ...w, measures: w.measures.filter(x => x.id !== m.id) })}>Remove</button></div> })}
      <button className={btn} disabled={w.measures.length >= 60} onClick={() => set({ ...w, measures: [...w.measures, { id: newId(), objectiveId: cur.id, name: 'Measure', unit: '', baseline: 0, target: 100, current: null }] })}>Add measure</button>
      <h4 className="font-semibold text-sm">Initiatives</h4>
      {w.initiatives.filter(m => m.objectiveId === cur.id).map(m => { const put = (patch: Partial<typeof m>) => set({ ...w, initiatives: w.initiatives.map(x => x.id === m.id ? { ...x, ...patch } : x) })
        return <div key={m.id} className="flex flex-wrap gap-2 items-end"><label className="text-xs grow">Initiative<input className={field} value={m.name} maxLength={120} onChange={e => put({ name: e.target.value })} onBlur={() => !m.name.trim() && put({ name: 'Initiative' })} /></label><label className="text-xs">Owner<input className={field} value={m.owner} maxLength={120} onChange={e => put({ owner: e.target.value })} /></label><button className="text-rose-300 text-xs pb-2" onClick={() => set({ ...w, initiatives: w.initiatives.filter(x => x.id !== m.id) })}>Remove</button></div> })}
      <button className={btn} disabled={w.initiatives.length >= 60} onClick={() => set({ ...w, initiatives: [...w.initiatives, { id: newId(), objectiveId: cur.id, name: 'Initiative', owner: '' }] })}>Add initiative</button>
    </div>}
    {w.objectives.length > 0 && (issues.length ? <div><h4 className="font-semibold text-sm">Checks ({issues.length})</h4><ul className="list-disc ml-5 text-sm text-amber-300">{issues.map(i => <li key={i}>{i}</li>)}</ul></div> : <p className="text-sm text-[#65cdbe]">Every objective has an owner, a measure and an initiative, and the map runs up to financial results.</p>)}
    <p className="text-xs text-slate-400">Progress = (current − baseline) ÷ (target − baseline), capped from 0% to 100%, so it works for measures that should fall. The checks find gaps in what is recorded, not the quality of the strategy.</p>
  </div>
}

// ---------------- McKinsey 7S ----------------
const fitColour: Record<Fit, string> = { Consistent: '#65cdbe', Tension: '#f1c57b', Conflict: '#ff978c' }
function SevenSWorkspace({ w, set }: { w: SevenS; set: (w: SevenS) => void }) {
  const r = summariseSevenS(w)
  const at = (e: string) => { if (e === 'Shared values') return { x: 300, y: 170 }; const k = sevenS.indexOf(e as never) - 1; const a = -Math.PI / 2 + k * Math.PI / 3; return { x: 300 + Math.cos(a) * 130, y: 170 + Math.sin(a) * 130 } }
  return <div className="space-y-3">
    <div className="grid md:grid-cols-2 gap-2">{sevenS.map(e => <label key={e} className="text-xs">{e}<textarea rows={2} className={field} maxLength={800} value={w.elements[e] ?? ''} onChange={ev => set({ ...w, elements: { ...w.elements, [e]: ev.target.value } })} placeholder="What it is today" /></label>)}</div>
    <svg viewBox="0 0 600 340" className="w-full max-w-2xl" role="img" aria-label={`McKinsey 7S. ${r.conflicts.length} conflicts and ${r.tensions.length} tensions recorded.`}>
      {pairs.filter(p => w.fit[p]).map(p => { const [a, b] = p.split('|').map(at); const l = w.fit[p].level; return <line key={p} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={fitColour[l]} strokeWidth={l === 'Conflict' ? 3 : 1.5} strokeDasharray={l === 'Consistent' ? '' : '6 4'} opacity="0.85" /> })}
      {sevenS.map(e => { const p = at(e); const st = r.strain.find(s => s.element === e)!; return <g key={e}><circle cx={p.x} cy={p.y} r="40" fill="#1a1424" stroke={st.conflicts ? '#ff978c' : st.tensions ? '#f1c57b' : '#30283e'} strokeWidth="2" /><text x={p.x} y={p.y + 4} textAnchor="middle" fill="#f4effb" fontSize="11">{e}</text></g> })}
    </svg>
    <div className="relative overflow-x-auto"><table className="w-full min-w-[36rem] text-sm"><thead><tr className="text-left text-slate-300"><th className="p-1">Pair</th><th>Fit</th><th>Evidence or note</th></tr></thead>
      <tbody>{pairs.map(p => { const f = w.fit[p]; return <tr key={p} className="border-t border-[#30283e]"><td className="p-1 whitespace-nowrap">{p.replace('|', ' and ')}</td>
        <td><select aria-label={'Fit between ' + p.replace('|', ' and ')} className={field} value={f?.level ?? ''} onChange={e => { const fit = { ...w.fit }; if (e.target.value) fit[p] = { level: e.target.value as Fit, note: f?.note ?? '' }; else delete fit[p]; set({ ...w, fit }) }}><option value="">Not assessed</option>{fitLevels.map(l => <option key={l}>{l}</option>)}</select></td>
        <td><input aria-label={'Note on ' + p.replace('|', ' and ')} className={field} disabled={!f} maxLength={400} value={f?.note ?? ''} onChange={e => f && set({ ...w, fit: { ...w.fit, [p]: { ...f, note: e.target.value } } })} /></td></tr> })}</tbody></table></div>
    <p className="text-sm">{r.assessed} of {r.total} pairs assessed · {r.conflicts.length} conflict{r.conflicts.length === 1 ? '' : 's'} · {r.tensions.length} tension{r.tensions.length === 1 ? '' : 's'}{r.strain[0] && (r.strain[0].conflicts || r.strain[0].tensions) ? ` · most strained: ${r.strain[0].element} (${r.strain[0].conflicts} conflict, ${r.strain[0].tensions} tension)` : ''}</p>
    <p className="text-xs text-slate-400">Fit ratings are your judgement. The diagram and counts show where the recorded inconsistencies cluster; they do not say which element to change first.</p>
  </div>
}

// ---------------- Scenario planning ----------------
const respColour: Record<Response, string> = { Fails: '#ff978c55', Weak: '#f1c57b44', Acceptable: '#65cdbe33', Strong: '#65cdbe77' }
function ScenarioWorkspace({ w, set }: { w: ScenarioSet; set: (w: ScenarioSet) => void }) {
  const axisInputs = (k: 'x' | 'y', title: string) => <fieldset className={box}><legend className="text-xs px-1">{title}</legend><div className="grid grid-cols-3 gap-2">
    {(['name', 'low', 'high'] as const).map(f => <label key={f} className="text-xs">{f === 'name' ? 'Uncertainty' : f === 'low' ? 'One end' : 'Other end'}<input className={field} maxLength={f === 'name' ? 120 : 80} value={w[k][f]} onChange={e => set({ ...w, [k]: { ...w[k], [f]: e.target.value } })} /></label>)}</div></fieldset>
  const order = [[0, w.x.low, w.y.high], [1, w.x.high, w.y.high], [2, w.x.low, w.y.low], [3, w.x.high, w.y.low]] as const
  const putS = (i: number, patch: Partial<ScenarioSet['scenarios'][number]>) => set({ ...w, scenarios: w.scenarios.map((s, k) => k === i ? { ...s, ...patch } : s) })
  const label = (i: number) => w.scenarios[i].name || 'Scenario ' + (i + 1)
  return <div className="space-y-3">
    <div className="grid md:grid-cols-3 gap-2"><label className="text-xs md:col-span-2">Focal question<input className={field} maxLength={300} value={w.focus} onChange={e => set({ ...w, focus: e.target.value })} placeholder="The decision the scenarios inform" /></label><label className="text-xs">Time horizon<input className={field} maxLength={40} value={w.horizon} onChange={e => set({ ...w, horizon: e.target.value })} placeholder="e.g. 2032" /></label></div>
    <div className="grid md:grid-cols-2 gap-2">{axisInputs('x', 'First critical uncertainty (across)')}{axisInputs('y', 'Second critical uncertainty (down)')}</div>
    <div className="grid grid-cols-2 gap-2" role="group" aria-label="Scenario matrix">{order.map(([i, xs, ys]) => <div key={i} className={box + ' space-y-1'}>
      <p className="text-xs text-slate-400">{(xs || (i % 2 ? 'Other end' : 'One end')) + ' · ' + (ys || (i < 2 ? 'Other end' : 'One end'))}</p>
      <input aria-label={'Name of scenario ' + (i + 1)} className={field + ' font-semibold'} maxLength={80} value={w.scenarios[i].name} placeholder={'Scenario ' + (i + 1)} onChange={e => putS(i, { name: e.target.value })} />
      <textarea aria-label={'Narrative of scenario ' + (i + 1)} rows={3} className={field} maxLength={1500} value={w.scenarios[i].narrative} placeholder="How this future unfolds" onChange={e => putS(i, { narrative: e.target.value })} />
      <input aria-label={'Signposts for scenario ' + (i + 1)} className={field} maxLength={600} value={w.scenarios[i].signposts} placeholder="Early signs this future is emerging" onChange={e => putS(i, { signposts: e.target.value })} />
    </div>)}</div>
    <h4 className="font-semibold text-sm">Strategic responses tested against each scenario</h4>
    <button className={btn} disabled={w.options.length >= 15} onClick={() => set({ ...w, options: [...w.options, { id: newId(), name: 'Response ' + (w.options.length + 1), ratings: [null, null, null, null] }] })}>Add response</button>
    {w.options.length > 0 && <div className="relative overflow-x-auto"><table className="w-full min-w-[44rem] text-sm"><thead><tr className="text-left text-slate-300"><th className="p-1">Response</th>{[0, 1, 2, 3].map(i => <th key={i}>{label(i)}</th>)}<th>Result</th><th /></tr></thead>
      <tbody>{w.options.map((o, k) => { const put = (patch: Partial<typeof o>) => set({ ...w, options: w.options.map((x, j) => j === k ? { ...x, ...patch } : x) }); const res = classifyOption(o)
        return <tr key={o.id} className="border-t border-[#30283e]"><td className="p-1"><input aria-label={'Response ' + (k + 1)} className={field} maxLength={120} value={o.name} onChange={e => put({ name: e.target.value })} onBlur={() => !o.name.trim() && put({ name: 'Response ' + (k + 1) })} /></td>
          {o.ratings.map((rt, i) => <td key={i} style={{ background: rt ? respColour[rt] : undefined }}><select aria-label={`${o.name} in ${label(i)}`} className={field} value={rt ?? ''} onChange={e => put({ ratings: o.ratings.map((x, j) => j === i ? (e.target.value || null) as Response | null : x) })}><option value="">Not rated</option>{responseLevels.map(l => <option key={l}>{l}</option>)}</select></td>)}
          <td className={res === 'Robust' ? 'text-[#65cdbe]' : res === 'Fragile' ? 'text-rose-300' : ''}>{res}</td><td><button className="text-rose-300 text-xs" onClick={() => set({ ...w, options: w.options.filter(x => x.id !== o.id) })}>Remove</button></td></tr> })}</tbody></table></div>}
    <p className="text-xs text-slate-400">Robust: acceptable or strong in all four scenarios. Fragile: fails in at least one. Contingent: otherwise; watch that scenario's signposts. Scenarios are alternative futures, not forecasts, and carry no probabilities.</p>
  </div>
}

export default function StrategyWorkspace({ name, value, onChange }: { name: WorkspaceName; value: unknown; onChange: (v: unknown) => void }) {
  const spec = workspaceFor[name]
  const parsed = spec.schema.safeParse(value)
  const w = parsed.success ? parsed.data : spec.empty()
  const set = (v: unknown) => onChange(v)
  if (name === 'BCG growth-share matrix') return <BcgWorkspace w={w as Bcg} set={set} />
  if (name === 'Ansoff matrix') return <AnsoffWorkspace w={w as Ansoff} set={set} />
  if (name === 'Balanced Scorecard') return <ScorecardWorkspace w={w as Scorecard} set={set} />
  if (name === 'McKinsey 7S') return <SevenSWorkspace w={w as SevenS} set={set} />
  return <ScenarioWorkspace w={w as ScenarioSet} set={set} />
}

