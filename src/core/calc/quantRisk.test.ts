import { describe, expect, it } from 'vitest'
import { headline, normInv, poissonInv, lognormalParams, severityMean, simulateLosses, measures, exceedance, analyse, quantSchema, emptyQuant, type LossScenario, type QuantModel } from './quantRisk'

const sc = (p: Partial<LossScenario>): LossScenario => ({ id: 'a', name: 'Outage', riskId: null, basis: 'Five years of incident logs', frequency: 2, severity: { kind: 'Triangular', min: 10, mode: 20, max: 60 }, treatment: null, ...p })
const model = (p: Partial<QuantModel>): QuantModel => ({ ...emptyQuant(), runs: 20000, ...p })

describe('quantitative risk', () => {
  it('inverts the normal and Poisson distributions', () => {
    expect(normInv(0.5)).toBeCloseTo(0, 8)
    expect(normInv(0.975)).toBeCloseTo(1.959964, 5)
    expect(normInv(0.001)).toBeCloseTo(-3.090232, 5)
    expect(poissonInv(0.5, 0)).toBe(0)
    expect(poissonInv(Math.exp(-2) - 1e-9, 2)).toBe(0)
    expect(poissonInv(Math.exp(-2) + 1e-9, 2)).toBe(1)
  })

  it('fits a lognormal to the 10th and 90th percentiles and gives exact severity means', () => {
    const { mu, sigma } = lognormalParams(100, 1000)
    expect(Math.exp(mu - 1.2815515655 * sigma)).toBeCloseTo(100, 6)
    expect(Math.exp(mu + 1.2815515655 * sigma)).toBeCloseTo(1000, 6)
    expect(severityMean({ kind: 'Triangular', min: 10, mode: 20, max: 60 })).toBe(30)
  })

  it('reproduces the analytic expected loss and is reproducible by seed', () => {
    const m = model({ scenarios: [sc({}), sc({ id: 'b', name: 'Fraud', frequency: 0.3, severity: { kind: 'Lognormal', p10: 50, p90: 500 } })] })
    const r = analyse(m)!
    expect(Math.abs(r.base.mean - r.analyticMean)).toBeLessThan(4 * r.base.standardError)
    expect(analyse(m)!.base).toEqual(r.base)
    expect(r.base.expectedShortfall).toBeGreaterThanOrEqual(r.base.valueAtRisk)
    expect(r.stressed.mean).toBeGreaterThan(r.base.mean * 2.5)
    expect(headline(m)).toMatchObject({ mean: r.base.mean, valueAtRisk: r.base.valueAtRisk, stressedValueAtRisk: r.stressed.valueAtRisk, scenarios: 2 })
    expect(Math.abs(r.valueAtRiskReseeded - r.base.valueAtRisk) / r.base.valueAtRisk).toBeLessThan(0.1)
  })

  it('computes value at risk, expected shortfall and the exceedance curve on known data', () => {
    const t = Float64Array.from({ length: 100 }, (_, i) => i + 1)
    const x = measures(t, 0.95)
    expect(x.valueAtRisk).toBe(95)
    expect(x.expectedShortfall).toBe(97.5)
    const c = exceedance(t, 4)
    expect(c[0]).toEqual({ loss: 0, probability: 1 })
    expect(c[2]).toEqual({ loss: 50, probability: 0.5 })
    expect(c[4].probability).toBe(0)
  })

  it('fattens the tail with correlation but leaves the mean unchanged', () => {
    const many = Array.from({ length: 8 }, (_, i) => sc({ id: 'r' + i, frequency: 0.2 }))
    const ind = measures(simulateLosses(model({ scenarios: many })).totals, 0.99)
    const cor = measures(simulateLosses(model({ scenarios: many, correlation: 0.8 })).totals, 0.99)
    expect(cor.valueAtRisk).toBeGreaterThan(ind.valueAtRisk)
    expect(Math.abs(cor.mean - ind.mean) / ind.mean).toBeLessThan(0.05)
  })

  it('values a treatment by expected loss reduction against cost', () => {
    const r = analyse(model({ scenarios: [sc({ treatment: { cost: 10, frequencyFactor: 0.5, severityFactor: 1 } })] }))!
    expect(r.treatments[0].meanReduction).toBeCloseTo(30, 9)
    expect(r.treatments[0].netBenefit).toBeCloseTo(20, 9)
    expect(r.treated!.mean).toBeLessThan(r.base.mean)
  })

  it('requires a basis for each estimate and coherent severity inputs', () => {
    expect(quantSchema.safeParse(model({ scenarios: [sc({})] })).success).toBe(true)
    expect(quantSchema.safeParse(model({ scenarios: [sc({ basis: ' ' })] })).success).toBe(false)
    expect(quantSchema.safeParse(model({ scenarios: [sc({ severity: { kind: 'Lognormal', p10: 500, p90: 50 } })] })).success).toBe(false)
    expect(quantSchema.safeParse(model({ scenarios: [sc({ severity: { kind: 'Triangular', min: 10, mode: 5, max: 20 } })] })).success).toBe(false)
    expect(analyse(emptyQuant())).toBeNull()
  })
})
