import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useDraft } from './useDraft'
import { NumberField } from './NumberField'
import { tornado, valueGrid, simulate, breakEven, economicProfit, rangeLabels, waccSteps, growthSteps, type TornadoRow } from '../core/calc/sensitivity'
import { runStatements, withStructure, analysisSchema, rangeKeys, type StatementsModel, type Analysis, type RangeKey } from '../core/calc/statements'

const input = 'block w-full bg-[#10171b] border border-[#3b4c52] rounded p-2 mt-1'
const card = 'border border-[#3b4c52] rounded-xl p-4'
const fmt = (v: number | null, dp = 1) => v === null || !Number.isFinite(v) ? 'n/a' : Math.abs(v) < 0.05 && dp === 1 ? '0.0' : v < 0 ? '(' + Math.abs(v).toFixed(dp) + ')' : v.toFixed(dp)
const signed = (v: number | null) => v === null ? 'n/a' : (v > 0 ? '+' : '') + fmt(v)
const rangeShape = analysisSchema.shape.ranges.shape.growth.unwrap().shape

function Tornado({ rows, base, unit }: { rows: TornadoRow[]; base: number; unit: string }) {
  const ends = rows.flatMap(r => [r.low ?? base, r.high ?? base])
  const lo = Math.min(base, ...ends), hi = Math.max(base, ...ends)
  const x = (v: number) => 190 + (v - lo) / (hi - lo || 1) * 380
  const h = 24
  return <svg viewBox={`0 0 600 ${rows.length * h + 30}`} className="w-full" role="img" aria-label={'Tornado in ' + unit + ', base ' + base.toFixed(1) + ': ' + rows.map(r => `${r.label} ${fmt(r.low)} to ${fmt(r.high)}`).join('; ')}>
    {rows.map((r, j) => {
      const l = r.low ?? base, u = r.high ?? base
      return <g key={r.key}>
        <text x="182" y={j * h + 17} textAnchor="end" fill="#cbd5e1" fontSize="11">{r.label} ±{fmt(r.step, r.unit === 'm' ? 2 : 1)}{r.unit === 'm' ? 'm' : ' ' + r.unit}</text>
        <rect x={Math.min(x(l), x(base))} width={Math.abs(x(l) - x(base))} y={j * h + 5} height="16" fill="#ff978c"><title>Lower driver: {fmt(r.low)}</title></rect>
        <rect x={Math.min(x(u), x(base))} width={Math.abs(x(u) - x(base))} y={j * h + 5} height="16" fill="#65cdbe"><title>Higher driver: {fmt(r.high)}</title></rect>
      </g>
    })}
    <line x1={x(base)} x2={x(base)} y1="0" y2={rows.length * h + 6} stroke="#eeeae2" />
    <text x={x(base)} y={rows.length * h + 22} textAnchor="middle" fill="#eeeae2" fontSize="11">Base {fmt(base)}</text>
  </svg>
}

function Fan({ years, base, unit }: { years: { year: number; cash: { p10: number; p25: number; p50: number; p75: number; p90: number } }[]; base: number[]; unit: string }) {
  const all = years.flatMap(y => [y.cash.p10, y.cash.p90]).concat(base)
  const lo = Math.min(0, ...all), hi = Math.max(0, ...all)
  const n = years.length
  const x = (j: number) => 40 + j * (540 / Math.max(1, n - 1)), y = (v: number) => 160 - (v - lo) / (hi - lo || 1) * 140
  const area = (a: 'p10' | 'p25', b: 'p75' | 'p90') => years.map((v, j) => x(j) + ',' + y(v.cash[b])).join(' ') + ' ' + [...years].reverse().map((v, j) => x(n - 1 - j) + ',' + y(v.cash[a])).join(' ')
  return <svg viewBox="0 0 600 190" className="w-full" role="img" aria-label={'Closing cash range in ' + unit + ': ' + years.map(v => `${v.year} 10th ${v.cash.p10.toFixed(1)}, median ${v.cash.p50.toFixed(1)}, 90th ${v.cash.p90.toFixed(1)}`).join('; ')}>
    <line x1="30" x2="590" y1={y(0)} y2={y(0)} stroke="#ffffff55" />
    <polygon points={area('p10', 'p90')} fill="#65cdbe" opacity="0.18" />
    <polygon points={area('p25', 'p75')} fill="#65cdbe" opacity="0.32" />
    <polyline fill="none" stroke="#65cdbe" strokeWidth="2.5" points={years.map((v, j) => x(j) + ',' + y(v.cash.p50)).join(' ')} />
    <polyline fill="none" stroke="#eeeae2" strokeWidth="1.5" strokeDasharray="4 3" points={base.map((v, j) => x(j) + ',' + y(v)).join(' ')} />
    {years.map((v, j) => <text key={v.year} x={x(j)} y="182" textAnchor="middle" fill="#cbd5e1" fontSize="11">{v.year}</text>)}
    <text x="32" y="14" fill="#cbd5e1" fontSize="11">{fmt(hi)}</text>
    <text x="32" y={y(0) - 4} fill="#cbd5e1" fontSize="11">0</text>
    {lo < 0 && <text x="32" y={y(lo) - 3} fill="#ff978c" fontSize="11">{fmt(lo)}</text>}
  </svg>
}

function Bars({ items, unit, label }: { items: { name: string; value: number; marker?: number | null }[]; unit: string; label: string }) {
  const vals = items.flatMap(i => [i.value, i.marker ?? 0])
  const lo = Math.min(0, ...vals), hi = Math.max(0, ...vals)
  const y = (v: number) => 160 - (v - lo) / (hi - lo || 1) * 140
  const w = 560 / items.length
  return <svg viewBox="0 0 600 190" className="w-full" role="img" aria-label={label + ' in ' + unit + ': ' + items.map(i => i.name + ' ' + i.value.toFixed(1) + (i.marker !== null && i.marker !== undefined ? ' against ' + i.marker.toFixed(1) : '')).join(', ')}>
    <line x1="30" x2="595" y1={y(0)} y2={y(0)} stroke="#ffffff55" />
    {items.map((i, j) => <g key={i.name}>
      <rect x={35 + j * w + w * 0.2} width={w * 0.6} y={Math.min(y(0), y(i.value))} height={Math.max(1, Math.abs(y(i.value) - y(0)))} fill={i.value < 0 ? '#ff978c' : '#65cdbe'} />
      {i.marker !== null && i.marker !== undefined && <line x1={35 + j * w + w * 0.1} x2={35 + j * w + w * 0.9} y1={y(i.marker)} y2={y(i.marker)} stroke="#f1c57b" strokeWidth="3" />}
      <text x={35 + j * w + w / 2} y="182" textAnchor="middle" fill="#cbd5e1" fontSize="11">{i.name}</text></g>)}
  </svg>
}

export default function FinanceAnalysis() {
  const [draft, setModel] = useDraft<StatementsModel | null>('finance.statements', null)
  const model = useMemo(() => draft ? withStructure(draft) : null, [draft])
  const results = useMemo(() => {
    if (!model) return null
    const r = runStatements(model)
    return { r, t: tornado(model), grid: valueGrid(model), sim: simulate(model), be: breakEven(r), ep: economicProfit(r) }
  }, [model])

  if (!model || !results) return <section className="lr-register px-4 py-6 md:px-8 text-[#eeeae2] text-sm max-w-3xl">
    <h2 className="text-2xl">Sensitivity and value</h2>
    <p className="mt-2 text-slate-300">This tab tests the three-statement forecast: which drivers move value most, how value changes with the cost of capital, the spread of outcomes over ranges you set, break-even revenue and economic profit.</p>
    <p className="mt-3">There is no forecast in this draft yet. <Link className="underline" to="../statements" relative="path">Build the three-statement forecast</Link> first.</p>
  </section>

  const { r, t, grid, sim, be, ep } = results
  const a = model.analysis
  const unit = model.currency + ' m'
  const set = (patch: Partial<Analysis>) => setModel({ ...model, analysis: { ...a, ...patch } })
  const setRange = (k: RangeKey, v: { low: number; high: number } | null) => set({ ranges: { ...a.ranges, [k]: v } })
  const gridVals = grid.cells.flat().filter((v): v is number => v !== null)
  const gLo = Math.min(...gridVals), gHi = Math.max(...gridVals)

  return <section className="lr-register px-4 py-6 md:px-8 text-[#eeeae2] text-sm">
    <div className="flex flex-wrap items-end gap-4">
      <div className="mr-auto"><h2 className="text-2xl">Sensitivity and value</h2><p className="text-slate-400">{r.scenario} case of the three-statement forecast · {unit} · change the scenario on the <Link className="underline" to="../statements" relative="path">Three statements</Link> tab</p></div>
    </div>

    <div className={card + ' mt-4'}>
      <div className="flex flex-wrap items-end gap-3">
        <h3 className="text-lg mr-auto">Which drivers matter most</h3>
        <label className="text-sm">Measure<select className={input} value={a.metric} onChange={e => set({ metric: e.target.value as Analysis['metric'] })}><option>Enterprise value</option><option>Final-year cash</option></select></label>
        <div className="w-36"><NumberField label="Percentages ±" suffix="pts" value={a.flexPoints} schema={analysisSchema.shape.flexPoints} onCommit={v => set({ flexPoints: v })} /></div>
        <div className="w-36"><NumberField label="Amounts ±" suffix="%" value={a.flexAmount} schema={analysisSchema.shape.flexAmount} onCommit={v => set({ flexAmount: v })} /></div>
        <div className="w-36"><NumberField label="Days ±" value={a.flexDays} schema={analysisSchema.shape.flexDays} onCommit={v => set({ flexDays: v })} /></div>
      </div>
      {t.base === null ? <p className="text-amber-300 mt-3">Enterprise value is not defined in this case because the cost of capital does not exceed terminal growth.</p> : <div className="grid lg:grid-cols-5 gap-4 mt-3">
        <div className="lg:col-span-3 min-w-0"><Tornado rows={t.rows} base={t.base} unit={unit} /></div>
        <div className="lg:col-span-2 relative overflow-x-auto"><table className="w-full tabular-nums text-sm">
          <thead><tr className="text-slate-300 whitespace-nowrap"><th className="text-left p-1">Driver (scenario value)</th><th className="text-right p-1">Lower</th><th className="text-right p-1">Higher</th></tr></thead>
          <tbody>{t.rows.map(x => <tr key={x.key} className="border-t border-[#3b4c52]"><th scope="row" className="text-left p-1 font-normal">{x.label} <span className="text-slate-400">({fmt(x.baseInput, 2)})</span></th><td className="text-right p-1">{signed(x.low === null ? null : x.low - t.base!)}</td><td className="text-right p-1">{signed(x.high === null ? null : x.high - t.base!)}</td></tr>)}</tbody></table>
          <p className="text-xs text-slate-400 mt-1">Change in {a.metric.toLowerCase()} from {fmt(t.base)} when the driver alone moves down or up. {t.skipped.length ? 'Not shown: ' + t.skipped.join(', ') + '.' : ''}</p></div>
      </div>}
      <p className="text-xs text-slate-400 mt-2"><span className="inline-block w-3 h-3 align-middle mr-1" style={{ background: '#ff978c' }} />driver lower <span className="inline-block w-3 h-3 align-middle mx-1" style={{ background: '#65cdbe' }} />driver higher. Percentage drivers move by points, money amounts by a share of their value and working capital by days, one at a time. {model.units.length ? 'Growth, margin and variable costs move every business unit together.' : ''}</p>
    </div>

    <div className="grid lg:grid-cols-2 gap-4 mt-4">
      <div className={card}>
        <h3 className="text-lg">Enterprise value by cost of capital and terminal growth</h3>
        <div className="relative overflow-x-auto mt-2"><table className="w-full tabular-nums text-sm">
          <thead><tr className="text-slate-300 whitespace-nowrap"><th className="text-left p-1">WACC \ growth</th>{grid.growths.map((g, j) => <th key={j} className="text-right p-1">{g.toFixed(1)}%</th>)}</tr></thead>
          <tbody>{grid.cells.map((row, i) => <tr key={i}><th scope="row" className="text-left p-1 font-normal">{grid.waccs[i].toFixed(1)}%</th>
            {row.map((v, j) => { const share = v === null ? 0 : (v - gLo) / (gHi - gLo || 1); return <td key={j} className={'text-right p-1 ' + (waccSteps[i] === 0 && growthSteps[j] === 0 ? 'outline outline-2 outline-[#eeeae2] font-semibold' : '')} style={{ background: v === null ? 'transparent' : `rgba(101,205,190,${0.08 + share * 0.5})` }}>{v === null ? 'n/a' : fmt(v)}</td> })}</tr>)}</tbody></table></div>
        <p className="text-xs text-slate-400 mt-1">The outlined cell is the {r.scenario.toLowerCase()} case. n/a where the cost of capital does not exceed terminal growth. Shading runs from the lowest to the highest value shown.</p>
      </div>

      <div className={card}>
        <h3 className="text-lg">Break-even revenue · {unit}</h3>
        <Bars unit={unit} label="Revenue against EBIT break-even" items={be.map(b => ({ name: String(b.year), value: b.revenue, marker: b.ebitBreakEven }))} />
        <div className="relative overflow-x-auto"><table className="w-full tabular-nums text-sm">
          <thead><tr className="text-slate-300 whitespace-nowrap"><th className="text-left p-1">Year</th><th className="text-right p-1">Contribution</th><th className="text-right p-1">EBITDA break-even</th><th className="text-right p-1">EBIT break-even</th><th className="text-right p-1">Margin of safety</th></tr></thead>
          <tbody>{be.map(b => <tr key={b.year} className="border-t border-[#3b4c52]"><th scope="row" className="text-left p-1 font-normal">{b.year}</th><td className="text-right p-1">{b.contributionPct === null ? 'n/a' : b.contributionPct.toFixed(1) + '%'}</td><td className="text-right p-1">{fmt(b.ebitdaBreakEven)}</td><td className="text-right p-1">{fmt(b.ebitBreakEven)}</td><td className={'text-right p-1 ' + (b.marginOfSafety !== null && b.marginOfSafety < 0 ? 'text-rose-300' : '')}>{b.marginOfSafety === null ? 'n/a' : b.marginOfSafety.toFixed(1) + '%'}</td></tr>)}</tbody></table></div>
        <p className="text-xs text-slate-400 mt-1">Bars are revenue and the gold line is EBIT break-even: fixed costs plus depreciation divided by contribution (gross margin less variable costs, as a share of revenue). Not defined when contribution is zero or negative.</p>
      </div>
    </div>

    <div className={card + ' mt-4'}>
      <h3 className="text-lg">Range of outcomes</h3>
      <p className="text-slate-300 mt-1">Set how far each driver could plausibly sit below and above its scenario value. Each run draws every ranged driver independently from a triangular distribution peaking at the scenario value. The bands show the spread of results under your ranges; they are not probabilities of what will happen.</p>
      <div className="relative overflow-x-auto mt-3"><table className="min-w-[34rem]">
        <thead><tr className="text-left text-slate-300 whitespace-nowrap"><th className="p-1">Driver</th><th className="p-1 font-normal">Below (pts)</th><th className="p-1 font-normal">Above (pts)</th><th /></tr></thead>
        <tbody>{rangeKeys.map(k => { const v = a.ranges[k]; return <tr key={k} className="border-t border-[#3b4c52]">
          <th scope="row" className="text-left p-1 font-normal">{rangeLabels[k]}</th>
          {v ? <><td className="p-1 w-32"><NumberField hideLabel label={rangeLabels[k] + ' below'} value={v.low} schema={rangeShape.low} onCommit={x => setRange(k, { ...v, low: x })} /></td>
            <td className="p-1 w-32"><NumberField hideLabel label={rangeLabels[k] + ' above'} value={v.high} schema={rangeShape.high} onCommit={x => setRange(k, { ...v, high: x })} /></td>
            <td className="p-1"><button className="text-rose-300" onClick={() => setRange(k, null)}>Remove</button></td></>
            : <td colSpan={3} className="p-1"><button className="border rounded px-3 py-1" onClick={() => setRange(k, { low: 0, high: 0 })}>Add a range</button></td>}
        </tr> })}</tbody></table></div>
      <div className="flex flex-wrap gap-3 mt-3 items-end">
        <label className="text-sm">Runs<select className={input} value={a.runs} onChange={e => set({ runs: Number(e.target.value) })}>{[200, 500, 1000].map(n => <option key={n} value={n}>{n}</option>)}</select></label>
        <div className="w-32"><NumberField label="Seed" value={a.seed} schema={analysisSchema.shape.seed} onCommit={v => set({ seed: v })} /></div>
        <p className="text-xs text-slate-400 max-w-md">The same seed gives the same runs, so results can be reproduced. Drivers are drawn independently; correlation between them is not modelled.</p>
      </div>
      {!sim ? <p className="mt-3 text-slate-400">Add a range with a non-zero width to run the simulation.</p> : <div className="grid lg:grid-cols-5 gap-4 mt-4">
        <figure className="lg:col-span-3 min-w-0"><figcaption className="font-semibold">Closing cash · {unit}</figcaption>
          <Fan years={sim.years} base={r.years.map(y => y.closingCash)} unit={unit} />
          <p className="text-xs text-slate-400">Dark band: middle half of runs (25th to 75th percentile). Light band: 10th to 90th percentile. Solid line: median. Dashed line: the {r.scenario.toLowerCase()} case.</p></figure>
        <div className="lg:col-span-2">
          <table className="w-full tabular-nums text-sm"><caption className="text-left font-semibold">Across {sim.runs} runs</caption>
            <thead><tr className="text-slate-300 whitespace-nowrap"><th className="text-left p-1" /><th className="text-right p-1">10th</th><th className="text-right p-1">Median</th><th className="text-right p-1">90th</th></tr></thead>
            <tbody>
              {sim.value && <tr className="border-t border-[#3b4c52]"><th scope="row" className="text-left p-1 font-normal">Enterprise value</th><td className="text-right p-1">{fmt(sim.value.p10)}</td><td className="text-right p-1">{fmt(sim.value.p50)}</td><td className="text-right p-1">{fmt(sim.value.p90)}</td></tr>}
              {sim.years.map(y => <tr key={y.year} className="border-t border-[#3b4c52]"><th scope="row" className="text-left p-1 font-normal">Cash {y.year}</th><td className="text-right p-1">{fmt(y.cash.p10)}</td><td className="text-right p-1">{fmt(y.cash.p50)}</td><td className="text-right p-1">{fmt(y.cash.p90)}</td></tr>)}
            </tbody></table>
          <p className="mt-2">{sim.shortfallShare.toFixed(1)}% of runs have a cash shortfall in at least one year.{sim.undefinedValue ? ` Enterprise value is not defined in ${sim.undefinedValue} runs.` : ''}</p>
        </div>
      </div>}
    </div>

    <div className={card + ' mt-4'}>
      <h3 className="text-lg">Economic profit · {unit}</h3>
      <div className="grid lg:grid-cols-2 gap-4 mt-2">
        <Bars unit={unit} label="Economic profit" items={ep.years.map(y => ({ name: String(y.year), value: y.economicProfit }))} />
        <div className="relative overflow-x-auto"><table className="w-full tabular-nums text-sm">
          <thead><tr className="text-slate-300 whitespace-nowrap"><th className="text-left p-1">Year</th><th className="text-right p-1">NOPAT</th><th className="text-right p-1">Invested capital</th><th className="text-right p-1">Capital charge</th><th className="text-right p-1">Economic profit</th><th className="text-right p-1">ROIC less WACC</th></tr></thead>
          <tbody>{ep.years.map(y => <tr key={y.year} className="border-t border-[#3b4c52]"><th scope="row" className="text-left p-1 font-normal">{y.year}</th><td className="text-right p-1">{fmt(y.nopat)}</td><td className="text-right p-1">{fmt(y.investedCapital)}</td><td className="text-right p-1">{fmt(-y.capitalCharge)}</td><td className={'text-right p-1 ' + (y.economicProfit < 0 ? 'text-rose-300' : '')}>{fmt(y.economicProfit)}</td><td className="text-right p-1">{y.spread === null ? 'n/a' : y.spread.toFixed(1) + ' pts'}</td></tr>)}
            <tr className="border-t border-[#3b4c52] font-semibold"><th scope="row" className="text-left p-1" colSpan={4}>Present value at {r.drivers.wacc}%</th><td className="text-right p-1">{fmt(ep.presentValue)}</td><td /></tr></tbody></table></div>
      </div>
      <p className="text-xs text-slate-400 mt-2">Economic profit (the EVA calculation) is NOPAT less the cost of capital on opening invested capital: receivables and inventory less payables, plus PP&E. NOPAT is EBIT after tax at the stated rate, as in the free cash flow. Accounting adjustments used in proprietary EVA measures are not made.</p>
    </div>
  </section>
}
