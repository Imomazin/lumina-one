import { useState } from 'react'
import { z } from 'zod'
import { useDraft } from './useDraft'
import { NumberField } from './FinanceStatements'
import { appraise, rationCapital, emptyAppraisal, npv, irrLabel, type Appraisal, type Project, type ProjectResult } from '../core/calc/appraisal'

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
          <button className="border rounded px-3 py-2 text-rose-300" onClick={() => { if (window.confirm('Delete ' + current.name + '?')) { setA({ ...a, projects: a.projects.filter(p => p.id !== current.id) }); setSelected(null) } }}>Delete project</button>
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
