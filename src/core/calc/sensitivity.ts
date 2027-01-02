/**
 * Sensitivity and value analysis on the three-statement forecast.
 *
 * - Tornado: each driver is moved down and up by a stated amount, one at a
 *   time, holding every other driver at its scenario value.
 * - Grid: enterprise value across cost of capital and terminal growth.
 * - Simulation: drivers are drawn independently from triangular
 *   distributions with the low and high offsets the user sets and the
 *   scenario value as the most likely value. Results describe the spread of
 *   outcomes under those ranges, not the probability of any outcome.
 * - Break-even: revenue at which EBITDA and EBIT are zero at each year's
 *   contribution margin and fixed costs.
 * - Economic profit: NOPAT less a capital charge at the cost of capital on
 *   opening invested capital (the EVA calculation).
 */
import {
  runStatements, withStructure, rangeKeys,
  type StatementsModel, type ScenarioName, type Drivers, type StatementsResult, type Analysis, type RangeKey,
} from './statements'

type Kind = 'points' | 'amount' | 'days'
export const tornadoDrivers: [keyof Drivers, string, Kind][] = [
  ['revenue', 'Last actual revenue', 'amount'], ['growth', 'Revenue growth', 'points'], ['grossMargin', 'Gross margin', 'points'],
  ['opexPct', 'Variable operating costs', 'points'], ['fixedOpex', 'Fixed operating costs', 'amount'], ['capexPct', 'Capital expenditure', 'points'],
  ['depreciationPct', 'Depreciation rate', 'points'], ['receivableDays', 'Receivable days', 'days'], ['inventoryDays', 'Inventory days', 'days'],
  ['payableDays', 'Payable days', 'days'], ['taxRate', 'Tax rate', 'points'], ['wacc', 'Cost of capital', 'points'], ['terminalGrowth', 'Terminal growth', 'points'],
]
export const rangeLabels: Record<RangeKey, string> = { growth: 'Revenue growth', grossMargin: 'Gross margin', opexPct: 'Variable operating costs', capexPct: 'Capital expenditure' }

export type Metric = Analysis['metric']
export const metricOf = (r: StatementsResult, metric: Metric): number | null =>
  metric === 'Enterprise value' ? r.valuation.enterpriseValue : r.years[r.years.length - 1].closingCash

export interface TornadoRow {
  key: keyof Drivers
  label: string
  /** The change applied each way, in the driver's unit. */
  step: number
  unit: string
  baseInput: number
  low: number | null
  high: number | null
  /** Largest distance of either end from the base value. */
  swing: number
}

export function tornado(input: StatementsModel, scenario: ScenarioName = input.scenario): { base: number | null; rows: TornadoRow[]; skipped: string[] } {
  const model = withStructure(input)
  const a = model.analysis
  const baseRun = runStatements(model, scenario)
  const base = metricOf(baseRun, a.metric)
  const rows: TornadoRow[] = []
  const skipped: string[] = []
  for (const [key, label, kind] of tornadoDrivers) {
    const baseInput = baseRun.drivers[key]
    if (key === 'revenue' && model.units.length) { skipped.push(label + ' (set by business units)'); continue }
    const step = kind === 'points' ? a.flexPoints : kind === 'days' ? a.flexDays : baseInput * a.flexAmount / 100
    if (step === 0) { skipped.push(label + ' (zero in this forecast)'); continue }
    const low = metricOf(runStatements(model, scenario, { flex: { [key]: -step } }), a.metric)
    const high = metricOf(runStatements(model, scenario, { flex: { [key]: step } }), a.metric)
    const swing = base === null ? 0 : Math.max(Math.abs((low ?? base) - base), Math.abs((high ?? base) - base))
    if (base !== null && low !== null && high !== null && Math.abs(low - base) < 1e-9 && Math.abs(high - base) < 1e-9) { skipped.push(label + ' (no effect on ' + a.metric.toLowerCase() + ')'); continue }
    rows.push({ key, label, step, unit: kind === 'points' ? 'pts' : kind === 'days' ? 'days' : 'm', baseInput, low, high, swing })
  }
  rows.sort((x, y) => y.swing - x.swing)
  return { base, rows, skipped }
}

export const waccSteps = [-2, -1, 0, 1, 2]
export const growthSteps = [-1, -0.5, 0, 0.5, 1]

/** Enterprise value for each cost of capital (rows) and terminal growth (columns) around the scenario values. */
export function valueGrid(input: StatementsModel, scenario: ScenarioName = input.scenario) {
  const model = withStructure(input)
  const d = runStatements(model, scenario).drivers
  const waccs = waccSteps.map(s => Math.max(0.1, d.wacc + s)), growths = growthSteps.map(s => d.terminalGrowth + s)
  const cells = waccs.map(w => growths.map(g => runStatements(model, scenario, { flex: { wacc: w - d.wacc, terminalGrowth: g - d.terminalGrowth } }).valuation.enterpriseValue))
  return { waccs, growths, cells, base: cells[2][2] }
}

/** Mulberry32: a small seeded generator, so the same seed gives the same runs. */
export function seeded(seed: number) {
  let t = seed >>> 0
  return () => {
    t = (t + 0x6D2B79F5) >>> 0
    let x = Math.imul(t ^ (t >>> 15), 1 | t)
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
}

/** Triangular draw with the given low and high offsets and a mode of zero. */
export function triangular(u: number, low: number, high: number): number {
  if (high - low < 1e-12) return 0
  const f = -low / (high - low)
  return u < f ? low + Math.sqrt(u * (high - low) * -low) : high - Math.sqrt((1 - u) * (high - low) * high)
}

export function percentile(sorted: number[], p: number): number {
  if (!sorted.length) return NaN
  const i = (sorted.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i)
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo)
}

export interface Band { p10: number; p25: number; p50: number; p75: number; p90: number }
const band = (values: number[]): Band => { const s = [...values].sort((x, y) => x - y); return { p10: percentile(s, 0.1), p25: percentile(s, 0.25), p50: percentile(s, 0.5), p75: percentile(s, 0.75), p90: percentile(s, 0.9) } }

export interface Simulation {
  runs: number
  ranged: RangeKey[]
  years: { year: number; cash: Band; revenue: Band }[]
  value: Band | null
  /** Runs where enterprise value was not defined. */
  undefinedValue: number
  /** Share of runs with closing cash below zero in any year, in percent. */
  shortfallShare: number
}

export function simulate(input: StatementsModel, scenario: ScenarioName = input.scenario): Simulation | null {
  const model = withStructure(input)
  const a = model.analysis
  const ranged = rangeKeys.filter(k => { const r = a.ranges[k]; return r !== null && r.high - r.low > 0 })
  if (!ranged.length) return null
  const rand = seeded(a.seed)
  const cash: number[][] = [], revenue: number[][] = [], values: number[] = []
  let undefinedValue = 0, shortfalls = 0
  for (let i = 0; i < a.runs; i++) {
    const flex: Partial<Record<keyof Drivers, number>> = {}
    for (const k of ranged) { const r = a.ranges[k] as { low: number; high: number }; flex[k] = triangular(rand(), r.low, r.high) }
    const run = runStatements(model, scenario, { flex })
    run.years.forEach((y, j) => { (cash[j] ??= []).push(y.closingCash); (revenue[j] ??= []).push(y.revenue) })
    if (run.valuation.enterpriseValue === null) undefinedValue++
    else values.push(run.valuation.enterpriseValue)
    if (run.shortfallYears.length) shortfalls++
  }
  const years = runStatements(model, scenario).years.map((y, j) => ({ year: y.year, cash: band(cash[j]), revenue: band(revenue[j]) }))
  return { runs: a.runs, ranged, years, value: values.length ? band(values) : null, undefinedValue, shortfallShare: shortfalls / a.runs * 100 }
}

export interface BreakEvenYear {
  year: number
  revenue: number
  /** Gross profit less variable costs, as a share of revenue, in percent. */
  contributionPct: number | null
  fixedCosts: number
  ebitdaBreakEven: number | null
  ebitBreakEven: number | null
  /** Revenue above EBIT break-even, as a share of revenue, in percent. */
  marginOfSafety: number | null
}

export function breakEven(r: StatementsResult): BreakEvenYear[] {
  return r.years.map(y => {
    const contribution = y.grossProfit - y.variableOpex
    const cm = y.revenue > 1e-9 ? contribution / y.revenue : null
    const fixedCosts = y.opex - y.variableOpex
    const ok = cm !== null && cm > 1e-9
    const ebitBreakEven = ok ? (fixedCosts + y.depreciation) / cm : null
    return {
      year: y.year, revenue: y.revenue, contributionPct: cm === null ? null : cm * 100, fixedCosts,
      ebitdaBreakEven: ok ? fixedCosts / cm : null, ebitBreakEven,
      marginOfSafety: ebitBreakEven === null ? null : (y.revenue - ebitBreakEven) / y.revenue * 100,
    }
  })
}

export interface EconomicProfitYear { year: number; nopat: number; investedCapital: number; capitalCharge: number; economicProfit: number; spread: number | null; present: number }

export function economicProfit(r: StatementsResult): { years: EconomicProfitYear[]; presentValue: number } {
  const w = r.drivers.wacc / 100
  const years = r.years.map((y, j) => {
    const capitalCharge = y.investedCapital * w
    const economicProfit = y.nopat - capitalCharge
    return { year: y.year, nopat: y.nopat, investedCapital: y.investedCapital, capitalCharge, economicProfit, spread: y.roicPct === null ? null : y.roicPct - r.drivers.wacc, present: economicProfit / (1 + w) ** (j + 1) }
  })
  return { years, presentValue: years.reduce((a, y) => a + y.present, 0) }
}

export interface AnalysisSummary {
  metric: Metric
  base: number | null
  top: { label: string; step: number; unit: string; low: number | null; high: number | null }[]
  simulation: { runs: number; ranged: string[]; p10: number; p50: number; p90: number; shortfallShare: number } | null
  finalMarginOfSafety: number | null
  economicProfitPv: number
}

export function summariseAnalysis(input: StatementsModel): AnalysisSummary {
  const model = withStructure(input)
  const r = runStatements(model)
  const t = tornado(model)
  const sim = simulate(model)
  const be = breakEven(r)
  return {
    metric: model.analysis.metric, base: t.base,
    top: t.rows.slice(0, 3).map(x => ({ label: x.label, step: x.step, unit: x.unit, low: x.low, high: x.high })),
    simulation: sim && sim.value ? { runs: sim.runs, ranged: sim.ranged.map(k => rangeLabels[k]), p10: sim.value.p10, p50: sim.value.p50, p90: sim.value.p90, shortfallShare: sim.shortfallShare } : null,
    finalMarginOfSafety: be[be.length - 1]?.marginOfSafety ?? null,
    economicProfitPv: economicProfit(r).presentValue,
  }
}
