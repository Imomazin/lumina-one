import { describe, expect, it } from 'vitest'
import { phase, calendarMonth, monthLabel, seasonalityFromLedger, summarisePeriods, defaultPeriods, type Periods } from './periods'
import { runStatements, sampleStatements, statementsSchema, scenarioNames, type StatementsModel } from './statements'
import { emptyLedger, type Ledger } from './ledger'

const model = (patch: Partial<StatementsModel> = {}): StatementsModel => ({ ...sampleStatements(2027), ...patch })
const periods = (patch: Partial<Periods> = {}): Periods => ({ ...defaultPeriods(), view: 'Monthly', ...patch })
const seasonal = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 3, 6] // heavy at the year end

describe('phasing the annual forecast', () => {
  it('adds back to the annual figures and balances in every month', () => {
    const m = model()
    const r = runStatements(m)
    const ph = phase(m, r, periods({ seasonality: seasonal }))
    expect(ph.rows).toHaveLength(60)
    expect(ph.compatible).toBe(true)
    for (const row of ph.rows) expect(Math.abs(row.balanceCheck)).toBeLessThan(1e-9)
    const y1 = ph.rows.filter(x => x.year === 2027)
    expect(y1.reduce((a, x) => a + x.revenue, 0)).toBeCloseTo(r.years[0].revenue, 9)
    expect(y1[11].cash).toBeCloseTo(r.years[0].closingCash, 9)
    expect(y1[11].receivables).toBeCloseTo(r.years[0].receivables, 9)
  })

  it('follows the seasonality for revenue and spreads fixed items evenly', () => {
    const m = model()
    const y = runStatements(m).years[0]
    const rows = phase(m, runStatements(m), periods({ seasonality: seasonal })).rows
    expect(rows[11].revenue).toBeCloseTo(y.revenue * 6 / 19, 9)
    expect(rows[0].revenue).toBeCloseTo(y.revenue / 19, 9)
    expect(rows[0].depreciation).toBeCloseTo(y.depreciation / 12, 9)
    expect(rows[0].opex).toBeCloseTo((y.opex - m.drivers.fixedOpex) / 19 + m.drivers.fixedOpex / 12, 9)
    // receivables move with cumulative revenue: 10 of 19 parts by the end of month 10
    const opening = y.receivables - y.changeReceivables
    expect(rows[9].receivables).toBeCloseTo(opening + y.changeReceivables * 10 / 19, 9)
  })

  it('pays dividends in the chosen month and repays debt at the year end', () => {
    const m = model()
    const y = runStatements(m).years[0]
    const rows = phase(m, runStatements(m), periods({ dividendMonth: 6 })).rows
    expect(rows[5].dividends).toBeCloseTo(y.dividends, 9)
    expect(rows.slice(0, 12).filter(x => x.dividends !== 0)).toHaveLength(1)
    expect(rows[10].debt).toBe(30)
    expect(rows[11].debtRepayment).toBe(5)
    expect(rows[11].debt).toBeCloseTo(25, 9)
  })

  it('aggregates months into quarters and years', () => {
    const m = model()
    const r = runStatements(m)
    const p = periods({ seasonality: seasonal })
    const months = phase(m, r, p).rows, qs = phase(m, r, p, 'Quarterly').rows, ys = phase(m, r, p, 'Annual').rows
    expect(qs).toHaveLength(20)
    expect(qs[3].label).toBe('Q4 2027')
    expect(qs[3].revenue).toBeCloseTo(months.slice(9, 12).reduce((a, x) => a + x.revenue, 0), 9)
    expect(qs[3].cash).toBe(months[11].cash)
    expect(ys[0].netIncome).toBeCloseTo(r.years[0].netIncome, 9)
  })

  it('finds a cash low point the year end hides', () => {
    const m = model({ opening: { ...sampleStatements(2027).opening, cash: 2, retainedEarnings: 10.9 } })
    const r = runStatements(m)
    expect(r.years[0].closingCash).toBeGreaterThan(0)
    const ph = phase(m, r, periods({ seasonality: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1], dividendMonth: 1 }))
    const low = ph.lows[0]
    expect(low.cash).toBeLessThan(0)
    expect(low.yearEnd).toBeCloseTo(r.years[0].closingCash, 9)
    expect(ph.warnings[0]).toContain('within the year')
    expect(phase(m, r, periods({ view: 'Annual' })).warnings).toEqual([])
  })

  it('stays compatible with business units, tranches, a revolver and every scenario', () => {
    const m = model({
      units: [{ name: 'UK', currency: 'GBP', revenue: 70, growth: 5, grossMargin: 40, opexPct: 18, netAssets: 0, retained: 0 }, { name: 'US', currency: 'USD', revenue: 40, growth: 8, grossMargin: 45, opexPct: 20, netAssets: 0, retained: 0 }],
      fx: [{ currency: 'USD', rates: [0.8], opening: null, closing: [] }],
      tranches: [{ name: 'Loan', opening: 30, rate: 6, profile: 'Amortising', annual: 5, maturity: 2029 }],
      revolver: { limit: 20, opening: 0, rate: 7, minCash: 5 },
      drivers: { ...sampleStatements(2027).drivers, fixedOpex: 20 },
    })
    for (const s of scenarioNames) {
      const ph = phase(m, runStatements(m, s), periods({ seasonality: seasonal }))
      expect(ph.compatible, s).toBe(true)
      expect(ph.rows.every(x => Math.abs(x.balanceCheck) < 1e-9), s).toBe(true)
    }
  })

  it('names months of a financial year that starts in April', () => {
    expect(calendarMonth(2027, 1, 4)).toEqual({ month: 4, year: 2026 })
    expect(calendarMonth(2027, 12, 4)).toEqual({ month: 3, year: 2027 })
    expect(monthLabel(2027, 9, 4)).toBe('Dec 2026')
    const m = model()
    expect(phase(m, runStatements(m), periods({ yearStart: 4 }), 'Quarterly').rows[0].label).toBe('Q1 FY2027')
  })
})

describe('settings and summary', () => {
  it('reads forecasts saved before periods existed and rejects an all-zero profile', () => {
    const { periods: _p, ...old } = model()
    expect(statementsSchema.parse(old).periods.view).toBe('Annual')
    expect(statementsSchema.safeParse(model({ periods: periods({ seasonality: Array(12).fill(0) }) })).success).toBe(false)
  })

  it('summarises only phased forecasts', () => {
    expect(summarisePeriods(model())).toBeNull()
    const s = summarisePeriods(model({ periods: periods({ view: 'Quarterly' }) }))
    expect(s?.view).toBe('Quarterly')
    expect(s?.compatible).toBe(true)
    expect(s?.low?.label).toMatch(/^Q\d 20\d\d$/)
  })
})

describe('seasonality from imported actuals', () => {
  const ledger = (periodsList: string[], revenue: (p: string, i: number) => number, patch: Partial<Ledger> = {}): Ledger => ({
    ...emptyLedger(), ...patch,
    accounts: [{ code: '4000', name: 'Sales', line: 'Revenue' }, { code: '1000', name: 'Cash', line: 'Cash' }],
    balances: periodsList.map((period, i) => ({ period, unit: 'Group', currency: 'GBP', amounts: { '4000': -revenue(period, i), '1000': revenue(period, i) } })),
  })
  const months = (y: number) => Array.from({ length: 12 }, (_, i) => `${y}-${String(i + 1).padStart(2, '0')}`)

  it('takes monthly revenue from the latest complete year', () => {
    const l = ledger([...months(2024), ...months(2025)], (p, i) => p.startsWith('2025') ? (i % 12) + 1 : 1)
    const s = seasonalityFromLedger(l)
    expect('weights' in s && s.weights).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
    expect('source' in s && s.source).toBe('Monthly revenue in 2025 actuals')
  })

  it('skips an incomplete latest year and splits quarters evenly', () => {
    const partial = ledger([...months(2024), '2025-01', '2025-02'], () => 5)
    expect('source' in seasonalityFromLedger(partial) && (seasonalityFromLedger(partial) as { source: string }).source).toBe('Monthly revenue in 2024 actuals')
    const q = seasonalityFromLedger(ledger(['2025-Q1', '2025-Q2', '2025-Q3', '2025-Q4'], (_, i) => (i + 1) * 3))
    expect('weights' in q && q.weights).toEqual([1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4])
  })

  it('says why when no year qualifies', () => {
    expect(seasonalityFromLedger(emptyLedger())).toEqual({ reason: 'No imported periods.' })
    expect('reason' in seasonalityFromLedger(ledger(['2024', '2025'], () => 10))).toBe(true)
    expect('reason' in seasonalityFromLedger(ledger(['2025-01', '2025-02'], () => 10))).toBe(true)
  })
})

describe('revolving facility within the year', () => {
  // Revenue heavy at the year end and dividends early, so cash dips within each year
  const m = (patch: Partial<Periods> = {}, limit = 40) => model({
    revolver: { limit, opening: 0, rate: 6, minCash: 25 },
    periods: periods({ seasonality: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 3, 6], dividendMonth: 2, ...patch }),
  })

  it('draws to hold minimum cash and keeps the year-end figures', () => {
    const x = m()
    const r = runStatements(x)
    const ph = phase(x, r, x.periods)
    expect(ph.compatible).toBe(true)
    for (const row of ph.rows) {
      expect(Math.abs(row.balanceCheck)).toBeLessThan(1e-9)
      expect(row.cash).toBeGreaterThanOrEqual(25 - 1e-9)
    }
    const y1 = ph.rows.slice(0, 12)
    expect(Math.max(...y1.map(row => row.debt))).toBeGreaterThan(30)
    expect(y1[11].debt).toBeCloseTo(r.years[0].debt, 9)
    expect(y1.reduce((a, row) => a + row.revolverDraw, 0)).toBeCloseTo(r.years[0].revolverDraw, 9)
    // interest at 6% a year on drawings above the opening balance, month by month
    const est = y1.slice(0, 11).reduce((a, row) => a + (row.debt - 30) * 0.06 / 12, 0)
    expect(ph.revolver[0].interest).toBeCloseTo(est, 9)
    expect(ph.revolver[0].peak).toBeCloseTo(Math.max(...y1.slice(0, 11).map(row => row.debt - 30)), 9)
    expect(ph.warnings.join(' ')).toMatch(/not in profit or cash/)
  })

  it('stays at the year end when switched off', () => {
    const x = m({ revolverWithinYear: false })
    const ph = phase(x, runStatements(x), x.periods)
    expect(ph.rows.slice(0, 11).every(row => row.debt === 30)).toBe(true)
    expect(Math.min(...ph.rows.slice(0, 12).map(row => row.cash))).toBeLessThan(25)
    expect(ph.revolver).toEqual([])
  })

  it('stops at the facility limit and says the cash dip remains', () => {
    const x = m({ dividendMonth: 1, seasonality: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1] }, 2)
    const ph = phase(x, runStatements(x), x.periods)
    expect(Math.max(...ph.rows.slice(0, 11).map(row => row.debt))).toBeCloseTo(32, 9)
    expect(ph.compatible).toBe(true)
    expect(ph.lows.find(l => l.year === 2030)?.cash).toBeLessThan(0)
    expect(ph.warnings.join(' ')).toMatch(/end of Nov 2030.*The revolving facility is drawn to its limit at these points/)
  })

  it('reports the peak for ONE and reads drafts saved before the setting', () => {
    const s = summarisePeriods(m())
    expect(s?.revolver?.peak).toBeGreaterThan(0)
    expect(s?.revolver?.label).toMatch(/^[A-Z][a-z]{2} 20\d\d$/)
    const old = { ...model(), periods: { view: 'Monthly', yearStart: 1, seasonality: Array<number>(12).fill(1), dividendMonth: 12, source: null } }
    expect(statementsSchema.parse(old).periods.revolverWithinYear).toBe(false)
    expect(defaultPeriods().revolverWithinYear).toBe(true)
  })
})
