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
 * - No revolving facility: a negative closing cash balance is reported as a
 *   funding shortfall rather than silently financed.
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

export const statementsSchema = z.object({
  currency: z.enum(currencies),
  firstYear: z.number().int().min(1990).max(2100),
  horizon: z.number().int().min(1).max(10),
  scenario: z.enum(scenarioNames),
  opening: openingSchema,
  drivers: driversSchema,
  adjustments: z.object({ Downside: adjustmentSchema, Upside: adjustmentSchema, Custom: adjustmentSchema }),
})

export type Opening = z.infer<typeof openingSchema>
export type Drivers = z.infer<typeof driversSchema>
export type Adjustment = z.infer<typeof adjustmentSchema>
export type StatementsModel = z.infer<typeof statementsSchema>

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
  }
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
  totalAssets: number
  payables: number
  debt: number
  shareCapital: number
  retainedEarnings: number
  totalLiabilitiesAndEquity: number
  // Cash flow statement
  changeReceivables: number
  changeInventory: number
  changePayables: number
  operatingCashFlow: number
  capex: number
  investingCashFlow: number
  debtRepayment: number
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
  warnings: string[]
}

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

export function openingDifference(o: Opening): number {
  return o.cash + o.receivables + o.inventory + o.ppe - (o.payables + o.debt + o.shareCapital + o.retainedEarnings)
}

const ratio = (n: number, d: number) => (Math.abs(d) < TOLERANCE ? null : n / d)

export function runStatements(model: StatementsModel, scenario: ScenarioName = model.scenario): StatementsResult {
  const d = driversFor(model, scenario)
  const o = model.opening
  const openDiff = openingDifference(o)
  const years: StatementYear[] = []
  let prev = { cash: o.cash, receivables: o.receivables, inventory: o.inventory, ppe: o.ppe, payables: o.payables, debt: o.debt, retainedEarnings: o.retainedEarnings, revenue: d.revenue }
  let losses = 0
  for (let t = 0; t < model.horizon; t++) {
    const revenue = prev.revenue * (1 + d.growth / 100)
    const costOfSales = revenue * (1 - d.grossMargin / 100)
    const grossProfit = revenue - costOfSales
    const opex = revenue * d.opexPct / 100 + d.fixedOpex
    const ebitda = grossProfit - opex
    const depreciation = prev.ppe * d.depreciationPct / 100
    const ebit = ebitda - depreciation
    const interestExpense = prev.debt * d.interestRate / 100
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
    const debtRepayment = Math.min(d.repayment, prev.debt)
    const debt = prev.debt - debtRepayment
    const retainedEarnings = prev.retainedEarnings + netIncome - dividends

    const changeReceivables = receivables - prev.receivables
    const changeInventory = inventory - prev.inventory
    const changePayables = payables - prev.payables
    const operatingCashFlow = netIncome + depreciation - changeReceivables - changeInventory + changePayables
    const investingCashFlow = -capex
    const financingCashFlow = -debtRepayment - dividends
    const netCashFlow = operatingCashFlow + investingCashFlow + financingCashFlow
    const closingCash = prev.cash + netCashFlow

    const totalAssets = closingCash + receivables + inventory + ppe
    const totalLiabilitiesAndEquity = payables + debt + o.shareCapital + retainedEarnings
    // Cash implied by every other balance, adjusted for any imbalance already in the opening position
    const impliedCash = totalLiabilitiesAndEquity - (receivables + inventory + ppe) + openDiff
    const nopat = ebit > 0 ? ebit * (1 - d.taxRate / 100) : ebit
    const freeCashFlow = nopat + depreciation - capex - (changeReceivables + changeInventory - changePayables)
    const investedCapital = prev.receivables + prev.inventory - prev.payables + prev.ppe

    years.push({
      year: model.firstYear + t,
      revenue, costOfSales, grossProfit, opex, ebitda, depreciation, ebit, interestExpense, interestIncome,
      profitBeforeTax, tax, netIncome, dividends, lossesCarriedForward: losses,
      cash: closingCash, receivables, inventory, ppe, totalAssets,
      payables, debt, shareCapital: o.shareCapital, retainedEarnings, totalLiabilitiesAndEquity,
      changeReceivables, changeInventory, changePayables, operatingCashFlow, capex, investingCashFlow,
      debtRepayment, financingCashFlow, netCashFlow, openingCash: prev.cash, closingCash, freeCashFlow,
      balanceCheck: totalAssets - totalLiabilitiesAndEquity,
      cashReconciliation: impliedCash - closingCash,
      grossMarginPct: ratio(grossProfit * 100, revenue),
      ebitdaMarginPct: ratio(ebitda * 100, revenue),
      roicPct: investedCapital > TOLERANCE ? nopat / investedCapital * 100 : null,
      netDebtToEbitda: ebitda > TOLERANCE ? (debt - closingCash) / ebitda : null,
      currentRatio: ratio(closingCash + receivables + inventory, payables),
      cashConversionDays: d.receivableDays + d.inventoryDays - d.payableDays,
    })
    prev = { cash: closingCash, receivables, inventory, ppe, payables, debt, retainedEarnings, revenue }
  }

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
  const warnings: string[] = []
  if (Math.abs(openDiff) >= 0.005) warnings.push(`Opening balance sheet is out by ${openDiff.toFixed(2)}m (assets less liabilities and equity). Correct the opening position before relying on the forecast.`)
  if (shortfallYears.length) warnings.push(`Cash falls below zero in ${shortfallYears.join(', ')}. The model has no revolving facility, so this is a funding shortfall to be financed.`)
  if (terminalValue === null) warnings.push('Terminal value is undefined because the cost of capital does not exceed terminal growth.')
  else if (last && last.freeCashFlow < 0) warnings.push('Final-year free cash flow is negative, so the terminal value is negative.')
  if (valuation.terminalShare !== null && valuation.terminalShare > 75) warnings.push(`Terminal value is ${valuation.terminalShare.toFixed(0)}% of enterprise value, so the valuation rests mainly on the terminal assumptions.`)
  if (d.grossMargin < 0) warnings.push('Gross margin is negative in this scenario.')

  return { scenario, drivers: d, years, openingDifference: openDiff, balances, reconciles, shortfallYears, valuation, warnings }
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
  }
}
