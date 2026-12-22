/**
 * Quantitative risk analysis for Lumina R: frequency and severity simulation.
 *
 * Each loss scenario has an annual event frequency (Poisson with the stated
 * mean) and a severity per event (lognormal fitted to a user's 10th and 90th
 * percentile, or triangular from minimum, most likely and maximum). Annual
 * loss is simulated with a seeded generator so the same settings reproduce the
 * same result.
 *
 * Dependence is optional and limited: one common factor links event counts
 * across scenarios through a Gaussian copula at the stated correlation.
 * Severities are drawn independently. Both are disclosed with every result.
 *
 * These are money estimates built from user assumptions. They are separate
 * from the ordinal 1 to 25 register scores, which are never summed here.
 */
import { z } from 'zod'
import { seeded, percentile } from './sensitivity'
import { normCdf } from './realOptions'

const money = z.number().finite().min(0)
export const scenarioSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1, 'Name the scenario').max(160),
  riskId: z.string().nullable(),
  basis: z.string().trim().min(1, 'State the basis for the estimates').max(600),
  frequency: z.number().finite().min(0).max(365),
  severity: z.discriminatedUnion('kind', [
    z.object({ kind: z.literal('Lognormal'), p10: z.number().finite().positive(), p90: z.number().finite().positive() }),
    z.object({ kind: z.literal('Triangular'), min: money, mode: money, max: money }),
  ]),
  treatment: z.object({ cost: money, frequencyFactor: z.number().min(0).max(1), severityFactor: z.number().min(0).max(1) }).nullable(),
}).superRefine((s, ctx) => {
  const v = s.severity
  if (v.kind === 'Lognormal' && v.p90 <= v.p10) ctx.addIssue({ code: 'custom', path: ['severity', 'p90'], message: 'The 90th percentile must exceed the 10th' })
  if (v.kind === 'Triangular' && !(v.min <= v.mode && v.mode <= v.max && v.max > v.min)) ctx.addIssue({ code: 'custom', path: ['severity', 'max'], message: 'Use minimum ≤ most likely ≤ maximum, with maximum above minimum' })
})
export const quantSchema = z.object({
  currency: z.string().trim().min(1).max(12),
  runs: z.number().int().min(1000).max(100000),
  seed: z.number().int().min(0).max(2 ** 31 - 1),
  correlation: z.number().min(0).max(0.95),
  confidence: z.number().min(0.8).max(0.999),
  stress: z.object({ frequencyFactor: z.number().min(0).max(10), severityFactor: z.number().min(0).max(10) }),
  scenarios: z.array(scenarioSchema).max(20),
})
export type LossScenario = z.infer<typeof scenarioSchema>
export type QuantModel = z.infer<typeof quantSchema>
export const emptyQuant = (): QuantModel => ({ currency: 'GBP', runs: 10000, seed: 12345, correlation: 0, confidence: 0.95, stress: { frequencyFactor: 2, severityFactor: 1.5 }, scenarios: [] })

const Z90 = 1.2815515655446004

/** Inverse standard normal CDF (Acklam's rational approximation, relative error about 1e-9). */
export function normInv(p: number): number {
  if (p <= 0) return -Infinity
  if (p >= 1) return Infinity
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239]
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572]
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783]
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416]
  const lo = 0.02425
  if (p < lo) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1) }
  if (p > 1 - lo) { const q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1) }
  const q = p - 0.5, r = q * q
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1)
}

/** Smallest k with P(N ≤ k) ≥ u for N ~ Poisson(lambda). */
export function poissonInv(u: number, lambda: number): number {
  if (lambda <= 0) return 0
  let k = 0, p = Math.exp(-lambda), cdf = p
  while (cdf < u && k < 10000) { k++; p *= lambda / k; cdf += p }
  return k
}

export function lognormalParams(p10: number, p90: number) {
  const mu = (Math.log(p10) + Math.log(p90)) / 2, sigma = (Math.log(p90) - Math.log(p10)) / (2 * Z90)
  return { mu, sigma }
}

export function severityMean(s: LossScenario['severity']): number {
  if (s.kind === 'Triangular') return (s.min + s.mode + s.max) / 3
  const { mu, sigma } = lognormalParams(s.p10, s.p90)
  return Math.exp(mu + sigma * sigma / 2)
}

function severityDraw(s: LossScenario['severity'], u: number): number {
  if (s.kind === 'Triangular') {
    const { min: a, mode: c, max: b } = s, f = (c - a) / (b - a)
    return u < f ? a + Math.sqrt(u * (b - a) * (c - a)) : b - Math.sqrt((1 - u) * (b - a) * (b - c))
  }
  const { mu, sigma } = lognormalParams(s.p10, s.p90)
  return Math.exp(mu + sigma * normInv(u))
}

interface Adjust { frequency: number; severity: number }
const keep = (u: number) => Math.min(1 - 1e-12, Math.max(1e-12, u))

/** Annual aggregate losses for each run, and each scenario's share of them. */
export function simulateLosses(m: QuantModel, adjust: (s: LossScenario) => Adjust = () => ({ frequency: 1, severity: 1 }), seedOffset = 0) {
  const rand = seeded(m.seed + seedOffset), rho = m.correlation, n = m.scenarios.length
  const totals = new Float64Array(m.runs), bySc = m.scenarios.map(() => 0)
  const adj = m.scenarios.map(adjust)
  for (let r = 0; r < m.runs; r++) {
    const common = normInv(keep(rand()))
    let total = 0
    for (let i = 0; i < n; i++) {
      const s = m.scenarios[i], lambda = s.frequency * adj[i].frequency
      const u = rho > 0 ? normCdf(Math.sqrt(rho) * common + Math.sqrt(1 - rho) * normInv(keep(rand()))) : rand()
      const events = poissonInv(u, lambda)
      let loss = 0
      for (let e = 0; e < events; e++) loss += severityDraw(s.severity, keep(rand())) * adj[i].severity
      bySc[i] += loss; total += loss
    }
    totals[r] = total
  }
  return { totals, meanByScenario: bySc.map(x => x / m.runs) }
}

export interface LossMeasures { mean: number; standardError: number; median: number; p90: number; valueAtRisk: number; expectedShortfall: number; max: number; zeroShare: number }
export function measures(totals: Float64Array, confidence: number): LossMeasures {
  const s = Array.from(totals).sort((a, b) => a - b), n = s.length
  const mean = s.reduce((a, b) => a + b, 0) / n
  const sd = Math.sqrt(s.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, n - 1))
  const k = Math.min(n - 1, Math.ceil(confidence * n) - 1), valueAtRisk = s[k]
  const tail = s.slice(k)
  return { mean, standardError: sd / Math.sqrt(n), median: percentile(s, 0.5), p90: percentile(s, 0.9), valueAtRisk, expectedShortfall: tail.reduce((a, b) => a + b, 0) / tail.length, max: s[n - 1], zeroShare: s.filter(x => x === 0).length / n }
}

/** Probability that annual loss exceeds each threshold, at evenly spaced points up to `cap` (default the largest simulated loss). */
export function exceedance(totals: Float64Array, points = 40, cap?: number): { loss: number; probability: number }[] {
  const s = Array.from(totals).sort((a, b) => a - b), n = s.length, top = Math.min(cap ?? Infinity, s[n - 1])
  if (!(top > 0)) return []
  const out: { loss: number; probability: number }[] = []
  let j = 0
  for (let i = 0; i <= points; i++) {
    const x = top * i / points
    while (j < n && s[j] <= x) j++
    out.push({ loss: x, probability: (n - j) / n })
  }
  return out
}

export interface ScenarioResult { id: string; name: string; analyticMean: number; simulatedMean: number; valueAtRiskWithout: number }
export interface TreatmentResult { id: string; name: string; cost: number; meanReduction: number; netBenefit: number; valueAtRiskReduction: number }
export interface QuantResult {
  runs: number; seed: number; correlation: number; confidence: number; currency: string
  base: LossMeasures
  analyticMean: number
  /** Value at risk with the seed moved on by one, as a check on sampling error. */
  valueAtRiskReseeded: number
  stressed: LossMeasures
  treated: LossMeasures | null
  curve: { loss: number; probability: number }[]
  /** Upper end of the curve: the larger of the 99.5th percentile and expected shortfall, so one extreme year does not flatten it. */
  curveCap: number
  scenarios: ScenarioResult[]
  treatments: TreatmentResult[]
  disclosures: string[]
}

export interface QuantHeadline { currency: string; runs: number; seed: number; correlation: number; confidence: number; scenarios: number; mean: number; valueAtRisk: number; expectedShortfall: number; stressedValueAtRisk: number }
const headlines = new Map<string, QuantHeadline | null>()
/** Base and stress measures only, cached by model, for saved versions read by ONE and the board report. */
export function headline(m: QuantModel): QuantHeadline | null {
  const key = JSON.stringify(m)
  if (headlines.has(key)) return headlines.get(key)!
  let out: QuantHeadline | null = null
  if (m.scenarios.length) {
    const b = measures(simulateLosses(m).totals, m.confidence)
    const st = measures(simulateLosses(m, () => ({ frequency: m.stress.frequencyFactor, severity: m.stress.severityFactor })).totals, m.confidence)
    out = { currency: m.currency, runs: m.runs, seed: m.seed, correlation: m.correlation, confidence: m.confidence, scenarios: m.scenarios.length, mean: b.mean, valueAtRisk: b.valueAtRisk, expectedShortfall: b.expectedShortfall, stressedValueAtRisk: st.valueAtRisk }
  }
  if (headlines.size > 50) headlines.clear()
  headlines.set(key, out)
  return out
}

export function analyse(m: QuantModel): QuantResult | null {
  if (!m.scenarios.length) return null
  const base = simulateLosses(m), b = measures(base.totals, m.confidence)
  const sorted = Array.from(base.totals).sort((x, y) => x - y)
  const curveCap = Math.min(sorted[sorted.length - 1], Math.max(percentile(sorted, 0.995), b.expectedShortfall * 1.1))
  const re = measures(simulateLosses(m, undefined, 1).totals, m.confidence)
  const stressed = measures(simulateLosses(m, () => ({ frequency: m.stress.frequencyFactor, severity: m.stress.severityFactor })).totals, m.confidence)
  const treatedSims = m.scenarios.some(s => s.treatment)
  const treated = treatedSims ? measures(simulateLosses(m, s => s.treatment ? { frequency: s.treatment.frequencyFactor, severity: s.treatment.severityFactor } : { frequency: 1, severity: 1 }).totals, m.confidence) : null
  const scenarios = m.scenarios.map((s, i) => ({
    id: s.id, name: s.name, analyticMean: s.frequency * severityMean(s.severity), simulatedMean: base.meanByScenario[i],
    valueAtRiskWithout: measures(simulateLosses(m, x => x.id === s.id ? { frequency: 0, severity: 0 } : { frequency: 1, severity: 1 }).totals, m.confidence).valueAtRisk,
  }))
  const treatments = m.scenarios.filter(s => s.treatment).map(s => {
    const t = s.treatment!, only = measures(simulateLosses(m, x => x.id === s.id ? { frequency: t.frequencyFactor, severity: t.severityFactor } : { frequency: 1, severity: 1 }).totals, m.confidence)
    const meanReduction = s.frequency * severityMean(s.severity) * (1 - t.frequencyFactor * t.severityFactor)
    return { id: s.id, name: s.name, cost: t.cost, meanReduction, netBenefit: meanReduction - t.cost, valueAtRiskReduction: b.valueAtRisk - only.valueAtRisk }
  })
  const pct = Math.round(m.confidence * 1000) / 10
  return {
    runs: m.runs, seed: m.seed, correlation: m.correlation, confidence: m.confidence, currency: m.currency,
    base: b, analyticMean: scenarios.reduce((a, s) => a + s.analyticMean, 0), valueAtRiskReseeded: re.valueAtRisk, stressed, treated, curve: exceedance(base.totals, 60, curveCap), curveCap, scenarios, treatments,
    disclosures: [
      `${m.runs.toLocaleString('en-GB')} simulated years with seed ${m.seed}. The same settings reproduce the same results.`,
      m.correlation > 0 ? `Event counts share one common factor at correlation ${m.correlation}. Severities are drawn independently.` : 'Scenarios are treated as independent. Losses that tend to occur together will be understated in the tail.',
      `Value at risk is the ${pct}th percentile of annual loss; expected shortfall is the average loss at or beyond it.`,
      'Frequencies and severities are user estimates. Results are only as good as those estimates and the chosen distributions.',
      'Treatment benefits assume the stated frequency and severity factors are achieved; they are not verified effects.',
      'These money estimates are separate from the ordinal register scores, which are not added together.',
    ],
  }
}
