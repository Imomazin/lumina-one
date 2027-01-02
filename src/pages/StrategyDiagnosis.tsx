import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useDraft } from './useDraft'
import {
  emptyDiagnosis, profileFields, pestle, levels, timings, forces, capabilityAreas, stakeholderGroups, stances, canvasBlocks, quadrants, pairs,
  vrio, priority, gap, findings, countLabel, pluralOf, coherence, balance, readiness, optionFromTows,
  type Diagnosis, type Factor, type Resource, type Capability, type Stakeholder, type Finding, type FindingKind, type Quadrant,
} from '../core/calc/diagnosis'
import { emptyPortfolio, type Portfolio } from '../core/calc/options'
import type { Execution } from '../core/calc/execution'

const input = 'block w-full bg-[#10171b] border border-[#3b4c52] rounded p-2 mt-1'
const cellInput = 'w-full bg-[#10171b] border border-[#3b4c52] rounded p-1'
const card = 'border border-[#3b4c52] rounded-xl p-4'
const button = 'border rounded px-3 py-2'
const primary = 'bg-[#c9ded7] text-[#10171b] rounded px-4 py-2'
const uid = () => Math.random().toString(36).slice(2, 10)
const kindColour: Record<FindingKind, string> = { Strength: '#65cdbe', Weakness: '#ff978c', Opportunity: '#9fc3ff', Threat: '#f1c57b' }

const sections = [
  ['organisation', 'Organisation'], ['environment', 'External environment'], ['industry', 'Industry structure'], ['positioning', 'Competitive positioning'],
  ['resources', 'Resources'], ['capabilities', 'Capabilities'], ['model', 'Business model'], ['stakeholders', 'Customers and stakeholders'],
  ['coherence', 'Strategic coherence'], ['readiness', 'Ambidexterity and readiness'], ['tows', 'Findings and options'],
] as const
type Section = typeof sections[number][0]

const sources: Record<Section, string> = {
  organisation: 'Structured profile. Profiles are held per workspace and scenario, so organisations in different workspaces do not share data.',
  environment: 'Environmental scanning after Aguilar, Scanning the Business Environment (1967); PESTLE is the common extended form.',
  industry: 'Porter, How Competitive Forces Shape Strategy, Harvard Business Review (1979), updated as The Five Competitive Forces That Shape Strategy (2008).',
  positioning: 'Strategy canvas from Kim and Mauborgne, Blue Ocean Strategy (2005). Offering levels are your relative assessment from 1 (low) to 5 (high).',
  resources: 'VRIO after Barney, Firm Resources and Sustained Competitive Advantage, Journal of Management 17(1) (1991), with the implications table in Barney and Hesterly, Strategic Management and Competitive Advantage.',
  capabilities: 'Capability gap assessment. Levels are your judgement from 1 (absent) to 5 (leading) against what the strategy requires; this is not a validated maturity model. Innovation and digital capabilities are assessed here by area.',
  model: 'Business Model Canvas from Osterwalder and Pigneur, Business Model Generation (2010).',
  stakeholders: 'Power and interest grid commonly attributed to Mendelow. Customers are recorded as a stakeholder group.',
  coherence: 'Choice cascade from Lafley and Martin, Playing to Win (2013). Checks are mechanical: they find gaps and contradictions in what is recorded, not the quality of the strategy.',
  readiness: 'Exploration and exploitation after March, Organization Science 2(1) (1991), and O\'Reilly and Tushman, The Ambidextrous Organization, Harvard Business Review (2004). No target balance is assumed.',
  tows: 'TOWS matrix from Weihrich, The TOWS Matrix: A Tool for Situational Analysis, Long Range Planning 15(2) (1982).',
}

function Lines({ label, value, onCommit }: { label: string; value: string[]; onCommit: (v: string[]) => void }) {
  const [text, setText] = useState(value.join('\n'))
  const [last, setLast] = useState(value)
  if (value !== last) { setLast(value); setText(value.join('\n')) }
  return <label className="text-sm block">{label}<span className="text-slate-400 text-xs"> · one per line</span>
    <textarea rows={3} className={input} value={text} onChange={e => setText(e.target.value)} onBlur={() => onCommit(text.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 40).map(x => x.slice(0, 200)))} /></label>
}

function Select<T extends string>({ label, value, options, onChange, hideLabel }: { label: string; value: T; options: readonly T[]; onChange: (v: T) => void; hideLabel?: boolean }) {
  return <label className="text-sm block"><span className={hideLabel ? 'sr-only' : ''}>{label}</span>
    <select aria-label={hideLabel ? label : undefined} className={hideLabel ? cellInput : input} value={value} onChange={e => onChange(e.target.value as T)}>{options.map(o => <option key={o}>{o}</option>)}</select></label>
}

function Canvas({ d }: { d: Diagnosis }) {
  const { factors, players, levels: lv } = d.canvas
  if (!factors.length || !players.length) return null
  const w = 560 / Math.max(1, factors.length - 1)
  const x = (j: number) => 50 + j * (factors.length > 1 ? w : 0), y = (v: number) => 170 - (v - 1) / 4 * 140
  const colours = ['#c9ded7', '#ff978c', '#9fc3ff', '#f1c57b', '#c4a7ff', '#65cdbe']
  return <figure className="mt-3">
    <svg viewBox="0 0 640 230" className="w-full" role="img" aria-label={'Strategy canvas: ' + players.map(p => p.name + ' ' + factors.map(f => f.name + ' ' + (lv[p.id]?.[f.id] ?? 'not rated')).join(', ')).join('; ')}>
      {[1, 2, 3, 4, 5].map(v => <g key={v}><line x1="40" x2="620" y1={y(v)} y2={y(v)} stroke="#ffffff22" /><text x="30" y={y(v) + 4} fill="#cbd5e1" fontSize="11" textAnchor="end">{v}</text></g>)}
      {players.map((p, k) => { const pts = factors.map((f, j) => lv[p.id]?.[f.id] ? `${x(j)},${y(lv[p.id][f.id])}` : null).filter(Boolean).join(' '); return <polyline key={p.id} fill="none" stroke={colours[k % 6]} strokeWidth={p.own ? 3 : 1.5} strokeDasharray={p.own ? undefined : '5 3'} points={pts} /> })}
      {factors.map((f, j) => <text key={f.id} x={x(j)} y="200" fill="#cbd5e1" fontSize="11" textAnchor="middle">{f.name.length > 16 ? f.name.slice(0, 15) + '…' : f.name}</text>)}
    </svg>
    <figcaption className="flex flex-wrap gap-4 text-xs">{players.map((p, k) => <span key={p.id} style={{ color: colours[k % 6] }}>{p.name}{p.own ? ' (us)' : ''}</span>)}</figcaption>
  </figure>
}

export default function StrategyDiagnosis() {
  const [d, setD] = useDraft<Diagnosis | null>('strategy.diagnosis', null)
  const [portfolio, setPortfolio] = useDraft<Portfolio | null>('strategy.portfolio', null)
  const [execution] = useDraft<Execution | null>('strategy.execution', null)
  const [section, setSection] = useState<Section>('organisation')
  const [draft, setDraft] = useState<{ quadrant: Quadrant; text: string; findingIds: string[] }>({ quadrant: 'SO', text: '', findingIds: [] })
  const [message, setMessage] = useState('')

  if (!d) return <section className="lr-register px-4 py-6 md:px-8 text-[#eeeae2] text-sm max-w-3xl">
    <h2 className="text-2xl">Strategic diagnosis</h2>
    <p className="mt-2 text-slate-300">Profile the organisation, then assess its environment, industry, position, resources, capabilities, business model and stakeholders with established frameworks. Findings from each framework feed a TOWS matrix, and each TOWS strategy can become an option in the portfolio.</p>
    <button className={primary + ' mt-5'} onClick={() => setD(emptyDiagnosis())}>Start the diagnosis</button>
  </section>

  const set = (patch: Partial<Diagnosis>) => setD({ ...d, ...patch })
  const all = findings(d)
  const coh = coherence(d)
  const issues = coh.missing.length + coh.weakCapabilities.length + coh.unaddressed.length + coh.staleLinks + coh.unrelated.length
  const factorRow = (f: Factor, patch: Partial<Factor>) => set({ factors: d.factors.map(x => x.id === f.id ? { ...x, ...patch } : x) })
  const resRow = (r: Resource, patch: Partial<Resource>) => set({ resources: d.resources.map(x => x.id === r.id ? { ...x, ...patch } : x) })
  const capRow = (c: Capability, patch: Partial<Capability>) => set({ capabilities: d.capabilities.map(x => x.id === c.id ? { ...x, ...patch } : x) })
  const stkRow = (s: Stakeholder, patch: Partial<Stakeholder>) => set({ stakeholders: d.stakeholders.map(x => x.id === s.id ? { ...x, ...patch } : x) })
  const del = (label: string, act: () => void) => <button className="underline text-xs text-rose-300 whitespace-nowrap" onClick={() => { if (window.confirm('Delete ' + label + '?')) act() }}>Delete</button>
  const count = (kind: FindingKind) => all.filter(f => f.kind === kind).length

  const createOption = (tId: string) => {
    const t = d.tows.find(x => x.id === tId)
    if (!t) return
    const p = portfolio ?? emptyPortfolio()
    if (p.options.length >= 16) { setMessage('The portfolio already holds 16 options, its limit.'); return }
    const o = optionFromTows(t, d, uid(), p.criteria)
    setPortfolio({ ...p, options: [...p.options, o] })
    set({ tows: d.tows.map(x => x.id === tId ? { ...x, optionId: o.id } : x) })
    setMessage(`Option "${o.name}" added to the portfolio with neutral ratings. Assess it on the Options and portfolio tab.`)
  }

  const bal = balance(portfolio, execution)
  const ready = readiness(execution)

  const body: Record<Section, React.JSX.Element> = {
    organisation: <div className="grid md:grid-cols-2 gap-3">
      <label className="text-sm block">Organisation name<input className={input} value={d.profile.name} maxLength={120} onChange={e => set({ profile: { ...d.profile, name: e.target.value } })} /></label>
      <label className="text-sm block">Sector<input className={input} value={d.profile.sector} maxLength={120} onChange={e => set({ profile: { ...d.profile, sector: e.target.value } })} /></label>
      <label className="text-sm block md:col-span-2">Summary<textarea rows={2} className={input} value={d.profile.summary} maxLength={1000} onChange={e => set({ profile: { ...d.profile, summary: e.target.value } })} /></label>
      {profileFields.map(([k, n]) => <Lines key={k} label={n} value={d.profile[k]} onCommit={v => set({ profile: { ...d.profile, [k]: v } })} />)}
    </div>,

    environment: <>
      <div className="overflow-x-auto"><table className="w-full min-w-[56rem]"><thead><tr className="text-left text-slate-300"><th className="p-1">Factor</th><th className="p-1">Category</th><th className="p-1">Effect</th><th className="p-1">Impact</th><th className="p-1">Timing</th><th className="p-1">Evidence</th><th className="p-1" /></tr></thead>
        <tbody>{d.factors.map((f, j) => <tr key={f.id} className="border-t border-[#3b4c52] align-top">
          <td className="p-1 w-1/3"><input aria-label={'Factor ' + (j + 1)} className={cellInput} value={f.description} maxLength={300} onChange={e => factorRow(f, { description: e.target.value })} /></td>
          <td className="p-1"><Select hideLabel label={'Category of factor ' + (j + 1)} value={f.category} options={pestle} onChange={v => factorRow(f, { category: v })} /></td>
          <td className="p-1"><Select hideLabel label={'Effect of factor ' + (j + 1)} value={f.effect} options={['Opportunity', 'Threat'] as const} onChange={v => factorRow(f, { effect: v })} /></td>
          <td className="p-1"><Select hideLabel label={'Impact of factor ' + (j + 1)} value={f.impact} options={levels} onChange={v => factorRow(f, { impact: v })} /></td>
          <td className="p-1"><Select hideLabel label={'Timing of factor ' + (j + 1)} value={f.timing} options={timings} onChange={v => factorRow(f, { timing: v })} /></td>
          <td className="p-1"><input aria-label={'Evidence for factor ' + (j + 1)} className={cellInput} value={f.evidence} maxLength={500} onChange={e => factorRow(f, { evidence: e.target.value })} /></td>
          <td className="p-1">{del('this factor', () => set({ factors: d.factors.filter(x => x.id !== f.id), key: d.key.filter(k => k !== 'env:' + f.id) }))}</td></tr>)}</tbody></table></div>
      <button className={button + ' mt-3'} disabled={d.factors.length >= 40} onClick={() => set({ factors: [...d.factors, { id: uid(), category: 'Economic', description: 'New factor', effect: 'Threat', impact: 'Medium', timing: 'Within 3 years', evidence: '' }] })}>Add factor</button>
      {d.factors.length > 0 && <div className="grid sm:grid-cols-3 lg:grid-cols-6 gap-2 mt-4">{pestle.map(c => { const fs = d.factors.filter(f => f.category === c); return <div key={c} className="border border-[#3b4c52] rounded p-2"><p className="text-xs uppercase tracking-wider text-slate-400">{c}</p>
        <p className="mt-1"><span style={{ color: kindColour.Opportunity }}>{fs.filter(f => f.effect === 'Opportunity').length} opportunities</span> · <span style={{ color: kindColour.Threat }}>{fs.filter(f => f.effect === 'Threat').length} threats</span></p>
        <p className="text-xs text-slate-400">{fs.filter(f => f.impact === 'High').length} high impact</p></div> })}</div>}
    </>,

    industry: <>
      <div className="space-y-3">{forces.map(name => { const f = d.forces[name]; const setF = (patch: Partial<typeof f>) => set({ forces: { ...d.forces, [name]: { ...f, ...patch } } })
        return <div key={name} className="grid md:grid-cols-[16rem_9rem_1fr_1fr] gap-2 items-start border-t border-[#3b4c52] pt-2">
          <p className="pt-2">{name}</p>
          <label className="text-sm"><span className="sr-only">{'Level of ' + name}</span><select aria-label={'Level of ' + name} className={cellInput} value={f.level ?? ''} onChange={e => setF({ level: (e.target.value || null) as typeof f.level })}><option value="">Not rated</option>{levels.map(l => <option key={l}>{l}</option>)}</select></label>
          <textarea aria-label={'Drivers of ' + name} placeholder="Drivers" rows={2} className={cellInput} value={f.drivers} maxLength={600} onChange={e => setF({ drivers: e.target.value })} />
          <textarea aria-label={'Evidence for ' + name} placeholder="Evidence" rows={2} className={cellInput} value={f.evidence} maxLength={500} onChange={e => setF({ evidence: e.target.value })} />
        </div> })}</div>
      <svg viewBox="0 0 600 160" className="w-full mt-4" role="img" aria-label={'Force levels: ' + forces.map(f => f + ' ' + (d.forces[f].level ?? 'not rated')).join(', ')}>
        {forces.map((f, j) => { const lv = d.forces[f].level; const h = lv === 'High' ? 100 : lv === 'Medium' ? 65 : lv === 'Low' ? 30 : 0
          return <g key={f}><rect x={30 + j * 115} y={120 - h} width="70" height={Math.max(1, h)} rx="3" fill={lv === 'High' ? '#ff978c' : lv === 'Medium' ? '#f1c57b' : '#65cdbe'} opacity={lv ? 1 : 0.2} />
            <text x={65 + j * 115} y="140" fill="#cbd5e1" fontSize="10" textAnchor="middle">{f.replace('Bargaining power of ', 'Power of ').replace('Threat of ', '').replace(' among existing competitors', '')}</text>
            <text x={65 + j * 115} y={114 - h} fill="#eeeae2" fontSize="11" textAnchor="middle">{lv ?? 'not rated'}</text></g> })}
      </svg>
      <p className="text-xs text-slate-400">High forces become threats and low forces become opportunities in the findings. No overall attractiveness score is calculated.</p>
    </>,

    positioning: <>
      <div className="grid md:grid-cols-2 gap-4">
        <div><h4 className="font-semibold">Competing factors</h4>
          {d.canvas.factors.map(f => <div key={f.id} className="flex gap-2 mt-1"><input aria-label="Competing factor" className={cellInput} value={f.name} maxLength={60} onChange={e => set({ canvas: { ...d.canvas, factors: d.canvas.factors.map(x => x.id === f.id ? { ...x, name: e.target.value } : x) } })} />
            {del('this factor', () => set({ canvas: { ...d.canvas, factors: d.canvas.factors.filter(x => x.id !== f.id), levels: Object.fromEntries(Object.entries(d.canvas.levels).map(([p, row]) => [p, Object.fromEntries(Object.entries(row).filter(([k]) => k !== f.id))])) } }))}</div>)}
          <button className={button + ' mt-2'} disabled={d.canvas.factors.length >= 12} onClick={() => set({ canvas: { ...d.canvas, factors: [...d.canvas.factors, { id: uid(), name: 'Factor ' + (d.canvas.factors.length + 1) }] } })}>Add factor</button></div>
        <div><h4 className="font-semibold">Players</h4>
          {d.canvas.players.map(p => <div key={p.id} className="flex gap-2 mt-1 items-center"><input aria-label="Player" className={cellInput} value={p.name} maxLength={60} onChange={e => set({ canvas: { ...d.canvas, players: d.canvas.players.map(x => x.id === p.id ? { ...x, name: e.target.value } : x) } })} />
            <span className="text-xs text-slate-400 whitespace-nowrap">{p.own ? 'Us' : ''}</span>
            {del('this player', () => { const { [p.id]: _gone, ...rest } = d.canvas.levels; set({ canvas: { ...d.canvas, players: d.canvas.players.filter(x => x.id !== p.id), levels: rest } }) })}</div>)}
          <div className="flex flex-wrap gap-2 mt-2">
            {!d.canvas.players.some(p => p.own) && <button className={button} onClick={() => set({ canvas: { ...d.canvas, players: [{ id: uid(), name: d.profile.name || 'Our offer', own: true }, ...d.canvas.players].slice(0, 6) } })}>Add our offer</button>}
            <button className={button} disabled={d.canvas.players.length >= 6} onClick={() => set({ canvas: { ...d.canvas, players: [...d.canvas.players, { id: uid(), name: 'Competitor', own: false }] } })}>Add competitor</button>
            {d.profile.competitors.some(c => !d.canvas.players.some(p => p.name === c)) && <button className={button} onClick={() => set({ canvas: { ...d.canvas, players: [...d.canvas.players, ...d.profile.competitors.filter(c => !d.canvas.players.some(p => p.name === c)).map(c => ({ id: uid(), name: c.slice(0, 60), own: false }))].slice(0, 6) } })}>Add competitors from the profile</button>}
          </div></div>
      </div>
      {d.canvas.factors.length > 0 && d.canvas.players.length > 0 && <div className="overflow-x-auto mt-4"><table className="min-w-[30rem]"><thead><tr className="text-left text-slate-300"><th className="p-1">Player</th>{d.canvas.factors.map(f => <th key={f.id} className="p-1">{f.name}</th>)}</tr></thead>
        <tbody>{d.canvas.players.map(p => <tr key={p.id} className="border-t border-[#3b4c52]"><th scope="row" className="text-left p-1 font-normal">{p.name}</th>{d.canvas.factors.map(f => <td key={f.id} className="p-1">
          <select aria-label={`${p.name} on ${f.name}`} className={cellInput} value={d.canvas.levels[p.id]?.[f.id] ?? ''} onChange={e => { const row = { ...(d.canvas.levels[p.id] ?? {}) }; if (e.target.value) row[f.id] = Number(e.target.value); else delete row[f.id]; set({ canvas: { ...d.canvas, levels: { ...d.canvas.levels, [p.id]: row } } }) }}>
            <option value="">–</option>{[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n}</option>)}</select></td>)}</tr>)}</tbody></table></div>}
      <Canvas d={d} />
    </>,

    resources: <>
      <div className="overflow-x-auto"><table className="w-full min-w-[52rem]"><thead><tr className="text-left text-slate-300"><th className="p-1">Resource</th><th className="p-1">Kind</th><th className="p-1">Valuable</th><th className="p-1">Rare</th><th className="p-1">Costly to imitate</th><th className="p-1">Organised to exploit</th><th className="p-1">Implication</th><th className="p-1">Evidence</th><th className="p-1" /></tr></thead>
        <tbody>{d.resources.map(r => <tr key={r.id} className="border-t border-[#3b4c52] align-top">
          <td className="p-1"><input aria-label="Resource name" className={cellInput} value={r.name} maxLength={120} onChange={e => resRow(r, { name: e.target.value })} /></td>
          <td className="p-1"><Select hideLabel label={'Kind of ' + r.name} value={r.kind} options={['Tangible', 'Intangible', 'Capability'] as const} onChange={v => resRow(r, { kind: v })} /></td>
          {(['valuable', 'rare', 'inimitable', 'organised'] as const).map(k => <td key={k} className="p-1 text-center"><input type="checkbox" aria-label={`${r.name} ${k}`} checked={r[k]} onChange={e => resRow(r, { [k]: e.target.checked })} /></td>)}
          <td className="p-1">{vrio(r)}</td>
          <td className="p-1"><input aria-label={'Evidence for ' + r.name} className={cellInput} value={r.evidence} maxLength={500} onChange={e => resRow(r, { evidence: e.target.value })} /></td>
          <td className="p-1">{del(r.name, () => set({ resources: d.resources.filter(x => x.id !== r.id), key: d.key.filter(k => k !== 'res:' + r.id) }))}</td></tr>)}</tbody></table></div>
      <button className={button + ' mt-3'} disabled={d.resources.length >= 30} onClick={() => set({ resources: [...d.resources, { id: uid(), name: 'New resource', kind: 'Intangible', valuable: false, rare: false, inimitable: false, organised: false, evidence: '' }] })}>Add resource</button>
      <p className="text-xs text-slate-400 mt-2">Each answer is asked only if the one before it is yes: not valuable is a disadvantage, valuable but common is parity, rare but easy to copy is a temporary advantage, hard to copy but not organised is an unused advantage, and all four is a sustained advantage.</p>
    </>,

    capabilities: <>
      <div className="overflow-x-auto"><table className="w-full min-w-[52rem]"><thead><tr className="text-left text-slate-300"><th className="p-1">Capability</th><th className="p-1">Area</th><th className="p-1">Current</th><th className="p-1">Required</th><th className="p-1">Gap</th><th className="p-1">Criticality</th><th className="p-1">Evidence</th><th className="p-1" /></tr></thead>
        <tbody>{d.capabilities.map(c => <tr key={c.id} className="border-t border-[#3b4c52] align-top">
          <td className="p-1"><input aria-label="Capability name" className={cellInput} value={c.name} maxLength={120} onChange={e => capRow(c, { name: e.target.value })} /></td>
          <td className="p-1"><Select hideLabel label={'Area of ' + c.name} value={c.area} options={capabilityAreas} onChange={v => capRow(c, { area: v })} /></td>
          {(['current', 'required'] as const).map(k => <td key={k} className="p-1"><select aria-label={`${k === 'current' ? 'Current' : 'Required'} level of ${c.name}`} className={cellInput} value={c[k]} onChange={e => capRow(c, { [k]: Number(e.target.value) })}>{[1, 2, 3, 4, 5].map(n => <option key={n}>{n}</option>)}</select></td>)}
          <td className={'p-1 tabular-nums ' + (gap(c) >= 2 ? 'text-rose-300' : gap(c) > 0 ? 'text-amber-300' : 'text-emerald-300')}>{gap(c) > 0 ? gap(c) : 'None'}</td>
          <td className="p-1"><Select hideLabel label={'Criticality of ' + c.name} value={c.criticality} options={levels} onChange={v => capRow(c, { criticality: v })} /></td>
          <td className="p-1"><input aria-label={'Evidence for ' + c.name} className={cellInput} value={c.evidence} maxLength={500} onChange={e => capRow(c, { evidence: e.target.value })} /></td>
          <td className="p-1">{del(c.name, () => set({ capabilities: d.capabilities.filter(x => x.id !== c.id), choices: { ...d.choices, capabilityIds: d.choices.capabilityIds.filter(x => x !== c.id) }, key: d.key.filter(k => k !== 'cap:' + c.id) }))}</td></tr>)}</tbody></table></div>
      <button className={button + ' mt-3'} disabled={d.capabilities.length >= 30} onClick={() => set({ capabilities: [...d.capabilities, { id: uid(), name: 'New capability', area: 'Operations', current: 3, required: 3, criticality: 'Medium', evidence: '' }] })}>Add capability</button>
      {d.capabilities.length > 0 && <div className="grid sm:grid-cols-3 lg:grid-cols-7 gap-2 mt-4">{capabilityAreas.map(a => { const cs = d.capabilities.filter(c => c.area === a); return <div key={a} className="border border-[#3b4c52] rounded p-2"><p className="text-xs uppercase tracking-wider text-slate-400">{a}</p>
        <p className="mt-1">{cs.length} assessed</p><p className={cs.some(c => gap(c) >= 2) ? 'text-rose-300' : 'text-slate-400'}>{cs.filter(c => gap(c) > 0).length} with a gap</p></div> })}</div>}
    </>,

    model: <div className="grid md:grid-cols-3 gap-3">{canvasBlocks.map(([k, n]) => <label key={k} className="text-sm block">{n}<textarea rows={4} className={input} value={d.businessModel[k]} maxLength={800} onChange={e => set({ businessModel: { ...d.businessModel, [k]: e.target.value } })} /></label>)}</div>,

    stakeholders: <>
      <div className="overflow-x-auto"><table className="w-full min-w-[52rem]"><thead><tr className="text-left text-slate-300"><th className="p-1">Stakeholder</th><th className="p-1">Group</th><th className="p-1">Power</th><th className="p-1">Interest</th><th className="p-1">Stance</th><th className="p-1">Priority</th><th className="p-1">Needs and expectations</th><th className="p-1" /></tr></thead>
        <tbody>{d.stakeholders.map(s => <tr key={s.id} className="border-t border-[#3b4c52] align-top">
          <td className="p-1"><input aria-label="Stakeholder name" className={cellInput} value={s.name} maxLength={120} onChange={e => stkRow(s, { name: e.target.value })} /></td>
          <td className="p-1"><Select hideLabel label={'Group of ' + s.name} value={s.group} options={stakeholderGroups} onChange={v => stkRow(s, { group: v })} /></td>
          <td className="p-1"><Select hideLabel label={'Power of ' + s.name} value={s.power} options={['Low', 'High'] as const} onChange={v => stkRow(s, { power: v })} /></td>
          <td className="p-1"><Select hideLabel label={'Interest of ' + s.name} value={s.interest} options={['Low', 'High'] as const} onChange={v => stkRow(s, { interest: v })} /></td>
          <td className="p-1"><Select hideLabel label={'Stance of ' + s.name} value={s.stance} options={stances} onChange={v => stkRow(s, { stance: v })} /></td>
          <td className="p-1">{priority(s)}</td>
          <td className="p-1"><input aria-label={'Needs of ' + s.name} className={cellInput} value={s.needs} maxLength={500} onChange={e => stkRow(s, { needs: e.target.value })} /></td>
          <td className="p-1">{del(s.name, () => set({ stakeholders: d.stakeholders.filter(x => x.id !== s.id), key: d.key.filter(k => k !== 'stk:' + s.id) }))}</td></tr>)}</tbody></table></div>
      <button className={button + ' mt-3'} disabled={d.stakeholders.length >= 30} onClick={() => set({ stakeholders: [...d.stakeholders, { id: uid(), name: 'New stakeholder', group: 'Customer', power: 'Low', interest: 'High', stance: 'Neutral', needs: '' }] })}>Add stakeholder</button>
      {d.stakeholders.length > 0 && <div className="grid grid-cols-2 gap-2 mt-4 max-w-2xl" role="img" aria-label="Power and interest grid">{(['Keep satisfied', 'Manage closely', 'Monitor', 'Keep informed'] as const).map(q => <div key={q} className="border border-[#3b4c52] rounded p-2 min-h-20"><p className="text-xs uppercase tracking-wider text-slate-400">{q}</p>
        <p className="mt-1">{d.stakeholders.filter(s => priority(s) === q).map(s => s.name + (s.stance === 'Opposed' ? ' (opposed)' : '')).join(', ') || '–'}</p></div>)}</div>}
      <p className="text-xs text-slate-400 mt-2">Top row: high power. Right column: high interest. Opposed stakeholders with high power become threats in the findings.</p>
    </>,

    coherence: <>
      <div className="grid md:grid-cols-2 gap-3">
        {([['aspiration', 'Winning aspiration'], ['whereToPlay', 'Where to play'], ['howToWin', 'How to win'], ['systems', 'Management systems']] as const).map(([k, n]) =>
          <label key={k} className="text-sm block">{n}<textarea rows={3} className={input} value={d.choices[k]} maxLength={800} onChange={e => set({ choices: { ...d.choices, [k]: e.target.value } })} /></label>)}
      </div>
      <fieldset className="mt-3"><legend className="text-sm">Capabilities the strategy relies on</legend>
        {d.capabilities.length ? <div className="flex flex-wrap gap-3 mt-1">{d.capabilities.map(c => <label key={c.id} className="flex items-center gap-2"><input type="checkbox" checked={d.choices.capabilityIds.includes(c.id)} onChange={e => set({ choices: { ...d.choices, capabilityIds: e.target.checked ? [...d.choices.capabilityIds, c.id] : d.choices.capabilityIds.filter(x => x !== c.id) } })} />{c.name}</label>)}</div>
          : <p className="text-slate-400 mt-1">Assess capabilities first.</p>}</fieldset>
      <div className={'mt-4 rounded-xl p-3 border ' + (issues ? 'border-amber-600' : 'border-emerald-700')} role="status">
        <p><b>{issues ? issues + ' coherence issue' + (issues === 1 ? '' : 's') : 'No coherence issues found.'}</b></p>
        <ul className="mt-1 space-y-1 text-amber-300">
          {coh.missing.length > 0 && <li>Not answered: {coh.missing.join(', ')}</li>}
          {coh.weakCapabilities.map(c => <li key={c}>The strategy relies on {c}</li>)}
          {coh.unaddressed.map(f => <li key={f.id}>Key {f.kind.toLowerCase()} not addressed by any TOWS strategy: {f.text}</li>)}
          {coh.staleLinks > 0 && <li>{coh.staleLinks} TOWS link{coh.staleLinks === 1 ? '' : 's'} to findings that no longer exist</li>}
          {coh.unrelated.map(t => <li key={t}>TOWS strategy cites findings outside its quadrant: {t}</li>)}
        </ul></div>
    </>,

    readiness: <div className="grid lg:grid-cols-2 gap-4">
      <div><h4 className="font-semibold">Exploration and exploitation</h4>
        {!portfolio?.options.length && !execution?.initiatives.length ? <p className="text-slate-400 mt-1">Add options on the Options and portfolio tab and initiatives on the Execution register tab to see the balance.</p> : <>
          <table className="w-full mt-2 tabular-nums"><thead><tr className="text-left text-slate-300"><th className="p-1">Horizon</th><th className="p-1 text-right">Options</th><th className="p-1 text-right">Approved funding ({execution?.fundingUnit ?? '£m'})</th><th className="p-1 text-right">Share of funding</th></tr></thead>
            <tbody>{bal.rows.map(r => <tr key={r.horizon} className="border-t border-[#3b4c52]"><td className="p-1">{r.horizon}</td><td className="p-1 text-right">{r.options}</td><td className="p-1 text-right">{r.funding.toFixed(1)}</td><td className="p-1 text-right">{bal.totalFunding ? (r.funding / bal.totalFunding * 100).toFixed(0) + '%' : '–'}</td></tr>)}
              {bal.unlinkedFunding > 0 && <tr className="border-t border-[#3b4c52] text-amber-300"><td className="p-1">Not linked to an option</td><td /><td className="p-1 text-right">{bal.unlinkedFunding.toFixed(1)}</td><td className="p-1 text-right">{(bal.unlinkedFunding / bal.totalFunding * 100).toFixed(0)}%</td></tr>}</tbody></table>
          <p className="text-xs text-slate-400 mt-1">Core options exploit the current business; adjacent and transformational options explore. Funding counts approved and in-delivery initiatives by the horizon of their linked option.</p></>}
        <label className="text-sm block mt-3">How exploration and exploitation are organised<textarea rows={3} className={input} value={d.ambidexterity} maxLength={800} onChange={e => set({ ambidexterity: e.target.value })} placeholder="Separate units, shared leadership, time allocation, funding rules" /></label>
      </div>
      <div><h4 className="font-semibold">Execution readiness</h4>
        {!ready.length ? <p className="text-slate-400 mt-1">Start the execution register to see readiness.</p> :
          <ul className="mt-2 space-y-1">{ready.map(r => <li key={r.item} className="flex justify-between gap-3 border-t border-[#3b4c52] pt-1"><span>{r.item}</span><span className={'tabular-nums ' + (r.of && r.met < r.of ? 'text-amber-300' : 'text-emerald-300')}>{r.of ? `${r.met} of ${r.of}` : 'None recorded'}</span></li>)}</ul>}
        <Link to="/app/strategic-studio/execution" className="underline text-xs mt-2 inline-block">Open the execution register</Link>
      </div>
    </div>,

    tows: <>
      <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-3">{(['Strength', 'Weakness', 'Opportunity', 'Threat'] as const).map(k => <div key={k} className="border border-[#3b4c52] rounded p-2">
        <p className="text-xs uppercase tracking-wider" style={{ color: kindColour[k] }}>{pluralOf(k)} · {count(k)}</p>
        <ul className="mt-1 space-y-1">{all.filter(f => f.kind === k).map(f => <li key={f.id} className="flex gap-2 items-start"><input type="checkbox" className="mt-1" aria-label={'Key finding: ' + f.text} checked={d.key.includes(f.id)} onChange={e => set({ key: e.target.checked ? [...d.key, f.id] : d.key.filter(x => x !== f.id) })} />
          <span>{f.text}<span className="block text-xs text-slate-400">{f.source}</span>{f.id.startsWith('man:') && del('this finding', () => set({ findings: d.findings.filter(x => 'man:' + x.id !== f.id), key: d.key.filter(x => x !== f.id) }))}</span></li>)}</ul></div>)}</div>
      <p className="text-xs text-slate-400 mt-2">Tick the findings that matter most. Key findings that no TOWS strategy addresses are reported under strategic coherence.</p>
      <ManualFinding onAdd={f => set({ findings: [...d.findings, f] })} disabled={d.findings.length >= 30} />

      <h4 className="font-semibold mt-5">TOWS strategies</h4>
      <div className="grid md:grid-cols-2 gap-3 mt-2">{quadrants.map(q => <div key={q} className="border border-[#3b4c52] rounded p-2">
        <p className="text-xs uppercase tracking-wider text-slate-400">{q} · {pluralOf(pairs[q][0])} with {pluralOf(pairs[q][1])}</p>
        <ul className="mt-1 space-y-2">{d.tows.filter(t => t.quadrant === q).map(t => { const option = portfolio?.options.find(o => o.id === t.optionId); return <li key={t.id} className="border-t border-[#3b4c52] pt-1">
          <p>{t.text}</p><p className="text-xs text-slate-400">{t.findingIds.map(x => all.find(f => f.id === x)?.text ?? 'Removed finding').join(' · ')}</p>
          <div className="flex gap-3 mt-1">{option ? <Link className="underline text-xs" to="/app/strategic-studio/options">Option: {option.name}</Link> : <button className="underline text-xs" onClick={() => createOption(t.id)}>Create option</button>}
            {del('this strategy', () => set({ tows: d.tows.filter(x => x.id !== t.id) }))}</div></li> })}</ul></div>)}</div>
      <div className={card + ' mt-3'}><h4 className="font-semibold">Add a TOWS strategy</h4>
        <div className="flex flex-wrap gap-3 items-end mt-2">
          <Select label="Quadrant" value={draft.quadrant} options={quadrants} onChange={v => setDraft({ ...draft, quadrant: v, findingIds: [] })} />
          <label className="text-sm block flex-1 min-w-60">Strategy<input className={input} value={draft.text} maxLength={400} onChange={e => setDraft({ ...draft, text: e.target.value })} /></label>
        </div>
        <fieldset className="mt-2"><legend className="text-sm">Findings it draws on ({pairs[draft.quadrant].join(' and ').toLowerCase()})</legend>
          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1">{all.filter(f => pairs[draft.quadrant].includes(f.kind)).map(f => <label key={f.id} className="flex items-center gap-2"><input type="checkbox" checked={draft.findingIds.includes(f.id)} onChange={e => setDraft({ ...draft, findingIds: e.target.checked ? [...draft.findingIds, f.id].slice(0, 12) : draft.findingIds.filter(x => x !== f.id) })} /><span style={{ color: kindColour[f.kind] }}>{f.kind[0]}</span> {f.text}</label>)}</div></fieldset>
        <button className={primary + ' mt-3 disabled:opacity-50'} disabled={!draft.text.trim() || !draft.findingIds.length || d.tows.length >= 30} onClick={() => { set({ tows: [...d.tows, { id: uid(), quadrant: draft.quadrant, text: draft.text.trim(), findingIds: draft.findingIds, optionId: null }] }); setDraft({ ...draft, text: '', findingIds: [] }) }}>Add strategy</button>
        <p className="text-xs text-slate-400 mt-1">Each strategy cites the findings it draws on, and an option created from it carries them as evidence.</p>
      </div>
      {message && <p role="status" className="text-emerald-300 mt-3">{message}</p>}
    </>,
  }

  return <section className="lr-register px-4 py-6 md:px-8 text-[#eeeae2] text-sm">
    <div className="flex flex-wrap items-end gap-4">
      <div><h2 className="text-2xl">Strategic diagnosis{d.profile.name ? ' · ' + d.profile.name : ''}</h2>
        <p className="text-slate-400">{(['Strength', 'Weakness', 'Opportunity', 'Threat'] as const).map(k => countLabel(count(k), k)).join(' · ')} · {d.tows.length} TOWS strateg{d.tows.length === 1 ? 'y' : 'ies'} · {issues} coherence issue{issues === 1 ? '' : 's'}</p></div>
      <button className={button + ' ml-auto text-rose-300'} onClick={() => { if (window.confirm('Remove the diagnosis from this draft? Options already created stay in the portfolio.')) setD(null) }}>Remove diagnosis</button>
    </div>
    <nav aria-label="Diagnosis sections" className="flex flex-wrap gap-1 mt-4">{sections.map(([k, n]) => <button key={k} aria-current={section === k ? 'page' : undefined} onClick={() => setSection(k)} className={'rounded px-3 py-2 border ' + (section === k ? 'bg-[#c9ded7] text-[#10171b]' : 'border-[#3b4c52]')}>{n}</button>)}</nav>
    <div className={card + ' mt-4'}>
      <h3 className="text-lg">{sections.find(s => s[0] === section)?.[1]}</h3>
      <p className="text-xs text-slate-400 mt-1 mb-3">{sources[section]}</p>
      {body[section]}
    </div>
    <p className="text-xs text-slate-400 mt-4">Ratings are the assessor's judgement on stated scales, not measurements. Findings are derived by the rule shown with each framework. The diagnosis is part of this scenario's Strategy draft: save a version to keep it and approve it to use it in Lumina ONE.</p>
  </section>
}

function ManualFinding({ onAdd, disabled }: { onAdd: (f: { id: string; kind: Finding['kind']; text: string; source: string }) => void; disabled: boolean }) {
  const [f, setF] = useState<{ kind: Finding['kind']; text: string; source: string }>({ kind: 'Strength', text: '', source: '' })
  return <div className="flex flex-wrap gap-2 items-end mt-3">
    <Select label="Finding type" value={f.kind} options={['Strength', 'Weakness', 'Opportunity', 'Threat'] as const} onChange={v => setF({ ...f, kind: v })} />
    <label className="text-sm block flex-1 min-w-60">Finding<input className={input} value={f.text} maxLength={300} onChange={e => setF({ ...f, text: e.target.value })} /></label>
    <label className="text-sm block min-w-48">Source<input className={input} value={f.source} maxLength={200} onChange={e => setF({ ...f, source: e.target.value })} /></label>
    <button className={button} disabled={disabled || !f.text.trim()} onClick={() => { onAdd({ id: uid(), kind: f.kind, text: f.text.trim(), source: f.source.trim() }); setF({ ...f, text: '', source: '' }) }}>Add finding</button>
  </div>
}
