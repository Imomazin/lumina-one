import { useState } from 'react'
import { useDraft } from './useDraft'
import { emptyRegister, categories, score, type Register, type Risk } from '../core/calc/risk'
import { cells, cellOf, cellBand, appetiteOverlay, filterRisks, overlayLimit, movements, positionsAt, type Scale, type Layer, type Band } from '../core/calc/matrix'

const field = 'block w-full bg-[#10171b] border border-[#3b4c52] rounded p-2 mt-1'
/** Band fills chosen to keep white text above 4.5:1 contrast; each cell also names its band. */
const fill: Record<Band, string> = { Low: '#1f5f4a', Moderate: '#6b5d12', High: '#8a4a1f', Severe: '#7f1d1d' }
const layerColour: Record<Layer, string> = { inherent: '#cbd5e1', residual: '#fbbf24', target: '#6ee7b7' }
type View = Layer | 'transitions' | 'compare'

export default function RiskMatrix() {
  const [register] = useDraft<Register>('risk.register', emptyRegister())
  const [scale, setScale] = useState<Scale>(5)
  const [view, setView] = useState<View>('residual')
  const [businessUnit, setBusinessUnit] = useState('')
  const [category, setCategory] = useState('')
  const [includeClosed, setIncludeClosed] = useState(false)
  const [overlay, setOverlay] = useState(true)
  const [since, setSince] = useState(() => { const d = new Date(); d.setUTCMonth(d.getUTCMonth() - 3); return d.toISOString().slice(0, 10) })
  const [cell, setCell] = useState('')
  const units = [...new Set(register.risks.map(r => r.businessUnit).filter(Boolean))].sort()
  const risks = filterRisks(register, { businessUnit, category, includeClosed })
  const layer: Layer = view === 'transitions' || view === 'compare' ? 'residual' : view
  const grid = cells(risks, layer, scale), limit = overlayLimit(register, category)
  const n = scale, C = scale === 5 ? 96 : 150, L = 40, T = 10, W = L + n * C + 10, H = T + n * C + 40
  const cx = (i: number) => L + (i - 1) * C + C / 2, cy = (l: number) => T + (n - l) * C + C / 2
  const jitter = (r: Risk, k: number) => { let h = 0; for (const ch of r.id + k) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return ((h % 1000) / 1000 - 0.5) * C * 0.5 }
  const at = (r: Risk, which: Layer) => { const c = cellOf(r[which], scale); return { x: cx(c.i) + jitter(r, 1), y: cy(c.l) + jitter(r, 2) } }
  const drill = cell ? (grid.get(cell) ?? []) : []
  const moves = view === 'compare' ? movements(risks, 'residual', since) : []

  return <section className="px-4 py-6 md:px-8 text-[#eeeae2] text-sm">
    <p className="text-slate-300 max-w-3xl">Likelihood and impact are ordinal ratings. Their product ranks exposure and is not a probability or a loss amount. For money estimates use Quantitative analysis.</p>
    <div className="flex flex-wrap gap-3 items-end mt-4">
      <label>Scale<select className={field} value={scale} onChange={e => { setScale(Number(e.target.value) as Scale); setCell('') }}><option value={5}>5 × 5</option><option value={3}>3 × 3 (grouped)</option></select></label>
      <label>View<select className={field} value={view} onChange={e => { setView(e.target.value as View); setCell('') }}><option value="inherent">Inherent</option><option value="residual">Residual</option><option value="target">Target</option><option value="transitions">Inherent → residual → target</option><option value="compare">Residual movement since a date</option></select></label>
      {view === 'compare' && <label>Compare with<input type="date" className={field} value={since} onChange={e => setSince(e.target.value)} /></label>}
      <label>Business unit<select className={field} value={businessUnit} onChange={e => { setBusinessUnit(e.target.value); setCell('') }}><option value="">All</option>{units.map(u => <option key={u}>{u}</option>)}</select></label>
      <label>Category<select className={field} value={category} onChange={e => { setCategory(e.target.value); setCell('') }}><option value="">All</option>{categories.map(c => <option key={c}>{c}</option>)}</select></label>
      <label className="flex items-center gap-2 pb-2"><input type="checkbox" checked={overlay} onChange={e => setOverlay(e.target.checked)} /> Appetite overlay (limit {limit}{category ? ' for ' + category : ', default'})</label>
      <label className="flex items-center gap-2 pb-2"><input type="checkbox" checked={includeClosed} onChange={e => setIncludeClosed(e.target.checked)} /> Include closed</label>
    </div>
    {scale === 3 && <p className="text-xs text-slate-400 mt-2">The 3 × 3 view groups recorded ratings: 1–2 low, 3 medium, 4–5 high. Recorded ratings are unchanged. Bands on this view: product 1–2 low, 3–4 moderate, 6 high, 9 severe.</p>}

    <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)] gap-6 mt-4">
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-2xl" role="group" aria-label={`${scale} by ${scale} risk matrix, ${view} view, ${risks.length} risks`} fontFamily="system-ui, sans-serif">
          <defs><marker id="mx-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#e2e8f0" /></marker>
            <pattern id="mx-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="8" stroke="var(--l1-risk-accent)" strokeWidth="2" /></pattern></defs>
          {Array.from({ length: n }, (_, a) => n - a).flatMap(l => Array.from({ length: n }, (_, b) => b + 1).map(i => {
            const k = l + '-' + i, band = cellBand(l, i, scale), members = grid.get(k) ?? [], ov = appetiteOverlay(l, i, scale, limit), x = L + (i - 1) * C, y = T + (n - l) * C
            return <g key={k} role="button" tabIndex={0} aria-pressed={cell === k} aria-label={`Likelihood ${l}, impact ${i}, ${band}${overlay && ov !== 'Within' ? ', ' + ov.toLowerCase() + ' appetite' : ''}, ${members.length} risks`}
              onClick={() => setCell(cell === k ? '' : k)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') setCell(cell === k ? '' : k) }} style={{ cursor: 'pointer' }}>
              <rect x={x + 1} y={y + 1} width={C - 2} height={C - 2} fill={fill[band]} stroke={cell === k ? '#f8fafc' : '#0b1215'} strokeWidth={cell === k ? 3 : 1} />
              {overlay && ov !== 'Within' && <rect x={x + 1} y={y + 1} width={C - 2} height={C - 2} fill={ov === 'Above' ? 'url(#mx-hatch)' : 'none'} opacity={0.35} stroke="var(--l1-risk-accent)" strokeWidth={2} strokeDasharray={ov === 'Partly above' ? '6 4' : undefined} />}
              <text x={x + 6} y={y + 14} fill="#f1f5f9" fontSize={10}>{band}</text>
              {view !== 'transitions' && view !== 'compare' && <>
                {members.slice(0, scale === 5 ? 4 : 8).map((r, j) => <text key={r.id} x={x + 6 + (j % 2) * (C / 2 - 4)} y={y + 32 + Math.floor(j / 2) * 15} fill="#fff" fontSize={11} fontWeight={600}><title>{`${r.ref} ${r.title}: ${layer} ${score(r[layer])}`}</title>{r.ref}</text>)}
                {members.length > (scale === 5 ? 4 : 8) && <text x={x + C - 6} y={y + C - 8} fill="#fff" fontSize={11} textAnchor="end">+{members.length - (scale === 5 ? 4 : 8)} more</text>}
              </>}
            </g>
          }))}
          {Array.from({ length: n }, (_, a) => a + 1).map(v => <g key={v}><text x={cx(v)} y={T + n * C + 16} fill="#94a3b8" fontSize={11} textAnchor="middle">{v}</text><text x={L - 10} y={cy(v) + 4} fill="#94a3b8" fontSize={11} textAnchor="end">{v}</text></g>)}
          <text x={L + n * C / 2} y={H - 4} fill="#cbd5e1" fontSize={12} textAnchor="middle">Impact →</text>
          <text x={12} y={T + n * C / 2} fill="#cbd5e1" fontSize={12} textAnchor="middle" transform={`rotate(-90 12 ${T + n * C / 2})`}>Likelihood →</text>
          {view === 'transitions' && risks.map(r => { const a = at(r, 'inherent'), b = at(r, 'residual'), c = at(r, 'target'); return <g key={r.id}><title>{`${r.ref}: inherent ${score(r.inherent)}, residual ${score(r.residual)}, target ${score(r.target)}`}</title>
            {(a.x !== b.x || a.y !== b.y) && <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#e2e8f0" strokeWidth={1.5} markerEnd="url(#mx-arrow)" />}
            {(b.x !== c.x || b.y !== c.y) && <line x1={b.x} y1={b.y} x2={c.x} y2={c.y} stroke="#e2e8f0" strokeWidth={1.5} strokeDasharray="4 3" markerEnd="url(#mx-arrow)" />}
            {(['inherent', 'residual', 'target'] as Layer[]).map(w => { const p = at(r, w); return <circle key={w} cx={p.x} cy={p.y} r={w === 'target' ? 5 : 6} fill={w === 'target' ? 'none' : layerColour[w]} stroke={layerColour[w]} strokeWidth={2} /> })}
            <text x={at(r, 'residual').x + 8} y={at(r, 'residual').y - 6} fill="#fff" fontSize={10}>{r.ref}</text></g> })}
          {view === 'compare' && risks.map(r => { const then = positionsAt(r, since)?.residual, b = at(r, 'residual'); const a = then ? (() => { const c = cellOf(then, scale); return { x: cx(c.i) + jitter(r, 1), y: cy(c.l) + jitter(r, 2) } })() : null
            return <g key={r.id}><title>{`${r.ref}: ${then ? 'residual ' + score(then) + ' on ' + since + ', ' : 'no recorded position on ' + since + ', '}now ${score(r.residual)}`}</title>
              {a && (a.x !== b.x || a.y !== b.y) && <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#e2e8f0" strokeWidth={1.5} markerEnd="url(#mx-arrow)" />}
              {a && <circle cx={a.x} cy={a.y} r={5} fill="none" stroke="#94a3b8" strokeWidth={2} />}
              <circle cx={b.x} cy={b.y} r={6} fill={layerColour.residual} /><text x={b.x + 8} y={b.y - 6} fill="#fff" fontSize={10}>{r.ref}</text></g> })}
        </svg>
        <p className="text-xs text-slate-400 mt-2">{view === 'transitions' ? 'Filled grey: inherent. Filled amber: residual. Open green: target. Solid arrow: inherent to residual; dashed: residual to target.' : view === 'compare' ? `Open grey: residual recorded on or before ${since}. Filled amber: residual now. Risks without a recorded position then show only their current position.` : 'Select a cell to list its risks. Hatched cells are above the appetite limit; dashed outlines hold some combinations above it.'}</p>
      </div>

      <div>
        {cell && view !== 'transitions' && view !== 'compare' && <><h2 className="text-lg">Cell {cell.replace('-', ' × ')} · {drill.length} risks</h2>
          <ul className="mt-2">{drill.map(r => <li key={r.id} className="border-b border-[#24343a] py-2"><strong>{r.ref}</strong> {r.title}<div className="text-xs text-slate-400">{r.category}{r.businessUnit && ' · ' + r.businessUnit} · owner {r.owner || 'unassigned'} · inherent {score(r.inherent)} · residual {score(r.residual)} · target {score(r.target)}{score(r.residual) > overlayLimit(register, r.category) && r.status !== 'Closed' ? ' · above its category limit' : ''}</div></li>)}</ul>
          {!drill.length && <p className="text-slate-400">No risks in this cell.</p>}</>}
        {view === 'compare' && <><h2 className="text-lg">Residual movement since {since}</h2>
          <table className="w-full mt-2 tabular-nums"><thead><tr className="text-left border-b border-[#3b4c52]"><th className="p-1">Risk</th><th className="text-right">Then</th><th className="text-right">Now</th><th className="text-right">Change</th></tr></thead>
            <tbody>{moves.map(m => <tr key={m.ref} className="border-b border-[#24343a]"><td className="p-1">{m.ref} {m.title}</td><td className="text-right">{m.from ? score(m.from) : '—'}</td><td className="text-right">{score(m.to)}</td><td className={'text-right ' + (m.change === null ? 'text-slate-400' : m.change > 0 ? 'text-rose-300' : m.change < 0 ? 'text-emerald-300' : '')}>{m.change === null ? 'not recorded' : m.change > 0 ? '+' + m.change : m.change}</td></tr>)}</tbody></table>
          <p className="text-xs text-slate-400 mt-2">Positions are recorded each time a risk is saved or imported. Changes are differences in ordinal score.</p></>}
        {!cell && view !== 'compare' && <p className="text-slate-400">{risks.length} risks shown. Select a cell to drill down.</p>}
        <ul className="text-xs mt-4 space-y-1">{(Object.keys(fill) as Band[]).map(b => <li key={b} className="flex items-center gap-2"><span className="inline-block w-4 h-4 border border-slate-500" style={{ background: fill[b] }} />{b}</li>)}</ul>
      </div>
    </div>
  </section>
}
