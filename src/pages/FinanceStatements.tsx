import { useState } from 'react'
import { NumberField } from './NumberField'
import { StructureInputs, StructureOutputs } from './FinanceStructure'
import { PeriodsPanel } from './FinancePeriods'
import { useDraft } from './useDraft'
import {
  runStatements, sampleStatements, openingDifference, withStructure, modelOpening, scheduledDebt, scenarioNames, currencies, driversSchema, openingSchema, adjustmentSchema,
  type StatementsModel, type StatementYear, type ScenarioName, type Drivers, type Opening, type Adjustment,
} from '../core/calc/statements'
import { z } from 'zod'

const input = 'block w-full bg-[#10171b] border border-[#3b4c52] rounded p-2 mt-1 tabular-nums'
const card = 'border border-[#3b4c52] rounded-xl p-4'
const fmt = (v: number | null, dp = 1) => v === null ? 'n/a' : Math.abs(v) < 0.05 && dp === 1 ? '0.0' : v < 0 ? '(' + Math.abs(v).toFixed(dp) + ')' : v.toFixed(dp)

export { NumberField }

const driverFields: [keyof Drivers, string, string][] = [
  ['revenue', 'Last actual revenue', 'm'], ['growth', 'Revenue growth', '% a year'], ['grossMargin', 'Gross margin', '%'],
  ['opexPct', 'Variable operating costs', '% of revenue'], ['fixedOpex', 'Fixed operating costs', 'm a year'],
  ['depreciationPct', 'Depreciation', '% of opening PP&E'], ['capexPct', 'Capital expenditure', '% of revenue'],
  ['receivableDays', 'Receivable days', 'on revenue'], ['inventoryDays', 'Inventory days', 'on cost of sales'], ['payableDays', 'Payable days', 'on cost of sales'],
  ['taxRate', 'Tax rate', '%'], ['interestRate', 'Interest on debt', '% of opening debt'], ['cashRate', 'Interest on cash', '% of opening cash'],
  ['repayment', 'Scheduled debt repayment', 'm a year'], ['payout', 'Dividend payout', '% of profit'],
  ['wacc', 'Cost of capital (WACC)', '%'], ['terminalGrowth', 'Terminal growth', '%'],
]
const openingFields: [keyof Opening, string][] = [
  ['cash', 'Cash'], ['receivables', 'Receivables'], ['inventory', 'Inventory'], ['ppe', 'Property, plant and equipment'],
  ['payables', 'Payables'], ['debt', 'Debt'], ['shareCapital', 'Share capital'], ['retainedEarnings', 'Retained earnings'],
]
const adjustFields: [keyof Adjustment, string][] = [['growth', 'Growth'], ['grossMargin', 'Gross margin'], ['opexPct', 'Variable costs'], ['capexPct', 'Capex']]

type Line = [string, (y: StatementYear) => number | null, ('bold' | 'sub' | 'fx')?]
const views: Record<string, Line[]> = {
  'Income statement': [
    ['Revenue', y => y.revenue, 'bold'], ['Cost of sales', y => -y.costOfSales], ['Gross profit', y => y.grossProfit, 'bold'],
    ['Operating costs', y => -y.opex], ['EBITDA', y => y.ebitda, 'bold'], ['Depreciation', y => -y.depreciation], ['EBIT (operating profit)', y => y.ebit, 'bold'],
    ['Interest expense', y => -y.interestExpense], ['Interest income', y => y.interestIncome], ['Profit before tax', y => y.profitBeforeTax, 'bold'],
    ['Tax', y => -y.tax], ['Net income', y => y.netIncome, 'bold'], ['Dividends', y => -y.dividends, 'sub'], ['Tax losses carried forward', y => y.lossesCarriedForward, 'sub'],
  ],
  'Balance sheet': [
    ['Cash', y => y.cash], ['Receivables', y => y.receivables], ['Inventory', y => y.inventory], ['Property, plant and equipment', y => y.ppe], ['Translation of foreign net assets', y => y.translationAdjustment, 'fx'], ['Total assets', y => y.totalAssets, 'bold'],
    ['Payables', y => y.payables], ['Debt', y => y.debt], ['of which revolving facility', y => y.revolver, 'sub'], ['Share capital', y => y.shareCapital], ['Retained earnings', y => y.retainedEarnings], ['Translation reserve', y => y.translationReserve, 'fx'],
    ['Total liabilities and equity', y => y.totalLiabilitiesAndEquity, 'bold'], ['Balance check', y => y.balanceCheck, 'sub'],
  ],
  'Cash flow': [
    ['Net income', y => y.netIncome], ['Depreciation', y => y.depreciation], ['(Increase) in receivables', y => -y.changeReceivables], ['(Increase) in inventory', y => -y.changeInventory],
    ['Increase in payables', y => y.changePayables], ['Operating cash flow', y => y.operatingCashFlow, 'bold'], ['Capital expenditure', y => -y.capex], ['Investing cash flow', y => y.investingCashFlow, 'bold'],
    ['Debt repayment', y => -y.debtRepayment], ['Revolving facility drawn (repaid)', y => y.revolverDraw], ['Dividends paid', y => -y.dividends], ['Financing cash flow', y => y.financingCashFlow, 'bold'],
    ['Net cash flow', y => y.netCashFlow, 'bold'], ['Opening cash', y => y.openingCash], ['Closing cash', y => y.closingCash, 'bold'], ['Cash reconciliation difference', y => y.cashReconciliation, 'sub'],
    ['Unlevered free cash flow', y => y.freeCashFlow, 'bold'],
  ],
  Ratios: [
    ['Gross margin %', y => y.grossMarginPct], ['EBITDA margin %', y => y.ebitdaMarginPct], ['Return on invested capital %', y => y.roicPct],
    ['Net debt / EBITDA (x)', y => y.netDebtToEbitda], ['Interest cover, EBITDA / interest (x)', y => y.interestCover], ['Current ratio (x)', y => y.currentRatio], ['Cash conversion cycle (days)', y => y.cashConversionDays],
  ],
}

function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a'); a.href = url; a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
const csvCell = (v: string | number) => { const s = String(v); return /^[=+\-@\t\r]/.test(s) && typeof v === 'string' ? "'" + s : /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s }

function Bridge({ items, unit }: { items: { name: string; value: number; total?: boolean }[]; unit: string }) {
  let run = 0
  const bars = items.map(i => { const start = i.total ? 0 : run; const end = i.total ? i.value : run + i.value; run = end; return { ...i, start, end } })
  const lo = Math.min(0, ...bars.flatMap(b => [b.start, b.end])), hi = Math.max(0, ...bars.flatMap(b => [b.start, b.end]))
  const y = (n: number) => 170 - (n - lo) / (hi - lo || 1) * 140
  const w = 600 / bars.length
  return <svg viewBox="0 0 600 210" className="w-full" role="img" aria-label={'Valuation bridge in ' + unit + ': ' + bars.map(b => b.name + ' ' + b.value.toFixed(1)).join(', ')}>
    <line x1="0" x2="600" y1={y(0)} y2={y(0)} stroke="#ffffff55" />
    {bars.map((b, j) => { const top = Math.min(y(b.start), y(b.end)), h = Math.max(1, Math.abs(y(b.start) - y(b.end))); return <g key={b.name}>
      <rect x={j * w + w * 0.2} width={w * 0.6} y={top} height={h} rx="3" fill={b.total ? '#ffe4ad' : b.value < 0 ? '#ff978c' : '#65cdbe'} />
      <text x={j * w + w / 2} y={top - 6} textAnchor="middle" fill="#eeeae2" fontSize="12">{fmt(b.value)}</text>
      <text x={j * w + w / 2} y="200" textAnchor="middle" fill="#cbd5e1" fontSize="11">{b.name}</text></g> })}
  </svg>
}

function Trajectories({ model }: { model: StatementsModel }) {
  const runs = scenarioNames.map(s => ({ s, years: runStatements(model, s).years }))
  const all = runs.flatMap(r => r.years.map(y => y.closingCash))
  const lo = Math.min(0, ...all), hi = Math.max(0, ...all)
  const n = model.horizon
  const x = (j: number) => 40 + j * (540 / Math.max(1, n - 1)), y = (v: number) => 160 - (v - lo) / (hi - lo || 1) * 140
  const colour: Record<ScenarioName, string> = { Base: '#eeeae2', Downside: '#ff978c', Upside: '#65cdbe', Custom: '#f1c57b' }
  return <figure>
    <svg viewBox="0 0 600 190" className="w-full" role="img" aria-label={'Closing cash by scenario: ' + runs.map(r => r.s + ' ' + r.years.map(v => v.closingCash.toFixed(1)).join(', ')).join('; ')}>
      <line x1="30" x2="590" y1={y(0)} y2={y(0)} stroke="#ffffff55" />
      {runs.map(r => <polyline key={r.s} fill="none" stroke={colour[r.s]} strokeWidth={r.s === model.scenario ? 3 : 1.5} strokeDasharray={r.s === 'Custom' ? '4 3' : undefined} points={r.years.map((v, j) => x(j) + ',' + y(v.closingCash)).join(' ')} />)}
      {runs[0].years.map((v, j) => <text key={j} x={x(j)} y="182" textAnchor="middle" fill="#cbd5e1" fontSize="11">{v.year}</text>)}
    </svg>
    <figcaption className="flex flex-wrap gap-4 text-xs">{runs.map(r => <span key={r.s} style={{ color: colour[r.s] }}>{r.s}{r.s === model.scenario ? ' (selected)' : ''}</span>)}</figcaption>
  </figure>
}

export default function FinanceStatements() {
  const [draft, setModel] = useDraft<StatementsModel | null>('finance.statements', null)
  const model = draft ? withStructure(draft) : null
  const [view, setView] = useState('Income statement')
  const [sample, setSample] = useState(false)

  if (!model) return <section className="lr-register px-4 py-6 md:px-8 text-[#eeeae2] text-sm max-w-3xl">
    <h2 className="text-2xl">Three-statement forecast</h2>
    <p className="mt-2 text-slate-300">A connected income statement, balance sheet and cash flow statement, built from an opening balance sheet and operating drivers. The balance sheet is checked every year and cash is reconciled between the statements.</p>
    <div className="flex flex-wrap gap-3 mt-5">
      <button className="bg-[#c9ded7] text-[#10171b] rounded px-4 py-2" onClick={() => { setModel(sampleStatements()); setSample(true) }}>Start with illustrative values</button>
      <button className="border rounded px-4 py-2" onClick={() => { const m = sampleStatements(); setModel({ ...m, opening: Object.fromEntries(Object.keys(m.opening).map(k => [k, 0])) as Opening, drivers: { ...m.drivers, revenue: 0, fixedOpex: 0, repayment: 0 } }) }}>Start from zero</button>
    </div>
  </section>

  const r = runStatements(model)
  const update = (patch: Partial<StatementsModel>) => { setSample(false); setModel({ ...model, ...patch }) }
  const unit = model.currency + ' m'
  const opening = modelOpening(model)
  const diff = openingDifference(opening)
  const byUnits = model.units.length > 0, byTranches = scheduledDebt(model)
  const unitDriven: (keyof Drivers)[] = ['revenue', 'growth', 'grossMargin', 'opexPct']
  const trancheDriven: (keyof Drivers)[] = ['interestRate', 'repayment']
  const v = r.valuation

  const exportCsv = () => {
    const head = ['Line (' + unit + ', ' + r.scenario + ')', ...r.years.map(y => y.year)]
    const rows = Object.entries(views).flatMap(([section, lines]) => [[section], ...lines.map(([name, get]) => [name, ...r.years.map(y => { const x = get(y); return x === null ? '' : x.toFixed(4) })])])
    download('lumina-three-statements.csv', '\uFEFF' + [head, ...rows].map(row => row.map(csvCell).join(',')).join('\r\n'), 'text/csv')
  }

  return <section className="lr-register px-4 py-6 md:px-8 text-[#eeeae2] text-sm">
    <div className="flex flex-wrap items-end gap-4">
      <div><h2 className="text-2xl">Three-statement forecast</h2><p className="text-slate-400">Annual statements · {unit} · flows at year end{model.periods.view !== 'Annual' ? ' · ' + model.periods.view.toLowerCase() + ' phasing below' : ''}</p></div>
      <label className="text-sm">Currency<select className={input} value={model.currency} onChange={e => update({ currency: e.target.value as StatementsModel['currency'] })}>{currencies.map(c => <option key={c}>{c}</option>)}</select></label>
      <NumberField label="First forecast year" value={model.firstYear} schema={z.number().int().min(1990).max(2100)} onCommit={n => update({ firstYear: n })} />
      <label className="text-sm">Horizon<select className={input} value={model.horizon} onChange={e => update({ horizon: Number(e.target.value) })}>{Array.from({ length: 10 }, (_, j) => j + 1).map(n => <option key={n} value={n}>{n} year{n > 1 ? 's' : ''}</option>)}</select></label>
      <div role="group" aria-label="Scenario" className="flex gap-1">{scenarioNames.map(s => <button key={s} aria-pressed={model.scenario === s} onClick={() => update({ scenario: s })} className={'rounded px-3 py-2 border ' + (model.scenario === s ? 'bg-[#c9ded7] text-[#10171b]' : 'border-[#3b4c52]')}>{s}</button>)}</div>
      <button className="border rounded px-3 py-2 ml-auto" onClick={exportCsv}>Export CSV</button>
      <button className="border rounded px-3 py-2 text-rose-300" onClick={() => { if (window.confirm('Remove the three-statement forecast from this draft?')) setModel(null) }}>Remove forecast</button>
    </div>
    {sample && <p className="mt-3 text-amber-300">Illustrative starting values, not taken from any company. Replace them with your own figures.</p>}

    <div className={'mt-4 rounded-xl p-4 border ' + (r.balances && r.reconciles && !r.warnings.length ? 'border-emerald-700' : 'border-amber-600')} role="status">
      <p><b>{r.balances ? 'Balance sheet balances in every year.' : 'Balance sheet does not balance.'}</b> {r.reconciles ? 'Closing cash agrees with the cash flow statement in every year.' : 'Cash does not reconcile between the balance sheet and the cash flow statement.'}</p>
      {r.warnings.map(w => <p key={w} className="text-amber-300 mt-1">{w}</p>)}
    </div>

    <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 mt-4">
      {[['Enterprise value', v.enterpriseValue], ['Less net debt (opening)', -v.netDebt], ['Equity value', v.equityValue],
        ['PV of forecast free cash flow', v.explicitValue], ['Terminal value share', v.terminalShare]].map(([n, x], j) =>
        <div key={n as string} className={card}><p className="text-xs uppercase tracking-wider text-slate-400">{n}</p><p className="text-2xl mt-1 tabular-nums">{x === null ? 'Not defined' : j === 4 ? (x as number).toFixed(0) + '%' : fmt(x as number)}</p></div>)}
    </div>

    <div className="grid lg:grid-cols-2 gap-4 mt-4">
      <div className={card}><h3 className="text-lg">Enterprise value to equity value · {unit}</h3>
        {v.enterpriseValue === null ? <p className="text-amber-300 mt-2">Not defined: cost of capital must exceed terminal growth.</p> :
          <Bridge unit={unit} items={[{ name: 'PV forecast FCF', value: v.explicitValue }, { name: 'PV terminal', value: v.terminalPresentValue as number }, { name: 'Enterprise value', value: v.enterpriseValue, total: true }, { name: 'Net debt', value: -v.netDebt }, { name: 'Equity value', value: v.equityValue as number, total: true }]} />}
        <p className="text-xs text-slate-400">Enterprise value discounts unlevered free cash flow (EBIT after tax at the stated rate, plus depreciation, less capex and working capital investment) at the cost of capital, with a Gordon growth terminal value. Equity value deducts opening net debt. Valuation date is the opening balance sheet date.</p></div>
      <div className={card}><h3 className="text-lg">Closing cash by scenario · {unit}</h3><Trajectories model={model} />
        <p className="text-xs text-slate-400">Each line is a full run of the model. Scenario adjustments are added to the base drivers in percentage points.</p></div>
    </div>

    <StructureOutputs model={model} r={r} unit={unit} />

    <PeriodsPanel model={model} r={r} update={update} unit={unit} />

    <div className={card + ' mt-4'}>
      <div role="tablist" aria-label="Statements" className="flex flex-wrap gap-1">{Object.keys(views).map(k => <button key={k} role="tab" aria-selected={view === k} onClick={() => setView(k)} className={'rounded px-3 py-2 ' + (view === k ? 'bg-[#26343a]' : '')}>{k}</button>)}</div>
      <div className="relative overflow-x-auto mt-2"><table className="w-full min-w-[40rem] tabular-nums">
        <thead><tr className="text-slate-300"><th className="text-left p-1">{unit} · {r.scenario}</th>{r.years.map(y => <th key={y.year} className="text-right p-1">{y.year}</th>)}</tr></thead>
        <tbody>{views[view].filter(([, get, kind]) => kind !== 'fx' || r.years.some(y => Math.abs(get(y) ?? 0) > 1e-9)).map(([name, get, kind]) => <tr key={name} className={'border-t border-[#3b4c52] ' + (kind === 'bold' ? 'font-semibold' : kind === 'sub' ? 'text-slate-400' : '')}>
          <th scope="row" className={"text-left p-1 " + (kind === "bold" ? "font-semibold" : "font-normal")}>{name}</th>
          {r.years.map(y => { const x = get(y); return <td key={y.year} className={'text-right p-1 ' + (kind === 'sub' && name.includes('difference') || name === 'Balance check' ? (x !== null && Math.abs(x) > 1e-6 ? 'text-rose-300' : '') : '')}>{name === 'Balance check' || name.includes('difference') ? (x !== null && Math.abs(x) > 1e-6 ? fmt(x, 3) : '0') : fmt(x, view === 'Ratios' ? 2 : 1)}</td> })}</tr>)}</tbody>
      </table></div>
    </div>

    <details className={card + ' mt-4'} open={Math.abs(diff) >= 0.005}><summary className="cursor-pointer text-lg">Opening balance sheet · {Math.abs(diff) < 0.005 ? 'balances' : 'out by ' + diff.toFixed(2)}</summary>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-3">{openingFields.map(([k, n]) => k === 'debt' && (byTranches || model.revolver)
        ? <div key={k} className="text-sm"><span>{n}</span><span className="text-slate-400"> ({unit})</span><p className="p-2 mt-1 border border-dashed border-[#3b4c52] rounded tabular-nums">{fmt(opening.debt, 2)}</p><span className="text-xs text-slate-400">{byTranches ? 'Total of the debt tranches' : 'Debt of ' + fmt(model.opening.debt, 2) + ' plus the revolver drawn'}{byTranches && model.revolver ? ' plus the revolver drawn' : ''}</span>{!byTranches && <NumberField label="Term debt" suffix={unit} value={model.opening.debt} schema={openingSchema.shape.debt} onCommit={x => update({ opening: { ...model.opening, debt: x } })} />}</div>
        : <NumberField key={k} label={n} suffix={unit} value={model.opening[k]} schema={openingSchema.shape[k]} onCommit={x => update({ opening: { ...model.opening, [k]: x } })} />)}</div>
      <p className="text-xs text-slate-400 mt-2">Assets {fmt(opening.cash + opening.receivables + opening.inventory + opening.ppe)} · liabilities and equity {fmt(opening.payables + opening.debt + opening.shareCapital + opening.retainedEarnings)}</p>
    </details>

    <details className={card + ' mt-4'} open><summary className="cursor-pointer text-lg">Base drivers</summary>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-3">{driverFields.map(([k, n, s]) => { const off = byUnits && unitDriven.includes(k) ? 'Set by business units' : byTranches && trancheDriven.includes(k) ? 'Set by debt tranches' : undefined
        return <NumberField key={k} label={n} suffix={s} value={model.drivers[k]} schema={driversSchema.shape[k]} disabled={!!off} note={off} onCommit={x => update({ drivers: { ...model.drivers, [k]: x } })} /> })}</div>
    </details>

    <StructureInputs model={model} update={update} />

    <details className={card + ' mt-4'}><summary className="cursor-pointer text-lg">Scenario adjustments (percentage points added to base{byUnits ? ' and to every business unit' : ''})</summary>
      <div className="relative overflow-x-auto"><table className="mt-3 min-w-[36rem]"><thead><tr><th className="text-left p-1">Scenario</th>{adjustFields.map(([, n]) => <th key={n} className="text-left p-1">{n}</th>)}</tr></thead>
        <tbody>{(['Downside', 'Upside', 'Custom'] as const).map(s => <tr key={s}><th scope="row" className="text-left p-1">{s}</th>{adjustFields.map(([k, n]) => <td key={k} className="p-1"><NumberField hideLabel label={s + ' ' + n} value={model.adjustments[s][k]} schema={adjustmentSchema.shape[k]} onCommit={x => update({ adjustments: { ...model.adjustments, [s]: { ...model.adjustments[s], [k]: x } } })} /></td>)}</tr>)}</tbody></table></div>
    </details>

    <p className="text-xs text-slate-400 mt-4">Conventions: interest on opening balances, depreciation on opening PP&E, tax after losses carried forward, business unit flows translated at each year's rate, revolver drawn only when one is set up. Quarterly and monthly views phase the annual forecast and add back to it; translation of foreign net assets is not modelled yet. The forecast is part of this scenario's Finance draft: save a version to keep it and approve it to use it in Lumina ONE.</p>
  </section>
}
