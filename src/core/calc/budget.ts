/**
 * Budget against actual for Lumina F.
 *
 * A budget holds profit and loss lines by period in millions of its currency.
 * It is adopted from the three-statement forecast (at the forecast's period
 * view) or imported from a file. Actuals come from the imported trial
 * balances. Both are compared at the coarser of their two frequencies, over
 * periods both hold in full; nothing is converted between currencies or
 * financial year starts.
 *
 * Signs: every line is entered as a positive amount except where it is
 * negative in fact (for example net interest income). Variance is actual less
 * budget; it is favourable when it raises profit.
 */
import { z } from 'zod'
import { currencies, runStatements, withStructure, type StatementsModel } from './statements'
import { phase, calendarMonth, monthLabel, fyLabel } from './periods'
import { periodStatements, frequencyOf, fiscal, periodsPerYear, sortPeriods, scales, parseAmount, type Ledger, type Frequency, type Scale } from './ledger'
import type { ReadCell } from './xlsx'

export const budgetLines = [
  ['revenue', 'Revenue', 1], ['otherIncome', 'Other operating income', 1], ['costOfSales', 'Cost of sales', -1], ['opex', 'Operating costs', -1],
  ['depreciation', 'Depreciation and amortisation', -1], ['netInterest', 'Net interest expense', -1], ['tax', 'Tax', -1],
] as const
export type LineKey = typeof budgetLines[number][0]
export const lineKeys = budgetLines.map(l => l[0])
export const fileColumns: Record<LineKey, string> = { revenue: 'revenue', otherIncome: 'other_income', costOfSales: 'cost_of_sales', opex: 'operating_costs', depreciation: 'depreciation', netInterest: 'net_interest', tax: 'tax' }

const periodPattern = /^(\d{4})(?:-Q([1-4])|-(0[1-9]|1[0-2]))?$/
const amount = z.number().finite()
export const budgetRowSchema = z.object({
  period: z.string().regex(periodPattern),
  revenue: amount, otherIncome: amount, costOfSales: amount, opex: amount, depreciation: amount, netInterest: amount, tax: amount,
})
export const budgetSchema = z.object({
  name: z.string().trim().min(1).max(120),
  currency: z.enum(currencies),
  yearStart: z.number().int().min(1).max(12),
  source: z.string().max(240),
  adoptedAt: z.string().max(40),
  rows: z.array(budgetRowSchema).min(1).max(600),
}).superRefine((b, ctx) => {
  const seen = new Set<string>(), kinds = new Set<Frequency>()
  b.rows.forEach((r, i) => {
    if (seen.has(r.period)) ctx.addIssue({ code: 'custom', path: ['rows', i, 'period'], message: 'Duplicate period ' + r.period })
    seen.add(r.period); kinds.add(frequencyOf(r.period))
  })
  if (kinds.size > 1) ctx.addIssue({ code: 'custom', path: ['rows'], message: 'Budget periods mix monthly, quarterly and annual' })
})
export type Budget = z.infer<typeof budgetSchema>
export type BudgetRow = z.infer<typeof budgetRowSchema>
export type Lines = Record<LineKey, number>

export interface Derived extends Lines { grossProfit: number; ebitda: number; ebit: number; profitBeforeTax: number; netIncome: number }
export function derive(l: Lines): Derived {
  const grossProfit = l.revenue - l.costOfSales
  const ebitda = grossProfit + l.otherIncome - l.opex
  const ebit = ebitda - l.depreciation
  const profitBeforeTax = ebit - l.netInterest
  return { ...l, grossProfit, ebitda, ebit, profitBeforeTax, netIncome: profitBeforeTax - l.tax }
}
const zero = (): Lines => ({ revenue: 0, otherIncome: 0, costOfSales: 0, opex: 0, depreciation: 0, netInterest: 0, tax: 0 })
const add = (a: Lines, b: Lines): Lines => Object.fromEntries(lineKeys.map(k => [k, a[k] + b[k]])) as Lines

/** Freezes the forecast's figures, at its period view, as a budget. */
export function budgetFromForecast(input: StatementsModel, at: string): Budget {
  const model = withStructure(input)
  const r = runStatements(model)
  const p = model.periods
  const ph = phase(model, r, p)
  const rows: BudgetRow[] = ph.rows.map(x => {
    const period = p.view === 'Annual' ? String(x.year) : p.view === 'Quarterly' ? `${x.year}-Q${x.index}` : (c => `${c.year}-${String(c.month).padStart(2, '0')}`)(calendarMonth(x.year, x.index, p.yearStart))
    return { period, revenue: x.revenue, otherIncome: 0, costOfSales: x.costOfSales, opex: x.opex, depreciation: x.depreciation, netInterest: x.interestExpense - x.interestIncome, tax: x.tax }
  })
  const last = r.years[r.years.length - 1].year
  return {
    name: `${r.scenario} forecast ${fyLabel(model.firstYear, p.yearStart)} to ${fyLabel(last, p.yearStart)}`, currency: model.currency, yearStart: p.yearStart,
    source: `Adopted from the ${r.scenario.toLowerCase()} case of the three-statement forecast, ${p.view.toLowerCase()}`, adoptedAt: at, rows,
  }
}

export interface BudgetImport { rows: BudgetRow[]; errors: string[]; notes: string[] }
type Raw = string | ReadCell
const text = (c: Raw | undefined) => { const v = typeof c === 'object' && c !== null ? c.value : c; return v === null || v === undefined ? '' : String(v).trim() }
const norm = (h: string) => h.trim().toLowerCase().replace(/[\s-]+/g, '_')

/** Reads a budget file with one row per period. Any error rejects the whole file. Amounts are converted from the stated scale to millions. */
export function readBudget(rows: Raw[][], scale: Scale): BudgetImport {
  const out: BudgetImport = { rows: [], errors: [], notes: [] }
  const lines = rows.map((r, i) => ({ r, n: i + 1 })).filter(x => x.r.some(c => text(c) !== ''))
  if (!lines.length) { out.errors.push('The file has no rows.'); return out }
  const header = lines[0].r.map(c => norm(text(c)))
  const col = (name: string) => header.indexOf(name)
  if (col('period') < 0) out.errors.push('The header row needs a period column.')
  if (col('revenue') < 0) out.errors.push('The header row needs a revenue column.')
  const known = new Set(['period', ...Object.values(fileColumns)])
  const unknown = header.filter(h => h && !known.has(h))
  if (unknown.length) out.errors.push('Columns not recognised: ' + unknown.join(', ') + '. Use the template headings.')
  if (out.errors.length) return out
  const absent = lineKeys.filter(k => col(fileColumns[k]) < 0)
  if (absent.length) out.notes.push('Columns not in the file are taken as zero: ' + absent.map(k => fileColumns[k]).join(', ') + '.')
  const factor = scales[scale] / 1e6
  const seen = new Set<string>(), kinds = new Set<Frequency>()
  let blanks = 0
  for (const { r, n } of lines.slice(1)) {
    const pc = r[col('period')]
    const period = text(pc).toUpperCase()
    if (typeof pc === 'object' && pc?.date) { out.errors.push(`Row ${n}: the period is stored as a date. Enter it as text, for example 2026-03.`); continue }
    if (!periodPattern.test(period)) { out.errors.push(`Row ${n}: period "${period}" is not 2026, 2026-Q1 or 2026-03.`); continue }

    if (seen.has(period)) { out.errors.push(`Row ${n}: period ${period} appears more than once.`); continue }
    seen.add(period); kinds.add(frequencyOf(period))
    const row = { period, ...zero() } as BudgetRow
    for (const k of lineKeys) {
      const i = col(fileColumns[k])
      if (i < 0) continue
      const v = parseAmount(r[i])
      if (v === 'invalid') { out.errors.push(`Row ${n}: ${fileColumns[k]} "${text(r[i])}" is not a number.`); continue }
      if (v === null) { blanks++; continue }
      row[k] = v * factor
    }
    out.rows.push(row)
  }
  if (kinds.size > 1) out.errors.push('The file mixes monthly, quarterly and annual periods. Use one frequency.')
  if (!out.rows.length && !out.errors.length) out.errors.push('The file has a header but no periods.')
  if (out.rows.length > 600) out.errors.push('The file has more than 600 periods.')
  if (blanks) out.notes.push(`${blanks} blank cell${blanks > 1 ? 's were' : ' was'} read as zero.`)
  if (scale !== 'millions') out.notes.push(`Amounts were read in ${scale} and stored in millions.`)
  if (out.errors.length) out.rows = []
  return out
}

export const templateHeader = ['period', ...lineKeys.map(k => fileColumns[k])]
export const budgetTemplate: (string | number)[][] = [
  templateHeader,
  ['2026-01', 1200, 0, 720, 300, 40, 12, 30],
  ['2026-02', 1150, 0, 690, 300, 40, 12, 28],
]

// ---------------------------------------------------------------- comparison

export interface ComparedPeriod {
  key: string
  label: string
  year: number
  index: number
  budget: Derived
  actual: Derived
}

export interface BridgeStep { name: string; value: number; total?: boolean }

export interface Comparison {
  frequency: Frequency
  periods: ComparedPeriod[]
  /** Totals of the compared periods in each financial year. */
  years: { year: number; label: string; through: string; count: number; budget: Derived; actual: Derived }[]
  /** Budget periods with no complete actuals yet, and actual periods outside the budget. */
  awaiting: number
  outside: number
  excluded: string[]
  notes: string[]
}

const coarser = (a: Frequency, b: Frequency): Frequency => periodsPerYear[a] <= periodsPerYear[b] ? a : b

/** Groups periods to the target frequency, keeping only groups complete at the source frequency. */
function group(items: { period: string; lines: Lines }[], from: Frequency, to: Frequency, yearStart: number) {
  const per = periodsPerYear[from] / periodsPerYear[to]
  const groups = new Map<string, { year: number; index: number; lines: Lines; count: number }>()
  for (const it of items) {
    const f = fiscal(it.period, yearStart)
    const index = Math.ceil(f.index / per)
    const key = f.year + '|' + index
    const g = groups.get(key) ?? { year: f.year, index, lines: zero(), count: 0 }
    g.lines = add(g.lines, it.lines); g.count++
    groups.set(key, g)
  }
  return new Map([...groups].filter(([, g]) => g.count === per))
}

export function periodLabel(freq: Frequency, year: number, index: number, yearStart: number) {
  return freq === 'Annual' ? fyLabel(year, yearStart) : freq === 'Quarterly' ? `Q${index} ${fyLabel(year, yearStart)}` : monthLabel(year, index, yearStart)
}

export function compare(budget: Budget, ledger: Ledger | null): Comparison | { reason: string } {
  if (!ledger || !ledger.balances.length) return { reason: 'No actuals imported yet. Import trial balances on the Financial data tab.' }
  if (ledger.currency !== budget.currency) return { reason: `The budget is in ${budget.currency} and the actuals are in ${ledger.currency}. Adopt or import a budget in ${ledger.currency}; amounts are not converted.` }
  const fa = frequencyOf(ledger.balances[0].period), fb = frequencyOf(budget.rows[0].period)
  if (ledger.yearStart !== budget.yearStart && !(fa === 'Annual' && fb === 'Annual')) return { reason: `The budget's financial year starts in month ${budget.yearStart} and the actuals' in month ${ledger.yearStart}. Set the same year start before comparing.` }
  const factor = scales[ledger.scale] / 1e6
  const figures = periodStatements(ledger)
  const excluded = figures.filter(f => !f.plComplete).map(f => f.period)
  const actualItems = figures.filter(f => f.plComplete).map(f => ({
    period: f.period,
    lines: { revenue: f.revenue * factor, otherIncome: f.otherIncome * factor, costOfSales: f.costOfSales * factor, opex: f.opex * factor, depreciation: f.depreciation * factor, netInterest: (f.interestExpense - f.interestIncome) * factor, tax: f.tax * factor },
  }))
  const budgetItems = budget.rows.map(r => ({ period: r.period, lines: Object.fromEntries(lineKeys.map(k => [k, r[k]])) as Lines }))
  const freq = coarser(fa, fb)
  const ys = budget.yearStart
  const A = group(actualItems, fa, freq, ys), B = group(budgetItems, fb, freq, ys)
  const keys = [...B.keys()].filter(k => A.has(k)).sort((x, y) => { const [a1, a2] = x.split('|').map(Number), [b1, b2] = y.split('|').map(Number); return a1 - b1 || a2 - b2 })
  const periods: ComparedPeriod[] = keys.map(k => {
    const b = B.get(k)!, a = A.get(k)!
    return { key: k, label: periodLabel(freq, b.year, b.index, ys), year: b.year, index: b.index, budget: derive(b.lines), actual: derive(a.lines) }
  })
  const years = [...new Set(periods.map(p => p.year))].map(year => {
    const ps = periods.filter(p => p.year === year)
    return {
      year, label: fyLabel(year, ys), through: ps[ps.length - 1].label, count: ps.length,
      budget: derive(ps.reduce((s, p) => add(s, p.budget), zero())), actual: derive(ps.reduce((s, p) => add(s, p.actual), zero())),
    }
  })
  const notes: string[] = []
  if (fa !== fb) notes.push(`Actuals are ${fa.toLowerCase()} and the budget is ${fb.toLowerCase()}, so both are compared ${freq === 'Annual' ? 'by year' : freq === 'Quarterly' ? 'by quarter' : 'by month'}, using only ${freq === 'Annual' ? 'years' : 'quarters'} held in full.`)
  return {
    frequency: freq, periods, years, excluded: sortPeriods(excluded, ledger.yearStart), notes,
    awaiting: [...B.keys()].filter(k => !A.has(k)).length, outside: [...A.keys()].filter(k => !B.has(k)).length,
  }
}

export const bridgeTargets = ['EBITDA', 'Net income'] as const
export type BridgeTarget = typeof bridgeTargets[number]

/** Steps from budget to actual EBITDA or net income. The steps add up exactly to the actual figure. */
export function bridge(b: Derived, a: Derived, to: BridgeTarget = 'EBITDA'): BridgeStep[] {
  const budgetMargin = b.revenue !== 0 ? b.grossProfit / b.revenue : 0
  const revenueEffect = (a.revenue - b.revenue) * budgetMargin
  const marginEffect = a.grossProfit - b.grossProfit - revenueEffect
  const net = to === 'Net income'
  return [
    { name: net ? 'Budget net income' : 'Budget EBITDA', value: net ? b.netIncome : b.ebitda, total: true },
    { name: 'Revenue at budget margin', value: revenueEffect },
    { name: 'Gross margin rate', value: marginEffect },
    { name: 'Other operating income', value: a.otherIncome - b.otherIncome },
    { name: 'Operating costs', value: -(a.opex - b.opex) },
    ...(net ? [
      { name: 'Depreciation', value: -(a.depreciation - b.depreciation) },
      { name: 'Net interest', value: -(a.netInterest - b.netInterest) },
      { name: 'Tax', value: -(a.tax - b.tax) },
    ] : []),
    { name: net ? 'Actual net income' : 'Actual EBITDA', value: net ? a.netIncome : a.ebitda, total: true },
  ]
}

/** Each line's variance is favourable when it raises profit. */
export function favourable(key: keyof Derived, variance: number) {
  const sign = (budgetLines.find(l => l[0] === key)?.[2]) ?? 1
  return variance * sign >= 0
}

export interface VarianceSummary {
  budget: string
  currency: string
  frequency: Frequency
  periods: number
  latest: { label: string; through: string; count: number; revenue: [number, number]; ebitda: [number, number]; netIncome: [number, number] } | null
  awaiting: number
  reason: string | null
}

export function summariseVariance(budget: Budget, ledger: Ledger | null): VarianceSummary {
  const c = compare(budget, ledger)
  const fb = frequencyOf(budget.rows[0].period)
  if ('reason' in c) return { budget: budget.name, currency: budget.currency, frequency: fb, periods: 0, latest: null, awaiting: budget.rows.length, reason: c.reason }
  const y = c.years[c.years.length - 1]
  return {
    budget: budget.name, currency: budget.currency, frequency: c.frequency, periods: c.periods.length, awaiting: c.awaiting, reason: null,
    latest: y ? { label: y.label, through: y.through, count: y.count, revenue: [y.budget.revenue, y.actual.revenue], ebitda: [y.budget.ebitda, y.actual.ebitda], netIncome: [y.budget.netIncome, y.actual.netIncome] } : null,
  }
}
