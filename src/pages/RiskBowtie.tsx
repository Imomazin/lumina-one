import { useRef, useState } from 'react'
import { useDraft } from './useDraft'
import { emptyRegister, type Register } from '../core/calc/risk'
import {
  bowtiesSchema, bowtieSchema, emptyBowties, barrierState, summariseBowtie, verification,
  type Bowtie, type Bowties, type Barrier, type BarrierState,
} from '../core/calc/bowtie'

const field = 'block w-full bg-[#10171b] border border-[#3b4c52] rounded p-2 mt-1'
const stateColour: Record<BarrierState, string> = { Verified: '#1f5f4a', 'Partially effective': '#7a6a1f', 'Out of date': '#5b4a2a', 'Not verified': '#2b3a40', Failed: '#7f1d1d' }
const uid = () => crypto.randomUUID()

function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type })); const a = document.createElement('a')
  a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
}
const clip = (s: string, n: number) => s.length > n ? s.slice(0, n - 1) + '…' : s

function Diagram({ b, today, windowMonths, selected, onSelect, svgRef }: { b: Bowtie; today: Date; windowMonths: number; selected: string; onSelect: (id: string) => void; svgRef: React.RefObject<SVGSVGElement> }) {
  const [view, setView] = useState({ x: 0, y: 0, k: 1 })
  const drag = useRef<{ x: number; y: number } | null>(null)
  const per = (side: 'Preventive' | 'Mitigating', paths: { id: string }[]) => Math.max(1, ...paths.map(p => b.barriers.filter(x => x.side === side && x.pathId === p.id).length))
  const cl = per('Preventive', b.threats), cr = per('Mitigating', b.consequences)
  const bw = 130, gap = 14, pathW = 150, rowH = 92
  const leftW = 20 + pathW + gap + cl * (bw + gap), cx = leftW + 80, rightX = cx + 80 + gap
  const width = rightX + cr * (bw + gap) + pathW + 20
  const rows = Math.max(b.threats.length, b.consequences.length, 1)
  const height = rows * rowH + 70, cy = 40 + rows * rowH / 2
  const rowY = (i: number, n: number) => 40 + (rows - n) * rowH / 2 + i * rowH + rowH / 2
  const pos = new Map<string, { x: number; y: number }>()
  const boxes: React.ReactNode[] = []
  const control = (x: Barrier, bx: number, y: number) => {
    const st = barrierState(x, today, windowMonths)
    pos.set(x.id, { x: bx + bw / 2, y })
    boxes.push(<g key={x.id} role="button" tabIndex={0} aria-label={`${x.side} control ${x.name}, ${st}${x.owner ? ', owner ' + x.owner : ', no owner'}`} onClick={() => onSelect(x.id)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') onSelect(x.id) }} style={{ cursor: 'pointer' }}>
      <rect x={bx} y={y - 30} width={bw} height={60} rx={6} fill={stateColour[st]} stroke={selected === x.id ? '#f8fafc' : '#94a3b8'} strokeWidth={selected === x.id ? 2.5 : 1} strokeDasharray={st === 'Not verified' ? '4 3' : undefined} />
      <text x={bx + 8} y={y - 12} fill="#f8fafc" fontSize={11}>{clip(x.name, 20)}</text>
      <text x={bx + 8} y={y + 4} fill="#cbd5e1" fontSize={10}>{st}</text>
      <text x={bx + 8} y={y + 19} fill="#94a3b8" fontSize={10}>{clip(x.owner || 'No owner', 20)}{x.escalation.length ? ` · ⚠${x.escalation.length}` : ''}</text>
    </g>)
  }
  b.threats.forEach((t, i) => {
    const y = rowY(i, b.threats.length)
    boxes.push(<g key={t.id}><line x1={20 + pathW} y1={y} x2={cx - 70} y2={cy} stroke="#64748b" /><rect x={20} y={y - 26} width={pathW} height={52} rx={6} fill="#1e293b" stroke="#fbbf24" /><text x={28} y={y + 4} fill="#fde68a" fontSize={11}>{clip(t.name, 23)}</text></g>)
    b.barriers.filter(x => x.side === 'Preventive' && x.pathId === t.id).forEach((x, k) => control(x, 20 + pathW + gap + k * (bw + gap), y + (cy - y) * (k + 1) / (cl + 2)))
  })
  b.consequences.forEach((c, i) => {
    const y = rowY(i, b.consequences.length), px = width - 20 - pathW
    boxes.push(<g key={c.id}><line x1={cx + 70} y1={cy} x2={px} y2={y} stroke="#64748b" /><rect x={px} y={y - 26} width={pathW} height={52} rx={6} fill="#1e293b" stroke="#fb7185" /><text x={px + 8} y={y + 4} fill="#fecdd3" fontSize={11}>{clip(c.name, 23)}</text></g>)
    b.barriers.filter(x => x.side === 'Mitigating' && x.pathId === c.id).forEach((x, k) => control(x, rightX + k * (bw + gap), cy + (y - cy) * (k + 1) / (cr + 2)))
  })
  const deps = b.barriers.flatMap(x => x.dependsOn.map(d => [pos.get(x.id), pos.get(d), x.id + d] as const)).filter(([a, z]) => a && z)
  return <div>
    <div className="flex flex-wrap gap-2 mb-2" role="group" aria-label="Diagram view">
      <button className="border rounded px-3 py-1" onClick={() => setView(v => ({ ...v, k: Math.min(3, v.k * 1.25) }))}>Zoom in</button>
      <button className="border rounded px-3 py-1" onClick={() => setView(v => ({ ...v, k: Math.max(0.4, v.k / 1.25) }))}>Zoom out</button>
      <button className="border rounded px-3 py-1" onClick={() => setView({ x: 0, y: 0, k: 1 })}>Reset view</button>
      <span className="text-xs text-slate-400 self-center">Drag to pan. Select a control to edit it.</span>
    </div>
    <div className="overflow-hidden border border-[#3b4c52] rounded bg-[#0b1215] touch-none" style={{ height: Math.min(560, height + 20) }}
      onPointerDown={e => { if ((e.target as Element).closest('[role=button]')) return; drag.current = { x: e.clientX - view.x, y: e.clientY - view.y }; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId) }}
      onPointerMove={e => { if (drag.current) { const d = drag.current; setView(v => ({ ...v, x: e.clientX - d.x, y: e.clientY - d.y })) } }}
      onPointerUp={() => { drag.current = null }}>
      <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="group" aria-label={'Bowtie diagram for ' + b.event}
        style={{ transform: `translate(${view.x}px,${view.y}px) scale(${view.k})`, transformOrigin: '0 0' }} fontFamily="system-ui, sans-serif">
        <rect width={width} height={height} fill="#0b1215" />
        <text x={20} y={22} fill="#fde68a" fontSize={12}>Threats → preventive controls</text>
        <text x={width - 20} y={22} fill="#fecdd3" fontSize={12} textAnchor="end">mitigating controls → consequences</text>
        {deps.map(([a, z, k]) => <path key={k} d={`M${a!.x} ${a!.y + 30} Q ${(a!.x + z!.x) / 2} ${Math.max(a!.y, z!.y) + 60} ${z!.x} ${z!.y + 30}`} fill="none" stroke="var(--l1-risk-accent)" strokeDasharray="3 3"><title>depends on</title></path>)}
        {boxes}
        <circle cx={cx} cy={cy} r={70} fill="#4c1d24" stroke="var(--l1-risk-accent)" strokeWidth={2} />
        {b.hazard && <text x={cx} y={cy - 22} fill="#fecdd3" fontSize={10} textAnchor="middle">{clip(b.hazard, 22)}</text>}
        <text x={cx} y={cy + 4} fill="#fff" fontSize={12} textAnchor="middle">{clip(b.event, 20)}</text>
        <text x={cx} y={cy + 22} fill="#fecdd3" fontSize={10} textAnchor="middle">central event</text>
        <g transform={`translate(20 ${height - 18})`} fontSize={10}>{(Object.keys(stateColour) as BarrierState[]).map((s, i) => <g key={s} transform={`translate(${i * 120} 0)`}><rect width={12} height={12} y={-10} fill={stateColour[s]} stroke="#94a3b8" /><text x={16} fill="#cbd5e1">{s}</text></g>)}</g>
      </svg>
    </div>
  </div>
}

export default function RiskBowtie() {
  const [data, setData] = useDraft<Bowties>('risk.bowties', emptyBowties())
  const [register] = useDraft<Register>('risk.register', emptyRegister())
  const [activeId, setActiveId] = useState('')
  const [selected, setSelected] = useState('')
  const [errors, setErrors] = useState<string[]>([])
  const [newPath, setNewPath] = useState({ threat: '', consequence: '' })
  const [fromRisk, setFromRisk] = useState('')
  const svgRef = useRef<SVGSVGElement>(null)
  const today = new Date()
  const active = data.items.find(b => b.id === activeId) ?? data.items[0] ?? null
  const barrier = active?.barriers.find(x => x.id === selected) ?? null

  function commit(next: Bowtie) {
    const parsed = bowtieSchema.safeParse(next)
    if (!parsed.success) { setErrors(parsed.error.issues.map(i => (i.path.join('.') || 'value') + ': ' + i.message)); return false }
    setErrors([]); setData(d => ({ ...d, items: d.items.map(b => b.id === next.id ? next : b) })); return true
  }
  function create() {
    const r = register.risks.find(x => x.id === fromRisk)
    const b: Bowtie = { id: uid(), riskId: r?.id ?? null, hazard: '', event: r ? (r.event.trim() || r.title) : 'New risk event',
      threats: r?.cause.trim() ? [{ id: uid(), name: clip(r.cause.trim(), 200) }] : [], consequences: r?.consequence.trim() ? [{ id: uid(), name: clip(r.consequence.trim(), 200) }] : [], barriers: [] }
    setData(d => ({ ...d, items: [...d.items, b] })); setActiveId(b.id); setSelected('')
  }
  function addPath(kind: 'threat' | 'consequence') {
    if (!active || !newPath[kind].trim()) return
    const item = { id: uid(), name: newPath[kind].trim() }
    if (commit(kind === 'threat' ? { ...active, threats: [...active.threats, item] } : { ...active, consequences: [...active.consequences, item] })) setNewPath(p => ({ ...p, [kind]: '' }))
  }
  function removePath(id: string) {
    if (!active) return
    const gone = new Set(active.barriers.filter(x => x.pathId === id).map(x => x.id))
    commit({ ...active, threats: active.threats.filter(t => t.id !== id), consequences: active.consequences.filter(c => c.id !== id),
      barriers: active.barriers.filter(x => !gone.has(x.id)).map(x => ({ ...x, dependsOn: x.dependsOn.filter(d => !gone.has(d)) })) })
  }
  function addControl(side: Barrier['side'], pathId: string) {
    if (!active) return
    const x: Barrier = { id: uid(), pathId, side, name: 'New control', owner: '', result: 'Not verified', verified: '', evidence: '', dependsOn: [], escalation: [] }
    if (commit({ ...active, barriers: [...active.barriers, x] })) setSelected(x.id)
  }
  const updateBarrier = (x: Barrier) => active && commit({ ...active, barriers: active.barriers.map(y => y.id === x.id ? x : y) })
  function exportSvg() {
    if (!svgRef.current || !active) return
    const clone = svgRef.current.cloneNode(true) as SVGSVGElement; clone.removeAttribute('style')
    download('bowtie-' + active.event.replace(/[^a-z0-9]+/gi, '-').toLowerCase() + '.svg', new XMLSerializer().serializeToString(clone), 'image/svg+xml')
  }
  function exportText() {
    if (!active) return
    const s = summariseBowtie(active, today, data.windowMonths)
    const line = (x: Barrier) => `  - ${x.name} · ${barrierState(x, today, data.windowMonths)} · owner ${x.owner || 'none'}${x.verified ? ' · verified ' + x.verified : ''}${x.evidence ? ' · evidence: ' + x.evidence : ''}${x.escalation.map(e => `\n      escalation: ${e.factor}${e.safeguard ? ' (safeguard: ' + e.safeguard + ')' : ' (no safeguard)'}`).join('')}`
    const text = [`Bowtie: ${active.event}`, ...(active.hazard ? [`Hazard: ${active.hazard}`] : []), `Verification window: ${data.windowMonths} months. A control counts as verified only with an effective result, a date in the window and evidence.`, '',
      ...active.threats.flatMap(t => [`Threat: ${t.name}`, ...active.barriers.filter(x => x.pathId === t.id).map(line)]), '',
      ...active.consequences.flatMap(c => [`Consequence: ${c.name}`, ...active.barriers.filter(x => x.pathId === c.id).map(line)]), '',
      `Controls verified: ${s.verified} of ${s.controls}. Failed: ${s.failed}.`, 'Findings:', ...s.findings.map(f => '  - ' + f)].join('\n')
    download('bowtie.txt', text, 'text/plain;charset=utf-8')
  }

  const summary = active ? summariseBowtie(active, today, data.windowMonths) : null
  const linked = active?.riskId ? register.risks.find(r => r.id === active.riskId) : null

  return <section className="px-4 py-6 md:px-8 text-[#eeeae2] text-sm">
    <div className="flex flex-wrap gap-3 items-end">
      <label className="text-sm">Bowtie<select className={field} value={active?.id ?? ''} onChange={e => { setActiveId(e.target.value); setSelected('') }}>{!data.items.length && <option value="">None yet</option>}{data.items.map(b => <option key={b.id} value={b.id}>{b.event}</option>)}</select></label>
      <label className="text-sm">Start from register risk<select className={field} value={fromRisk} onChange={e => setFromRisk(e.target.value)}><option value="">Blank</option>{register.risks.map(r => <option key={r.id} value={r.id}>{r.ref} · {r.title}</option>)}</select></label>
      <button className="bg-[#c9ded7] text-[#10171b] rounded px-4 py-2" disabled={data.items.length >= 20} onClick={create}>New bowtie</button>
      <label className="text-sm">Verification window (months)<input type="number" min={1} max={60} className={field + ' w-28'} value={data.windowMonths} onChange={e => { const v = Math.round(Number(e.target.value)); if (bowtiesSchema.shape.windowMonths.safeParse(v).success) setData(d => ({ ...d, windowMonths: v })) }} /></label>
    </div>
    <p className="text-xs text-slate-400 mt-2">Recording a control does not show that it works. A control counts as verified only when its result is Effective, the verification date falls inside the window and evidence is recorded.</p>
    {errors.length > 0 && <ul role="alert" className="text-rose-300 mt-2 list-disc pl-5">{errors.map(e => <li key={e}>{e}</li>)}</ul>}

    {!active && <p className="mt-6 text-slate-400">No bowtie yet. Start one blank or from a risk in the register.</p>}
    {active && summary && <>
      <div className="grid md:grid-cols-3 gap-3 mt-4">
        <label className="text-sm">Central event<input className={field} value={active.event} onChange={e => setData(d => ({ ...d, items: d.items.map(b => b.id === active.id ? { ...b, event: e.target.value } : b) }))} onBlur={() => commit({ ...active, event: active.event.trim() || 'Unnamed event' })} /></label>
        <label className="text-sm">Hazard or source<input className={field} value={active.hazard} maxLength={200} onChange={e => commit({ ...active, hazard: e.target.value })} /></label>
        <div className="text-sm">Linked risk<p className="mt-2">{linked ? `${linked.ref} · ${linked.title}` : 'None'}</p></div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
        {[['Threats', summary.threats], ['Consequences', summary.consequences], ['Controls verified', summary.verified + ' / ' + summary.controls], ['Failed controls', summary.failed]].map(([n, v]) =>
          <div key={n} className="border border-[#3b4c52] rounded-xl p-3"><p className="text-xs uppercase tracking-widest text-slate-400">{n}</p><p className="text-2xl tabular-nums">{v}</p></div>)}
      </div>
      <div className="mt-4"><Diagram b={active} today={today} windowMonths={data.windowMonths} selected={selected} onSelect={setSelected} svgRef={svgRef} /></div>
      <div className="flex flex-wrap gap-2 mt-3">
        <button className="border rounded px-4 py-2" onClick={exportSvg}>Export diagram (SVG)</button>
        <button className="border rounded px-4 py-2" onClick={exportText}>Export text</button>
        <button className="border rounded px-4 py-2 text-rose-300" onClick={() => { setData(d => ({ ...d, items: d.items.filter(b => b.id !== active.id) })); setActiveId(''); setSelected('') }}>Delete bowtie</button>
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mt-6">
        {(['threat', 'consequence'] as const).map(kind => {
          const list = kind === 'threat' ? active.threats : active.consequences, side = kind === 'threat' ? 'Preventive' : 'Mitigating'
          return <div key={kind}><h2 className="text-lg capitalize">{kind}s and {side.toLowerCase()} controls</h2>
            {list.map(p => <div key={p.id} className="border border-[#3b4c52] rounded p-3 mt-2">
              <div className="flex justify-between gap-2"><strong>{p.name}</strong><button className="text-xs underline" onClick={() => removePath(p.id)}>Remove</button></div>
              <ul className="mt-1">{active.barriers.filter(x => x.pathId === p.id).map(x => <li key={x.id}><button className="underline" onClick={() => setSelected(x.id)}>{x.name}</button> · {barrierState(x, today, data.windowMonths)}</li>)}</ul>
              <button className="text-xs border rounded px-2 py-1 mt-2" onClick={() => addControl(side, p.id)}>Add {side.toLowerCase()} control</button>
            </div>)}
            <div className="flex gap-2 mt-2"><input aria-label={'New ' + kind} placeholder={'New ' + kind} className={field + ' mt-0'} value={newPath[kind]} maxLength={200} onChange={e => setNewPath(v => ({ ...v, [kind]: e.target.value }))} onKeyDown={e => { if (e.key === 'Enter') addPath(kind) }} /><button className="border rounded px-3" onClick={() => addPath(kind)}>Add</button></div>
          </div>
        })}
      </div>

      {barrier && <div className="mt-6 border border-[#c9ded7] rounded-xl p-5" role="dialog" aria-label={'Edit control ' + barrier.name}>
        <h2 className="text-lg">{barrier.side} control</h2>
        <div className="grid md:grid-cols-3 gap-3 mt-2">
          <label>Control<input className={field} maxLength={200} value={barrier.name} onChange={e => { if (e.target.value.trim()) updateBarrier({ ...barrier, name: e.target.value }) }} /></label>
          <label>Owner<input className={field} maxLength={120} value={barrier.owner} onChange={e => updateBarrier({ ...barrier, owner: e.target.value })} /></label>
          <label>Verification result<select className={field} value={barrier.result} onChange={e => updateBarrier({ ...barrier, result: e.target.value as Barrier['result'] })}>{verification.map(v => <option key={v}>{v}</option>)}</select></label>
          <label>Verified on<input type="date" className={field} value={barrier.verified} onChange={e => updateBarrier({ ...barrier, verified: e.target.value })} /></label>
          <label className="md:col-span-2">Evidence<input className={field} maxLength={500} placeholder="Test report, inspection record, audit reference" value={barrier.evidence} onChange={e => updateBarrier({ ...barrier, evidence: e.target.value })} /></label>
        </div>
        <fieldset className="mt-3"><legend>Depends on</legend><div className="flex flex-wrap gap-3 mt-1">{active.barriers.filter(x => x.id !== barrier.id).map(x => <label key={x.id} className="flex items-center gap-1"><input type="checkbox" checked={barrier.dependsOn.includes(x.id)} onChange={e => updateBarrier({ ...barrier, dependsOn: e.target.checked ? [...barrier.dependsOn, x.id] : barrier.dependsOn.filter(d => d !== x.id) })} />{x.name}</label>)}{active.barriers.length < 2 && <span className="text-slate-400">No other controls.</span>}</div></fieldset>
        <fieldset className="mt-3"><legend>Escalation factors (conditions that can defeat this control)</legend>
          {barrier.escalation.map((e, k) => <div key={e.id} className="grid md:grid-cols-[1fr_1fr_auto] gap-2 mt-1">
            <input aria-label="Escalation factor" className={field} maxLength={200} value={e.factor} onChange={ev => { if (ev.target.value.trim()) updateBarrier({ ...barrier, escalation: barrier.escalation.map((y, j) => j === k ? { ...y, factor: ev.target.value } : y) }) }} />
            <input aria-label="Safeguard" placeholder="Safeguard" className={field} maxLength={200} value={e.safeguard} onChange={ev => updateBarrier({ ...barrier, escalation: barrier.escalation.map((y, j) => j === k ? { ...y, safeguard: ev.target.value } : y) })} />
            <button className="text-xs underline" onClick={() => updateBarrier({ ...barrier, escalation: barrier.escalation.filter((_, j) => j !== k) })}>Remove</button></div>)}
          <button className="text-xs border rounded px-2 py-1 mt-2" disabled={barrier.escalation.length >= 6} onClick={() => updateBarrier({ ...barrier, escalation: [...barrier.escalation, { id: uid(), factor: 'New escalation factor', safeguard: '' }] })}>Add escalation factor</button>
        </fieldset>
        <div className="flex gap-2 mt-4"><button className="border rounded px-4 py-2" onClick={() => setSelected('')}>Done</button>
          <button className="border rounded px-4 py-2 text-rose-300" onClick={() => { commit({ ...active, barriers: active.barriers.filter(x => x.id !== barrier.id).map(x => ({ ...x, dependsOn: x.dependsOn.filter(d => d !== barrier.id) })) }); setSelected('') }}>Delete control</button></div>
      </div>}

      <div className="mt-6"><h2 className="text-lg">Findings</h2>
        {summary.findings.length ? <ul className="list-disc pl-5 mt-2">{summary.findings.map(f => <li key={f}>{f}</li>)}</ul> : <p className="text-slate-400 mt-2">No gaps found in the recorded structure.</p>}</div>
    </>}
  </section>
}
