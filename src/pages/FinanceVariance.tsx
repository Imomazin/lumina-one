import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useDraft } from './useDraft'
import { readWorkbook, writeWorkbook, WorkbookError, type Cell } from '../core/calc/xlsx'
import { parseCsv } from '../core/calc/risk'
import { toCsvText, frequencyOf, scales, type Ledger, type Scale } from '../core/calc/ledger'
import { currencies, type StatementsModel } from '../core/calc/statements'
import { budgetFromForecast, budgetSchema, readBudget, compare, bridge, favourable, budgetTemplate, templateHeader, lineKeys, fileColumns, bridgeTargets, type Budget, type BudgetImport, type Derived, type BridgeStep, type BridgeTarget, type Comparison } from '../core/calc/budget'

const input = 'block w-full bg-[#10171b] border border-[#3b4c52] rounded p-2 mt-1'
const card = 'border border-[#3b4c52] rounded-xl p-4'
const button = 'border rounded px-3 py-2'
const primary = 'bg-[#c9ded7] text-[#10171b] rounded px-4 py-2'
const now = () => new Date().toISOString()
const fmt = (v: number | null, dp = 1) => v === null || !Number.isFinite(v) ? 'n/a' : Math.abs(v) < 0.5 * 10 ** -dp ? (0).toFixed(dp) : v < 0 ? '(' + Math.abs(v).toFixed(dp) + ')' : v.toFixed(dp)
const signed = (v: number, dp = 1) => (v > 0 ? '+' : '') + fmt(v, dp)
const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

function download(name: string, data: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }))
  const a = document.createElement('a'); a.href = url; a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Profit and loss rows of the variance table, in statement order. */
const rows: [keyof Derived, string, boolean][] = [
  ['revenue', 'Revenue', false], ['otherIncome', 'Other operating income', false], ['costOfSales', 'Cost of sales', false], ['grossProfit', 'Gross profit', true],
  ['opex', 'Operating costs', false], ['ebitda', 'EBITDA', true], ['depreciation', 'Depreciation and amortisation', false], ['ebit', 'EBIT', true],
  ['netInterest', 'Net interest expense', false], ['profitBeforeTax', 'Profit before tax', true], ['tax', 'Tax', false], ['netIncome', 'Net income', true],
]

function Waterfall({ steps, unit }: { steps: BridgeStep[]; unit: string }) {
  let run = 0
  const bars = steps.map(s => {
    if (s.total) { run = s.value; return { ...s, from: 0, to: s.value } }
    const from = run; run += s.value
    return { ...s, from, to: run }
  })
  const all = bars.flatMap(b => [b.from, b.to])
  const lo = Math.min(0, ...all), hi = Math.max(0, ...all)
  const y = (v: number) => 20 + (hi - v) / (hi - lo || 1) * 170
  const w = 560 / bars.length
  const dp = Math.max(...all.map(Math.abs)) < 10 ? 2 : 1
  return <svg viewBox="0 0 600 260" className="w-full" role="img" aria-label={'Variance bridge in ' + unit + ': ' + steps.map(s => s.name + ' ' + (s.total ? fmt(s.value, dp) : signed(s.value, dp))).join(', ')}>
    <line x1="30" x2="595" y1={y(0)} y2={y(0)} stroke="#ffffff55" />
    {bars.map((b, j) => {
      const x = 35 + j * w
      const fill = b.total ? '#c9ded7' : b.value < 0 ? '#ff978c' : '#65cdbe'
      return <g key={b.name}>
        <rect x={x + w * 0.15} width={w * 0.7} y={Math.min(y(b.from), y(b.to))} height={Math.max(1, Math.abs(y(b.to) - y(b.from)))} fill={fill}><title>{b.name}: {b.total ? fmt(b.value, 2) : signed(b.value, 2)}</title></rect>
        {j < bars.length - 1 && <line x1={x + w * 0.85} x2={x + w * 1.15} y1={y(b.to)} y2={y(b.to)} stroke="#ffffff66" strokeDasharray="2 2" />}
        <text x={x + w / 2} y={Math.min(y(b.from), y(b.to)) - 4} textAnchor="middle" fill="#eeeae2" fontSize="10">{b.total ? fmt(b.value, dp) : signed(b.value, dp)}</text>
        <foreignObject x={x} y="200" width={w} height="58"><div style={{ fontSize: 10, color: '#cbd5e1', textAlign: 'center', lineHeight: 1.2 }}>{b.name}</div></foreignObject>
      </g>
    })}
  </svg>
}

interface Preview { file: string; sheet: string | null; result: BudgetImport; currency: Budget['currency']; yearStart: number; scale: Scale }

export default function FinanceVariance() {
  const [budget, setBudget] = useDraft<Budget | null>('finance.budget', null)
  const [model] = useDraft<StatementsModel | null>('finance.statements', null)
  const [ledger] = useDraft<Ledger | null>('finance.ledger', null)
  const [preview, setPreview] = useState<Preview | null>(null)
  const [fileError, setFileError] = useState('')
  const [replacing, setReplacing] = useState(false)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const [settings, setSettings] = useState({ currency: (ledger?.currency ?? model?.currency ?? 'GBP'), yearStart: ledger?.yearStart ?? model?.periods?.yearStart ?? 1, scale: 'millions' as Scale })
  const [pick, setPick] = useState<{ year: number | null; period: string }>({ year: null, period: 'ytd' })
  const [target, setTarget] = useState<BridgeTarget>('EBITDA')

  const comparison = useMemo<Comparison | { reason: string } | null>(() => budget ? compare(budget, ledger) : null, [budget, ledger])

  const adopt = () => {
    if (!model) return
    const b = budgetFromForecast(model, now())
    const ok = budgetSchema.safeParse(b)
    if (!ok.success) { setFileError('The forecast could not be adopted: ' + ok.error.issues[0].message); return }
    setBudget(ok.data); setReplacing(false); setPreview(null); setFileError(''); setPick({ year: null, period: 'ytd' })
  }

  const readFile = async (f: File) => {
    setFileError(''); setPreview(null)
    const name = f.name.toLowerCase()
    try {
      let raw: (string | { value: Cell; date: boolean })[][], sheet: string | null = null
      if (name.endsWith('.csv')) {
        if (f.size > 5 * 1024 * 1024) throw new WorkbookError('The file is larger than 5 MB.')
        const text = await f.text()
        if (text.includes('\uFFFD')) throw new WorkbookError('The file is not UTF-8 text. Save it as CSV UTF-8 and try again.')
        raw = parseCsv(text)
      } else if (name.endsWith('.xlsx')) {
        const book = await readWorkbook(new Uint8Array(await f.arrayBuffer()), 'Budget')
        raw = book.rows; sheet = book.name
      } else throw new WorkbookError('Only .csv and .xlsx files are accepted. Save other formats, including .xls, as one of these.')
      setPreview({ file: f.name, sheet, result: readBudget(raw, settings.scale), ...settings })
    } catch (e) {
      setFileError(e instanceof WorkbookError ? e.message : 'The file could not be read.')
    }
  }

  const confirmImport = () => {
    if (!preview) return
    const b = { name: preview.file.replace(/\.(csv|xlsx)$/i, '').slice(0, 120) || 'Imported budget', currency: preview.currency, yearStart: preview.yearStart, source: `Imported from ${preview.file}${preview.sheet ? ', sheet ' + preview.sheet : ''}, amounts in ${preview.scale}`, adoptedAt: now(), rows: preview.result.rows }
    const ok = budgetSchema.safeParse(b)
    if (!ok.success) { setFileError(ok.error.issues[0].message); return }
    setBudget(ok.data); setPreview(null); setReplacing(false); setPick({ year: null, period: 'ytd' })
  }

  const exportBudget = (b: Budget) => download('lumina-budget.csv', toCsvText([templateHeader, ...b.rows.map(r => [r.period, ...lineKeys.map(k => +r[k].toFixed(6))])]), 'text/csv')

  const templates = <div className="flex flex-wrap gap-2">
    <button className={button} onClick={() => download('lumina-budget-template.csv', toCsvText(budgetTemplate), 'text/csv')}>CSV template</button>
    <button className={button} onClick={() => download('lumina-budget-template.xlsx', writeWorkbook([
      { name: 'Budget', rows: budgetTemplate, textColumns: [0], widths: [10, 12, 14, 14, 16, 14, 14, 10] },
      { name: 'Notes', widths: [18, 100], rows: [['Column', 'What to enter'],
        ['period', 'Financial year 2026, quarter of financial year 2026-Q1, or calendar month 2026-03. One period type per file. Enter months as text, not dates.'],
        ...lineKeys.map(k => [fileColumns[k], k === 'revenue' ? 'Required. Budgeted revenue for the period.' : k === 'netInterest' ? 'Interest expense less interest income. Negative when income is larger.' : k === 'otherIncome' ? 'Other operating income, positive.' : 'Cost for the period, entered as a positive number.']),
        ['Amounts', 'Choose the scale (units, thousands or millions) when you import. Missing columns and blank cells are read as zero and listed in the preview.'],
        ['Example rows', 'The rows on the Budget sheet are illustrative. Replace them with your own.']] },
    ]), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')}>Excel template</button>
  </div>

  const sourcePanel = <div className={card + ' mt-4'}>
    <h3 className="text-lg">Set the budget</h3>
    <div className="grid md:grid-cols-2 gap-4 mt-2">
      <div>
        <h4 className="font-semibold">Adopt the forecast</h4>
        {model ? <>
          <p className="text-slate-300 mt-1">Freezes the {model.scenario.toLowerCase()} case of the three-statement forecast as the budget, {(model.periods?.view ?? 'Annual').toLowerCase()}, in {model.currency} with the financial year starting in {months[(model.periods?.yearStart ?? 1) - 1]}. Later changes to the forecast do not change the budget.</p>
          <button className={primary + ' mt-3'} onClick={adopt}>Adopt the forecast as the budget</button>
          <p className="text-xs text-slate-400 mt-2">Choose monthly or quarterly phasing on the <Link className="underline" to="../statements" relative="path">Three statements</Link> tab first if your actuals are monthly or quarterly.</p>
        </> : <p className="text-slate-300 mt-1">There is no forecast in this draft. <Link className="underline" to="../statements" relative="path">Build the three-statement forecast</Link> or import a budget file.</p>}
      </div>
      <div>
        <h4 className="font-semibold">Import a budget file</h4>
        <p className="text-slate-300 mt-1">One row per period with profit and loss lines. Any error rejects the whole file.</p>
        <div className="flex flex-wrap items-end gap-3 mt-2">
          <label className="text-sm">Currency<select className={input} value={settings.currency} onChange={e => setSettings({ ...settings, currency: e.target.value as Budget['currency'] })}>{currencies.map(c => <option key={c}>{c}</option>)}</select></label>
          <label className="text-sm">Year starts in<select className={input} value={settings.yearStart} onChange={e => setSettings({ ...settings, yearStart: Number(e.target.value) })}>{months.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select></label>
          <label className="text-sm">Amounts are in<select className={input} value={settings.scale} onChange={e => setSettings({ ...settings, scale: e.target.value as Scale })}>{(Object.keys(scales) as Scale[]).map(s => <option key={s}>{s}</option>)}</select></label>
        </div>
        <div className="flex flex-wrap gap-2 mt-3">
          <label className={primary + ' cursor-pointer'}>Choose file<input type="file" className="sr-only" accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void readFile(f) }} /></label>
          {templates}
        </div>
      </div>
    </div>
    {fileError && <p role="alert" className="text-rose-300 mt-3">{fileError}</p>}
    {preview && <div className="border-t border-[#3b4c52] mt-4 pt-3" aria-live="polite">
      <p><strong>{preview.file}</strong>{preview.sheet ? ', sheet ' + preview.sheet : ''} · {preview.currency} · year starts in {months[preview.yearStart - 1]} · amounts in {preview.scale}</p>
      {preview.result.errors.length ? <><p className="text-rose-300 mt-2">Not imported. Fix these and choose the file again:</p><ul className="list-disc ml-5 text-rose-300">{preview.result.errors.slice(0, 20).map(e => <li key={e}>{e}</li>)}</ul>{preview.result.errors.length > 20 && <p className="text-rose-300">and {preview.result.errors.length - 20} more.</p>}</> : <>
        <p className="mt-2">{preview.result.rows.length} {frequencyOf(preview.result.rows[0].period).toLowerCase()} period{preview.result.rows.length === 1 ? '' : 's'}, {preview.result.rows[0].period} to {preview.result.rows[preview.result.rows.length - 1].period}.</p>
        {preview.result.notes.map(n => <p key={n} className="text-amber-200">{n}</p>)}
        <div className="flex gap-2 mt-3"><button className={primary} onClick={confirmImport}>{budget ? 'Replace the budget' : 'Use this budget'}</button><button className={button} onClick={() => setPreview(null)}>Cancel</button></div>
      </>}
    </div>}
    {budget && <button className={button + ' mt-4'} onClick={() => { setReplacing(false); setPreview(null); setFileError('') }}>Keep the current budget</button>}
  </div>

  const head = <div><h2 className="text-2xl">Budget and variance</h2><p className="text-slate-400">Imported actuals against a budget, period by period, with variance bridges</p></div>

  if (!budget) return <section className="lr-register px-4 py-6 md:px-8 text-[#eeeae2] text-sm">
    {head}
    <p className="mt-2 text-slate-300 max-w-3xl">Set a budget by adopting the forecast or importing a file. Actuals come from the trial balances on the <Link className="underline" to="../data" relative="path">Financial data</Link> tab. Budget and actuals must share a currency and financial year start; nothing is converted.</p>
    {sourcePanel}
  </section>

  const c = comparison && !('reason' in comparison) ? comparison : null
  const year = c ? c.years.find(y => y.year === pick.year) ?? c.years[c.years.length - 1] : undefined
  const inYear = c && year ? c.periods.filter(p => p.year === year.year) : []
  const chosen = pick.period !== 'ytd' ? inYear.find(p => p.key === pick.period) : undefined
  const B = chosen?.budget ?? year?.budget, A = chosen?.actual ?? year?.actual
  const scopeLabel = chosen ? chosen.label : year ? (year.count === 1 && c?.frequency === 'Annual' ? year.label : `${year.label} to date, through ${year.through}`) : ''
  const unit = budget.currency + ' m'
  const fb = frequencyOf(budget.rows[0].period)

  const exportComparison = () => {
    if (!c) return
    const out: (string | number)[][] = [['period', 'line', 'budget', 'actual', 'variance', 'favourable']]
    for (const p of c.periods) for (const [k, label] of rows) { const v = p.actual[k] - p.budget[k]; out.push([p.label, label, +p.budget[k].toFixed(6), +p.actual[k].toFixed(6), +v.toFixed(6), favourable(k, v) ? 'yes' : 'no']) }
    download('lumina-budget-variance.csv', toCsvText(out), 'text/csv')
  }

  return <section className="lr-register px-4 py-6 md:px-8 text-[#eeeae2] text-sm">
    {head}

    <div className={card + ' mt-4'}>
      <div className="flex flex-wrap items-start gap-3">
        <div className="mr-auto min-w-0">
          <h3 className="text-lg break-words">{budget.name}</h3>
          <p className="text-slate-300">{budget.source}. {budget.rows.length} {fb.toLowerCase()} period{budget.rows.length === 1 ? '' : 's'}, {budget.rows[0].period} to {budget.rows[budget.rows.length - 1].period} · {unit} · year starts in {months[budget.yearStart - 1]} · set {new Date(budget.adoptedAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className={button} onClick={() => exportBudget(budget)}>Export budget</button>
          <button className={button} onClick={() => { setReplacing(true); setConfirmRemove(false) }}>Replace</button>
          {confirmRemove ? <><button className="border border-rose-300 text-rose-200 rounded px-3 py-2" onClick={() => { setBudget(null); setConfirmRemove(false) }}>Confirm remove</button><button className={button} onClick={() => setConfirmRemove(false)}>Cancel</button></> : <button className={button} onClick={() => setConfirmRemove(true)}>Remove</button>}
        </div>
      </div>
    </div>
    {replacing && sourcePanel}

    {comparison && 'reason' in comparison && <p role="status" className={card + ' mt-4 text-amber-200'}>{comparison.reason}</p>}
    {c && !c.periods.length && <p role="status" className={card + ' mt-4 text-amber-200'}>No period is held in full in both the budget and the actuals yet. {c.awaiting} budget period{c.awaiting === 1 ? '' : 's'} await actuals{c.outside ? `; ${c.outside} actual period${c.outside === 1 ? ' is' : 's are'} outside the budget` : ''}.</p>}

    {c && year && B && A && <>
      <div className={card + ' mt-4'}>
        <div className="flex flex-wrap items-end gap-3">
          <h3 className="text-lg mr-auto">Variance · {scopeLabel} · {unit}</h3>
          <label className="text-sm">Financial year<select className={input} value={year.year} onChange={e => setPick({ year: Number(e.target.value), period: 'ytd' })}>{c.years.map(y => <option key={y.year} value={y.year}>{y.label}</option>)}</select></label>
          {c.frequency !== 'Annual' && <label className="text-sm">Period<select className={input} value={chosen ? chosen.key : 'ytd'} onChange={e => setPick({ year: year.year, period: e.target.value })}><option value="ytd">Year to date</option>{inYear.map(p => <option key={p.key} value={p.key}>{p.label}</option>)}</select></label>}
          <button className={button} onClick={exportComparison}>Export CSV</button>
        </div>
        <div className="relative overflow-x-auto mt-3"><table className="w-full min-w-[34rem] tabular-nums">
          <thead><tr className="text-slate-300 whitespace-nowrap"><th className="text-left p-1">Line</th><th className="text-right p-1">Budget</th><th className="text-right p-1">Actual</th><th className="text-right p-1">Variance</th><th className="text-right p-1">Variance %</th><th className="text-left p-1 pl-3">Effect</th></tr></thead>
          <tbody>{rows.map(([k, label, total]) => {
            const v = A[k] - B[k], fav = favourable(k, v), small = Math.abs(v) < 0.0005
            return <tr key={k} className={'border-t border-[#3b4c52] ' + (total ? 'font-semibold' : '')}>
              <th scope="row" className={'text-left p-1 ' + (total ? '' : 'font-normal')}>{label}</th>
              <td className="text-right p-1">{fmt(B[k], 2)}</td><td className="text-right p-1">{fmt(A[k], 2)}</td>
              <td className={'text-right p-1 ' + (small ? '' : fav ? 'text-emerald-300' : 'text-rose-300')}>{small ? '0.00' : signed(v, 2)}</td>
              <td className="text-right p-1">{Math.abs(B[k]) < 1e-9 ? 'n/a' : signed(v / Math.abs(B[k]) * 100) + '%'}</td>
              <td className="p-1 pl-3 whitespace-nowrap">{small ? 'On budget' : fav ? 'Favourable' : 'Adverse'}</td>
            </tr>
          })}</tbody></table></div>
        <p className="text-xs text-slate-400 mt-2">Variance is actual less budget. It is favourable when it raises profit: more revenue or income, or lower costs. Percentages are of the budget amount.</p>
      </div>

      <div className={card + ' mt-4'}>
        <div className="flex flex-wrap items-end gap-3">
          <h3 className="text-lg mr-auto">Bridge from budget to actual · {scopeLabel}</h3>
          <div role="group" aria-label="Bridge to" className="flex gap-1">{bridgeTargets.map(t => <button key={t} aria-pressed={target === t} className={'rounded px-3 py-1 border ' + (target === t ? 'bg-[#c9ded7] text-[#10171b]' : '')} onClick={() => setTarget(t)}>{t}</button>)}</div>
        </div>
        <Waterfall steps={bridge(B, A, target)} unit={unit} />
        <p className="text-xs text-slate-400 mt-1">Revenue at budget margin is the revenue variance times the budget gross margin. Gross margin rate is the rest of the gross profit variance: actual revenue times the change in margin. Cost steps are negative when actual costs exceed budget. The steps add up exactly to the actual figure.</p>
      </div>

      <div className={card + ' mt-4'}>
        <h3 className="text-lg">By period · {year.label} · {unit}</h3>
        <div className="relative overflow-x-auto mt-2"><table className="w-full min-w-[40rem] tabular-nums">
          <thead><tr className="text-slate-300 whitespace-nowrap"><th className="text-left p-1">Period</th><th className="text-right p-1">Revenue budget</th><th className="text-right p-1">Revenue actual</th><th className="text-right p-1">EBITDA budget</th><th className="text-right p-1">EBITDA actual</th><th className="text-right p-1">EBITDA variance</th><th className="text-right p-1">Net income variance</th></tr></thead>
          <tbody>{inYear.map(p => {
            const e = p.actual.ebitda - p.budget.ebitda, n = p.actual.netIncome - p.budget.netIncome
            return <tr key={p.key} className="border-t border-[#3b4c52]"><th scope="row" className="text-left p-1 font-normal whitespace-nowrap">{p.label}</th>
              <td className="text-right p-1">{fmt(p.budget.revenue, 2)}</td><td className="text-right p-1">{fmt(p.actual.revenue, 2)}</td>
              <td className="text-right p-1">{fmt(p.budget.ebitda, 2)}</td><td className="text-right p-1">{fmt(p.actual.ebitda, 2)}</td>
              <td className={'text-right p-1 ' + (e >= 0 ? 'text-emerald-300' : 'text-rose-300')}>{signed(e, 2)}</td>
              <td className={'text-right p-1 ' + (n >= 0 ? 'text-emerald-300' : 'text-rose-300')}>{signed(n, 2)}</td></tr>
          })}</tbody></table></div>
      </div>
    </>}

    {c && <div className="text-xs text-slate-400 mt-3 space-y-1">
      {c.notes.map(n => <p key={n}>{n}</p>)}
      {c.awaiting > 0 && c.periods.length > 0 && <p>{c.awaiting} budget period{c.awaiting === 1 ? '' : 's'} at this frequency await actuals.</p>}
      {c.outside > 0 && c.periods.length > 0 && <p>{c.outside} actual period{c.outside === 1 ? ' is' : 's are'} outside the budget and not compared.</p>}
      {c.excluded.length > 0 && <p>Actuals left out because profit and loss cannot be stated for them: {c.excluded.join(', ')}. See the checks on the Financial data tab.</p>}
      <p>Actuals are the mapped trial balance lines in {budget.currency}, converted from {ledger?.scale ?? 'their scale'} to millions.</p>
    </div>}
  </section>
}
