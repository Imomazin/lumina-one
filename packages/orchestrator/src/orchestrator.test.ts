import { describe, expect, it } from 'vitest'
import { getCase, CASE_LIBRARY } from '@lumina/cases'
import { analysisHash, applyShock, assessSelection, createRevision, evaluateCase } from '@lumina/orchestrator'
import { DecisionCase } from '@lumina/contracts'

const exp = getCase('CASE-EXP')
const turn = getCase('CASE-TURN')

describe('case library', () => {
  it('both fixtures validate against the contract and are marked synthetic and unreviewed', () => {
    for (const c of CASE_LIBRARY) {
      expect(DecisionCase.safeParse(c).success).toBe(true)
      expect(c.provenance.class).toBe('synthetic_fixture')
      expect(c.provenance.reviewStatus).toBe('not reviewed')
      for (const e of c.evidence) expect(e.class).toBe('synthetic_fixture')
    }
  })
})

describe('integrated evaluation (expansion case)', () => {
  const a = evaluateCase(exp)
  it('licensing option reconciles with an independent hand calculation', () => {
    // base flows -0.8m, 0.4m, 0.6m, 0.7m, 0.7m, 0.7m at 10%
    const base = -800000 + 400000 / 1.1 + 600000 / 1.21 + 700000 / 1.331 + 700000 / 1.4641 + 700000 / 1.61051
    // single exposure: 0.10 x 2.0m = 0.2m expected loss in year 3, unmitigated
    const ra = base - 200000 / 1.331
    const o4 = a.alternatives.find((x) => x.alternativeId === 'EXP-O4')!
    expect(o4.baseNpv).toBeCloseTo(base, 4)
    expect(o4.riskAdjustedNpv).toBeCloseTo(ra, 4)
    expect(o4.inherentEL).toBe(200000)
  })
  it('counts the duplicated integration risk once', () => {
    const o3 = a.alternatives.find((x) => x.alternativeId === 'EXP-O3')!
    // 0.4 x 3.0m + 0.25 x 4.0m + 0.15 x 1.0m = 1.2m + 1.0m + 0.15m
    expect(o3.inherentEL).toBe(2350000)
    expect(o3.warnings.join()).toContain('EXP-O3-R1b')
  })
  it('flags the acquisition as infeasible for different reasons with and without mitigation', () => {
    const o3 = a.alternatives.find((x) => x.alternativeId === 'EXP-O3')!
    const o3m = a.alternatives.find((x) => x.alternativeId === 'EXP-O3+mitigation')!
    expect(o3.violations).toEqual(['risk_appetite_p95'])
    expect(o3m.capitalRequired).toBe(12500000) // 11.5m + 0.6m + 0.4m
    expect(o3m.violations).toContain('capital_budget')
    // highest base NPV of all options, so the constraint is what removes it
    expect(Math.max(...a.alternatives.map((x) => x.baseNpv))).toBe(o3.baseNpv)
  })
  it('mitigation costs enter once at t = 0 and residual loss enters once in its impact year', () => {
    const m = a.alternatives.find((x) => x.alternativeId === 'EXP-O1+mitigation')!
    expect(m.riskAdjustedCashflows[0]).toBe(-6000000 - 450000)
    // year 2 adoption: 0.35 x 2.5m x 0.6 = 525,000
    expect(m.riskAdjustedCashflows[2]).toBeCloseTo(1800000 - 525000, 6)
  })
  it('participant selections are assessed against declared constraints', () => {
    expect(assessSelection(exp, a, ['EXP-O3'], false)).toEqual({ feasible: false, reasons: ['risk_appetite_p95'] })
    expect(assessSelection(exp, a, ['EXP-O2'], true).feasible).toBe(true)
    expect(assessSelection(exp, a, ['EXP-O1', 'EXP-O2'], false).feasible).toBe(false)
    expect(assessSelection(exp, a, ['nope'], false).feasible).toBe(false)
  })
})

describe('revision lifecycle and reproducibility', () => {
  it('unchanged inputs and seed reproduce the same output hash', () => {
    expect(analysisHash(evaluateCase(exp))).toBe(analysisHash(evaluateCase(structuredClone(exp))))
  })
  it('a changed assumption creates a new revision and changes only the affected outputs', () => {
    const r1 = createRevision(exp, null, 'initial', '2026-12-15T00:00:00Z')
    const shocked = applyShock(exp)
    const r2 = createRevision(shocked, r1, 'shock EXP-S1', '2026-12-15T00:01:00Z')
    expect(r2.parentRevisionId).toBe(r1.revisionId)
    expect(r2.revisionNumber).toBe(2)
    expect(r2.contentHash).not.toBe(r1.contentHash)
    expect(Object.isFrozen(r1)).toBe(true)
    const a1 = evaluateCase(r1.case)
    const a2 = evaluateCase(r2.case)
    const get = (a: typeof a1, id: string) => a.alternatives.find((x) => x.alternativeId === id)!
    // affected: joint venture cash flows and partner risk; organic certification risk
    expect(get(a2, 'EXP-O2').riskAdjustedNpv).toBeLessThan(get(a1, 'EXP-O2').riskAdjustedNpv)
    expect(get(a2, 'EXP-O1').inherentEL).toBeGreaterThan(get(a1, 'EXP-O1').inherentEL)
    // unaffected: acquisition and licensing are identical
    expect(get(a2, 'EXP-O3')).toEqual(get(a1, 'EXP-O3'))
    expect(get(a2, 'EXP-O4')).toEqual(get(a1, 'EXP-O4'))
    expect(analysisHash(a2)).not.toBe(analysisHash(a1))
  })
  it('the original case object is not mutated by applying a shock', () => {
    const before = JSON.stringify(exp)
    applyShock(exp)
    expect(JSON.stringify(exp)).toBe(before)
  })
})

describe('portfolio evaluation (turnaround case)', () => {
  const a = evaluateCase(turn)
  const p = a.portfolio!
  it('evaluates every subset with and without mitigation', () => {
    expect(p.candidatesEvaluated).toBe(2 * (2 ** 6 - 1))
  })
  it('best portfolio respects budget, dependencies and exclusions', () => {
    expect(p.best).not.toBeNull()
    expect(p.best!.cost).toBeLessThanOrEqual(turn.parameters.capitalBudget)
    expect(p.best!.lossP95).toBeLessThanOrEqual(turn.parameters.riskAppetiteP95)
    if (p.best!.ids.includes('TURN-I5')) expect(p.best!.ids).toContain('TURN-I2')
    expect(p.best!.ids.includes('TURN-I1') && p.best!.ids.includes('TURN-I6')).toBe(false)
    expect(assessSelection(turn, a, p.best!.ids, p.best!.mitigated).feasible).toBe(true)
  })
  it('no feasible candidate in the top list beats the reported best', () => {
    for (const c of p.topFeasible) expect(c.riskAdjustedNpv).toBeLessThanOrEqual(p.best!.riskAdjustedNpv)
  })
  it('detects dependency and exclusion breaches in a participant selection', () => {
    expect(assessSelection(turn, a, ['TURN-I5'], false).reasons).toContain('requires:TURN-I5->TURN-I2')
    expect(assessSelection(turn, a, ['TURN-I1', 'TURN-I6'], false).reasons.some((r) => r.startsWith('excludes'))).toBe(true)
  })
  it('flags non-conventional cash flows for the sale-and-leaseback', () => {
    expect(a.alternatives.find((x) => x.optionId === 'TURN-I6')!.warnings.join()).toContain('non-conventional')
  })
})
