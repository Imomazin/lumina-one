/**
 * Five-year discounted cash flow model shared by Lumina F and Lumina ONE.
 *
 * Units: currency amounts in millions of the reporting currency, rates in percent.
 * Free cash flow = EBIT less tax on positive EBIT, plus depreciation less capex
 * (both as % of sales), less the increase in working capital (% of the sales change).
 * Terminal value uses the Gordon growth formula on year-six free cash flow and is
 * undefined when the discount rate does not exceed terminal growth.
 */
export interface FinanceInputs {
  revenue: number
  growth: number
  margin: number
  tax: number
  depreciation: number
  capex: number
  workingCapital: number
  initialInvestment: number
  discountRate: number
  terminalGrowth: number
  revenueShock: number
}

export interface FinanceYear { year: number; sales: number; ebit: number; fcf: number; pv: number }

export interface FinanceResult {
  rows: FinanceYear[]
  /** Undiscounted terminal value at the end of year five, or null when undefined. */
  terminalValue: number | null
  /** Present value of the terminal value, or null when undefined. */
  terminalPresentValue: number | null
  /** NPV of years one to five less the initial investment. */
  explicitNpv: number
  /** NPV including terminal value, or null when the terminal value is undefined. */
  npv: number | null
  /** Five-year project IRR in percent without terminal value, or null when not unique or not computable. */
  irr: number | null
}

/** Field order used by the saved Lumina F version packet (finance.1 to finance.11). */
export const financeFieldOrder: (keyof FinanceInputs)[] = [
  'revenue', 'growth', 'margin', 'tax', 'depreciation', 'capex', 'workingCapital',
  'initialInvestment', 'discountRate', 'terminalGrowth', 'revenueShock',
]

/** Initial Lumina F values, in financeFieldOrder. Illustrative, not derived from any company. */
export const financeDefaults = [100, 8, 22, 25, 4, 6, 10, 50, 10, 2, 0]

export function financeInputsFromArray(values: number[]): FinanceInputs {
  return Object.fromEntries(financeFieldOrder.map((key, i) => [key, values[i]])) as unknown as FinanceInputs
}

export function runFinanceModel(input: FinanceInputs): FinanceResult {
  const { revenue, growth, margin, tax, depreciation, capex, workingCapital, initialInvestment, discountRate, terminalGrowth, revenueShock } = input
  const q = discountRate / 100
  let previous = revenue
  const rows = Array.from({ length: 5 }, (_, j) => {
    const sales = revenue * (1 + growth / 100) ** (j + 1) * (1 - revenueShock / 100)
    const ebit = sales * margin / 100
    const fcf = ebit - Math.max(0, ebit) * tax / 100 + sales * (depreciation - capex) / 100 - (sales - previous) * workingCapital / 100
    previous = sales
    return { year: j + 1, sales, ebit, fcf, pv: fcf / (1 + q) ** (j + 1) }
  })
  const last = rows[4]
  const terminalCash = last.sales * (1 + terminalGrowth / 100) * (margin * (1 - tax / 100) + depreciation - capex) / 100 - last.sales * terminalGrowth / 100 * workingCapital / 100
  const terminalValue = discountRate > terminalGrowth ? terminalCash / ((discountRate - terminalGrowth) / 100) : null
  const terminalPresentValue = terminalValue === null ? null : terminalValue / (1 + q) ** 5
  const explicitNpv = rows.reduce((a, r) => a + r.pv, 0) - initialInvestment
  return {
    rows,
    terminalValue,
    terminalPresentValue,
    explicitNpv,
    npv: terminalPresentValue === null ? null : explicitNpv + terminalPresentValue,
    irr: projectIrr([-initialInvestment, ...rows.map(r => r.fcf)]),
  }
}

/**
 * IRR by bisection for conventional flows only (one outflow followed by
 * non-negative inflows). Returns null for non-conventional flows, where several
 * IRRs may exist, and when no sign change is bracketed.
 */
export function projectIrr(flows: number[]): number | null {
  const [first, ...rest] = flows
  if (!(first < 0) || rest.some(v => v < 0) || !rest.some(v => v > 0)) return null
  const npv = (r: number) => flows.reduce((a, v, j) => a + v / (1 + r) ** j, 0)
  let lo = -0.999, hi = 10
  if (npv(lo) * npv(hi) > 0) return null
  for (let j = 0; j < 100; j++) {
    const mid = (lo + hi) / 2
    if (npv(mid) > 0) lo = mid; else hi = mid
  }
  return (lo + hi) * 50
}
