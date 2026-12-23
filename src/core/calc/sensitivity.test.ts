import { describe, expect, it } from 'vitest'
import { tornado, valueGrid, seeded, triangular, percentile, simulate, breakEven, economicProfit, summariseAnalysis } from './sensitivity'
import { runStatements, sampleStatements, statementsSchema, defaultAnalysis, type StatementsModel, type Analysis } from './statements'

const model = (patch: Partial<StatementsModel> = {}, analysis: Partial<Analysis> = {}): StatementsModel => ({ ...sampleStatements(2027), ...patch, analysis: { ...defaultAnalysis(), ...analysis } })

describe('tornado', () => {
  it('moves each driver both ways and ranks by swing', () => {
    const t = tornado(model())
    const ev = runStatements(model()).valuation.enterpriseValue as number
    expect(t.base).toBeCloseTo(ev, 9)
    const growth = t.rows.find(r => r.key === 'growth')!
    expect(growth.step).toBe(2)
    expect(growth.low as number).toBeLessThan(ev)
    expect(growth.high as number).toBeGreaterThan(ev)
    const wacc = t.rows.find(r => r.key === 'wacc')!
    expect(wacc.low as number).toBeGreaterThan(wacc.high as number)
    expect(t.rows.find(r => r.key === 'fixedOpex')!.step).toBeCloseTo(0.4, 9) // 10% of 4
    for (let i = 1; i < t.rows.length; i++) expect(t.rows[i - 1].swing).toBeGreaterThanOrEqual(t.rows[i].swing)
  })

  it('leaves out drivers with no effect on the metric chosen', () => {
    const t = tornado(model({}, { metric: 'Final-year cash' }))
    expect(t.rows.some(r => r.key === 'wacc')).toBe(false)
    expect(t.skipped).toContain('Cost of capital (no effect on final-year cash)')
    expect(t.base).toBeCloseTo(runStatements(model()).years[4].closingCash, 9)
  })

  it('moves every business unit and skips revenue set by units', () => {
    const m = model({ units: [{ name: 'UK', currency: 'GBP', revenue: 100, growth: 6, grossMargin: 40, opexPct: 18, netAssets: 0, retained: 0 }] })
    const t = tornado(m)
    expect(t.skipped).toContain('Last actual revenue (set by business units)')
    const legacy = tornado(model())
    expect(t.rows.find(r => r.key === 'grossMargin')!.high).toBeCloseTo(legacy.rows.find(r => r.key === 'grossMargin')!.high as number, 9)
  })
})

describe('value grid', () => {
  it('centres on the scenario value and is undefined where growth reaches the cost of capital', () => {
    const g = valueGrid(model())
    expect(g.base).toBeCloseTo(runStatements(model()).valuation.enterpriseValue as number, 9)
    expect(g.waccs).toEqual([7, 8, 9, 10, 11])
    expect(g.cells[0][2] as number).toBeGreaterThan(g.cells[4][2] as number)
    const tight = valueGrid(model({ drivers: { ...sampleStatements(2027).drivers, wacc: 3, terminalGrowth: 2 } }))
    expect(tight.cells[0][4]).toBeNull() // 1% against 3%
  })
})

describe('simulation', () => {
  it('draws repeatable numbers and triangular values within the range', () => {
    const a = seeded(7), b = seeded(7)
    const xs = Array.from({ length: 5 }, () => a())
    expect(xs).toEqual(Array.from({ length: 5 }, () => b()))
    const r = seeded(3)
    const draws = Array.from({ length: 20000 }, () => triangular(r(), -3, 6))
    expect(Math.min(...draws)).toBeGreaterThanOrEqual(-3)
    expect(Math.max(...draws)).toBeLessThanOrEqual(6)
    expect(draws.reduce((s, v) => s + v, 0) / draws.length).toBeCloseTo(1, 1) // mean (low + 0 + high) / 3
    expect(percentile([1, 2, 3, 4, 5], 0.1)).toBeCloseTo(1.4, 9)
  })

  it('needs at least one range and repeats for the same seed', () => {
    expect(simulate(model())).toBeNull()
    expect(simulate(model({}, { ranges: { growth: { low: 0, high: 0 }, grossMargin: null, opexPct: null, capexPct: null } }))).toBeNull()
    const ranges = { growth: { low: -4, high: 2 }, grossMargin: { low: -3, high: 3 }, opexPct: null, capexPct: null }
    const s = simulate(model({}, { ranges, runs: 300 }))!
    expect(s.runs).toBe(300)
    expect(s.ranged).toEqual(['growth', 'grossMargin'])
    expect(simulate(model({}, { ranges, runs: 300 }))!.value).toEqual(s.value)
    const v = s.value!
    expect(v.p10).toBeLessThan(v.p50)
    expect(v.p50).toBeLessThan(v.p90)
    expect(s.years[4].cash.p10).toBeLessThanOrEqual(s.years[4].cash.p90)
    expect(simulate(model({}, { ranges, runs: 300, seed: 2 }))!.value).not.toEqual(s.value)
  })
})

describe('break-even and economic profit', () => {
  it('computes break-even revenue from contribution and fixed costs', () => {
    const [y1] = breakEven(runStatements(model()))
    expect(y1.contributionPct).toBeCloseTo(22, 9) // 40% gross margin less 18% variable costs
    expect(y1.ebitdaBreakEven).toBeCloseTo(4 / 0.22, 9)
    expect(y1.ebitBreakEven).toBeCloseTo(10 / 0.22, 9) // fixed 4 plus depreciation 6
    expect(y1.marginOfSafety).toBeCloseTo((106 - 10 / 0.22) / 106 * 100, 9)
    const none = breakEven(runStatements(model({ drivers: { ...sampleStatements(2027).drivers, opexPct: 45 } })))[0]
    expect(none.ebitBreakEven).toBeNull()
  })

  it('charges the cost of capital on opening invested capital', () => {
    const { years, presentValue } = economicProfit(runStatements(model()))
    const y1 = years[0]
    expect(y1.investedCapital).toBeCloseTo(16.4 + 9.9 - 7.4 + 60, 9)
    expect(y1.nopat).toBeCloseTo((42.4 - 19.08 - 4 - 6) * 0.75, 9)
    expect(y1.capitalCharge).toBeCloseTo(78.9 * 0.09, 9)
    expect(y1.economicProfit).toBeCloseTo(y1.nopat - 78.9 * 0.09, 9)
    expect(presentValue).toBeCloseTo(years.reduce((a, y, j) => a + y.economicProfit / 1.09 ** (j + 1), 0), 9)
  })

  it('summarises for ONE and reads forecasts saved without analysis settings', () => {
    const s = summariseAnalysis(model({}, { ranges: { growth: { low: -2, high: 2 }, grossMargin: null, opexPct: null, capexPct: null }, runs: 200 }))
    expect(s.top).toHaveLength(3)
    expect(s.simulation?.ranged).toEqual(['Revenue growth'])
    const { analysis: _a, ...old } = model()
    expect(statementsSchema.parse(old).analysis.metric).toBe('Enterprise value')
    expect(statementsSchema.safeParse(model({}, { ranges: { growth: { low: 1, high: 2 }, grossMargin: null, opexPct: null, capexPct: null } })).success).toBe(false)
  })
})
