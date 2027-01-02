import { useState } from 'react'
import { z } from 'zod'
import { useDraft } from './useDraft'
import { NumberField } from './FinanceStatements'
import { appraise, rationCapital, emptyAppraisal, npv, irrLabel, type Appraisal, type Project, type ProjectResult } from '../core/calc/appraisal'
import { optionKinds, optionSchema, amountLabel, appraiseOption, decisionText, type RealOption, type OptionKind } from '../core/calc/realOptions'

const card = 'border border-[#3b4c52] rounded-xl p-4'
const rate = z.number().finite().min(0).max(100)
const money = (v: number | null, dp = 2) => v === null ? 'n/a' : v < 0 ? '(' + Math.abs(v).toFixed(dp) + ')' : v.toFixed(dp)
const years = (p: { period: number | null; relapses: boolean }) => p.period === null ? 'Not recovered' : p.period.toFixed(2) + ' periods' + (p.relapses ? ', then negative again' : '')
const id = () => Math.random().toString(36).slice(2, 10)

function Profile({ project, result, discountRate }: { project: Project; result: ProjectResult; discountRate: number }) {
  const max = Math.max(30, Math.ceil(Math.max(discountRate, ...result.irr.rates.filter(r => r >= 0 && r < 200)) / 10) * 10 + 10)
  const pts = Array.from({ length: 61 }, (_, j) => { const r = j / 60 * max; return { r, v: npv(project.flows, r) } })
  const lo = Math.min(0, ...pts.map(p => p.v)), hi = Math.max(0, ...pts.map(p => p.v))
  const x = (r: number) => 40 + r / max * 540, y = (v: number) => 150 - (v - lo) / (hi - lo || 1) * 130
  return <svg viewBox="0 0 600 185" className="w-full" role="img" aria-label={'NPV against discount rate from 0% to ' + max + '%. IRR: ' + irrLabel(result.irr)}>
    <line x1="40" x2="580" y1={y(0)} y2={y(0)} stroke="#ffffff55" />
    <polyline fill="none" stroke="#65cdbe" strokeWidth="2" points={pts.map(p => x(p.r) + ',' + y(p.v)).join(' ')} />
    <line x1={x(discountRate)} x2={x(discountRate)} y1="15" y2="155" stroke="#f1c57b" strokeDasharray="4 3" /><text x={x(discountRate)} y="12" textAnchor="middle" fill="#f1c57b" fontSize="11">discount {discountRate}%</text>
    {result.irr.rates.filter(r => r >= 0 && r <= max).map(r => <g key={r}><circle cx={x(r)} cy={y(0)} r="4" fill="#ff978c" /><text x={x(r)} y={y(0) + 16} textAnchor="middle" fill="#ff978c" fontSize="11">IRR {r.toFixed(1)}%</text></g>)}
    {[0, max / 2, max].map(r => <text key={r} x={x(r)} y="180" textAnchor="middle" fill="#cbd5e1" fontSize="11">{r}%</text>)}
  </svg>
}

function Flows({ project }: { project: Project }) {
  let cum = 0
  const pts = project.flows.map(v => (cum += v))
  const all = [...project.flows, ...pts]
  const lo = Math.min(0, ...all), hi = Math.max(0, ...all)
  const w = 540 / project.flows.length
  const y = (v: number) => 150 - (v - lo) / (hi - lo || 1) * 130
  return <svg viewBox="0 0 600 175" className="w-full" role="img" aria-label={'Cash flows by period: ' + project.flows.map(v => v.toFixed(1)).join(', ') + '. Cumulative: ' + pts.map(v => v.toFixed(1)).join(', ')}>
    <line x1="40" x2="580" y1={y(0)} y2={y(0)} stroke="#ffffff55" />
    {project.flows.map((v, t) => <g key={t}><rect x={40 + t * w + w * 0.2} width={w * 0.6} y={Math.min(y(0), y(v))} height={Math.max(1, Math.abs(y(v) - y(0)))} fill={v < 0 ? '#ff978c' : '#65cdbe'} /><text x={40 + t * w + w / 2} y="170" textAnchor="middle" fill="#cbd5e1" fontSize="11">{t}</text></g>)}
    <polyline fill="none" stroke="#f1c57b" strokeWidth="2" points={pts.map((v, t) => (40 + t * w + w / 2) + ',' + y(v)).join(' ')} />
  </svg>
}

const optionNumbers: [keyof RealOption, string, string][] = [['life', 'Life', 'periods'], ['volatility', 'Volatility', '% a period'], ['riskFree', 'Risk-free rate', '% a period'], ['yield', 'Value lost or paid out', '% a period']]
const kindNote: Record<OptionKind, string> = {
  Defer: 'The right to invest the cost at any time within the life instead of now. Cash flow foregone while waiting is the value lost each period.',
  Expand: 'The right to pay a cost to scale up the remaining project by a percentage.',
  Contract: 'The right to scale down the remaining project by a percentage and save an amount.',
  Abandon: 'The right to give up the remaining project for its salvage value.',
}

function RealOptions({ a, setA, project }: { a: Appraisal; setA: (a: Appraisal) => void; project: Project }) {
  const all = a.options ?? []
  const mine = all.filter(o => o.projectId === project.id)
  const put = (o: RealOption) => setA({ ...a, options: all.map(x => x.id === o.id ? o : x) })
  const add = () => setA({ ...a, options: [...all, { id: id(), projectId: project.id, kind: 'Defer', life: 2, volatility: 30, riskFree: 4, yield: 0, amount: Math.max(0, -project.flows[0]), scale: 0 }] })
  return <div className={card + ' mt-4'}>
    <div className="flex flex-wrap items-end gap-3"><h3 className="text-lg mr-auto">Real options · {project.name}</h3>
      <button className="border rounded px-3 py-2 disabled:opacity-40" disabled={all.length >= 15} onClick={add}>Add real option</button></div>
    <p className="text-slate-300 mt-1">Values the right to defer, expand, contract or abandon this project on a binomial lattice. Use it where management can act on new information within a stated period and the project's value is uncertain. Volatility, the risk-free rate and the value lost each period are your assumptions; Lumina does not estimate them.</p>
    {!mine.length && <p className="mt-2 text-slate-400">No options on this project.</p>}
    {mine.map(o => { const r = appraiseOption(o, project, a.discountRate); return <div key={o.id} className="border-t border-[#3b4c52] mt-3 pt-3">
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm">Option<select className="block bg-[#10171b] border border-[#3b4c52] rounded p-2 mt-1" value={o.kind} onChange={e => { const kind = e.target.value as OptionKind; put({ ...o, kind, amount: kind === 'Defer' ? Math.max(0, -project.flows[0]) : o.amount, scale: kind === 'Expand' || kind === 'Contract' ? o.scale || 20 : 0 }) }}>{optionKinds.map(k => <option key={k}>{k}</option>)}</select></label>
        {optionNumbers.map(([k, n, sfx]) => <div key={k} className="w-36"><NumberField label={n} suffix={sfx} value={o[k] as number} schema={optionSchema.shape[k]} onCommit={v => put({ ...o, [k]: v })} /></div>)}
        <div className="w-36"><NumberField label={amountLabel[o.kind]} suffix="m" value={o.amount} schema={optionSchema.shape.amount} onCommit={v => put({ ...o, amount: v })} /></div>
        {(o.kind === 'Expand' || o.kind === 'Contract') && <div className="w-36"><NumberField label={o.kind === 'Expand' ? 'Expand by' : 'Contract by'} suffix="%" value={o.scale} schema={optionSchema.shape.scale} onCommit={v => put({ ...o, scale: v })} /></div>}
        <button className="text-rose-300 pb-2" onClick={() => setA({ ...a, options: all.filter(x => x.id !== o.id) })}>Remove</button>
      </div>
      <p className="text-xs text-slate-400 mt-1">{kindNote[o.kind]}</p>
      {r.reason ? <p role="alert" className="text-amber-300 mt-2">{r.reason}</p> : <>
        <dl className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 mt-3">{[
          ['Project value (PV after period 0)', money(r.value) + 'm'], ['Static NPV', money(r.staticNpv) + 'm'], [o.kind === 'Defer' ? 'Option to defer' : 'Option value', money(r.option) + 'm'],
          ['Expanded NPV', money(r.expandedNpv) + 'm'], ['Lattice convergence', '±' + money(r.convergence, 3) + 'm'],
        ].map(([n, v]) => <div key={n}><dt className="text-xs uppercase tracking-wider text-slate-400">{n}</dt><dd className="text-lg tabular-nums">{v}</dd></div>)}</dl>
        <p className="mt-2">{decisionText(r)}</p>
        <div className="relative overflow-x-auto mt-2"><table className="tabular-nums text-sm"><caption className="text-left text-slate-300">Option value by volatility</caption>
          <thead><tr className="text-slate-300 whitespace-nowrap"><th className="text-left p-1">Volatility</th>{r.sensitivity.map(x => <th key={x.volatility} className="text-right p-1">{x.volatility}%</th>)}</tr></thead>
          <tbody><tr className="border-t border-[#3b4c52]"><th scope="row" className="text-left p-1 font-normal">Option value (m)</th>{r.sensitivity.map(x => <td key={x.volatility} className="text-right p-1">{money(x.option)}</td>)}</tr></tbody></table></div>
        {r.european !== null && <p className="text-xs text-slate-400 mt-1">Black–Scholes value if investment were allowed only at the end of the life: {money(r.european)}m. The lattice value is at least this, less rounding, because it also allows investing earlier.</p>}
      </>}
    </div> })}
    <p className="text-xs text-slate-400 mt-3">Method: the underlying is the present value of the project's flows after period 0 at the {a.discountRate}% discount rate. A Cox–Ross–Rubinstein lattice of 200 steps with up move e^(σ√Δt) and risk-neutral probability (e^((r−q)Δt) − d) ÷ (u − d) is rolled back, taking the better of exercising and holding at every node. Convergence is the change with 400 steps. Expand, contract and abandon receive the project's payouts while held; defer does not. Expanded NPV is the option value for defer and static NPV plus the option for the others. One option is valued at a time; options on the same project interact and their values do not simply add.</p>
  </div>
}

export default function FinanceAppraisal() {
  const [a, setA] = useDraft<Appraisal>('finance.appraisal', emptyAppraisal())
  const [selected, setSelected] = useState<string | null>(a.projects[0]?.id ?? null)
  const results = a.projects.map(p => appraise(p, a))
  const ration = rationCapital(results, a.budget)
  const current = a.projects.find(p => p.id === selected) ?? a.projects[0]
  const result = current && results.find(r => r.id === current.id)
  const setProject = (p: Project) => setA({ ...a, projects: a.projects.map(x => x.id === p.id ? p : x) })
  const nameOf = (pid: string) => a.projects.find(p => p.id === pid)?.name ?? pid

  const add = () => {
    if (a.projects.length >= 15) return
    const p = { id: id(), name: 'Project ' + (a.projects.length + 1), flows: [0, 0, 0, 0, 0, 0] }
    setA({ ...a, projects: [...a.projects, p] }); setSelected(p.id)
  }
  const exportCsv = () => {
    const rows = [['Project', 'Outlay', 'NPV', 'IRR', 'MIRR %', 'Payback periods', 'Discounted payback periods', 'Profitability index', 'Equivalent annual value', 'Chosen within budget'],
      ...results.map(r => [r.name, r.outlay.toFixed(4), r.npv.toFixed(4), irrLabel(r.irr), r.mirr?.toFixed(4) ?? '', r.payback.period?.toFixed(4) ?? '', r.discountedPayback.period?.toFixed(4) ?? '', r.profitabilityIndex?.toFixed(4) ?? '', r.equivalentAnnual?.toFixed(4) ?? '', ration.chosen.includes(r.id) ? 'Yes' : 'No'])]
    const cell = (v: string) => /^[=+\-@\t\r]/.test(v) && isNaN(Number(v)) ? "'" + v : /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v
    const url = URL.createObjectURL(new Blob(['\uFEFF' + rows.map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' }))
    const el = document.createElement('a'); el.href = url; el.download = 'lumina-investment-appraisal.csv'; el.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return <section className="lr-register px-4 py-6 md:px-8 text-[#eeeae2] text-sm">
    <div className="flex flex-wrap items-end gap-4">
      <div><h2 className="text-2xl">Investment appraisal</h2><p className="text-slate-400">Cash flows per period in millions · period 0 is today · later flows at period end</p></div>
      <div className="w-40"><NumberField label="Discount rate" suffix="%" value={a.discountRate} schema={rate} onCommit={v => setA({ ...a, discountRate: v })} /></div>
      <div className="w-40"><NumberField label="Finance rate" suffix="% MIRR" value={a.financeRate} schema={rate} onCommit={v => setA({ ...a, financeRate: v })} /></div>
      <div className="w-40"><NumberField label="Reinvestment rate" suffix="% MIRR" value={a.reinvestRate} schema={rate} onCommit={v => setA({ ...a, reinvestRate: v })} /></div>
      <div className="w-40"><NumberField label="Capital budget" suffix="m" value={a.budget} schema={z.number().finite().min(0)} onCommit={v => setA({ ...a, budget: v })} /></div>
      <button className="bg-[#c9ded7] text-[#10171b] rounded px-4 py-2 disabled:opacity-40" disabled={a.projects.length >= 15} onClick={add}>Add project</button>
      {results.length > 0 && <button className="border rounded px-3 py-2" onClick={exportCsv}>Export CSV</button>}
    </div>

    {!a.projects.length ? <p className="mt-6 text-slate-300">No projects yet. Add a project and enter its cash flows: the outlay as a negative amount in period 0, then the net cash flow of each later period.</p> : <>
      <div className={card + ' mt-4 overflow-x-auto'}><table className="w-full min-w-[60rem] tabular-nums">
        <thead><tr className="text-slate-300 text-left whitespace-nowrap"><th className="p-1">Project</th><th className="text-right">Outlay</th><th className="text-right">NPV</th><th className="text-right">IRR</th><th className="text-right">MIRR</th><th className="text-right">Payback</th><th className="text-right">Discounted payback</th><th className="text-right">PI</th><th className="text-right">Equivalent annual</th><th className="text-right">Within budget</th></tr></thead>
        <tbody>{results.map(r => <tr key={r.id} className={'border-t border-[#3b4c52] ' + (current?.id === r.id ? 'bg-[#1b262b]' : '')}>
          <td className="p-1"><button className="underline text-left" onClick={() => setSelected(r.id)}>{r.name}</button>{r.warnings.length > 0 && <span className="text-amber-300" title={r.warnings.join(' ')}> ⚠</span>}</td>
          <td className="text-right">{money(r.outlay)}</td><td className={'text-right ' + (r.npv < 0 ? 'text-rose-300' : '')}>{money(r.npv)}</td><td className="text-right">{irrLabel(r.irr)}</td>
          <td className="text-right">{r.mirr === null ? 'n/a' : r.mirr.toFixed(2) + '%'}</td><td className="text-right">{r.payback.period === null ? 'Never' : r.payback.period.toFixed(2)}</td>
          <td className="text-right">{r.discountedPayback.period === null ? 'Never' : r.discountedPayback.period.toFixed(2)}</td><td className="text-right">{r.profitabilityIndex === null ? 'n/a' : r.profitabilityIndex.toFixed(2)}</td>
          <td className="text-right">{money(r.equivalentAnnual)}</td><td className="text-right">{ration.chosen.includes(r.id) ? 'Yes' : 'No'}</td></tr>)}</tbody>
      </table></div>

      <div className={card + ' mt-4'}><h3 className="text-lg">Capital rationing · budget {money(a.budget)}m</h3>
        <p className="mt-1">Best combination by total NPV: <b>{ration.chosen.length ? ration.chosen.map(nameOf).join(', ') : 'none'}</b> · spend {money(ration.spend)}m · NPV {money(ration.totalNpv)}m</p>
        <p className="mt-1 text-slate-300">Ranking by profitability index and taking projects in order: {ration.byIndex.chosen.length ? ration.byIndex.chosen.map(nameOf).join(', ') : 'none'} · NPV {money(ration.byIndex.totalNpv)}m{ration.byIndex.totalNpv < ration.totalNpv - 1e-9 ? ' (lower: index ranking can leave budget unused when projects are indivisible)' : ''}</p>
        <p className="text-xs text-slate-400 mt-1">Single-period rationing on period-0 outlays. Projects are indivisible and independent; only positive-NPV projects are considered. Every combination is checked.</p></div>

      {current && result && <div className={card + ' mt-4'}>
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-sm grow">Project name<input className="block w-full bg-[#10171b] border border-[#3b4c52] rounded p-2 mt-1" value={current.name} maxLength={120} onChange={e => setProject({ ...current, name: e.target.value })} onBlur={() => { if (!current.name.trim()) setProject({ ...current, name: 'Untitled project' }) }} /></label>
          <button className="border rounded px-3 py-2 disabled:opacity-40" disabled={current.flows.length >= 31} onClick={() => setProject({ ...current, flows: [...current.flows, 0] })}>Add period</button>
          <button className="border rounded px-3 py-2 disabled:opacity-40" disabled={current.flows.length <= 2} onClick={() => setProject({ ...current, flows: current.flows.slice(0, -1) })}>Remove last period</button>
          <button className="border rounded px-3 py-2 text-rose-300" onClick={() => { if (window.confirm('Delete ' + current.name + '?')) { setA({ ...a, projects: a.projects.filter(p => p.id !== current.id), options: (a.options ?? []).filter(o => o.projectId !== current.id) }); setSelected(null) } }}>Delete project</button>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-11 gap-2 mt-3">{current.flows.map((v, t) => <NumberField key={current.id + t} label={'Period ' + t} value={v} schema={z.number().finite().min(-1e9).max(1e9)} onCommit={x => setProject({ ...current, flows: current.flows.map((f, j) => j === t ? x : f) })} />)}</div>
        {result.warnings.map(w => <p key={w} className="text-amber-300 mt-2">{w}</p>)}
        <dl className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-3">{[
          ['NPV at ' + a.discountRate + '%', money(result.npv) + 'm'], ['IRR', irrLabel(result.irr)], ['MIRR', result.mirr === null ? 'Not defined (needs an outflow and an inflow)' : result.mirr.toFixed(2) + '%'],
          ['Profitability index', result.profitabilityIndex === null ? 'Not defined' : result.profitabilityIndex.toFixed(3)], ['Payback', years(result.payback)], ['Discounted payback', years(result.discountedPayback)],
          ['Equivalent annual value', money(result.equivalentAnnual) + 'm a period'], ['Simple return on outlays', result.simpleReturn === null ? 'n/a' : result.simpleReturn.toFixed(1) + '%'],
        ].map(([n, v]) => <div key={n}><dt className="text-xs uppercase tracking-wider text-slate-400">{n}</dt><dd className="text-lg tabular-nums">{v}</dd></div>)}</dl>
        <div className="grid lg:grid-cols-2 gap-4 mt-3">
          <figure><figcaption className="text-sm mb-1">Cash flow by period with cumulative position</figcaption><Flows project={current} /></figure>
          <figure><figcaption className="text-sm mb-1">NPV profile: NPV against discount rate</figcaption><Profile project={current} result={result} discountRate={a.discountRate} />{result.irr.rates.some(r => r < 0 || r >= 200) && <p className="text-xs text-slate-400">NPV is also zero at {result.irr.rates.filter(r => r < 0 || r >= 200).map(r => r.toFixed(1) + '%').join(', ')}, outside the charted range.</p>}</figure>
        </div>
      </div>}
      {current && <RealOptions a={a} setA={setA} project={current} />}
    </>}
    <details className="mt-4 text-xs text-slate-400"><summary className="cursor-pointer">Formulas and conventions</summary>
      <ul className="list-disc ml-5 mt-2 space-y-1">
        <li>NPV = Σ CFₜ / (1 + r)ᵗ for t = 0 to n.</li>
        <li>IRR: every rate between −99% and 1,000% where NPV = 0. More than one sign change in the cash flows can give several IRRs or none; both cases are reported, not resolved to one figure.</li>
        <li>MIRR = (FV of inflows at the reinvestment rate ÷ PV of outflows at the finance rate)^(1/n) − 1.</li>
        <li>Profitability index = PV of flows from period 1 ÷ period-0 outlay. Equivalent annual value = NPV × r ÷ (1 − (1 + r)⁻ⁿ); a negative value is an equivalent annual cost.</li>
        <li>Payback interpolates within the period in which the cumulative position first reaches zero. Discounted payback does the same with discounted flows.</li>
        <li>Simple return = total net cash flow ÷ total outlays, undiscounted.</li>
      </ul>
    </details>
  </section>
}
