import { describe, expect, it } from 'vitest'
import {
  runStatements, sampleStatements, statementsSchema, summariseStatements, modelOpening, openingDifference, covenantTests, scenarioNames,
  type StatementsModel, type BusinessUnit, type Tranche,
} from './statements'
import { phase } from './periods'

const base = (patch: Partial<StatementsModel> = {}): StatementsModel => ({ ...sampleStatements(2027), ...patch })
const unit = (patch: Partial<BusinessUnit> = {}): BusinessUnit => ({ name: 'Home', currency: 'GBP', revenue: 100, growth: 6, grossMargin: 40, opexPct: 18, netAssets: 0, retained: 0, ...patch })
const tranche = (patch: Partial<Tranche> = {}): Tranche => ({ name: 'Term loan', opening: 20, rate: 6, profile: 'Amortising', annual: 4, maturity: 2031, ...patch })
const checks = (m: StatementsModel) => {
  for (const s of scenarioNames) {
    const r = runStatements(m, s)
    expect(r.balances, s).toBe(true)
    expect(r.reconciles, s).toBe(true)
  }
}

describe('business units and currency', () => {
  it('matches the single-driver model when one unit carries the same drivers', () => {
    const legacy = runStatements(base())
    const units = runStatements(base({ units: [unit()] }))
    units.years.forEach((y, j) => {
      expect(y.revenue).toBeCloseTo(legacy.years[j].revenue, 9)
      expect(y.ebitda).toBeCloseTo(legacy.years[j].ebitda, 9)
      expect(y.closingCash).toBeCloseTo(legacy.years[j].closingCash, 9)
    })
    expect(units.valuation.enterpriseValue).toBeCloseTo(legacy.valuation.enterpriseValue as number, 9)
  })

  it('translates each year at that year\'s rate and measures the currency effect', () => {
    const m = base({ units: [unit({ revenue: 60 }), unit({ name: 'US', currency: 'USD', revenue: 50, growth: 10, grossMargin: 50, opexPct: 20 })], fx: [{ currency: 'USD', rates: [0.8, 0.75, 0.75, 0.75, 0.75], opening: null, closing: [] }] })
    const r = runStatements(m)
    const [y1, y2] = r.years
    const us1 = y1.segments[1], us2 = y2.segments[1]
    expect(us1.localRevenue).toBeCloseTo(55, 9)
    expect(us1.revenue).toBeCloseTo(44, 9)
    expect(us1.contribution).toBeCloseTo(44 * 0.5 - 44 * 0.2, 9)
    expect(y1.revenue).toBeCloseTo(63.6 + 44, 9)
    expect(y1.currencyEffect).toBeCloseTo(0, 9)
    expect(us2.revenue).toBeCloseTo(60.5 * 0.75, 9)
    expect(y2.currencyEffect).toBeCloseTo(60.5 * (0.75 - 0.8), 9)
    expect(summariseStatements(m).revenueByCurrency.map(c => c.currency)).toEqual(['GBP', 'USD'])
    checks(m)
  })

  it('applies scenario adjustments to every unit', () => {
    const m = base({ units: [unit(), unit({ name: 'EU', currency: 'EUR', revenue: 40 })], fx: [{ currency: 'EUR', rates: [0.85], opening: null, closing: [] }] })
    const down = runStatements(m, 'Downside').years[0].segments
    expect(down[0].localRevenue).toBeCloseTo(100, 9) // 6% growth less 6 points
    expect(down[1].grossProfit).toBeCloseTo(40 * 0.85 * 0.36, 9)
  })

  it('leaves out units with no rate and says so, and states carried rates', () => {
    const m = base({ units: [unit(), unit({ name: 'Japan', currency: 'JPY', revenue: 900 })], fx: [{ currency: 'USD', rates: [0.8], opening: null, closing: [] }] })
    const r = runStatements(m)
    expect(r.years[0].segments[1].revenue).toBeNull()
    expect(r.years[0].revenue).toBeCloseTo(106, 9)
    expect(r.warnings.some(w => w.includes('JPY') && w.includes('Japan is left out'))).toBe(true)
    const carried = runStatements(base({ units: [unit({ currency: 'USD' })], fx: [{ currency: 'USD', rates: [0.8, 0.78], opening: null, closing: [] }] }))
    expect(carried.years[4].segments[0].rate).toBe(0.78)
    expect(carried.warnings.some(w => w.includes('USD 2029'))).toBe(true)
  })

  it('shocks foreign rates for sensitivity without touching the reporting currency', () => {
    const m = base({ units: [unit(), unit({ name: 'US', currency: 'USD', revenue: 50 })], fx: [{ currency: 'USD', rates: [0.8], opening: null, closing: [] }] })
    const plain = runStatements(m).years[0], up = runStatements(m, 'Base', { fxShock: 10 }).years[0]
    expect(up.segments[0].revenue).toBeCloseTo(plain.segments[0].revenue as number, 9)
    expect(up.segments[1].revenue).toBeCloseTo((plain.segments[1].revenue as number) * 1.1, 9)
  })

  it('rejects a rate for the reporting currency and duplicate currencies', () => {
    expect(statementsSchema.safeParse(base({ fx: [{ currency: 'GBP', rates: [1], opening: null, closing: [] }] })).success).toBe(false)
    expect(statementsSchema.safeParse(base({ fx: [{ currency: 'USD', rates: [1], opening: null, closing: [] }, { currency: 'USD', rates: [1], opening: null, closing: [] }] })).success).toBe(false)
    expect(statementsSchema.safeParse(base({ units: [unit({ currency: 'usd' })] })).success).toBe(false)
  })

  it('reads forecasts saved before units, rates and debt schedules existed', () => {
    const { units: _u, fx: _f, tranches: _t, revolver: _r, covenants: _c, ...old } = base()
    const parsed = statementsSchema.parse(old)
    expect(parsed.units).toEqual([])
    expect(parsed.revolver).toBeNull()
    expect(runStatements(old as StatementsModel).balances).toBe(true)
  })
})

describe('debt schedule', () => {
  it('takes opening debt from the schedule and repays amortising and bullet tranches', () => {
    const m = base({ tranches: [tranche(), tranche({ name: 'Bond', opening: 10, rate: 8, profile: 'Bullet', annual: 0, maturity: 2029 })] })
    expect(modelOpening(m).debt).toBe(30)
    expect(openingDifference(modelOpening(m))).toBeCloseTo(0, 9)
    const r = runStatements(m)
    const [loan, bond] = r.debt
    expect(loan.repayments).toEqual([4, 4, 4, 4, 4])
    expect(bond.repayments).toEqual([0, 0, 10, 0, 0])
    expect(r.years[0].interestExpense).toBeCloseTo(20 * 0.06 + 10 * 0.08, 9)
    expect(r.years[3].interestExpense).toBeCloseTo(8 * 0.06, 9)
    expect(r.years[2].debtRepayment).toBe(14)
    expect(loan.afterHorizon).toBe(0)
    checks(m)
  })

  it('repays the whole balance in the maturity year and carries longer debt past the horizon', () => {
    const r = runStatements(base({ tranches: [tranche({ maturity: 2028 }), tranche({ name: 'Long', opening: 10, annual: 1, maturity: 2040 })] }))
    expect(r.debt[0].repayments).toEqual([4, 16, 0, 0, 0])
    expect(r.debt[1].afterHorizon).toBe(5)
    expect(summariseStatements(base({ tranches: [tranche({ name: 'Long', opening: 30, annual: 1, maturity: 2040 })] })).maturities).toEqual([{ name: 'Long', maturity: 2040, afterHorizon: 25 }])
  })

  it('draws the revolver to hold minimum cash, repays it from surplus and keeps the statements balanced', () => {
    const m = base({ tranches: [tranche({ opening: 30, annual: 0, maturity: 2040 })], revolver: { limit: 40, opening: 0, rate: 7, minCash: 5 }, drivers: { ...sampleStatements(2027).drivers, fixedOpex: 25, payout: 0 } })
    const r = runStatements(m)
    const [y1, y2, y3] = r.years
    expect(y1.revolverDraw).toBe(0)
    expect(y2.revolverDraw).toBeGreaterThan(0)
    expect(y2.closingCash).toBeCloseTo(5, 9)
    expect(y3.interestExpense).toBeCloseTo(30 * 0.06 + y2.revolver * 0.07, 9)
    expect(r.revolverPeak).toBeGreaterThan(0)
    expect(r.shortfallYears).toEqual([])
    checks(m)
    const surplus = runStatements(base({ revolver: { limit: 10, opening: 8, rate: 7, minCash: 0 } }))
    expect(surplus.years[0].revolverDraw).toBeCloseTo(-8, 9)
    expect(surplus.years[0].revolver).toBeCloseTo(0, 9)
  })

  it('reports a shortfall once the revolver limit is used', () => {
    const r = runStatements(base({ revolver: { limit: 2, opening: 0, rate: 7, minCash: 0 }, drivers: { ...sampleStatements(2027).drivers, fixedOpex: 40 } }))
    expect(modelOpening(base({ revolver: { limit: 2, opening: 1, rate: 7, minCash: 0 } })).debt).toBe(31)
    expect(r.years.every(y => y.revolver <= 2 + 1e-9)).toBe(true)
    expect(r.shortfallYears.length).toBeGreaterThan(0)
    expect(r.warnings.some(w => w.includes('fully drawn'))).toBe(true)
    expect(r.balances).toBe(true)
  })
})

describe('covenants', () => {
  it('tests leverage and interest cover with EBITDA headroom', () => {
    const [lev, cover] = covenantTests({ maxLeverage: 3, minInterestCover: 4 }, 20, 30, 2)
    expect(lev).toMatchObject({ actual: 1.5, status: 'Pass' })
    expect(lev.headroom).toBeCloseTo(50, 9) // EBITDA can fall to 10 before 30 / 10 = 3
    expect(cover).toMatchObject({ actual: 10, status: 'Pass' })
    expect(cover.headroom).toBeCloseTo(60, 9) // EBITDA can fall to 8 before 8 / 2 = 4
    expect(covenantTests({ maxLeverage: 1, minInterestCover: 12 }, 20, 30, 2).map(c => c.status)).toEqual(['Breach', 'Breach'])
  })

  it('treats negative EBITDA with net debt as a breach and no interest as not tested', () => {
    expect(covenantTests({ maxLeverage: 3, minInterestCover: null }, -5, 10, 0)[0]).toMatchObject({ status: 'Breach', actual: null })
    expect(covenantTests({ maxLeverage: 3, minInterestCover: null }, -5, -10, 0)[0].status).toBe('Pass')
    expect(covenantTests({ maxLeverage: null, minInterestCover: 3 }, 10, 0, 0)[0].status).toBe('Not tested')
  })

  it('lists breach years in the result and the summary', () => {
    const m = base({ covenants: { maxLeverage: 0.2, minInterestCover: null } })
    const r = runStatements(m)
    expect(r.breaches[0].test).toBe('Net debt to EBITDA')
    expect(r.breaches[0].years).toEqual([2027])
    expect(r.breaches[0].years).toEqual(r.years.filter(y => (y.debt - y.closingCash) / y.ebitda > 0.2).map(y => y.year))
    expect(summariseStatements(m).breaches).toEqual(r.breaches)
  })
})

describe('translation of foreign net assets', () => {
  const fx = (patch: Partial<StatementsModel['fx'][number]> = {}) => ({ currency: 'USD', rates: [0.8, 0.75], opening: 0.82, closing: [0.78, 0.72], ...patch })
  const us = (patch: Partial<BusinessUnit> = {}) => unit({ name: 'US', currency: 'USD', revenue: 50, netAssets: 40, retained: 5, ...patch })

  it('retranslates opening net assets and profit kept at closing rates into a reserve', () => {
    const m = base({ units: [unit(), us()], fx: [fx()] })
    const r = runStatements(m)
    const [y1, y2] = r.years
    // 40 × (0.78 − 0.82) + 5 × (0.78 − 0.80) = −1.6 − 0.1
    expect(y1.translationDifference).toBeCloseTo(-1.7, 9)
    // 45 × (0.72 − 0.78) + 5 × (0.72 − 0.75), closing rate carried after the second year
    expect(y2.translationDifference).toBeCloseTo(-2.7 - 0.15, 9)
    expect(y2.translationReserve).toBeCloseTo(-4.55, 9)
    expect(y2.segments[1].netAssetsLocal).toBe(50)
    expect(y2.segments[1].netAssets).toBeCloseTo(36, 9)
    expect(r.years[2].translationDifference).toBeCloseTo(55 * 0 + 5 * (0.72 - 0.75), 9)
    checks(m)
  })

  it('leaves profit, cash and value unchanged', () => {
    const plain = runStatements(base({ units: [unit(), us({ netAssets: 0, retained: 0 })], fx: [fx()] }))
    const r = runStatements(base({ units: [unit(), us()], fx: [fx()] }))
    r.years.forEach((y, j) => {
      expect(y.netIncome).toBeCloseTo(plain.years[j].netIncome, 9)
      expect(y.closingCash).toBeCloseTo(plain.years[j].closingCash, 9)
      expect(y.retainedEarnings).toBeCloseTo(plain.years[j].retainedEarnings, 9)
      expect(y.totalAssets - y.translationAdjustment).toBeCloseTo(plain.years[j].totalAssets, 9)
    })
    expect(r.valuation.enterpriseValue).toBeCloseTo(plain.valuation.enterpriseValue as number, 9)
    expect(plain.years.every(y => y.translationReserve === 0)).toBe(true)
  })

  it('uses average rates when no closing rates are entered and says so', () => {
    const r = runStatements(base({ units: [unit(), us({ retained: 0 })], fx: [fx({ opening: null, closing: [] })] }))
    // opening at the first average rate, then each year's average
    expect(r.years[0].translationDifference).toBeCloseTo(0, 9)
    expect(r.years[1].translationDifference).toBeCloseTo(40 * (0.75 - 0.8), 9)
    expect(r.warnings.join(' ')).toMatch(/No opening or closing rate entered for USD/)
    expect(runStatements(base({ units: [unit(), us({ netAssets: 0, retained: 0 })], fx: [fx({ opening: null, closing: [] })] })).warnings.join(' ')).not.toMatch(/closing rate/)
  })

  it('carries no translation for units in the reporting currency and moves with the rate shock', () => {
    const m = base({ units: [unit({ netAssets: 30, retained: 2 }), us()], fx: [fx()] })
    const r = runStatements(m)
    expect(r.years[0].segments[0].translation).toBe(0)
    expect(r.years[0].foreignNetAssets).toBeCloseTo(45 * 0.78, 9)
    const up = runStatements(m, 'Base', { fxShock: 10 })
    expect(up.years[0].translationDifference).toBeCloseTo(r.years[0].translationDifference * 1.1, 9)
    const s = summariseStatements(m)
    const expectedMatch: unknown = expect.closeTo(65 * 0.72, 9)
    expect(s.translation?.netInvestment).toEqual([{ currency: 'USD', local: 65, translated: expectedMatch }])
    expect(s.translation?.reserve).toBeCloseTo(r.years[4].translationReserve, 9)
    expect(summariseStatements(base()).translation).toBeUndefined()
  })

  it('phases the reserve to the year end and keeps every month in balance', () => {
    const m = base({ units: [unit(), us()], fx: [fx()], periods: { ...sampleStatements(2027).periods, view: 'Monthly' } })
    const ph = phase(m, runStatements(m), m.periods)
    expect(ph.compatible).toBe(true)
    for (const row of ph.rows) expect(Math.abs(row.balanceCheck)).toBeLessThan(1e-9)
    expect(ph.rows[10].translationReserve).toBe(0)
    expect(ph.rows[11].translationReserve).toBeCloseTo(-1.7, 9)
  })

  it('reads drafts saved before net assets and closing rates', () => {
    const old = { ...base(), units: [{ name: 'US', currency: 'USD', revenue: 50, growth: 0, grossMargin: 40, opexPct: 18 }], fx: [{ currency: 'USD', rates: [0.8] }] }
    const parsed = statementsSchema.parse(old)
    expect(parsed.units[0]).toMatchObject({ netAssets: 0, retained: 0 })
    expect(parsed.fx[0]).toMatchObject({ opening: null, closing: [] })
    expect(runStatements(old as unknown as StatementsModel).years[0].translationReserve).toBe(0)
  })
})
