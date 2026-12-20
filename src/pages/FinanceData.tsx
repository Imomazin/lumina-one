import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useDraft } from './useDraft'
import { readWorkbook, writeWorkbook, WorkbookError, type Cell } from '../core/calc/xlsx'
import { parseCsv } from '../core/calc/risk'
import {
  emptyLedger, readTrialBalance, applyImport, readMapping, applyMapping, mapAccount, setRate, setSettings, removePeriod, log,
  checkLedger, periodStatements, frequencyOf, periodsPerYear, annualStatements, forecastSeed, applySeed, entriesOf, sortPeriods, scaleLabel,
  lineNames, lineDefs, bases, importColumns, templateRows, exportEntries, exportMapping, toCsvText,
  type Ledger, type ImportResult, type LineName, type PeriodFigures, type YearFigures,
} from '../core/calc/ledger'
import { currencies, sampleStatements, type StatementsModel, type Opening, type Drivers } from '../core/calc/statements'

const input = 'block w-full bg-[#10171b] border border-[#3b4c52] rounded p-2 mt-1'
const card = 'border border-[#3b4c52] rounded-xl p-4'
const button = 'border rounded px-3 py-2'
const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const fmt = (v: number) => Math.abs(v) < 0.005 ? '0' : v < 0 ? '(' + Math.abs(v).toLocaleString('en-GB', { maximumFractionDigits: 2 }) + ')' : v.toLocaleString('en-GB', { maximumFractionDigits: 2 })
const now = () => new Date().toISOString()
const VERSION_LIMIT = 180000

function download(name: string, data: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }))
  const a = document.createElement('a'); a.href = url; a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

type Figures = PeriodFigures | YearFigures
type Row = [string, (f: Figures) => number, ('bold' | 'sub')?]
const history: [string, Row[]][] = [
  ['Income statement', [
    ['Revenue', f => f.revenue, 'bold'], ['Cost of sales', f => -f.costOfSales], ['Gross profit', f => f.grossProfit, 'bold'],
    ['Other operating income', f => f.otherIncome], ['Operating costs', f => -f.opex], ['EBITDA', f => f.ebitda, 'bold'],
    ['Depreciation and amortisation', f => -f.depreciation], ['EBIT', f => f.ebit, 'bold'], ['Interest expense', f => -f.interestExpense], ['Interest income', f => f.interestIncome],
    ['Profit before tax', f => f.profitBeforeTax, 'bold'], ['Tax', f => -f.tax], ['Net income', f => f.netIncome, 'bold'], ['Dividends (year to date)', f => -f.dividends, 'sub'],
  ]],
  ['Balance sheet', [
    ['Cash', f => f.cash], ['Receivables', f => f.receivables], ['Inventory', f => f.inventory], ['Property, plant and equipment', f => f.ppe], ['Other assets', f => f.otherAssets],
    ['Total assets', f => f.totalAssets, 'bold'], ['Payables', f => f.payables], ['Debt', f => f.debt], ['Other liabilities', f => f.otherLiabilities],
    ['Share capital', f => f.shareCapital], ['Retained earnings (including profit to date)', f => f.retainedEarnings], ['Total liabilities and equity', f => f.totalLiabilitiesAndEquity, 'bold'],
    ['Unmapped balances', f => f.unmapped, 'sub'], ['Balance check', f => f.balanceCheck, 'sub'],
  ]],
]

function RateInput({ label, value, onCommit }: { label: string; value: number | null; onCommit: (v: number | null) => void }) {
  const [text, setText] = useState(value === null ? '' : String(value))
  const [error, setError] = useState('')
  return <label className="text-sm block"><span className="sr-only">{label}</span>
    <input inputMode="decimal" aria-label={label} className={input + ' w-32 tabular-nums' + (error ? ' border-rose-400' : '')} value={text} placeholder="Rate"
      onChange={e => setText(e.target.value)}
      onBlur={() => {
        const t = text.trim()
        if (t === '') { setError(''); onCommit(null); return }
        const n = Number(t)
        if (!Number.isFinite(n) || n <= 0) { setError('Enter a positive number'); return }
        setError(''); onCommit(n)
      }} />
    {error && <span className="text-xs text-rose-300">{error}</span>}</label>
}

interface Preview { file: string; sheet: string | null; others: string[]; result: ImportResult; overlap: string[] }

export default function FinanceData() {
  const [l, setL] = useDraft<Ledger | null>('finance.ledger', null)
  const [model, setModel] = useDraft<StatementsModel | null>('finance.statements', null)
  const [preview, setPreview] = useState<Preview | null>(null)
  const [replace, setReplace] = useState(false)
  const [message, setMessage] = useState('')
  const [fileError, setFileError] = useState('')
  const [units, setUnits] = useState<string[] | null>(null)
  const [view, setView] = useState<'years' | 'periods'>('years')
  const [onlyUnmapped, setOnlyUnmapped] = useState(false)
  const [chosen, setChosen] = useState<(keyof Drivers)[] | null>(null)
  const [auditAll, setAuditAll] = useState(false)
  const [removal, setRemoval] = useState({ period: '', unit: '' })

  const ledger = l ?? emptyLedger()
  const entries = entriesOf(ledger)
  const checks = checkLedger(ledger)

  const readFile = async (f: File) => {
    setFileError(''); setMessage(''); setPreview(null); setReplace(false)
    const name = f.name.toLowerCase()
    try {
      let rows: (string | { value: Cell; date: boolean })[][], sheet: string | null = null, others: string[] = []
      if (name.endsWith('.csv')) {
        if (f.size > 5 * 1024 * 1024) throw new WorkbookError('The file is larger than 5 MB.')
        const text = await f.text()
        if (text.includes('\uFFFD')) throw new WorkbookError('The file is not UTF-8 text. Save it as CSV UTF-8 and try again.')
        rows = parseCsv(text)
      } else if (name.endsWith('.xlsx')) {
        const book = await readWorkbook(new Uint8Array(await f.arrayBuffer()), 'Trial balance')
        rows = book.rows; sheet = book.name; others = book.sheets.filter(s => s !== book.name)
      } else throw new WorkbookError('Only .csv and .xlsx files are accepted. Save other formats, including .xls, as one of these.')
      const result = readTrialBalance(rows, ledger.currency)
      const incoming = new Set(result.entries.map(e => e.period + '|' + e.unit))
      const overlap = sortPeriods(entries.filter(e => incoming.has(e.period + '|' + e.unit)).map(e => e.period), ledger.yearStart)
      setPreview({ file: f.name, sheet, others, result, overlap })
    } catch (e) {
      setFileError(e instanceof WorkbookError ? e.message : 'The file could not be read.')
    }
  }

  const confirmImport = () => {
    if (!preview) return
    const out = applyImport(ledger, preview.result, preview.file, now(), replace)
    if (out.error) { setFileError(out.error); return }
    setL(out.ledger); setPreview(null); setChosen(null)
    setMessage(`Imported ${preview.result.entries.length} balances from ${preview.file}.`)
  }

  const readMappingFile = async (f: File) => {
    setFileError(''); setMessage('')
    try {
      const rows = f.name.toLowerCase().endsWith('.xlsx') ? (await readWorkbook(new Uint8Array(await f.arrayBuffer()), 'Mapping')).rows : parseCsv(await f.text())
      const m = readMapping(rows)
      if (m.errors.length) { setFileError('Mapping not applied. ' + m.errors.join(' ')); return }
      const out = applyMapping(ledger, m.mapping, f.name, now())
      setL(out.ledger)
      setMessage(`Mapping applied to ${out.changed} account${out.changed === 1 ? '' : 's'}.` + (out.unknown.length ? ` Not in the chart and ignored: ${out.unknown.join(', ')}.` : ''))
    } catch (e) { setFileError(e instanceof WorkbookError ? e.message : 'The mapping file could not be read.') }
  }

  const templates = <div className="flex flex-wrap gap-2">
    <button className={button} onClick={() => download('lumina-trial-balance-template.csv', toCsvText(templateRows), 'text/csv')}>CSV template</button>
    <button className={button} onClick={() => download('lumina-trial-balance-template.xlsx', writeWorkbook([
      { name: 'Trial balance', rows: templateRows.map(r => r.map(c => c === '' ? null : c)), textColumns: [0, 2], widths: [10, 20, 14, 28, 12, 12, 10] },
      { name: 'Notes', widths: [18, 100], rows: [['Column', 'What to enter'],
        ['period', 'Financial year 2025, quarter of financial year 2025-Q1, or calendar month 2025-03. One period type per dataset.'],
        ['business_unit', 'Optional. Rows without one are assigned to "Whole business".'],
        ['account_code', 'Your ledger account code. Map each code to a standard line in Lumina F.'],
        ['account_name', 'Optional. Shown in the mapping table.'],
        ['debit', 'Debit balance, zero or positive.'], ['credit', 'Credit balance, zero or positive.'],
        ['currency', 'Optional three-letter code. Blank means the reporting currency.'],
        ['Balances', 'Each period is a period-end trial balance and must balance for each business unit and currency.'],
        ['Example rows', 'The rows on the Trial balance sheet are illustrative. Replace them with your own.']] },
    ]), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')}>Excel template</button>
  </div>

  const settings = <div className="flex flex-wrap items-end gap-3">
    <label className="text-sm">Reporting currency<select className={input} value={ledger.currency} onChange={e => setL(setSettings(ledger, { currency: e.target.value as Ledger['currency'] }, now()))}>{currencies.map(c => <option key={c}>{c}</option>)}</select></label>
    <label className="text-sm">Amounts in files are in<select className={input} value={ledger.scale} onChange={e => setL(setSettings(ledger, { scale: e.target.value as Ledger['scale'] }, now()))}><option value="units">units</option><option value="thousands">thousands</option><option value="millions">millions</option></select></label>
    <label className="text-sm">Financial year starts in<select className={input} value={ledger.yearStart} onChange={e => setL(setSettings(ledger, { yearStart: Number(e.target.value) }, now()))}>{months.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select></label>
    <label className="text-sm">Profit and loss balances are<select className={input} value={ledger.basis} onChange={e => setL(setSettings(ledger, { basis: e.target.value as Ledger['basis'] }, now()))}>{bases.map(b => <option key={b}>{b === 'Period only' ? 'For the period only' : 'Year to date'}</option>)}</select></label>
  </div>

  const importer = <div className={card + ' mt-4'}>
    <h3 className="text-lg">Import a trial balance</h3>
    <p className="text-slate-300 mt-1">CSV (UTF-8) or Excel .xlsx up to 5 MB. From a workbook, the sheet named "Trial balance" is read, otherwise the first sheet. Required columns: {importColumns.filter(c => !['business_unit', 'account_name', 'currency'].includes(c)).join(', ')}. Optional: business_unit, account_name, currency. A single amount column (debit positive, credit negative) can replace debit and credit. Every row is checked and a file with any error imports nothing.</p>
    <div className="flex flex-wrap items-center gap-3 mt-3">
      <label className="bg-[#c9ded7] text-[#10171b] rounded px-4 py-2 cursor-pointer">Choose file<input type="file" className="sr-only" accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void readFile(f) }} /></label>
      {templates}
    </div>
    {fileError && <p role="alert" className="text-rose-300 mt-3">{fileError}</p>}
    {preview && <div className="mt-3 border-t border-[#3b4c52] pt-3" aria-live="polite">
      <p><b>{preview.file}</b>{preview.sheet && <> · sheet "{preview.sheet}"{preview.others.length ? ` (not read: ${preview.others.join(', ')})` : ''}</>}</p>
      {preview.result.errors.length ? <div className="text-rose-300 mt-2"><p>Nothing imported. Correct these rows and try again:</p>
        <ul className="list-disc ml-5 mt-1 max-h-60 overflow-y-auto">{preview.result.errors.slice(0, 200).map(e => <li key={e}>{e}</li>)}</ul>
        {preview.result.errors.length > 200 && <p>and {preview.result.errors.length - 200} more.</p>}</div>
        : <>
          <p className="mt-1">{preview.result.entries.length} balances · periods {sortPeriods(preview.result.periods, ledger.yearStart).join(', ')} · business units {preview.result.units.join(', ')} · {preview.result.accounts.filter(a => !ledger.accounts.some(x => x.code === a.code)).length} new accounts</p>
          {preview.result.notes.map(n => <p key={n} className="text-amber-300 mt-1">{n}</p>)}
          {preview.overlap.length > 0 && <label className="flex gap-2 items-center mt-2 text-amber-300"><input type="checkbox" checked={replace} onChange={e => setReplace(e.target.checked)} />Replace {preview.overlap.join(', ')} already held for these business units</label>}
          <div className="flex gap-2 mt-3">
            <button className="bg-[#c9ded7] text-[#10171b] rounded px-4 py-2 disabled:opacity-50" disabled={preview.overlap.length > 0 && !replace} onClick={confirmImport}>Import {preview.result.entries.length} balances</button>
            <button className={button} onClick={() => setPreview(null)}>Cancel</button>
          </div></>}
    </div>}
    {message && <p role="status" className="text-emerald-300 mt-3">{message}</p>}
  </div>

  if (!l) return <section className="lr-register px-4 py-6 md:px-8 text-[#eeeae2] text-sm max-w-4xl">
    <h2 className="text-2xl">Financial data</h2>
    <p className="mt-2 text-slate-300">Import period-end trial balances, map your chart of accounts to standard lines and check the data before using it. Historical statements are built from the imported balances and the latest complete year can set the forecast's opening balance sheet and drivers.</p>
    <div className={card + ' mt-4'}>{settings}<button className="bg-[#c9ded7] text-[#10171b] rounded px-4 py-2 mt-4" onClick={() => setL({ ...ledger, audit: log([], now(), 'Created', 'Dataset in ' + scaleLabel(ledger)) })}>Start the dataset</button></div>
  </section>

  const per = periodStatements(ledger, units)
  const years = annualStatements(ledger, units)
  const columns: Figures[] = view === 'years' ? years : per
  const label = (f: Figures) => 'period' in f ? f.period : 'FY' + f.year
  const seed = forecastSeed(ledger, units)
  const picked = chosen ?? seed?.drivers.filter(d => d.preselect).map(d => d.key) ?? []
  const size = JSON.stringify(ledger).length
  const unitList = checks.units
  const counts = new Map<string, number>()
  for (const e of entries) counts.set(e.account, (counts.get(e.account) ?? 0) + 1)
  const accounts = [...ledger.accounts].sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true })).filter(a => !onlyUnmapped || !a.line)
  const position = new Map(checks.periods.map((p, i) => [p, i]))
  const needed = [...new Set(entries.filter(e => e.currency !== ledger.currency).map(e => e.currency + '|' + e.period))]
    .map(k => { const [currency, period] = k.split('|'); return { currency, period } })
    .sort((a, b) => a.currency.localeCompare(b.currency) || (position.get(a.period) ?? 0) - (position.get(b.period) ?? 0))

  const applyToForecast = () => {
    if (!seed) return
    const base = model ?? (() => { const m = sampleStatements(seed.firstYear); return { ...m, opening: Object.fromEntries(Object.keys(m.opening).map(k => [k, 0])) as Opening, drivers: { ...m.drivers, revenue: 0, fixedOpex: 0, repayment: 0 } } })()
    setModel(applySeed(base, seed, picked, ledger.currency))
    setL({ ...ledger, audit: log(ledger.audit, now(), 'Applied to forecast', `FY${seed.year}${units ? ' for ' + units.join(', ') : ''}: opening balance sheet and ${picked.length} driver${picked.length === 1 ? '' : 's'} (${seed.drivers.filter(d => picked.includes(d.key)).map(d => d.label.toLowerCase()).join(', ')})`) })
    setMessage(`Forecast updated from FY${seed.year}. First forecast year is now ${seed.firstYear}.`)
  }

  const exportHistory = () => {
    const rows: (string | number)[][] = [['Line (' + scaleLabel(ledger) + ')', ...columns.map(label)]]
    for (const [section, lines] of history) { rows.push([section]); for (const [n, get] of lines) rows.push([n, ...columns.map(f => Math.round(get(f) * 1e4) / 1e4)]) }
    download('lumina-historical-statements.csv', toCsvText(rows), 'text/csv')
  }

  const status = checks.issues === 0
  return <section className="lr-register px-4 py-6 md:px-8 text-[#eeeae2] text-sm">
    <div className="flex flex-wrap items-end gap-4">
      <div><h2 className="text-2xl">Financial data</h2><p className="text-slate-400">{entries.length} balances · {checks.periods.length} {checks.frequency?.toLowerCase() ?? ''} period{checks.periods.length === 1 ? '' : 's'} · {unitList.length} business unit{unitList.length === 1 ? '' : 's'} · {scaleLabel(ledger)}</p></div>
      <div className="flex flex-wrap gap-2 ml-auto">
        <button className={button} disabled={!entries.length} onClick={() => download('lumina-trial-balances.csv', toCsvText(exportEntries(ledger)), 'text/csv')}>Export balances</button>
        <button className={button + ' text-rose-300'} onClick={() => { if (window.confirm('Remove the financial dataset from this draft? Saved versions are not changed.')) { setL(null); setPreview(null) } }}>Remove dataset</button>
      </div>
    </div>
    <div className={card + ' mt-4'}>{settings}
      <p className="text-xs text-slate-400 mt-2">Months belong to the financial year in which it ends. Year-to-date profit and loss is turned into period figures by deducting the previous period of the same year. Foreign balances are translated at one rate per period for both balances and flows; no translation reserve is calculated and intercompany balances are not eliminated.</p>
    </div>

    {importer}

    {entries.length > 0 && <>
      <div className={'mt-4 rounded-xl p-4 border ' + (status ? 'border-emerald-700' : 'border-amber-600')} role="status">
        <p><b>{status ? 'All checks pass.' : checks.issues + ' check' + (checks.issues === 1 ? '' : 's') + ' need attention.'}</b> Trial balances, account mapping, currency rates, missing periods and profit and loss for each period are checked.</p>
        <ul className="mt-1 space-y-1">
          {checks.unbalanced.map(u => <li key={u.period + u.unit + u.currency} className="text-amber-300">{u.period} {u.unit} ({u.currency}): debits {u.difference > 0 ? 'exceed' : 'fall short of'} credits by {fmt(Math.abs(u.difference))}</li>)}
          {checks.unmapped.length > 0 && <li className="text-amber-300">{checks.unmapped.length} account{checks.unmapped.length === 1 ? '' : 's'} not mapped: {checks.unmapped.slice(0, 8).map(u => u.code + (u.name ? ' ' + u.name : '')).join(', ')}{checks.unmapped.length > 8 ? ' …' : ''}</li>}
          {checks.missingRates.length > 0 && <li className="text-amber-300">Rates missing: {checks.missingRates.map(r => r.currency + ' ' + r.period).join(', ')}</li>}
          {checks.gaps.map(g => <li key={g.unit} className="text-amber-300">{g.unit} has no balances for {g.periods.join(', ')}</li>)}
          {checks.incompletePl.length > 0 && <li className="text-amber-300">Profit and loss cannot be stated for {checks.incompletePl.join(', ')}</li>}
        </ul>
        {size > VERSION_LIMIT * 0.8 && <p className="text-amber-300 mt-2">The dataset uses {Math.round(size / VERSION_LIMIT * 100)}% of what a saved version can hold. Remove periods or business units you do not need before saving.</p>}
      </div>

      <div className="grid lg:grid-cols-2 gap-4 mt-4">
        <div className={card}>
          <div className="flex flex-wrap items-center gap-3"><h3 className="text-lg">Chart of accounts mapping</h3>
            <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={onlyUnmapped} onChange={e => setOnlyUnmapped(e.target.checked)} />Unmapped only</label>
            <div className="flex gap-2 ml-auto">
              <button className={button + ' text-xs'} onClick={() => download('lumina-account-mapping.csv', toCsvText(exportMapping(ledger)), 'text/csv')}>Export mapping</button>
              <label className={button + ' text-xs cursor-pointer'}>Import mapping<input type="file" className="sr-only" accept=".csv,.xlsx" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void readMappingFile(f) }} /></label>
            </div></div>
          <div className="overflow-auto max-h-96 mt-2"><table className="w-full">
            <thead className="sticky top-0 bg-[#10171b]"><tr className="text-slate-300 text-left"><th className="p-1">Code</th><th className="p-1">Name</th><th className="p-1">Standard line</th><th className="p-1 text-right">Balances</th></tr></thead>
            <tbody>{accounts.map(a => <tr key={a.code} className="border-t border-[#3b4c52]">
              <td className="p-1 tabular-nums">{a.code}</td><td className="p-1">{a.name}</td>
              <td className="p-1"><select aria-label={'Line for ' + a.code} className={'bg-[#10171b] border rounded p-1 w-full ' + (a.line ? 'border-[#3b4c52]' : 'border-amber-500')} value={a.line ?? ''} onChange={e => setL(mapAccount(ledger, a.code, (e.target.value || null) as LineName | null, now()))}>
                <option value="">Not mapped</option>
                {(['pl', 'asset', 'liability', 'equity'] as const).map(kind => <optgroup key={kind} label={{ pl: 'Profit and loss', asset: 'Assets', liability: 'Liabilities', equity: 'Equity' }[kind]}>{lineNames.filter(n => lineDefs[n] === kind).map(n => <option key={n}>{n}</option>)}</optgroup>)}
              </select></td>
              <td className="p-1 text-right tabular-nums">{counts.get(a.code) ?? 0}</td></tr>)}</tbody></table>
            {!accounts.length && <p className="text-slate-400 mt-2">Every account is mapped.</p>}</div>
          <p className="text-xs text-slate-400 mt-2">The mapping file has columns account_code, account_name and line, where line is one of the standard lines shown here. Dividends are an equity movement deducted from retained earnings.</p>
        </div>

        <div className="space-y-4">
          {needed.length > 0 && <div className={card}><h3 className="text-lg">Currency rates</h3>
            <p className="text-slate-300 mt-1">{ledger.currency} per one unit of each currency, entered for each period. Leave blank to keep a period out until the rate is known.</p>
            <div className="overflow-auto max-h-64 mt-2"><table><thead><tr className="text-slate-300 text-left"><th className="p-1">Currency</th><th className="p-1">Period</th><th className="p-1">Rate</th></tr></thead>
              <tbody>{needed.map(r => <tr key={r.currency + r.period}><td className="p-1">{r.currency}</td><td className="p-1">{r.period}</td><td className="p-1">
                <RateInput label={`${ledger.currency} per ${r.currency} in ${r.period}`} value={ledger.rates.find(x => x.currency === r.currency && x.period === r.period)?.rate ?? null} onCommit={v => setL(setRate(ledger, r.currency, r.period, v, now()))} /></td></tr>)}</tbody></table></div>
          </div>}

          {unitList.length > 1 && <div className={card}><h3 className="text-lg">Business units</h3>
            <div className="flex flex-wrap gap-3 mt-2">{unitList.map(u => <label key={u} className="flex items-center gap-2"><input type="checkbox" checked={!units || units.includes(u)} onChange={e => {
              const cur = units ?? unitList
              const next = e.target.checked ? [...cur, u] : cur.filter(x => x !== u)
              setUnits(next.length === unitList.length ? null : next.length ? next : cur); setChosen(null)
            }} />{u}</label>)}</div>
            <p className="text-xs text-slate-400 mt-2">Selected units are added together. Intercompany balances are not eliminated.</p></div>}

          <div className={card}><h3 className="text-lg">Remove a period</h3>
            <div className="flex flex-wrap items-end gap-2 mt-2">
              <label className="text-sm">Period<select className={input} value={removal.period} onChange={e => setRemoval({ ...removal, period: e.target.value })}><option value="">Choose</option>{checks.periods.map(p => <option key={p}>{p}</option>)}</select></label>
              <label className="text-sm">Business unit<select className={input} value={removal.unit} onChange={e => setRemoval({ ...removal, unit: e.target.value })}><option value="">All units</option>{unitList.map(u => <option key={u}>{u}</option>)}</select></label>
              <button className={button + ' text-rose-300'} disabled={!removal.period} onClick={() => { if (window.confirm(`Remove ${removal.period}${removal.unit ? ' for ' + removal.unit : ''} from this draft?`)) { setL(removePeriod(ledger, removal.period, removal.unit || null, now())); setRemoval({ period: '', unit: '' }) } }}>Remove</button>
            </div></div>
        </div>
      </div>

      <div className={card + ' mt-4'}>
        <div className="flex flex-wrap items-center gap-3"><h3 className="text-lg">Historical statements · {scaleLabel(ledger)}{units ? ' · ' + units.join(', ') : ''}</h3>
          <div role="group" aria-label="Columns" className="flex gap-1">{(['years', 'periods'] as const).map(v => <button key={v} aria-pressed={view === v} onClick={() => setView(v)} className={'rounded px-3 py-1 border ' + (view === v ? 'bg-[#c9ded7] text-[#10171b]' : 'border-[#3b4c52]')}>{v === 'years' ? 'Financial years' : 'Periods'}</button>)}</div>
          <button className={button + ' ml-auto'} onClick={exportHistory}>Export CSV</button></div>
        <div className="overflow-x-auto mt-2"><table className="w-full min-w-[40rem] tabular-nums">
          <thead><tr className="text-slate-300"><th className="text-left p-1">Line</th>{columns.map(f => <th key={label(f)} className="text-right p-1">{label(f)}</th>)}</tr>
            <tr className="text-xs"><th className="text-left p-1 font-normal text-slate-400">Status</th>{columns.map(f => {
              const ok = 'complete' in f ? f.complete : f.plComplete
              const mapped = 'complete' in f ? f.mapped : f.unmappedAccounts === 0
              const why = 'complete' in f ? (ok ? '' : `${f.periods} of ${periodsPerYear[frequencyOf(f.lastPeriod)]} periods held, or a period is incomplete`) : f.issues.join('; ')
              return <th key={label(f)} className={'text-right p-1 font-normal ' + (ok && mapped && Math.abs(f.balanceCheck) < 0.005 ? 'text-emerald-300' : 'text-amber-300')} title={why}>{!ok ? 'Incomplete' : !mapped ? 'Unmapped accounts' : Math.abs(f.balanceCheck) < 0.005 ? 'Balanced' : 'Out of balance'}</th>
            })}</tr></thead>
          {history.map(([section, lines]) => <tbody key={section}><tr><th colSpan={columns.length + 1} className="text-left p-1 pt-3 text-slate-300">{section}</th></tr>
            {lines.map(([n, get, kind]) => <tr key={n} className={'border-t border-[#3b4c52] ' + (kind === 'sub' ? 'text-slate-400' : '')}>
              <th scope="row" className={'text-left p-1 ' + (kind === 'bold' ? 'font-semibold' : 'font-normal')}>{n}</th>
              {columns.map(f => { const v = get(f); const plMissing = section === 'Income statement' && !('complete' in f ? f.complete : f.plComplete); return <td key={label(f)} className={'text-right p-1 ' + (kind === 'bold' ? 'font-semibold ' : '') + ((n === 'Balance check' || n === 'Unmapped balances') && Math.abs(v) >= 0.005 ? 'text-rose-300' : '') + (plMissing ? ' text-slate-500' : '')}>{fmt(v)}</td> })}</tr>)}</tbody>)}
        </table></div>
        <p className="text-xs text-slate-400 mt-2">Flows in a financial year are the sum of its periods; balances are those at its last period. A year is complete only when every period is held with complete profit and loss. Grey figures belong to incomplete periods and are shown as recorded.</p>
      </div>

      <div className={card + ' mt-4'}><h3 className="text-lg">Use as the forecast starting point</h3>
        {!seed ? <p className="text-slate-300 mt-1">Needs a complete financial year with every account it uses mapped. Check the status row above.</p> : <>
          <p className="text-slate-300 mt-1">From FY{seed.year}{units ? ' for ' + units.join(', ') : ''}, converted to {ledger.currency} millions. The forecast would start in {seed.firstYear} from this closing balance sheet. Choose which drivers to take; the others keep their current values.</p>
          {checks.issues > 0 && <p className="text-amber-300 mt-1">Some checks need attention. Values from an incomplete or unbalanced dataset may be wrong.</p>}
          <div className="grid lg:grid-cols-2 gap-4 mt-3">
            <table className="tabular-nums self-start"><thead><tr className="text-slate-300 text-left"><th className="p-1">Opening balance</th><th className="p-1 text-right">{ledger.currency} m</th></tr></thead>
              <tbody>{(['cash', 'receivables', 'inventory', 'ppe', 'payables', 'debt', 'shareCapital', 'retainedEarnings'] as const).map(k => <tr key={k} className="border-t border-[#3b4c52]"><td className="p-1">{{ cash: 'Cash', receivables: 'Receivables', inventory: 'Inventory', ppe: 'Property, plant and equipment', payables: 'Payables', debt: 'Debt', shareCapital: 'Share capital', retainedEarnings: 'Retained earnings' }[k]}</td><td className="p-1 text-right">{seed.opening[k] === undefined ? 'Not used' : seed.opening[k]?.toFixed(3)}</td></tr>)}</tbody></table>
            <table className="self-start"><thead><tr className="text-slate-300 text-left"><th className="p-1">Use</th><th className="p-1">Driver</th><th className="p-1 text-right">Value</th><th className="p-1">Derivation</th></tr></thead>
              <tbody>{seed.drivers.map(d => <tr key={d.key} className="border-t border-[#3b4c52] align-top">
                <td className="p-1"><input type="checkbox" aria-label={'Use ' + d.label} disabled={d.value === null || !!d.reason} checked={picked.includes(d.key)} onChange={e => setChosen(e.target.checked ? [...picked, d.key] : picked.filter(x => x !== d.key))} /></td>
                <td className="p-1">{d.label}</td><td className="p-1 text-right tabular-nums whitespace-nowrap">{d.value === null ? 'n/a' : d.value.toFixed(2)}</td>
                <td className="p-1 text-xs text-slate-400">{d.derivation}{d.reason && <span className="block text-amber-300">{d.reason}</span>}</td></tr>)}</tbody></table>
          </div>
          {seed.openingProblems.map(p => <p key={p} className="text-amber-300 mt-1">{p}.</p>)}
          {Math.abs(seed.otherNet) >= 0.0005 && <p className="text-amber-300 mt-1">Other assets less other liabilities of {seed.otherNet.toFixed(3)} have no line in the forecast, so its opening balance sheet will be out by that amount until they are reclassified.</p>}
          <div className="flex flex-wrap items-center gap-3 mt-3">
            <button className="bg-[#c9ded7] text-[#10171b] rounded px-4 py-2" onClick={() => { if (!model || window.confirm('Replace the forecast\'s opening balance sheet, first year and the chosen drivers?')) applyToForecast() }}>Apply to the three-statement forecast</button>
            <Link to="/app/financial-studio/statements" className="underline">Open three statements</Link>
          </div></>}
      </div>
    </>}

    <div className={card + ' mt-4'}><h3 className="text-lg">Audit trail</h3>
      <ol className="mt-2 space-y-1">{[...ledger.audit].reverse().slice(0, auditAll ? undefined : 10).map((a, i) => <li key={i} className="grid sm:grid-cols-[11rem_9rem_1fr] gap-x-3"><span className="text-slate-400 tabular-nums">{new Date(a.at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</span><span>{a.action}</span><span className="text-slate-300 break-words">{a.detail}</span></li>)}</ol>
      {ledger.audit.length > 10 && <button className="underline text-xs mt-2" onClick={() => setAuditAll(!auditAll)}>{auditAll ? 'Show latest 10' : `Show all ${ledger.audit.length}`}</button>}
      <p className="text-xs text-slate-400 mt-2">Imports, replacements, removals, mapping, rate and setting changes are recorded with the time. The trail is saved with the Finance version; the latest 500 entries are kept.</p>
    </div>

    <p className="text-xs text-slate-400 mt-4">The dataset is part of this scenario's Finance draft: save a version to keep it and approve it to use it in Lumina ONE.</p>
  </section>
}
