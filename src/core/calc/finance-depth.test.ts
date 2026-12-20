import { describe, expect, it } from 'vitest'
import { currentVersion, pillarVersions, versionLabel, type FinanceOutput } from '../pillarOutputs'
import { runStatements, sampleStatements, statementsSchema, openingDifference, summariseStatements, scenarioNames, type StatementsModel } from './statements'
import { npv, irr, mirr, payback, discountedPayback, profitabilityIndex, equivalentAnnual, simpleReturn, appraise, rationCapital, appraisalSchema, emptyAppraisal, summariseAppraisal } from './appraisal'

const model = (patch: Partial<StatementsModel> = {}): StatementsModel => ({ ...sampleStatements(2027), ...patch })

describe('three-statement model', () => {
  it('starts from a balanced, schema-valid sample', () => {
    const m = model()
    expect(statementsSchema.safeParse(m).success).toBe(true)
    expect(openingDifference(m.opening)).toBeCloseTo(0, 9)
  })

  it('balances and reconciles cash in every scenario and year', () => {
    for (const scenario of scenarioNames) {
      const r = runStatements(model({ horizon: 10 }), scenario)
      expect(r.years).toHaveLength(10)
      expect(r.balances).toBe(true)
      expect(r.reconciles).toBe(true)
      for (const y of r.years) {
        expect(Math.abs(y.balanceCheck)).toBeLessThan(1e-6)
        expect(y.closingCash).toBeCloseTo(y.openingCash + y.operatingCashFlow + y.investingCashFlow + y.financingCashFlow, 9)
      }
    }
  })

  it('links the statements year to year', () => {
    const r = runStatements(model())
    const [y1, y2] = r.years
    expect(y1.year).toBe(2027)
    expect(y1.revenue).toBeCloseTo(106, 9)
    expect(y1.depreciation).toBeCloseTo(6, 9) // 10% of opening PP&E of 60
    expect(y1.interestExpense).toBeCloseTo(1.8, 9) // 6% of opening debt of 30
    expect(y1.interestIncome).toBeCloseTo(0.4, 9) // 2% of opening cash of 20
    expect(y2.openingCash).toBe(y1.closingCash)
    expect(y2.depreciation).toBeCloseTo(y1.ppe * 0.1, 9)
    expect(y2.retainedEarnings).toBeCloseTo(y1.retainedEarnings + y2.netIncome - y2.dividends, 9)
    expect(y1.debt).toBeCloseTo(25, 9)
  })

  it('caps debt repayment at the outstanding balance', () => {
    const m = model({ horizon: 8 })
    const r = runStatements({ ...m, drivers: { ...m.drivers, repayment: 12 } })
    expect(r.years.map(y => y.debtRepayment).reduce((a, v) => a + v, 0)).toBeCloseTo(30, 9)
    expect(r.years[r.years.length - 1].debt).toBe(0)
    expect(r.balances).toBe(true)
  })

  it('carries tax losses forward and uses them against later profit', () => {
    const m = model({ horizon: 3 })
    // Growth turns a loss into a profit: fixed costs dominate in year one
    const r = runStatements({ ...m, drivers: { ...m.drivers, fixedOpex: 30, growth: 40, interestRate: 0, cashRate: 0 } })
    const [y1, y2, y3] = r.years
    expect(y1.profitBeforeTax).toBeLessThan(0)
    expect(y1.tax).toBe(0)
    expect(y1.lossesCarriedForward).toBeCloseTo(-y1.profitBeforeTax, 9)
    const used = Math.min(y1.lossesCarriedForward, Math.max(0, y2.profitBeforeTax))
    expect(y2.tax).toBeCloseTo(Math.max(0, y2.profitBeforeTax - used) * 0.25, 9)
    expect(y3.tax).toBeGreaterThan(0)
    expect(r.balances).toBe(true)
  })

  it('separates free cash flow from operating cash flow and enterprise value from equity value', () => {
    const r = runStatements(model())
    const y = r.years[0]
    const nopat = y.ebit * 0.75
    expect(y.freeCashFlow).toBeCloseTo(nopat + y.depreciation - y.capex - (y.changeReceivables + y.changeInventory - y.changePayables), 9)
    expect(y.operatingCashFlow).not.toBeCloseTo(y.freeCashFlow, 3)
    const v = r.valuation
    expect(v.netDebt).toBe(10)
    expect(v.equityValue).toBeCloseTo((v.enterpriseValue as number) - 10, 9)
    const pv = r.years.reduce((a, x, j) => a + x.freeCashFlow / 1.09 ** (j + 1), 0)
    expect(v.explicitValue).toBeCloseTo(pv, 9)
  })

  it('reports an undefined terminal value instead of a number', () => {
    const m = model()
    const r = runStatements({ ...m, drivers: { ...m.drivers, wacc: 2, terminalGrowth: 2 } })
    expect(r.valuation.terminalValue).toBeNull()
    expect(r.valuation.enterpriseValue).toBeNull()
    expect(r.warnings.join(' ')).toMatch(/Terminal value is undefined/)
  })

  it('exposes an opening imbalance and a funding shortfall', () => {
    const m = model()
    const bad = runStatements({ ...m, opening: { ...m.opening, cash: 25 } })
    expect(bad.openingDifference).toBeCloseTo(5, 9)
    expect(bad.balances).toBe(false)
    expect(bad.years.every(y => Math.abs(y.balanceCheck - 5) < 1e-6)).toBe(true)
    expect(bad.warnings[0]).toMatch(/out by 5.00m/)

    const short = runStatements({ ...m, drivers: { ...m.drivers, grossMargin: 10 } })
    expect(short.shortfallYears.length).toBeGreaterThan(0)
    expect(short.balances).toBe(true)
  })

  it('applies scenario adjustments to the base drivers', () => {
    const m = model()
    const down = runStatements(m, 'Downside'), base = runStatements(m, 'Base')
    expect(down.drivers.growth).toBe(0)
    expect(down.years[4].revenue).toBeLessThan(base.years[4].revenue)
    expect(summariseStatements({ ...m, scenario: 'Upside' }).scenario).toBe('Upside')
  })
})

describe('investment appraisal', () => {
  it('matches reference NPV, IRR and MIRR values', () => {
    expect(npv([-100, 30, 40, 50], 10)).toBeCloseTo(-2.1036814, 6)
    expect(irr([-100, 50, 60]).rates[0]).toBeCloseTo(6.3941030, 5)
    const excel = irr([-70000, 12000, 15000, 18000, 21000, 26000])
    expect(excel.status).toBe('unique')
    expect(excel.conventional).toBe(true)
    expect(excel.rates[0]).toBeCloseTo(8.6630948, 5)
    expect(mirr([-120000, 39000, 30000, 21000, 37000, 46000], 10, 12)).toBeCloseTo(12.6094130, 6)
    expect(mirr([10, 20], 10, 10)).toBeNull()
  })

  it('reports multiple IRRs and no IRR rather than picking one', () => {
    const pump = irr([-1.6, 10, -10])
    expect(pump.status).toBe('multiple')
    expect(pump.rates[0]).toBeCloseTo(25, 6)
    expect(pump.rates[1]).toBeCloseTo(400, 6)
    expect(irr([1, -3, 3]).status).toBe('none')
    expect(appraise({ id: 'p', name: 'Pump', flows: [-1.6, 10, -10] }, emptyAppraisal()).warnings.join(' ')).toMatch(/not a reliable decision rule/)
  })

  it('computes payback, discounted payback, index and level annual value', () => {
    expect(payback([-100, 30, 40, 50]).period).toBeCloseTo(2.6, 9)
    expect(discountedPayback([-100, 30, 40, 50], 10).period).toBeNull()
    expect(discountedPayback([-100, 30, 40, 50], 0).period).toBeCloseTo(2.6, 9)
    expect(payback([-100, 120, -50]).relapses).toBe(true)
    expect(profitabilityIndex([-100, 30, 40, 50], 10)).toBeCloseTo(0.9789632, 6)
    expect(profitabilityIndex([0, 30], 10)).toBeNull()
    expect(equivalentAnnual([-100, 30, 40, 50], 10)).toBeCloseTo(-0.8459215, 6)
    expect(equivalentAnnual([-90, 30, 30, 30], 0)).toBeCloseTo(0, 9)
    expect(simpleReturn([-100, 30, 40, 50])).toBeCloseTo(20, 9)
  })

  it('finds the best combination under a budget where ranking by index does not', () => {
    const a = { discountRate: 0, financeRate: 0, reinvestRate: 0 }
    const results = [
      appraise({ id: 'a', name: 'A', flows: [-60, 90] }, a),
      appraise({ id: 'b', name: 'B', flows: [-50, 70] }, a),
      appraise({ id: 'c', name: 'C', flows: [-50, 70] }, a),
      appraise({ id: 'd', name: 'D', flows: [-10, 5] }, a),
    ]
    const r = rationCapital(results, 100)
    expect(r.chosen.sort()).toEqual(['b', 'c'])
    expect(r.totalNpv).toBeCloseTo(40, 9)
    expect(r.byIndex.chosen).toEqual(['a'])
    expect(r.byIndex.totalNpv).toBeCloseTo(30, 9)
  })

  it('validates saved appraisals and summarises them', () => {
    expect(appraisalSchema.safeParse(emptyAppraisal()).success).toBe(true)
    expect(appraisalSchema.safeParse({ ...emptyAppraisal(), projects: [{ id: 'x', name: '', flows: [-1, 2] }] }).success).toBe(false)
    const s = summariseAppraisal({ ...emptyAppraisal(), discountRate: 0, budget: 60, projects: [{ id: 'a', name: 'A', flows: [-60, 90] }] })
    expect(s.chosen).toEqual(['A'])
    expect(s.projects[0].irr).toBe('50.00%')
  })
})

describe('finance versions', () => {
  const record = (values: Record<string, unknown>) => ({
    id: 'd1', name: 'FINANCE · v1', organization: 'Org', scenarioId: 'sc', status: 'Active' as const, history: [],
    evidence: [{ id: 'e1', title: versionLabel('finance'), url: '', notes: JSON.stringify({ version: 1, pillar: 'finance', scenario: 'sc', values: { ...values, memo: '', sources: [] } }), added: '2026-12-20T10:00:00Z' }],
  })
  const dcf = Object.fromEntries([120, 8, 22, 25, 4, 6, 10, 50, 10, 2, 0].map((v, i) => [String(i + 1), v]))

  it('reads versions saved before the statements and appraisal existed', () => {
    const v = currentVersion([record({ ...dcf, base: null })], 'finance', 'sc')
    const f = v?.output as FinanceOutput
    expect(f.dcfUsed).toBe(true)
    expect(f.statements).toBeNull()
    expect(f.appraisal).toBeNull()
  })

  it('carries the three-statement forecast and appraisal into ONE', () => {
    const v = currentVersion([record({ statements: sampleStatements(2027), appraisal: { ...emptyAppraisal(), discountRate: 0, budget: 60, projects: [{ id: 'a', name: 'Plant', flows: [-60, 90] }] } })], 'finance', 'sc')
    const f = v?.output as FinanceOutput
    expect(f.dcfUsed).toBe(false)
    expect(f.statements?.balances).toBe(true)
    expect(f.statements?.freeCashFlow).toHaveLength(5)
    expect(f.statements?.equityValue).toBeCloseTo((f.statements?.enterpriseValue as number) - 10, 9)
    expect(f.appraisal?.chosen).toEqual(['Plant'])
  })

  it('rejects a version whose forecast fails validation', () => {
    const bad = { ...sampleStatements(2027), horizon: 40 }
    expect(pillarVersions([record({ statements: bad })], 'finance', 'sc').invalid).toBe(1)
  })
})
