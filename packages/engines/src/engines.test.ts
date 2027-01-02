/**
 * Golden vectors. Expected values are derived independently in the comments (closed form or hand arithmetic),
 * never by calling the function under test.
 */
import { describe, expect, it } from 'vitest'
import {
  aggregateExposures, createRng, csrs, enumeratePortfolios, expectedLoss, gordonTerminalValue, irr, irs, npv,
  paybackYears, psuIndex, residualLoss, sci, sdi, sefs, seededShuffle, simulateLoss, weightedScores,
} from '@lumina/engines'
import type { RiskExposure } from '@lumina/contracts'

const val = <T>(r: { status: string; value?: T }) => {
  expect(r.status).toBe('ok')
  return r.value as T
}

describe('finance golden vectors', () => {
  it('brief NPV fixture: -100k, 60k, 60k at 10% = 4132.23 (tolerance 0.005)', () => {
    // 60000/1.1 + 60000/1.21 - 100000 = 54545.4545 + 49586.7769 - 100000 = 4132.2314
    expect(val(npv(0.1, [-100000, 60000, 60000]))).toBeCloseTo(4132.2314, 3)
  })
  it('IRR matches the closed form of a two-period quadratic', () => {
    // 60000x + 60000x^2 = 100000, x = 1/(1+r)  =>  x = (-1 + sqrt(1 + 20/3)) / 2
    const x = (-1 + Math.sqrt(1 + 20 / 3)) / 2
    const r = val(irr([-100000, 60000, 60000]))
    expect(r.kind).toBe('unique')
    expect(r.irr!).toBeCloseTo(1 / x - 1, 9)
  })
  it('IRR reports multiple roots instead of picking one', () => {
    // -100 + 230x - 132x^2 = 0 has x = 10/11 and x = 5/6, i.e. r = 10% and 20%
    const r = val(irr([-100, 230, -132]))
    expect(r.kind).toBe('multiple')
    expect(r.irr).toBeNull()
    expect(r.roots.map((v) => Math.round(v * 1e6) / 1e6)).toEqual([0.1, 0.2])
  })
  it('IRR reports none when every cash flow is positive', () => {
    expect(val(irr([100, 100])).kind).toBe('none')
  })
  it('IRR handles a total loss case: -100, 50 gives -50%', () => {
    expect(val(irr([-100, 50])).irr!).toBeCloseTo(-0.5, 9)
  })
  it('rejects invalid rates and non-finite cash flows', () => {
    expect(npv(-1, [1]).status).toBe('invalid')
    expect(npv(0.1, [Number.NaN]).status).toBe('invalid')
    expect(npv(0.1, [Infinity]).status).toBe('invalid')
    expect(npv(0.1, []).status).toBe('invalid')
  })
  it('payback interpolates inside the year', () => {
    // cumulative -100, -60, -20, +20: repaid half way through year 3 => 2.5
    expect(val(paybackYears([-100, 40, 40, 40]))).toBeCloseTo(2.5, 12)
    expect(paybackYears([-100, 10, 10]).status).toBe('undefined')
  })
  it('Gordon terminal value is undefined unless rate exceeds growth', () => {
    expect(val(gordonTerminalValue(100, 0.1, 0.02))).toBeCloseTo(1275, 9) // 102 / 0.08
    expect(gordonTerminalValue(100, 0.025, 0.025).status).toBe('undefined')
    expect(gordonTerminalValue(100, 0.02, 0.025).status).toBe('undefined')
  })
  it('property: NPV of a conventional project falls as the rate rises', () => {
    const rng = createRng(7)
    for (let k = 0; k < 200; k++) {
      const flows = [-(1 + rng() * 1000), ...Array.from({ length: 5 }, () => rng() * 500)]
      const a = val(npv(0.02 + rng() * 0.1, flows))
      const b = val(npv(0.2 + rng() * 0.1, flows))
      expect(a).toBeGreaterThan(b)
    }
  })
})

const risk = (id: string, p: number, impact: number, key = id, reduction?: number): RiskExposure => ({
  id, title: id, category: 'market', probability: p, impact, impactYear: 1, evidenceIds: [], dedupKey: key,
  control: reduction === undefined ? undefined : { id: `${id}-c`, name: 'control', reduction, cost: 1000 },
})

describe('risk golden vectors', () => {
  it('brief fixture: p 0.20, impact 500,000, reduction 40% gives 100,000 and 60,000', () => {
    const el = val(expectedLoss(0.2, 500000))
    expect(el).toBeCloseTo(100000, 9)
    expect(val(residualLoss(el, 0.4))).toBeCloseTo(60000, 9)
  })
  it('rejects probabilities outside [0, 1], negative impact and NaN', () => {
    expect(expectedLoss(1.2, 1).status).toBe('invalid')
    expect(expectedLoss(-0.1, 1).status).toBe('invalid')
    expect(expectedLoss(0.5, -1).status).toBe('invalid')
    expect(expectedLoss(Number.NaN, 1).status).toBe('invalid')
    expect(residualLoss(100, 1.5).status).toBe('invalid')
  })
  it('does not count the same underlying event twice', () => {
    const agg = val(aggregateExposures([risk('a', 0.5, 100, 'k'), risk('b', 0.5, 100, 'k'), risk('c', 0.1, 1000)], false))
    expect(agg.duplicatesRemoved).toEqual(['b'])
    expect(agg.inherentEL).toBeCloseTo(50 + 100, 9)
  })
  it('applies control reduction and cost only when mitigated', () => {
    const r = [risk('a', 0.2, 500000, 'a', 0.4)]
    expect(val(aggregateExposures(r, false)).residualEL).toBeCloseTo(100000, 9)
    const m = val(aggregateExposures(r, true))
    expect(m.residualEL).toBeCloseTo(60000, 9)
    expect(m.controlCost).toBe(1000)
  })
  it('simulation is reproducible for a seed and converges to the analytical mean', () => {
    const lines = val(aggregateExposures([risk('a', 0.3, 1000), risk('b', 0.05, 20000)], false)).lines
    const s1 = val(simulateLoss(lines, 123, 20000))
    const s2 = val(simulateLoss(lines, 123, 20000))
    expect(s1).toEqual(s2)
    // analytical mean = 0.3*1000 + 0.05*20000 = 1300
    expect(s1.analyticalMean).toBeCloseTo(1300, 9)
    expect(Math.abs(s1.mean - 1300)).toBeLessThan(4 * s1.standardError)
    expect(val(simulateLoss(lines, 124, 20000)).mean).not.toBe(s1.mean)
  })
  it('simulation boundary cases: p = 0 never loses, p = 1 always loses', () => {
    const zero = val(simulateLoss(val(aggregateExposures([risk('a', 0, 1000)], false)).lines, 1, 1000))
    expect(zero.max).toBe(0)
    const one = val(simulateLoss(val(aggregateExposures([risk('a', 1, 1000)], false)).lines, 1, 1000))
    expect(one.p50).toBe(1000)
    expect(one.standardError).toBe(0)
  })
})

describe('Lumina R constructs (hand-computed vectors)', () => {
  it('SCI = 0.30*3 + 0.20*2 + 0.25*4 + 0.25*5 = 3.55, high', () => {
    expect(sci({ dependencyDensity: 3, technologyNovelty: 2, organisationalChangeMagnitude: 4, externalUncertainty: 5 })).toEqual({ score: 3.55, classification: 'high' })
  })
  it('IRS weights sum to 1, so equal inputs of 80 give 80, ready', () => {
    const v = { capabilityAlignmentScore: 80, talentCapacityRatio: 80, digitalMaturityIndex: 80, capitalSecurityRatio: 80, stakeholderAlignmentScore: 80, governanceMaturityScore: 80 }
    expect(irs(v)).toEqual({ score: 80, classification: 'ready' })
    // remaining weights 0.60 x 80 = 48 < 50
    expect(irs({ ...v, capabilityAlignmentScore: 0, capitalSecurityRatio: 0 })).toEqual({ score: 48, classification: 'high_failure_risk' })
    // boundaries: 50 is vulnerable, 75 is vulnerable (ready needs > 75)
    const all = (x: number) => ({ capabilityAlignmentScore: x, talentCapacityRatio: x, digitalMaturityIndex: x, capitalSecurityRatio: x, stakeholderAlignmentScore: x, governanceMaturityScore: x })
    expect(irs(all(50)).classification).toBe('vulnerable')
    expect(irs(all(75)).classification).toBe('vulnerable')
  })
  it('SEFS = 50*0.25 + 60*0.20 + 40*0.20 + 20*0.15 + 80*0.20 = 51.5', () => {
    expect(sefs({ criticalPathDependencies: 5, crossFunctionalIntensity: 3, culturalResistanceIndicator: 2, leadershipTurnoverProbability: 20, changeFatigueIndex: 4 })).toEqual({ score: 51.5, isStructuralRisk: false })
  })
  it('CSRS: front-load 0.5, cover 0.5 => STM 50; headroom 20 => 60; sensitivity 2 x 1.2 x 5 = 12; score 41.6', () => {
    const r = csrs({ plannedSpendCurve: Array<number>(12).fill(100000), cashFlowAvailability: 200000, debtCovenantHeadroom: 20, ebitdaSensitivity: 2, timeHorizonMonths: 12 })
    expect(r.score).toBe(41.6)
    expect(r.capitalBufferRequired).toBe(240000)
  })
  it('SDI: 20% KPI deviation + external (15/30)*20 = 30, not above board threshold', () => {
    const r = sdi({ intendedKPIs: [{ name: 'k', target: 100, actual: 80, weight: 1 }], competitorMovementScore: 5, technologyDisplacementRisk: 5, regulatoryShiftExposure: 5 })
    expect(r.score).toBe(30)
    expect(r.boardVisibilityTriggered).toBe(false)
  })
  it('PSU index: 71*0.15 + 20*0.25 + 52*0.25 + 41.6*0.20 + 30*0.15 = 41.47, red, uncalibrated', () => {
    const r = psuIndex(3.55, 80, 52, 41.6, 30)
    expect(r.index).toBe(41.47)
    expect(r.band).toBe('red')
    expect(r.heuristicBand).toEqual({ lower: 34.37, upper: 48.57 })
    expect(r.calibration).toBe('uncalibrated')
  })
})

describe('decision analysis', () => {
  it('weighted scores: min-max normalisation with hand-computed result', () => {
    // npv: A 100, B 50 (max); loss: A 40, B 20 (min). Weights 3 and 1.
    // A: npv 1, loss 0 => 0.75. B: npv 0, loss 1 => 0.25.
    const rows = val(weightedScores([{ id: 'A', values: { npv: 100, loss: 40 } }, { id: 'B', values: { npv: 50, loss: 20 } }], [{ id: 'npv', direction: 'max', weight: 3 }, { id: 'loss', direction: 'min', weight: 1 }]))
    expect(rows.find((r) => r.alternativeId === 'A')!.score).toBeCloseTo(0.75, 12)
    expect(rows.find((r) => r.alternativeId === 'B')!.rank).toBe(2)
  })
  it('weighted scores reject zero weights and missing values', () => {
    expect(weightedScores([{ id: 'A', values: { x: 1 } }], [{ id: 'x', direction: 'max', weight: 0 }]).status).toBe('invalid')
    expect(weightedScores([{ id: 'A', values: {} }], [{ id: 'x', direction: 'max', weight: 1 }]).status).toBe('invalid')
  })
  it('capital-constrained selection flags infeasible sets and finds the best feasible one', () => {
    const items = [
      { id: 'A', cost: 60, value: 10, requires: [], excludes: [] },
      { id: 'B', cost: 50, value: 8, requires: [], excludes: [] },
      { id: 'C', cost: 40, value: 7, requires: [], excludes: [] },
    ]
    const c = val(enumeratePortfolios(items, 100))
    const best = c.filter((x) => x.feasible).sort((a, b) => b.value - a.value)[0]
    expect(best.ids).toEqual(['A', 'C']) // 100 cost, 17 value
    expect(c.find((x) => x.ids.join() === 'A,B')!.violations).toContain('capital_budget') // 110 > 100
    const withReq = val(enumeratePortfolios(items.map((i) => (i.id === 'C' ? { ...i, requires: ['B'] } : i)), 100))
    expect(withReq.filter((x) => x.feasible).sort((a, b) => b.value - a.value)[0].ids).toEqual(['B', 'C'])
  })
})

describe('seeded generator', () => {
  it('is reproducible and seed-sensitive', () => {
    const a = createRng(42)
    const b = createRng(42)
    const xs = Array.from({ length: 5 }, () => a())
    expect(Array.from({ length: 5 }, () => b())).toEqual(xs)
    expect(createRng(43)()).not.toBe(xs[0])
    expect(xs.every((x) => x >= 0 && x < 1)).toBe(true)
    expect(seededShuffle([1, 2, 3, 4, 5], createRng(1))).toEqual(seededShuffle([1, 2, 3, 4, 5], createRng(1)))
  })
})
