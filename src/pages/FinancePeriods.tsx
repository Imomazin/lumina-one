import { useState } from 'react'
import { useDraft } from './useDraft'
import { NumberField } from './NumberField'
import { phase, shares, monthLabel, fyLabel, seasonalityFromLedger, periodViews, periodsSchema, defaultPeriods, type PeriodRow, type Periods } from '../core/calc/periods'
import type { StatementsModel, StatementsResult } from '../core/calc/statements'
import type { Ledger } from '../core/calc/ledger'

const input = 'block w-full bg-[#10171b] border border-[#3b4c52] rounded p-2 mt-1'
const card = 'border border-[#3b4c52] rounded-xl p-4'
const fmt = (v: number, dp = 1) => Math.abs(v) < 0.05 && dp === 1 ? '0.0' : v < 0 ? '(' + Math.abs(v).toFixed(dp) + ')' : v.toFixed(dp)
const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

type Line = [string, (p: PeriodRow) => number, ('bold' | 'sub')?]
const lines: Line[] = [
  ['Revenue', p => p.revenue, 'bold'], ['Gross profit', p => p.grossProfit], ['EBITDA', p => p.ebitda, 'bold'], ['Net income', p => p.netIncome, 'bold'],
  ['Working capital (increase)', p => -p.changeWorkingCapital], ['Operating cash flow', p => p.operatingCashFlow, 'bold'], ['Capital expenditure', p => -p.capex],
  ['Debt repayment', p => -p.debtRepayment], ['Revolving facility drawn (repaid)', p => p.revolverDraw], ['Dividends paid', p => -p.dividends],
  ['Net cash flow', p => p.netCashFlow, 'bold'], ['Closing cash', p => p.cash, 'bold'],
  ['Receivables', p => p.receivables], ['Inventory', p => p.inventory], ['Payables', p => p.payables], ['Debt', p => p.debt], ['Balance check', p => p.balanceCheck, 'sub'],
]

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv' }))
  const a = document.createElement('a'); a.href = url; a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function Timeline({ rows, unit, lowLabels }: { rows: PeriodRow[]; unit: string; lowLabels: Set<string> }) {
  const lo = Math.min(0, ...rows.map(r => r.cash)), hi = Math.max(0, ...rows.map(r => r.cash))
  const n = rows.length
  const x = (j: number) => 40 + j * (550 / Math.max(1, n - 1)), y = (v: number) => 165 - (v - lo) / (hi - lo || 1) * 145
  const yearEnds = rows.map((r, j) => ({ r, j })).filter(({ r, j }) => rows[j + 1]?.year !== r.year)
  return <svg viewBox="0 0 600 200" className="w-full" role="img" aria-label={'Period-end cash in ' + unit + ': ' + rows.map(r => r.label + ' ' + r.cash.toFixed(1)).join(', ')}>
    <line x1="30" x2="595" y1={y(0)} y2={y(0)} stroke="#ffffff55" />
    {lo < 0 && <rect x="30" width="565" y={y(0)} height={y(lo) - y(0)} fill="#ff978c" opacity="0.08" />}
    {yearEnds.map(({ r, j }) => <g key={r.year}><line x1={x(j)} x2={x(j)} y1="15" y2="170" stroke="#ffffff22" strokeDasharray="3 3" /><text x={x(j)} y="190" textAnchor="middle" fill="#cbd5e1" fontSize="11">{r.label}</text></g>)}
    <polyline fill="none" stroke="#65cdbe" strokeWidth="2" points={rows.map((r, j) => x(j) + ',' + y(r.cash)).join(' ')} />
    {rows.map((r, j) => lowLabels.has(r.label) ? <g key={r.label}><circle cx={x(j)} cy={y(r.cash)} r="4" fill={r.cash < 0 ? '#ff978c' : '#f1c57b'} /><title>Lowest in {r.year}: {r.label} {r.cash.toFixed(2)}</title></g> : null)}
    <text x="32" y="12" fill="#cbd5e1" fontSize="11">{fmt(hi)}</text>
    {lo < 0 && <text x="32" y={y(lo) - 3} fill="#ff978c" fontSize="11">{fmt(lo)}</text>}
  </svg>
}

export function PeriodsPanel({ model, r, update, unit }: { model: StatementsModel; r: StatementsResult; update: (p: Partial<StatementsModel>) => void; unit: string }) {
  const p = model.periods ?? defaultPeriods()
  const [ledger] = useDraft<Ledger | null>('finance.ledger', null)
  const [year, setYear] = useState(model.firstYear)
  const [note, setNote] = useState('')
  const set = (patch: Partial<Periods>) => { setNote(''); update({ periods: { ...p, ...patch } }) }
  const ph = phase(model, r, p)
  const share = shares(p.seasonality)
  const shownYear = r.years.some(y => y.year === year) ? year : model.firstYear
  const rows = p.view === 'Monthly' ? ph.rows.filter(x => x.year === shownYear) : ph.rows
  const lowLabels = new Set(ph.lows.map(l => l.label))

  const fromActuals = () => {
    if (!ledger) { setNote('No imported actuals in this draft. Import monthly or quarterly trial balances on the Financial data tab first.'); return }
    const s = seasonalityFromLedger(ledger)
    if ('reason' in s) { setNote(s.reason); return }
    update({ periods: { ...p, seasonality: s.weights, yearStart: s.yearStart, source: s.source } })
    setNote('Seasonality set from ' + s.source.charAt(0).toLowerCase() + s.source.slice(1) + ', with the financial year starting in ' + months[s.yearStart - 1] + '.')
  }
  const exportCsv = () => {
    const head = ['Line (' + unit + ', ' + r.scenario + ')', ...ph.rows.map(x => x.label)]
    const body = lines.map(([n, get]) => [n, ...ph.rows.map(x => get(x).toFixed(4))])
    download('lumina-' + p.view.toLowerCase() + '-forecast.csv', '\uFEFF' + [head, ...body].map(row => row.map(c => /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c).join(',')).join('\r\n'))
  }

  return <div className={card + ' mt-4'}>
    <div className="flex flex-wrap items-center gap-3">
      <h3 className="text-lg mr-auto">Forecast periods · {unit}</h3>
      <div role="group" aria-label="Forecast periods" className="flex gap-1">{periodViews.map(v => <button key={v} aria-pressed={p.view === v} onClick={() => set({ view: v })} className={'rounded px-3 py-2 border ' + (p.view === v ? 'bg-[#c9ded7] text-[#10171b]' : 'border-[#3b4c52]')}>{v}</button>)}</div>
      {p.view !== 'Annual' && <button className="border rounded px-3 py-2" onClick={exportCsv}>Export {p.view.toLowerCase()} CSV</button>}
    </div>
    {p.view === 'Annual'
      ? <p className="text-slate-300 mt-2">The forecast runs in financial years. Choose quarterly or monthly to phase each year by a seasonality profile and see period-end cash, including low points the year end does not show.</p>
      : <>
        <p className={'mt-2 ' + (ph.compatible ? 'text-slate-300' : 'text-rose-300')} role="status">{ph.compatible ? `Every ${p.view === 'Monthly' ? 'month' : 'quarter'} adds back to the annual statements and every year-end balance matches.` : `Periods differ from the annual statements by up to ${ph.maxDifference.toExponential(2)}.`} Seasonality: {p.source ?? 'entered by hand'}.</p>
        {ph.warnings.map(w => <p key={w} className="text-amber-300 mt-1">{w}</p>)}
        {ph.revolver.some(x => x.peak > 1e-9) && <div className="relative overflow-x-auto mt-3"><table className="w-full max-w-2xl tabular-nums text-sm"><caption className="text-left font-semibold">Revolving facility within the year · limit {fmt(model.revolver?.limit ?? 0)}</caption>
          <thead><tr className="text-slate-300 whitespace-nowrap"><th className="text-left p-1">Year</th><th className="text-right p-1">Highest month-end balance</th><th className="text-left p-1 pl-3">Month</th><th className="text-right p-1">Year end</th><th className="text-right p-1">Estimated extra interest</th></tr></thead>
          <tbody>{ph.revolver.map(x => { const ye = r.years.find(y => y.year === x.year)?.revolver ?? 0; return <tr key={x.year} className="border-t border-[#3b4c52]"><th scope="row" className="text-left p-1 font-normal">{fyLabel(x.year, p.yearStart)}</th><td className="text-right p-1">{fmt(x.peak)}</td><td className="p-1 pl-3">{x.peak > 1e-9 ? x.label : 'not drawn'}</td><td className="text-right p-1">{fmt(ye)}</td><td className="text-right p-1">{fmt(x.interest, 2)}</td></tr> })}</tbody></table>
          <p className="text-xs text-slate-400 mt-1">Extra interest is the facility rate on month-end drawings above the opening balance, one twelfth a month. It is not charged in the statements, which take interest on opening balances.</p></div>}
        <div className="grid lg:grid-cols-3 gap-4 mt-3">
          <figure className="lg:col-span-2 min-w-0"><figcaption className="font-semibold">Period-end cash · {r.scenario} case</figcaption><Timeline rows={ph.rows} unit={unit} lowLabels={lowLabels} /></figure>
          <div className="relative overflow-x-auto"><table className="w-full tabular-nums text-sm"><caption className="text-left font-semibold">Lowest cash in each year</caption>
            <thead><tr className="text-slate-300 whitespace-nowrap"><th className="text-left p-1">Year</th><th className="text-left p-1">Lowest at</th><th className="text-right p-1">Cash</th><th className="text-right p-1">Year end</th></tr></thead>
            <tbody>{ph.lows.map(l => <tr key={l.year} className="border-t border-[#3b4c52]"><th scope="row" className="text-left p-1 font-normal">{fyLabel(l.year, p.yearStart)}</th><td className="p-1">{l.label}</td><td className={'text-right p-1 ' + (l.cash < 0 ? 'text-rose-300' : '')}>{fmt(l.cash)}</td><td className="text-right p-1">{fmt(l.yearEnd)}</td></tr>)}</tbody></table></div>
        </div>
        {p.view === 'Monthly' && <label className="text-sm inline-block mt-3">Year shown<select className={input} value={shownYear} onChange={e => setYear(Number(e.target.value))}>{r.years.map(y => <option key={y.year} value={y.year}>{fyLabel(y.year, p.yearStart)}</option>)}</select></label>}
        <div className="relative overflow-x-auto mt-2"><table className="w-full min-w-[48rem] tabular-nums text-sm">
          <thead><tr className="text-slate-300 whitespace-nowrap"><th className="text-left p-1">{unit} · {r.scenario}</th>{rows.map(x => <th key={x.label} className="text-right p-1">{x.label}</th>)}</tr></thead>
          <tbody>{lines.map(([n, get, kind]) => <tr key={n} className={'border-t border-[#3b4c52] ' + (kind === 'bold' ? 'font-semibold' : kind === 'sub' ? 'text-slate-400' : '')}>
            <th scope="row" className={'text-left p-1 whitespace-nowrap ' + (kind === 'bold' ? 'font-semibold' : 'font-normal')}>{n}</th>
            {rows.map(x => { const v = get(x); return <td key={x.label} className={'text-right p-1 ' + (n === 'Closing cash' && v < 0 ? 'text-rose-300' : '')}>{n === 'Balance check' ? (Math.abs(v) > 1e-6 ? fmt(v, 3) : '0') : fmt(v)}</td> })}</tr>)}</tbody></table></div>
      </>}

    <details className="mt-4" open={p.view !== 'Annual'}><summary className="cursor-pointer font-semibold">Phasing assumptions</summary>
      <p className="text-xs text-slate-400 mt-1">Revenue, cost of sales and variable costs follow the seasonality weights. Fixed costs, depreciation, interest, tax and capital expenditure fall evenly. Receivables, inventory and payables move to their year-end balance in line with cumulative revenue. Debt repayments fall in the last month of the year, as in the annual model, and covenants are tested at the year end. {model.revolver ? (p.revolverWithinYear ? 'The revolving facility draws in any month that would end below minimum cash, within its limit, and is repaid as cash recovers; its year-end balance is the annual figure. Interest on drawings within the year is estimated, not charged in the statements.' : 'The revolving facility moves only in the last month of the year.') : ''}</p>
      <div className="flex flex-wrap gap-3 mt-2">
        <label className="text-sm">Financial year starts<select className={input} value={p.yearStart} onChange={e => set({ yearStart: Number(e.target.value) })}>{months.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select></label>
        {model.revolver && <label className="text-sm flex items-center gap-2 self-end pb-2"><input type="checkbox" checked={p.revolverWithinYear} onChange={e => set({ revolverWithinYear: e.target.checked })} /> Revolving facility draws within the year</label>}
        <label className="text-sm">Dividends paid in<select className={input} value={p.dividendMonth} onChange={e => set({ dividendMonth: Number(e.target.value) })}>{months.map((_, i) => <option key={i} value={i + 1}>{monthLabel(model.firstYear, i + 1, p.yearStart).split(' ')[0]} (month {i + 1})</option>)}</select></label>
      </div>
      <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-12 gap-2 mt-3">{p.seasonality.map((w, i) => <div key={i}>
        <NumberField label={monthLabel(model.firstYear, i + 1, p.yearStart).split(' ')[0]} value={w} schema={periodsSchema.shape.seasonality.element} onCommit={v => { const next = p.seasonality.map((x, j) => j === i ? v : x); if (next.some(x => x > 0)) set({ seasonality: next, source: null }) }} />
        <span className="text-xs text-slate-400 tabular-nums">{(share[i] * 100).toFixed(1)}%</span></div>)}</div>
      <p className="text-xs text-slate-400 mt-1">Weights are relative; each month's share of the year is shown under it.</p>
      <div className="flex flex-wrap gap-2 mt-2">
        <button className="border rounded px-3 py-2" onClick={() => set({ seasonality: Array<number>(12).fill(1), source: null })}>Even months</button>
        <button className="border rounded px-3 py-2" onClick={fromActuals}>Use imported actuals</button>
      </div>
      {note && <p className="text-sm mt-2" role="status">{note}</p>}
    </details>
  </div>
}
