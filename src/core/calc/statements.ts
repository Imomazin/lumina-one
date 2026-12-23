/**
 * Connected annual three-statement forecast for Lumina F.
 *
 * Units: amounts in millions of the reporting currency, rates and margins in
 * percent, working capital in days. Periods are financial years and every
 * flow is assumed to fall at the year end.
 *
 * Conventions
 * - Depreciation is a percentage of opening net property, plant and equipment.
 * - Interest is charged on opening debt and earned on positive opening cash,
 *   which avoids a circular reference with closing balances.
 * - Tax is charged on profit before tax after using losses carried forward.
 * - Dividends are a payout percentage of positive net income.
 * - Receivables are measured on revenue; inventory and payables on cost of sales.
 * - Debt is either one amortising balance (the original drivers) or a set of
 *   tranches, each amortising or bullet, repaid in full in its maturity year.
 * - An optional revolving facility draws to hold cash at its minimum and is
 *   repaid from any surplus, within its limit. Without one, or once its limit
 *   is used, a negative closing cash balance is reported as a funding shortfall.
 * - Business units forecast revenue, gross margin and variable costs in their
 *   own currency. Each year's flows are translated at that year's rate into
 *   the reporting currency. The balance sheet is held in the reporting
 *   currency, so translation differences on foreign net assets are not modelled.
 * - Covenants are tested at each year end on the definitions stated here:
 *   net debt to EBITDA and EBITDA to interest expense.
 *
 * Checks are computed, not assumed: the balance check compares total assets
 * with total liabilities and equity, and the cash reconciliation compares the
 * balance sheet cash implied by every other balance with the cash flow
 * statement's closing cash.
 */
import { z } from 'zod'

export const currencies = ['GBP', 'USD', 'EUR'] as const
export const scenarioNames = ['Base', 'Downside', 'Upside', 'Custom'] as const
export type ScenarioName = typeof scenarioNames[number]

const amount = z.number().finite()
const nonNegative = z.number().finite().min(0)
const pct = (lo: number, hi: number) => z.number().finite().min(lo).max(hi)
const days = z.number().finite().min(0).max(365)

export const openingSchema = z.object({
  cash: amount,
  receivables: nonNegative,
  inventory: nonNegative,
  ppe: nonNegative,
  payables: nonNegative,
  debt: nonNegative,
  shareCapital: amount,
  retainedEarnings: amount,
})

export const driversSchema = z.object({
  revenue: nonNegative,
  growth: pct(-50, 100),
  grossMargin: pct(-100, 100),
  opexPct: pct(0, 200),
  fixedOpex: nonNegative,
  depreciationPct: pct(0, 100),
  capexPct: pct(0, 100),
  receivableDays: days,
  inventoryDays: days,
  payableDays: days,
  taxRate: pct(0, 60),
  interestRate: pct(0, 50),
  cashRate: pct(0, 50),
  repayment: nonNegative,
  payout: pct(0, 100),
  wacc: pct(0.1, 50),
  terminalGrowth: pct(-10, 20),
})

export const adjustmentSchema = z.object({
  growth: pct(-100, 100),
  grossMargin: pct(-100, 100),
  opexPct: pct(-100, 100),
  capexPct: pct(-100, 100),
})

const currencyCode = z.string().regex(/^[A-Z]{3}$/, 'Use a three-letter currency code')
const label = z.string().trim().min(1).max(60)
const year = z.number().int().min(1990).max(2150)

export const unitSchema = z.object({
  name: label,
  currency: currencyCode,
  revenue: nonNegative,
  growth: pct(-50, 100),
  grossMargin: pct(-100, 100),
  opexPct: pct(0, 200),
  /** Net assets the unit holds in its own currency at the opening balance sheet date, in millions. Part of the opening balance sheet, not added to it. */
  netAssets: amount.default(0),
  /** Profit kept in the unit each year rather than remitted, in its own currency, in millions. */
  retained: amount.default(0),
})

/** Units of reporting currency per one unit of the named currency, one rate per forecast year. */
export const fxSchema = z.object({
  currency: currencyCode,
  rates: z.array(z.number().finite().positive().max(1e6)).max(10),
  /** Rate at the opening balance sheet date. */
  opening: z.number().finite().positive().max(1e6).nullable().default(null),
  /** Rate at each forecast year end. */
  closing: z.array(z.number().finite().positive().max(1e6)).max(10).default([]),
})

export const trancheSchema = z.object({
  name: label,
  opening: nonNegative,
  rate: pct(0, 50),
  profile: z.enum(['Amortising', 'Bullet']),
  annual: nonNegative,
  maturity: year,
})

export const revolverSchema = z.object({
  limit: nonNegative,
  opening: nonNegative,
  rate: pct(0, 50),
  minCash: nonNegative,
})

export const covenantsSchema = z.object({
  maxLeverage: z.number().finite().positive().max(50).nullable(),
  minInterestCover: z.number().finite().positive().max(50).nullable(),
})

export const periodViews = ['Annual', 'Quarterly', 'Monthly'] as const
export type PeriodView = typeof periodViews[number]

export const periodsSchema = z.object({
  view: z.enum(periodViews),
  yearStart: z.number().int().min(1).max(12),
  seasonality: z.array(z.number().finite().min(0).max(1e9)).length(12).refine(w => w.some(v => v > 0), 'At least one month needs a weight above zero'),
  dividendMonth: z.number().int().min(1).max(12),
  source: z.string().max(160).nullable(),
  /** In monthly and quarterly phasing, the revolving facility draws to hold minimum cash within the year and is repaid from later surplus. Off for drafts saved before this setting. */
  revolverWithinYear: z.boolean().default(false),
})
export type Periods = z.infer<typeof periodsSchema>

export const defaultPeriods = (): Periods => ({ view: 'Annual', yearStart: 1, seasonality: Array<number>(12).fill(1), dividendMonth: 12, source: null, revolverWithinYear: true })

export const rangeKeys = ['growth', 'grossMargin', 'opexPct', 'capexPct'] as const
export type RangeKey = typeof rangeKeys[number]
const rangeSchema = z.object({ low: z.number().finite().min(-50).max(0), high: z.number().finite().min(0).max(50) }).nullable()
export const analysisSchema = z.object({
  metric: z.enum(['Enterprise value', 'Final-year cash']),
  flexPoints: z.number().finite().min(0.1).max(20),
  flexAmount: z.number().finite().min(1).max(50),
  flexDays: z.number().finite().min(1).max(90),
  runs: z.number().int().min(100).max(2000),
  seed: z.number().int().min(1).max(1e9),
  ranges: z.object({ growth: rangeSchema, grossMargin: rangeSchema, opexPct: rangeSchema, capexPct: rangeSchema }),
})
export type Analysis = z.infer<typeof analysisSchema>
export const defaultAnalysis = (): Analysis => ({ metric: 'Enterprise value', flexPoints: 2, flexAmount: 10, flexDays: 10, runs: 500, seed: 1, ranges: { growth: null, grossMargin: null, opexPct: null, capexPct: null } })

export const statementsSchema = z.object({
  currency: z.enum(currencies),
  firstYear: z.number().int().min(1990).max(2100),
  horizon: z.number().int().min(1).max(10),
  scenario: z.enum(scenarioNames),
  opening: openingSchema,
  drivers: driversSchema,
  adjustments: z.object({ Downside: adjustmentSchema, Upside: adjustmentSchema, Custom: adjustmentSchema }),
  units: z.array(unitSchema).max(8).default([]),
  fx: z.array(fxSchema).max(8).default([]),
  tranches: z.array(trancheSchema).max(8).default([]),
  revolver: revolverSchema.nullable().default(null),
  covenants: covenantsSchema.default({ maxLeverage: null, minInterestCover: null }),
  periods: periodsSchema.default(defaultPeriods()),
  analysis: analysisSchema.default(defaultAnalysis()),
}).superRefine((m, ctx) => {
  const seen = new Set<string>()
  m.fx.forEach((f, i) => {
    if (f.currency === m.currency) ctx.addIssue({ code: 'custom', path: ['fx', i, 'currency'], message: 'The reporting currency needs no exchange rate' })
    if (seen.has(f.currency)) ctx.addIssue({ code: 'custom', path: ['fx', i, 'currency'], message: 'Duplicate currency' })
    seen.add(f.currency)
  })
})

export type Opening = z.infer<typeof openingSchema>
export type Drivers = z.infer<typeof driversSchema>
export type Adjustment = z.infer<typeof adjustmentSchema>
export type StatementsModel = z.infer<typeof statementsSchema>
export type BusinessUnit = z.infer<typeof unitSchema>
export type FxRate = z.infer<typeof fxSchema>
export type Tranche = z.infer<typeof trancheSchema>
export type Revolver = z.infer<typeof revolverSchema>
export type Covenants = z.infer<typeof covenantsSchema>

/** Illustrative starting values. The page labels them as such until the user changes them. */
export function sampleStatements(firstYear = new Date().getFullYear() + 1): StatementsModel {
  return {
    currency: 'GBP',
    firstYear,
    horizon: 5,
    scenario: 'Base',
    opening: { cash: 20, receivables: 16.4, inventory: 9.9, ppe: 60, payables: 7.4, debt: 30, shareCapital: 40, retainedEarnings: 28.9 },
    drivers: {
      revenue: 100, growth: 6, grossMargin: 40, opexPct: 18, fixedOpex: 4, depreciationPct: 10, capexPct: 7,
      receivableDays: 60, inventoryDays: 60, payableDays: 45, taxRate: 25, interestRate: 6, cashRate: 2,
      repayment: 5, payout: 30, wacc: 9, terminalGrowth: 2,
    },
    adjustments: {
      Downside: { growth: -6, grossMargin: -4, opexPct: 1, capexPct: 0 },
      Upside: { growth: 3, grossMargin: 2, opexPct: 0, capexPct: 0 },
      Custom: { growth: 0, grossMargin: 0, opexPct: 0, capexPct: 0 },
    },
    units: [], fx: [], tranches: [], revolver: null, covenants: { maxLeverage: null, minInterestCover: null }, periods: defaultPeriods(), analysis: defaultAnalysis(),
  }
}

/** Fields added after the first release, filled for drafts saved before them. */
export function withStructure(m: StatementsModel): StatementsModel {
  return { ...m, units: (m.units ?? []).map(u => ({ ...u, netAssets: u.netAssets ?? 0, retained: u.retained ?? 0 })), fx: (m.fx ?? []).map(f => ({ ...f, opening: f.opening ?? null, closing: f.closing ?? [] })), tranches: m.tranches ?? [], revolver: m.revolver ?? null, covenants: m.covenants ?? { maxLeverage: null, minInterestCover: null }, periods: m.periods ? { ...m.periods, revolverWithinYear: m.periods.revolverWithinYear ?? false } : defaultPeriods(), analysis: m.analysis ?? defaultAnalysis() }
}

/** True when term debt comes from tranches rather than the single opening debt figure. */
export function scheduledDebt(m: StatementsModel): boolean {
  return withStructure(m).tranches.length > 0
}

/** Opening term debt: the tranches' total, or the single opening figure when there are none. */
export function openingTermDebt(m: StatementsModel): number {
  const s = withStructure(m)
  return s.tranches.length ? s.tranches.reduce((a, t) => a + t.opening, 0) : s.opening.debt
}

/** The opening balance sheet the model runs from: debt is term debt plus any revolver drawn at the start. */
export function modelOpening(m: StatementsModel): Opening {
  const s = withStructure(m)
  if (!s.tranches.length && !s.revolver) return s.opening
  return { ...s.opening, debt: openingTermDebt(s) + (s.revolver?.opening ?? 0) }
}

export interface RateLookup { rate: number | null; carried: boolean }

/** The rate for a currency in forecast year index t; years beyond the last rate entered carry it forward. */
export function rateFor(m: StatementsModel, currency: string, t: number, shock = 0): RateLookup {
  if (currency === m.currency) return { rate: 1, carried: false }
  const f = withStructure(m).fx.find(x => x.currency === currency)
  if (!f || !f.rates.length) return { rate: null, carried: false }
  const carried = t >= f.rates.length
  return { rate: f.rates[Math.min(t, f.rates.length - 1)] * (1 + shock / 100), carried }
}

export interface ClosingLookup extends RateLookup { fromAverage: boolean }

/**
 * Closing rate for a currency at the end of forecast year t, or at the opening
 * balance sheet date when t is -1. A year with no closing rate carries the
 * last closing rate entered; with none entered the year's average rate is used.
 */
export function closingRateFor(m: StatementsModel, currency: string, t: number, shock = 0): ClosingLookup {
  if (currency === m.currency) return { rate: 1, carried: false, fromAverage: false }
  const f = withStructure(m).fx.find(x => x.currency === currency)
  if (!f) return { rate: null, carried: false, fromAverage: false }
  const k = 1 + shock / 100
  if (t < 0) {
    if (f.opening !== null) return { rate: f.opening * k, carried: false, fromAverage: false }
    const a = rateFor(m, currency, 0, shock)
    return { ...a, fromAverage: a.rate !== null }
  }
  if (f.closing.length) return { rate: f.closing[Math.min(t, f.closing.length - 1)] * k, carried: t >= f.closing.length, fromAverage: false }
  const a = rateFor(m, currency, t, shock)
  return { ...a, fromAverage: a.rate !== null }
}

export interface StatementYear {
  year: number
  // Income statement
  revenue: number
  costOfSales: number
  grossProfit: number
  opex: number
  ebitda: number
  depreciation: number
  ebit: number
  interestExpense: number
  interestIncome: number
  profitBeforeTax: number
  tax: number
  netIncome: number
  dividends: number
  lossesCarriedForward: number
  // Balance sheet (closing)
  cash: number
  receivables: number
  inventory: number
  ppe: number
  /** Change since the opening balance sheet in the carrying amount of foreign units' net assets from retranslation at closing rates. */
  translationAdjustment: number
  totalAssets: number
  payables: number
  debt: number
  termDebt: number
  revolver: number
  shareCapital: number
  retainedEarnings: number
  /** Translation differences recognised in equity since the opening balance sheet. */
  translationReserve: number
  totalLiabilitiesAndEquity: number
  // Cash flow statement
  changeReceivables: number
  changeInventory: number
  changePayables: number
  operatingCashFlow: number
  capex: number
  investingCashFlow: number
  debtRepayment: number
  revolverDraw: number
  financingCashFlow: number
  netCashFlow: number
  openingCash: number
  closingCash: number
  // Unlevered free cash flow for valuation
  freeCashFlow: number
  // Checks
  balanceCheck: number
  cashReconciliation: number
  // Ratios (null where the denominator is zero or not meaningful)
  grossMarginPct: number | null
  ebitdaMarginPct: number | null
  roicPct: number | null
  netDebtToEbitda: number | null
  currentRatio: number | null
  cashConversionDays: number
  interestCover: number | null
  /** EBIT after tax at the stated rate (losses untaxed), as used for free cash flow. */
  nopat: number
  /** Opening receivables and inventory less payables, plus opening PP&E. */
  investedCapital: number
  variableOpex: number
  // Business units, translated into the reporting currency
  segments: SegmentYear[]
  /** Revenue less revenue at first-year exchange rates. */
  currencyEffect: number
  /** Translation difference for the year, recognised in equity, not profit. */
  translationDifference: number
  /** Foreign units' net assets translated at the closing rate. */
  foreignNetAssets: number
  covenants: CovenantTest[]
}

export interface SegmentYear {
  name: string
  currency: string
  rate: number | null
  rateCarried: boolean
  localRevenue: number
  revenue: number | null
  grossProfit: number | null
  contribution: number | null
  /** Net assets in the unit's currency at the year end. */
  netAssetsLocal: number
  /** Net assets at the closing rate, in the reporting currency. Null without a rate. */
  netAssets: number | null
  closingRate: number | null
  translation: number
}

export type CovenantStatus = 'Pass' | 'Breach' | 'Not tested'
export interface CovenantTest {
  test: 'Net debt to EBITDA' | 'Interest cover'
  limit: number
  actual: number | null
  status: CovenantStatus
  /** Fall in EBITDA, in percent, that would bring the test to its limit. Null when not meaningful. */
  headroom: number | null
}

export interface DebtLine {
  name: string
  kind: 'Amortising' | 'Bullet' | 'Revolving'
  rate: number
  maturity: number | null
  opening: number
  repayments: number[]
  closing: number[]
  interest: number[]
  /** Balance still outstanding at the end of the horizon. */
  afterHorizon: number
}

export interface Valuation {
  /** Present value of unlevered free cash flow over the horizon. */
  explicitValue: number
  terminalValue: number | null
  terminalPresentValue: number | null
  enterpriseValue: number | null
  /** Opening debt less opening cash. */
  netDebt: number
  equityValue: number | null
  /** Share of enterprise value from the terminal value, in percent. */
  terminalShare: number | null
}

export interface StatementsResult {
  scenario: ScenarioName
  drivers: Drivers
  years: StatementYear[]
  openingDifference: number
  balances: boolean
  reconciles: boolean
  shortfallYears: number[]
  valuation: Valuation
  debt: DebtLine[]
  breaches: { test: CovenantTest['test']; years: number[] }[]
  revolverPeak: number
  warnings: string[]
}

export interface RunOptions {
  /** Percent change applied to every foreign exchange rate, for sensitivity. */
  fxShock?: number
  /** Amounts added to drivers after the scenario, for sensitivity; growth, margin and variable costs also move every business unit. */
  flex?: Partial<Record<keyof Drivers, number>>
}

/** Valid range of each driver, used to keep flexed drivers meaningful. */
export const driverBounds: Record<keyof Drivers, [number, number]> = {
  revenue: [0, Infinity], growth: [-100, Infinity], grossMargin: [-Infinity, 100], opexPct: [0, Infinity], fixedOpex: [0, Infinity],
  depreciationPct: [0, 100], capexPct: [0, Infinity], receivableDays: [0, 365], inventoryDays: [0, 365], payableDays: [0, 365],
  taxRate: [0, 100], interestRate: [0, Infinity], cashRate: [0, Infinity], repayment: [0, Infinity], payout: [0, 100], wacc: [0.1, Infinity], terminalGrowth: [-Infinity, Infinity],
}
const clamp = (k: keyof Drivers, v: number) => Math.min(driverBounds[k][1], Math.max(driverBounds[k][0], v))

export const TOLERANCE = 1e-6

export function driversFor(model: StatementsModel, scenario: ScenarioName = model.scenario): Drivers {
  if (scenario === 'Base') return model.drivers
  const a = model.adjustments[scenario]
  return {
    ...model.drivers,
    growth: model.drivers.growth + a.growth,
    grossMargin: model.drivers.grossMargin + a.grossMargin,
    opexPct: Math.max(0, model.drivers.opexPct + a.opexPct),
    capexPct: Math.max(0, model.drivers.capexPct + a.capexPct),
  }
}

export function covenantTests(c: Covenants, ebitda: number, netDebt: number, interest: number): CovenantTest[] {
  const out: CovenantTest[] = []
  if (c.maxLeverage !== null) {
    const limit = c.maxLeverage
    if (ebitda > TOLERANCE) {
      const actual = netDebt / ebitda
      out.push({ test: 'Net debt to EBITDA', limit, actual, status: actual <= limit + TOLERANCE ? 'Pass' : 'Breach', headroom: netDebt > 0 ? (1 - netDebt / limit / ebitda) * 100 : null })
    } else out.push({ test: 'Net debt to EBITDA', limit, actual: null, status: netDebt > TOLERANCE ? 'Breach' : 'Pass', headroom: null })
  }
  if (c.minInterestCover !== null) {
    const limit = c.minInterestCover
    if (interest <= TOLERANCE) out.push({ test: 'Interest cover', limit, actual: null, status: 'Not tested', headroom: null })
    else {
      const actual = ebitda / interest
      out.push({ test: 'Interest cover', limit, actual, status: actual >= limit - TOLERANCE ? 'Pass' : 'Breach', headroom: ebitda > TOLERANCE ? (1 - limit * interest / ebitda) * 100 : null })
    }
  }
  return out
}

export function openingDifference(o: Opening): number {
  return o.cash + o.receivables + o.inventory + o.ppe - (o.payables + o.debt + o.shareCapital + o.retainedEarnings)
}

const ratio = (n: number, d: number) => (Math.abs(d) < TOLERANCE ? null : n / d)

export function runStatements(input: StatementsModel, scenario: ScenarioName = input.scenario, opts: RunOptions = {}): StatementsResult {
  const model = withStructure(input)
  const flex = opts.flex ?? {}
  const d0 = driversFor(model, scenario)
  const d: Drivers = { ...d0 }
  for (const [k, v] of Object.entries(flex) as [keyof Drivers, number][]) d[k] = clamp(k, d0[k] + v)
  const a = scenario === 'Base' ? null : model.adjustments[scenario]
  const o = modelOpening(model)
  const openDiff = openingDifference(o)
  const warnings: string[] = []
  const years: StatementYear[] = []
  const shock = opts.fxShock ?? 0

  // Debt: tranches, or the original single amortising balance
  const scheduled = scheduledDebt(model)
  const tranches: Tranche[] = scheduled ? model.tranches
    : [{ name: 'Debt', opening: openingTermDebt(model), rate: d.interestRate, profile: 'Amortising', annual: d.repayment, maturity: 9999 }]
  const debtLines: DebtLine[] = tranches.map(t => ({ name: t.name, kind: t.profile, rate: t.rate, maturity: scheduled ? t.maturity : null, opening: t.opening, repayments: [], closing: [], interest: [], afterHorizon: 0 }))
  const rv = model.revolver
  const rvLine: DebtLine | null = rv ? { name: 'Revolving facility', kind: 'Revolving', rate: rv.rate, maturity: null, opening: rv.opening, repayments: [], closing: [], interest: [], afterHorizon: 0 } : null
  let trancheBal = tranches.map(t => t.opening)
  let rvBal = rv?.opening ?? 0
  if (rv && rv.opening > rv.limit + TOLERANCE) warnings.push(`The revolving facility opens ${rv.opening.toFixed(2)}m drawn, above its ${rv.limit.toFixed(2)}m limit.`)

  // Business units
  const fg = flex.growth ?? 0, fm = flex.grossMargin ?? 0, fo = flex.opexPct ?? 0
  const units = model.units.map(u => ({ ...u,
    growth: clamp('growth', u.growth + (a?.growth ?? 0) + fg),
    grossMargin: clamp('grossMargin', u.grossMargin + (a?.grossMargin ?? 0) + fm),
    opexPct: Math.max(0, u.opexPct + (a?.opexPct ?? 0) + fo) }))
  const localRev = units.map(u => u.revenue)
  const localNa = units.map(u => u.netAssets)
  const missingRate = new Set<string>(), carriedRate = new Set<string>(), averageAsClosing = new Set<string>()
  let reserve = 0

  let prev = { cash: o.cash, receivables: o.receivables, inventory: o.inventory, ppe: o.ppe, payables: o.payables, debt: o.debt, retainedEarnings: o.retainedEarnings, revenue: d.revenue }
  let losses = 0
  for (let t = 0; t < model.horizon; t++) {
    const year = model.firstYear + t
    let revenue: number, costOfSales: number, variableOpex: number, currencyEffect = 0, translationDifference = 0, foreignNetAssets = 0
    const segments: SegmentYear[] = []
    if (units.length) {
      revenue = 0; costOfSales = 0; variableOpex = 0
      units.forEach((u, i) => {
        localRev[i] = localRev[i] * (1 + u.growth / 100)
        const { rate, carried } = rateFor(model, u.currency, t, shock)
        const openNa = localNa[i]
        localNa[i] += u.retained
        if (rate === null) { missingRate.add(u.currency); segments.push({ name: u.name, currency: u.currency, rate: null, rateCarried: false, localRevenue: localRev[i], revenue: null, grossProfit: null, contribution: null, netAssetsLocal: localNa[i], netAssets: null, closingRate: null, translation: 0 }); return }
        // Closing rate method: opening net assets move with the closing rate, and profit kept in the year from the average rate to the closing rate
        const c0 = closingRateFor(model, u.currency, t - 1, shock), c1 = closingRateFor(model, u.currency, t, shock)
        const exposed = u.currency !== model.currency && (openNa !== 0 || u.retained !== 0)
        if (exposed && (c0.fromAverage || c1.fromAverage)) averageAsClosing.add(u.currency)
        const translation = u.currency === model.currency ? 0 : openNa * ((c1.rate as number) - (c0.rate as number)) + u.retained * ((c1.rate as number) - rate)
        translationDifference += translation
        if (u.currency !== model.currency) foreignNetAssets += localNa[i] * (c1.rate as number)
        if (carried) carriedRate.add(u.currency + ' ' + year)
        const rev = localRev[i] * rate, gp = rev * u.grossMargin / 100, vo = rev * u.opexPct / 100
        revenue += rev; costOfSales += rev - gp; variableOpex += vo
        currencyEffect += localRev[i] * (rate - (rateFor(model, u.currency, 0, shock).rate as number))
        segments.push({ name: u.name, currency: u.currency, rate, rateCarried: carried, localRevenue: localRev[i], revenue: rev, grossProfit: gp, contribution: gp - vo, netAssetsLocal: localNa[i], netAssets: localNa[i] * (c1.rate as number), closingRate: c1.rate, translation })
      })
    } else {
      revenue = prev.revenue * (1 + d.growth / 100)
      costOfSales = revenue * (1 - d.grossMargin / 100)
      variableOpex = revenue * d.opexPct / 100
    }
    const grossProfit = revenue - costOfSales
    const opex = variableOpex + d.fixedOpex
    const ebitda = grossProfit - opex
    const depreciation = prev.ppe * d.depreciationPct / 100
    const ebit = ebitda - depreciation

    // Interest on opening balances; scheduled repayments
    let interestExpense = 0, debtRepayment = 0
    trancheBal = trancheBal.map((bal, i) => {
      const tr = tranches[i]
      const interest = bal * tr.rate / 100
      const due = year >= tr.maturity ? bal : tr.profile === 'Amortising' ? Math.min(tr.annual, bal) : 0
      interestExpense += interest; debtRepayment += due
      debtLines[i].interest.push(interest); debtLines[i].repayments.push(due); debtLines[i].closing.push(bal - due)
      return bal - due
    })
    const rvInterest = rv ? rvBal * rv.rate / 100 : 0
    interestExpense += rvInterest
    const interestIncome = Math.max(0, prev.cash) * d.cashRate / 100
    const profitBeforeTax = ebit - interestExpense + interestIncome
    const used = profitBeforeTax > 0 ? Math.min(losses, profitBeforeTax) : 0
    const tax = Math.max(0, profitBeforeTax - used) * d.taxRate / 100
    losses = losses - used + Math.max(0, -profitBeforeTax)
    const netIncome = profitBeforeTax - tax
    const dividends = Math.max(0, netIncome) * d.payout / 100

    const receivables = revenue * d.receivableDays / 365
    const inventory = costOfSales * d.inventoryDays / 365
    const payables = costOfSales * d.payableDays / 365
    const capex = revenue * d.capexPct / 100
    const ppe = prev.ppe + capex - depreciation
    const retainedEarnings = prev.retainedEarnings + netIncome - dividends

    const changeReceivables = receivables - prev.receivables
    const changeInventory = inventory - prev.inventory
    const changePayables = payables - prev.payables
    const operatingCashFlow = netIncome + depreciation - changeReceivables - changeInventory + changePayables
    const investingCashFlow = -capex
    const beforeRevolver = prev.cash + operatingCashFlow + investingCashFlow - debtRepayment - dividends

    // Revolver draws to hold minimum cash and is repaid from surplus, within its limit
    let revolverDraw = 0
    if (rv) {
      const need = rv.minCash - beforeRevolver
      revolverDraw = need > 0 ? Math.max(0, Math.min(need, rv.limit - rvBal)) : rvBal > 0 ? Math.max(need, -rvBal) : 0
      rvBal += revolverDraw
      rvLine?.interest.push(rvInterest); rvLine?.repayments.push(Math.max(0, -revolverDraw)); rvLine?.closing.push(rvBal)
    }
    const termDebt = trancheBal.reduce((x, v) => x + v, 0)
    const debt = termDebt + rvBal
    const financingCashFlow = -debtRepayment + revolverDraw - dividends
    const netCashFlow = operatingCashFlow + investingCashFlow + financingCashFlow
    const closingCash = prev.cash + netCashFlow

    reserve += translationDifference
    const totalAssets = closingCash + receivables + inventory + ppe + reserve
    const totalLiabilitiesAndEquity = payables + debt + o.shareCapital + retainedEarnings + reserve
    // Cash implied by every other balance, adjusted for any imbalance already in the opening position
    const impliedCash = totalLiabilitiesAndEquity - (receivables + inventory + ppe + reserve) + openDiff
    const nopat = ebit > 0 ? ebit * (1 - d.taxRate / 100) : ebit
    const freeCashFlow = nopat + depreciation - capex - (changeReceivables + changeInventory - changePayables)
    const investedCapital = prev.receivables + prev.inventory - prev.payables + prev.ppe

    years.push({
      year,
      revenue, costOfSales, grossProfit, opex, ebitda, depreciation, ebit, interestExpense, interestIncome,
      profitBeforeTax, tax, netIncome, dividends, lossesCarriedForward: losses,
      cash: closingCash, receivables, inventory, ppe, translationAdjustment: reserve, totalAssets,
      payables, debt, termDebt, revolver: rvBal, shareCapital: o.shareCapital, retainedEarnings, translationReserve: reserve, totalLiabilitiesAndEquity,
      changeReceivables, changeInventory, changePayables, operatingCashFlow, capex, investingCashFlow,
      debtRepayment, revolverDraw, financingCashFlow, netCashFlow, openingCash: prev.cash, closingCash, freeCashFlow,
      balanceCheck: totalAssets - totalLiabilitiesAndEquity,
      cashReconciliation: impliedCash - closingCash,
      grossMarginPct: ratio(grossProfit * 100, revenue),
      ebitdaMarginPct: ratio(ebitda * 100, revenue),
      roicPct: investedCapital > TOLERANCE ? nopat / investedCapital * 100 : null,
      netDebtToEbitda: ebitda > TOLERANCE ? (debt - closingCash) / ebitda : null,
      currentRatio: ratio(closingCash + receivables + inventory, payables),
      cashConversionDays: d.receivableDays + d.inventoryDays - d.payableDays,
      interestCover: interestExpense > TOLERANCE ? ebitda / interestExpense : null,
      nopat, investedCapital, variableOpex,
      segments, currencyEffect, translationDifference, foreignNetAssets,
      covenants: covenantTests(model.covenants, ebitda, debt - closingCash, interestExpense),
    })
    prev = { cash: closingCash, receivables, inventory, ppe, payables, debt, retainedEarnings, revenue }
  }
  debtLines.forEach((l, i) => { l.afterHorizon = trancheBal[i] })
  if (rvLine) rvLine.afterHorizon = rvBal
  const debt = rvLine ? [...debtLines, rvLine] : debtLines
  if (missingRate.size) warnings.push(`No exchange rate entered for ${[...missingRate].join(', ')}, so ${units.filter(u => missingRate.has(u.currency)).map(u => u.name).join(', ')} ${units.filter(u => missingRate.has(u.currency)).length > 1 ? 'are' : 'is'} left out of the forecast.`)
  if (carriedRate.size) warnings.push(`Exchange rates carried forward from the last year entered: ${[...carriedRate].join(', ')}.`)
  if (averageAsClosing.size) warnings.push(`No opening or closing rate entered for ${[...averageAsClosing].join(', ')}, so average rates stand in for closing rates when translating net assets.`)
  const q = d.wacc / 100
  const explicitValue = years.reduce((a, y, j) => a + y.freeCashFlow / (1 + q) ** (j + 1), 0)
  const last = years[years.length - 1]
  const terminalValue = d.wacc > d.terminalGrowth && last ? last.freeCashFlow * (1 + d.terminalGrowth / 100) / ((d.wacc - d.terminalGrowth) / 100) : null
  const terminalPresentValue = terminalValue === null ? null : terminalValue / (1 + q) ** years.length
  const enterpriseValue = terminalPresentValue === null ? null : explicitValue + terminalPresentValue
  const netDebt = o.debt - o.cash
  const valuation: Valuation = {
    explicitValue, terminalValue, terminalPresentValue, enterpriseValue, netDebt,
    equityValue: enterpriseValue === null ? null : enterpriseValue - netDebt,
    terminalShare: enterpriseValue === null || Math.abs(enterpriseValue) < TOLERANCE ? null : (terminalPresentValue as number) / enterpriseValue * 100,
  }

  const shortfallYears = years.filter(y => y.closingCash < -TOLERANCE).map(y => y.year)
  const balances = Math.abs(openDiff) < 0.005 && years.every(y => Math.abs(y.balanceCheck) < TOLERANCE)
  const reconciles = years.every(y => Math.abs(y.cashReconciliation) < TOLERANCE)
  const breaches = (['Net debt to EBITDA', 'Interest cover'] as const).map(test => ({ test, years: years.filter(y => y.covenants.some(c => c.test === test && c.status === 'Breach')).map(y => y.year) })).filter(b => b.years.length)
  const revolverPeak = years.reduce((x, y) => Math.max(x, y.revolver), rv?.opening ?? 0)
  if (Math.abs(openDiff) >= 0.005) warnings.push(`Opening balance sheet is out by ${openDiff.toFixed(2)}m (assets less liabilities and equity)${scheduled ? ', with opening debt taken from the debt schedule' : model.revolver ? ', including the revolver drawn at the start' : ''}. Correct the opening position before relying on the forecast.`)
  if (shortfallYears.length) warnings.push(`Cash falls below zero in ${shortfallYears.join(', ')}. ${rv ? 'The revolving facility is fully drawn' : 'The model has no revolving facility'}, so this is a funding shortfall to be financed.`)
  for (const b of breaches) warnings.push(`${b.test} covenant breached in ${b.years.join(', ')}.`)
  if (terminalValue === null) warnings.push('Terminal value is undefined because the cost of capital does not exceed terminal growth.')
  else if (last && last.freeCashFlow < 0) warnings.push('Final-year free cash flow is negative, so the terminal value is negative.')
  if (valuation.terminalShare !== null && valuation.terminalShare > 75) warnings.push(`Terminal value is ${valuation.terminalShare.toFixed(0)}% of enterprise value, so the valuation rests mainly on the terminal assumptions.`)
  if (d.grossMargin < 0) warnings.push('Gross margin is negative in this scenario.')

  return { scenario, drivers: d, years, openingDifference: openDiff, balances, reconciles, shortfallYears, valuation, debt, breaches, revolverPeak, warnings }
}

export interface StatementsSummary {
  currency: string
  scenario: ScenarioName
  firstYear: number
  lastYear: number
  finalRevenue: number
  finalEbitda: number
  finalNetIncome: number
  finalCash: number
  finalNetDebt: number
  enterpriseValue: number | null
  equityValue: number | null
  balances: boolean
  reconciles: boolean
  openingDifference: number
  shortfallYears: number[]
  warnings: string[]
  freeCashFlow: { year: number; value: number }[]
  units: number
  /** Final-year revenue by currency, in the reporting currency, largest first. */
  revenueByCurrency: { currency: string; revenue: number }[]
  breaches: { test: string; years: number[] }[]
  revolverPeak: number | null
  /** Scheduled term debt repaid within the horizon, and still outstanding after it. */
  maturities: { name: string; maturity: number | null; afterHorizon: number }[]
  /** Set when the forecast is phased into quarters or months. */
  /** Foreign units' net assets at the final year end and the translation reserve built over the horizon. */
  translation?: { reserve: number; netInvestment: { currency: string; local: number; translated: number }[] }
  periods?: PeriodSummary | null
  analysis?: import('./sensitivity').AnalysisSummary
}

export interface PeriodSummary {
  view: PeriodView
  source: string | null
  /** Lowest period-end cash across the horizon. */
  low: { label: string; cash: number } | null
  /** Highest revolving facility balance at any period end, and estimated interest on drawings made within years. Null without a facility drawing within the year. */
  revolver: { peak: number; label: string; interest: number } | null
  compatible: boolean
  warnings: string[]
}

export function summariseStatements(model: StatementsModel): StatementsSummary {
  const r = runStatements(model)
  const last = r.years[r.years.length - 1]
  return {
    currency: model.currency, scenario: r.scenario, firstYear: model.firstYear, lastYear: last.year,
    finalRevenue: last.revenue, finalEbitda: last.ebitda, finalNetIncome: last.netIncome, finalCash: last.closingCash,
    finalNetDebt: last.debt - last.closingCash,
    enterpriseValue: r.valuation.enterpriseValue, equityValue: r.valuation.equityValue,
    balances: r.balances, reconciles: r.reconciles, openingDifference: r.openingDifference,
    shortfallYears: r.shortfallYears, warnings: r.warnings,
    freeCashFlow: r.years.map(y => ({ year: y.year, value: y.freeCashFlow })),
    units: withStructure(model).units.length,
    revenueByCurrency: currencyMix(last),
    breaches: r.breaches,
    revolverPeak: withStructure(model).revolver ? r.revolverPeak : null,
    translation: netInvestment(model, last).length ? { reserve: last.translationReserve, netInvestment: netInvestment(model, last) } : undefined,
    maturities: scheduledDebt(model) ? r.debt.filter(l => l.kind !== 'Revolving').map(l => ({ name: l.name, maturity: l.maturity, afterHorizon: l.afterHorizon })) : [],
  }
}

/** Revenue in one forecast year grouped by the currency it is earned in. */
export function currencyMix(y: StatementYear): { currency: string; revenue: number }[] {
  const m = new Map<string, number>()
  for (const s of y.segments) if (s.revenue !== null) m.set(s.currency, (m.get(s.currency) ?? 0) + s.revenue)
  return [...m].map(([currency, revenue]) => ({ currency, revenue })).sort((a, b) => b.revenue - a.revenue)
}

/** Foreign units' net assets in one year grouped by currency, local and at the closing rate. Units with no rate are left out. */
export function netInvestment(model: StatementsModel, y: StatementYear): { currency: string; local: number; translated: number }[] {
  const m = new Map<string, { local: number; translated: number }>()
  for (const s of y.segments) if (s.currency !== model.currency && s.netAssets !== null && (s.netAssetsLocal !== 0)) {
    const e = m.get(s.currency) ?? { local: 0, translated: 0 }
    m.set(s.currency, { local: e.local + s.netAssetsLocal, translated: e.translated + s.netAssets })
  }
  return [...m].map(([currency, v]) => ({ currency, ...v })).sort((a, b) => Math.abs(b.translated) - Math.abs(a.translated))
}
