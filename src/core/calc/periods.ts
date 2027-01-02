/**
 * Monthly and quarterly phasing of the annual three-statement forecast.
 *
 * The annual model stays the base: every period line adds back to its annual
 * figure and every year-end balance equals the annual closing balance.
 *
 * Conventions
 * - Revenue, cost of sales and variable operating costs follow the seasonality
 *   profile (twelve relative weights for the months of the financial year).
 * - Fixed operating costs, depreciation, interest, tax and capital expenditure
 *   fall evenly across the twelve months.
 * - Receivables, inventory and payables move from their opening to their
 *   closing balance in line with cumulative revenue.
 * - Scheduled debt repayments and revolving facility movements fall in the
 *   last month of the financial year, as in the annual model. Dividends are
 *   paid in the month chosen.
 * - Covenants are tested at the year end only.
 */
import { periodStatements, frequencyOf, type Ledger } from './ledger'
import { runStatements, withStructure, type StatementsModel, type StatementsResult, type PeriodView, type Periods, type PeriodSummary } from './statements'

export { periodViews, periodsSchema, defaultPeriods, type PeriodView, type Periods } from './statements'

const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** Calendar month (1 to 12) and year of month i (1 to 12) of a financial year, named by the year it ends in. */
export function calendarMonth(fy: number, i: number, yearStart: number): { month: number; year: number } {
  const month = (yearStart - 1 + i - 1) % 12 + 1
  return { month, year: yearStart === 1 || month < yearStart ? fy : fy - 1 }
}
export const monthLabel = (fy: number, i: number, yearStart: number) => { const c = calendarMonth(fy, i, yearStart); return monthNames[c.month - 1] + ' ' + c.year }
export const fyLabel = (fy: number, yearStart: number) => yearStart === 1 ? String(fy) : 'FY' + fy

export function shares(weights: number[]): number[] {
  const total = weights.reduce((a, v) => a + v, 0)
  return weights.map(v => v / total)
}

export interface PeriodRow {
  label: string
  year: number
  /** Month (1 to 12) or quarter (1 to 4) of the financial year. */
  index: number
  revenue: number; costOfSales: number; grossProfit: number; opex: number; ebitda: number; depreciation: number; ebit: number
  interestExpense: number; interestIncome: number; profitBeforeTax: number; tax: number; netIncome: number
  changeWorkingCapital: number; operatingCashFlow: number; capex: number; debtRepayment: number; revolverDraw: number; dividends: number; netCashFlow: number
  cash: number; receivables: number; inventory: number; ppe: number; translationAdjustment: number; totalAssets: number
  payables: number; debt: number; retainedEarnings: number; translationReserve: number; totalLiabilitiesAndEquity: number; balanceCheck: number
}

export interface PhasedForecast {
  view: PeriodView
  rows: PeriodRow[]
  /** Largest difference between a sum of periods and its annual figure, or a year-end balance and the annual balance. */
  maxDifference: number
  compatible: boolean
  /** Lowest period-end cash in each year. */
  lows: { year: number; label: string; cash: number; yearEnd: number }[]
  /** Revolving facility within each year, when it draws within the year: highest balance, when, and interest on drawings above the opening balance at the facility rate. */
  revolver: { year: number; peak: number; label: string; interest: number }[]
  warnings: string[]
}

const flowKeys = ['revenue', 'costOfSales', 'grossProfit', 'opex', 'ebitda', 'depreciation', 'ebit', 'interestExpense', 'interestIncome', 'profitBeforeTax', 'tax', 'netIncome', 'operatingCashFlow', 'capex', 'debtRepayment', 'revolverDraw', 'dividends', 'netCashFlow'] as const
const balanceKeys = ['cash', 'receivables', 'inventory', 'ppe', 'payables', 'debt', 'retainedEarnings', 'translationReserve'] as const

export function phase(model: StatementsModel, r: StatementsResult, p: Periods, view: PeriodView = p.view): PhasedForecast {
  const s = shares(p.seasonality)
  const cum = s.map((_, i) => s.slice(0, i + 1).reduce((a, v) => a + v, 0))
  cum[11] = 1
  const monthly: PeriodRow[] = []
  const revolver: PhasedForecast['revolver'] = []
  const first = r.years[0]
  let prev = first ? {
    cash: first.openingCash, receivables: first.receivables - first.changeReceivables, inventory: first.inventory - first.changeInventory,
    payables: first.payables - first.changePayables, ppe: first.ppe - first.capex + first.depreciation, debt: first.debt + first.debtRepayment - first.revolverDraw,
    retainedEarnings: first.retainedEarnings - first.netIncome + first.dividends, translationReserve: 0,
  } : null
  for (const y of r.years) {
    if (!prev) break
    const fixed = r.drivers.fixedOpex
    const variable = y.opex - fixed
    let cash = prev.cash, re = prev.retainedEarnings
    // Revolving facility within the year: drawings above the opening balance that hold minimum cash, within the limit
    const rv = p.revolverWithinYear ? model.revolver : null
    const rvOpen = y.revolver - y.revolverDraw
    let extra = 0, rvPeak = rvOpen, rvPeakLabel = '', rvInterest = 0
    for (let i = 0; i < 12; i++) {
      const w = s[i], last = i === 11
      const revenue = y.revenue * w, costOfSales = y.costOfSales * w
      const opex = variable * w + fixed / 12
      const grossProfit = revenue - costOfSales, ebitda = grossProfit - opex
      const depreciation = y.depreciation / 12, ebit = ebitda - depreciation
      const interestExpense = y.interestExpense / 12, interestIncome = y.interestIncome / 12
      const profitBeforeTax = ebit - interestExpense + interestIncome
      const tax = y.tax / 12, netIncome = profitBeforeTax - tax
      const at = (open: number, close: number) => open + (close - open) * cum[i]
      const before = (open: number, close: number) => i === 0 ? open : open + (close - open) * cum[i - 1]
      const receivables = at(prev.receivables, y.receivables), inventory = at(prev.inventory, y.inventory), payables = at(prev.payables, y.payables)
      const changeWorkingCapital = (receivables - before(prev.receivables, y.receivables)) + (inventory - before(prev.inventory, y.inventory)) - (payables - before(prev.payables, y.payables))
      const operatingCashFlow = netIncome + depreciation - changeWorkingCapital
      const capex = y.capex / 12
      const debtRepayment = last ? y.debtRepayment : 0, revolverDraw = last ? y.revolverDraw : 0
      const dividends = i + 1 === p.dividendMonth ? y.dividends : 0
      let netCashFlow = operatingCashFlow - capex - debtRepayment + revolverDraw - dividends
      let withinDraw = 0
      if (rv) {
        const target = last ? 0 : Math.min(Math.max(0, rv.minCash - (cash + netCashFlow - extra)), Math.max(0, rv.limit - rvOpen))
        withinDraw = target - extra
        extra = target
        netCashFlow += withinDraw
        rvInterest += target * rv.rate / 100 / 12
      }
      cash += netCashFlow
      re += netIncome - dividends
      const ppe = prev.ppe + (y.capex - y.depreciation) * (i + 1) / 12
      const debt = last ? y.debt : prev.debt + extra
      if (rv && (last ? y.revolver : rvOpen + extra) > rvPeak + 1e-9) { rvPeak = last ? y.revolver : rvOpen + extra; rvPeakLabel = monthLabel(y.year, i + 1, p.yearStart) }
      // Translation differences are recognised at the year end, when closing rates apply
      const reserve = last ? y.translationReserve : prev.translationReserve
      const totalAssets = cash + receivables + inventory + ppe + reserve
      const totalLiabilitiesAndEquity = payables + debt + y.shareCapital + re + reserve
      monthly.push({
        label: monthLabel(y.year, i + 1, p.yearStart), year: y.year, index: i + 1,
        revenue, costOfSales, grossProfit, opex, ebitda, depreciation, ebit, interestExpense, interestIncome, profitBeforeTax, tax, netIncome,
        changeWorkingCapital, operatingCashFlow, capex, debtRepayment, revolverDraw: revolverDraw + withinDraw, dividends, netCashFlow,
        cash, receivables, inventory, ppe, translationAdjustment: reserve, totalAssets, payables, debt, retainedEarnings: re, translationReserve: reserve, totalLiabilitiesAndEquity, balanceCheck: totalAssets - totalLiabilitiesAndEquity,
      })
    }
    if (rv) revolver.push({ year: y.year, peak: rvPeak, label: rvPeakLabel || 'opening', interest: rvInterest })
    prev = { cash: y.closingCash, receivables: y.receivables, inventory: y.inventory, payables: y.payables, ppe: y.ppe, debt: y.debt, retainedEarnings: y.retainedEarnings, translationReserve: y.translationReserve }
  }

  // Compatibility with the annual model, computed rather than assumed
  let maxDifference = 0
  for (const y of r.years) {
    const ms = monthly.filter(m => m.year === y.year)
    for (const k of flowKeys) maxDifference = Math.max(maxDifference, Math.abs(ms.reduce((a, m) => a + m[k], 0) - (y as unknown as Record<string, number>)[k]))
    const end = ms[11]
    for (const k of balanceKeys) maxDifference = Math.max(maxDifference, Math.abs(end[k] - (k === 'cash' ? y.closingCash : (y as unknown as Record<string, number>)[k])))
  }

  const rows = view === 'Monthly' ? monthly : view === 'Quarterly' ? quarters(monthly, p.yearStart) : monthly.filter(m => m.index === 12).map(m => {
    const ms = monthly.filter(x => x.year === m.year)
    return { ...sumFlows(ms), ...balancesOf(m), label: fyLabel(m.year, p.yearStart), year: m.year, index: 1 }
  })
  const lows = r.years.map(y => {
    const ys = rows.filter(x => x.year === y.year)
    const low = ys.reduce((a, x) => x.cash < a.cash ? x : a, ys[0])
    return { year: y.year, label: low.label, cash: low.cash, yearEnd: y.closingCash }
  })
  const warnings: string[] = []
  if (view !== 'Annual') {
    const hidden = lows.filter(l => l.cash < -1e-6 && l.yearEnd >= -1e-6)
    if (hidden.length) warnings.push(`Cash falls below zero within the year although the year end is positive: ${hidden.map(l => `${l.cash.toFixed(2)}m at the end of ${l.label}`).join(', ')}. ${!model.revolver ? 'Check' : p.revolverWithinYear ? 'The revolving facility is drawn to its limit at these points, so check' : 'The revolving facility only moves at the year end in this phasing, so check'} whether more intra-year funding is needed.`)
    const interest = revolver.reduce((a, x) => a + x.interest, 0)
    if (interest > 0.005) warnings.push(`Drawings on the revolving facility within the year would cost about ${interest.toFixed(2)}m of interest over the forecast. The statements charge interest on the opening balance only, so this is not in profit or cash.`)
  }
  return { view, rows, maxDifference, compatible: maxDifference < 1e-6, lows, revolver: view === 'Annual' ? [] : revolver, warnings }
}

function sumFlows(ms: PeriodRow[]) {
  return Object.fromEntries([...flowKeys, 'changeWorkingCapital'].map(k => [k, ms.reduce((a, m) => a + (m as unknown as Record<string, number>)[k], 0)])) as Pick<PeriodRow, typeof flowKeys[number] | 'changeWorkingCapital'>
}
const balancesOf = (m: PeriodRow) => ({ cash: m.cash, receivables: m.receivables, inventory: m.inventory, ppe: m.ppe, translationAdjustment: m.translationAdjustment, totalAssets: m.totalAssets, payables: m.payables, debt: m.debt, retainedEarnings: m.retainedEarnings, translationReserve: m.translationReserve, totalLiabilitiesAndEquity: m.totalLiabilitiesAndEquity, balanceCheck: m.balanceCheck })

function quarters(monthly: PeriodRow[], yearStart: number): PeriodRow[] {
  const out: PeriodRow[] = []
  for (let j = 0; j < monthly.length; j += 3) {
    const ms = monthly.slice(j, j + 3), end = ms[2], q = Math.ceil(end.index / 3)
    out.push({ ...sumFlows(ms), ...balancesOf(end), label: 'Q' + q + ' ' + fyLabel(end.year, yearStart), year: end.year, index: q })
  }
  return out
}

/**
 * Seasonality taken from imported actuals: revenue by month of the latest
 * financial year with every month complete, or by quarter split evenly over
 * its months. Returns the reason when no year qualifies.
 */
export function seasonalityFromLedger(l: Ledger): { weights: number[]; yearStart: number; source: string } | { reason: string } {
  const figures = periodStatements(l)
  if (!figures.length) return { reason: 'No imported periods.' }
  const freq = frequencyOf(figures[0].period)
  if (freq === 'Annual') return { reason: 'The imported actuals are annual, so they carry no seasonality.' }
  const per = freq === 'Monthly' ? 12 : 4
  const years = [...new Set(figures.map(f => f.year))].sort((a, b) => b - a)
  for (const year of years) {
    const fs = figures.filter(f => f.year === year)
    if (fs.length !== per || fs.some(f => !f.plComplete || f.unmappedAccounts > 0)) continue
    const byIndex = Array.from({ length: per }, (_, i) => fs.find(f => f.index === i + 1)?.revenue ?? NaN)
    if (byIndex.some(v => !Number.isFinite(v))) continue
    if (byIndex.some(v => v < 0)) return { reason: `Revenue is negative in a ${freq === 'Monthly' ? 'month' : 'quarter'} of ${fyLabel(year, l.yearStart)}, so it cannot set seasonality.` }
    if (byIndex.every(v => v === 0)) continue
    const weights = freq === 'Monthly' ? byIndex : byIndex.flatMap(v => [v / 3, v / 3, v / 3])
    return { weights: weights.map(v => Math.round(v * 1e6) / 1e6), yearStart: l.yearStart, source: `${freq === 'Monthly' ? 'Monthly' : 'Quarterly'} revenue in ${fyLabel(year, l.yearStart)} actuals` }
  }
  return { reason: `No financial year has all ${per} ${freq === 'Monthly' ? 'months' : 'quarters'} imported, mapped and complete.` }
}

/** Period figures for ONE and the board report: the view chosen and the lowest period-end cash. */
export function summarisePeriods(model: StatementsModel): PeriodSummary | null {
  const m = withStructure(model)
  if (m.periods.view === 'Annual') return null
  const ph = phase(m, runStatements(m), m.periods)
  const low = ph.lows.reduce<PeriodSummary['low']>((a, l) => !a || l.cash < a.cash ? { label: l.label, cash: l.cash } : a, null)
  const top = ph.revolver.reduce<{ peak: number; label: string } | null>((a, x) => !a || x.peak > a.peak + 1e-9 ? { peak: x.peak, label: x.label } : a, null)
  const revolver = top && top.peak > 1e-9 ? { ...top, interest: ph.revolver.reduce((a, x) => a + x.interest, 0) } : null
  return { view: m.periods.view, source: m.periods.source, low, revolver, compatible: ph.compatible, warnings: ph.warnings }
}
