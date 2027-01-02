import { describe, expect, it } from 'vitest'
import { valueOption, europeanCall, normCdf, appraiseOption, decisionText, type LatticeInput, type RealOption } from './realOptions'
import { appraisalSchema, emptyAppraisal, summariseAppraisal } from './appraisal'

const input = (patch: Partial<LatticeInput> = {}): LatticeInput => ({ value: 100, life: 3, volatility: 30, riskFree: 5, yield: 0, amount: 100, scale: 0, kind: 'Defer', ...patch })
const ok = (x: ReturnType<typeof valueOption>) => { if ('reason' in x) throw new Error(x.reason); return x }

describe('lattice', () => {
  it('matches Black–Scholes for a defer option with no yield, where waiting to the end is optimal', () => {
    const r = ok(valueOption(input(), 400))
    const bs = europeanCall(100, 100, 3, 30, 5, 0)
    expect(normCdf(0)).toBeCloseTo(0.5, 7)
    expect(normCdf(1.96)).toBeCloseTo(0.975, 3)
    expect(r.option).toBeCloseTo(bs, 1)
    expect(Math.abs(r.option - r.refined)).toBeLessThan(0.05)
    expect(r.exerciseNow).toBe(false)
  })

  it('values early investment when waiting loses cash flow, never below the European value', () => {
    const x = input({ yield: 8, value: 150 })
    const r = ok(valueOption(x))
    expect(r.option).toBeGreaterThanOrEqual(europeanCall(150, 100, 3, 30, 5, 8) - 1e-6)
    expect(r.option).toBeGreaterThanOrEqual(50 - 1e-9)
    // deep in the money with a high yield: invest now
    expect(ok(valueOption(input({ yield: 20, value: 300, volatility: 10 }))).exerciseNow).toBe(true)
  })

  it('gives expand, contract and abandon a value no lower than exercising today', () => {
    const ex = ok(valueOption(input({ kind: 'Expand', scale: 50, amount: 40 })))
    expect(ex.option).toBeGreaterThanOrEqual(10 - 1e-9)
    expect(ex.withOption).toBeCloseTo(100 + ex.option, 9)
    const ab = ok(valueOption(input({ kind: 'Abandon', amount: 80 })))
    expect(ab.option).toBeGreaterThan(0)
    expect(ok(valueOption(input({ kind: 'Abandon', amount: 200, volatility: 10 }))).exerciseNow).toBe(true)
    expect(ok(valueOption(input({ kind: 'Abandon', amount: 120 }))).option).toBeGreaterThanOrEqual(20 - 1e-9)
    const ct = ok(valueOption(input({ kind: 'Contract', scale: 40, amount: 30 })))
    expect(ct.option).toBeGreaterThan(0)
    // higher volatility is worth more to every kind
    for (const kind of ['Defer', 'Expand', 'Abandon'] as const) {
      const lo = ok(valueOption(input({ kind, scale: 50, amount: kind === 'Expand' ? 40 : 90, volatility: 15 }))).option
      const hi = ok(valueOption(input({ kind, scale: 50, amount: kind === 'Expand' ? 40 : 90, volatility: 45 }))).option
      expect(hi).toBeGreaterThan(lo)
    }
  })

  it('refuses inputs where the method does not apply', () => {
    const expectedMatch: unknown = expect.stringMatching(/positive present value/)
    expect(valueOption(input({ value: -5 }))).toEqual({ reason: expectedMatch })
    expect('reason' in valueOption(input({ kind: 'Expand', scale: 0 }))).toBe(true)
    expect('reason' in valueOption(input({ kind: 'Contract', scale: 120 }))).toBe(true)
    // a risk-free rate far above volatility over a long step breaks the lattice probabilities
    const expectedProbabilityError: unknown = expect.stringMatching(/no valid probabilities/)
    expect(valueOption(input({ volatility: 1, riskFree: 50, life: 30 }), 2)).toEqual({ reason: expectedProbabilityError })
  })
})

describe('options on appraised projects', () => {
  const project = { id: 'p1', name: 'Plant', flows: [-100, 25, 25, 25, 25, 25] }
  const option = (patch: Partial<RealOption> = {}): RealOption => ({ id: 'o1', projectId: 'p1', kind: 'Defer', life: 2, volatility: 30, riskFree: 4, yield: 0, amount: 100, scale: 0, ...patch })

  it('uses the present value of later flows as the underlying and adds the option to static NPV', () => {
    const r = appraiseOption(option({ kind: 'Abandon', amount: 70 }), project, 10)
    const pv = [25, 25, 25, 25, 25].reduce((a, f, t) => a + f / 1.1 ** (t + 1), 0)
    expect(r.value).toBeCloseTo(pv, 9)
    expect(r.staticNpv).toBeCloseTo(pv - 100, 9)
    expect(r.expandedNpv).toBeCloseTo(r.staticNpv + (r.option as number), 9)
    expect(r.sensitivity.map(s => s.volatility)).toEqual([20, 30, 40])
    expect(r.sensitivity[2].option as number).toBeGreaterThan(r.sensitivity[0].option as number)
  })

  it('turns a negative static NPV into a positive expanded NPV when waiting is allowed', () => {
    const r = appraiseOption(option(), project, 10)
    expect(r.staticNpv).toBeLessThan(0)
    expect(r.expandedNpv as number).toBeGreaterThan(0)
    expect(Math.abs((r.european as number) - (r.option as number))).toBeLessThan(0.05) // no yield, so waiting to the end is optimal and the values agree within lattice error
    expect(decisionText(r)).toMatch(/^Wait/)
  })

  it('is saved with the appraisal, reads older appraisals and drops nothing silently', () => {
    const a = { ...emptyAppraisal(), projects: [project], options: [option()] }
    expect(appraisalSchema.safeParse(a).success).toBe(true)
    expect(appraisalSchema.safeParse({ ...a, options: [option({ projectId: 'gone' })] }).success).toBe(false)
    const old = { discountRate: 9, financeRate: 7, reinvestRate: 9, budget: 0, projects: [project] }
    expect(appraisalSchema.parse(old).options).toEqual([])
    const s = summariseAppraisal(a)
    expect(s.options?.[0]).toMatchObject({ project: 'Plant', kind: 'Defer', reason: null })
    expect(s.options?.[0].expandedNpv).toBeGreaterThan(0)
  })
})
