import { describe, expect, it } from 'vitest'
import { budgetFromForecast, budgetSchema, readBudget, compare, bridge, derive, favourable, summariseVariance, budgetTemplate, type Budget, type BudgetRow } from './budget'
import { runStatements, sampleStatements, defaultPeriods, type StatementsModel } from './statements'
import { emptyLedger, type Ledger } from './ledger'

const model = (patch: Partial<StatementsModel> = {}): StatementsModel => ({ ...sampleStatements(2027), ...patch })
const months = (y: number) => Array.from({ length: 12 }, (_, i) => `${y}-${String(i + 1).padStart(2, '0')}`)

/** Actuals in thousands: revenue, cost of sales, operating costs and tax by period. */
const ledger = (periods: string[], f: (p: string, i: number) => { rev: number; cos: number; opex: number; tax?: number }, patch: Partial<Ledger> = {}): Ledger => ({
  ...emptyLedger(), ...patch,
  accounts: [
    { code: '4000', name: 'Sales', line: 'Revenue' }, { code: '5000', name: 'Cost of sales', line: 'Cost of sales' },
    { code: '6000', name: 'Overheads', line: 'Operating costs' }, { code: '8000', name: 'Tax', line: 'Tax' }, { code: '1000', name: 'Cash', line: 'Cash' },
  ],
  balances: periods.map((period, i) => {
    const v = f(period, i), tax = v.tax ?? 0
    return { period, unit: 'Group', currency: 'GBP', amounts: { '4000': -v.rev, '5000': v.cos, '6000': v.opex, '8000': tax, '1000': v.rev - v.cos - v.opex - tax } }
  }),
})

const row = (period: string, p: Partial<BudgetRow> = {}): BudgetRow => ({ period, revenue: 0, otherIncome: 0, costOfSales: 0, opex: 0, depreciation: 0, netInterest: 0, tax: 0, ...p })
const budget = (rows: BudgetRow[], patch: Partial<Budget> = {}): Budget => ({ name: 'Plan', currency: 'GBP', yearStart: 1, source: 'Test', adoptedAt: '2026-12-21', rows, ...patch })

describe('adopting the forecast as the budget', () => {
  it('keeps annual figures for an annual forecast', () => {
    const m = model()
    const b = budgetFromForecast(m, '2026-12-21')
    const r = runStatements(m)
    expect(budgetSchema.safeParse(b).success).toBe(true)
    expect(b.rows.map(x => x.period)).toEqual(['2027', '2028', '2029', '2030', '2031'])
    const d = derive(b.rows[0])
    expect(d.ebitda).toBeCloseTo(r.years[0].ebitda, 9)
    expect(d.netIncome).toBeCloseTo(r.years[0].netIncome, 9)
  })

  it('labels monthly rows by calendar month for a financial year starting in April', () => {
    const m = model({ periods: { ...defaultPeriods(), view: 'Monthly', yearStart: 4 } })
    const b = budgetFromForecast(m, '2026-12-21')
    expect(b.rows).toHaveLength(60)
    expect(b.rows[0].period).toBe('2026-04')
    expect(b.rows[11].period).toBe('2027-03')
    expect(b.yearStart).toBe(4)
    const y1 = b.rows.slice(0, 12).reduce((a, x) => a + derive(x).netIncome, 0)
    expect(y1).toBeCloseTo(runStatements(m).years[0].netIncome, 9)
  })

  it('labels quarterly rows by financial quarter', () => {
    const b = budgetFromForecast(model({ periods: { ...defaultPeriods(), view: 'Quarterly' } }), 'x')
    expect(b.rows.slice(0, 4).map(x => x.period)).toEqual(['2027-Q1', '2027-Q2', '2027-Q3', '2027-Q4'])
  })
})

describe('reading a budget file', () => {
  it('reads the template and converts thousands to millions', () => {
    const r = readBudget(budgetTemplate.map(x => x.map(String)), 'thousands')
    expect(r.errors).toEqual([])
    expect(r.rows).toHaveLength(2)
    expect(r.rows[0]).toMatchObject({ period: '2026-01', revenue: 1.2, costOfSales: 0.72, opex: 0.3 })
    expect(r.notes.join(' ')).toMatch(/thousands/)
  })

  it('takes absent columns and blanks as zero and says so', () => {
    const r = readBudget([['Period', 'Revenue', 'Operating costs'], ['2026', '10', ''], ['2027', '(2)', '3']], 'millions')
    expect(r.errors).toEqual([])
    expect(r.rows[1]).toMatchObject({ revenue: -2, opex: 3, tax: 0 })
    expect(r.notes.join(' ')).toMatch(/taken as zero: other_income, cost_of_sales, depreciation, net_interest, tax/)
    expect(r.notes.join(' ')).toMatch(/1 blank cell was read as zero/)
  })

  it('rejects the whole file on any bad row, with row numbers', () => {
    const r = readBudget([['period', 'revenue'], ['2026-01', '5'], ['2026-13', '5'], ['2026-01', '4'], ['2026-02', 'abc']], 'millions')
    expect(r.rows).toEqual([])
    expect(r.errors).toEqual([
      'Row 3: period "2026-13" is not 2026, 2026-Q1 or 2026-03.',
      'Row 4: period 2026-01 appears more than once.',
      'Row 5: revenue "abc" is not a number.',
    ])
  })

  it('refuses mixed frequencies, unknown columns and dates stored as dates', () => {
    expect(readBudget([['period', 'revenue'], ['2026', '1'], ['2027-Q1', '1']], 'millions').errors.join(' ')).toMatch(/mixes/)
    expect(readBudget([['period', 'revenue', 'ebitda'], ['2026', '1', '2']], 'millions').errors.join(' ')).toMatch(/not recognised: ebitda/)
    expect(readBudget([[{ value: 'period', date: false }, { value: 'revenue', date: false }], [{ value: 46000, date: true }, { value: 1, date: false }]], 'millions').errors[0]).toMatch(/stored as a date/)
  })
})

describe('comparing budget with actuals', () => {
  // Actuals in thousands: revenue 1,000 a month, cost of sales 600, overheads 250.
  const actuals = ledger(months(2026), () => ({ rev: 1000, cos: 600, opex: 250 }))

  it('compares month by month and marks the direction of each variance', () => {
    const b = budget(months(2026).slice(0, 3).map(p => row(p, { revenue: 1.1, costOfSales: 0.66, opex: 0.2 })))
    const c = compare(b, actuals)
    if ('reason' in c) throw new Error(c.reason)
    expect(c.frequency).toBe('Monthly')
    expect(c.periods).toHaveLength(3)
    expect(c.periods[0].label).toBe('Jan 2026')
    expect(c.periods[0].actual.revenue).toBeCloseTo(1, 9)
    expect(c.periods[0].actual.ebitda).toBeCloseTo(0.15, 9)
    expect(c.periods[0].budget.ebitda).toBeCloseTo(0.24, 9)
    expect(favourable('revenue', 1 - 1.1)).toBe(false)
    expect(favourable('opex', 0.25 - 0.2)).toBe(false)
    expect(favourable('costOfSales', 0.6 - 0.66)).toBe(true)
    expect(c.outside).toBe(9)
    expect(c.years[0]).toMatchObject({ label: '2026', through: 'Mar 2026', count: 3 })
    expect(c.years[0].actual.revenue).toBeCloseTo(3, 9)
  })

  it('compares at the coarser frequency using whole quarters only', () => {
    const b = budget(['2026-Q1', '2026-Q2', '2026-Q3'].map(p => row(p, { revenue: 3, costOfSales: 1.8, opex: 0.75 })))
    const partial = ledger(months(2026).slice(0, 5), () => ({ rev: 1000, cos: 600, opex: 250 }))
    const c = compare(b, partial)
    if ('reason' in c) throw new Error(c.reason)
    expect(c.frequency).toBe('Quarterly')
    expect(c.periods.map(p => p.label)).toEqual(['Q1 2026'])
    expect(c.periods[0].actual.ebitda).toBeCloseTo(c.periods[0].budget.ebitda, 9)
    expect(c.awaiting).toBe(2)
    expect(c.notes[0]).toMatch(/monthly and the budget is quarterly/)
  })

  it('refuses a different currency or financial year start rather than converting', () => {
    const b = budget([row('2026-01', { revenue: 1 })])
    const expectedMatch: unknown = expect.stringMatching(/budget is in GBP and the actuals are in USD/)
    expect(compare(b, { ...actuals, currency: 'USD' })).toEqual({ reason: expectedMatch })
    expect('reason' in compare({ ...b, yearStart: 4 }, actuals)).toBe(true)
    expect('reason' in compare(b, null)).toBe(true)
  })
})

describe('variance bridge', () => {
  it('steps from budget to actual EBITDA and net income exactly', () => {
    const b = derive({ revenue: 100, otherIncome: 2, costOfSales: 60, opex: 20, depreciation: 5, netInterest: 3, tax: 4 })
    const a = derive({ revenue: 110, otherIncome: 1, costOfSales: 70, opex: 18, depreciation: 6, netInterest: 2, tax: 3 })
    const e = bridge(b, a)
    expect(e.find(x => x.name === 'Revenue at budget margin')?.value).toBeCloseTo(10 * 0.4, 9)
    expect(e.find(x => x.name === 'Gross margin rate')?.value).toBeCloseTo(110 * (40 / 110 - 0.4), 9)
    expect(e.filter(x => !x.total).reduce((t, x) => t + x.value, e[0].value)).toBeCloseTo(a.ebitda, 9)
    expect(e[e.length - 1]).toMatchObject({ name: 'Actual EBITDA', value: a.ebitda })
    const n = bridge(b, a, 'Net income')
    expect(n[0].value).toBe(b.netIncome)
    expect(n).toHaveLength(9)
    expect(n.filter(x => !x.total).reduce((t, x) => t + x.value, n[0].value)).toBeCloseTo(a.netIncome, 9)
  })

  it('puts the whole gross profit change in the margin step when budget revenue is zero', () => {
    const s = bridge(derive({ revenue: 0, otherIncome: 0, costOfSales: 0, opex: 1, depreciation: 0, netInterest: 0, tax: 0 }), derive({ revenue: 5, otherIncome: 0, costOfSales: 2, opex: 1, depreciation: 0, netInterest: 0, tax: 0 }))
    expect(s[1].value).toBe(0)
    expect(s[2].value).toBe(3)
  })

  it('summarises the latest year for ONE and the report', () => {
    const b = budget(months(2026).map(p => row(p, { revenue: 1.1, costOfSales: 0.66, opex: 0.2 })))
    const s = summariseVariance(b, ledger(months(2026).slice(0, 6), () => ({ rev: 1000, cos: 600, opex: 250 })))
    expect(s.reason).toBeNull()
    expect(s.latest?.through).toBe('Jun 2026')
    expect(s.latest?.revenue[0]).toBeCloseTo(6.6, 9)
    expect(s.latest?.revenue[1]).toBeCloseTo(6, 9)
    expect(s.awaiting).toBe(6)
    expect(summariseVariance(b, null).reason).toMatch(/No actuals/)
  })
})
