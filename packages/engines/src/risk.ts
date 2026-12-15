/**
 * Risk engine (canonical). Version RISK@1.0.0.
 * Expected loss uses the simple formulation EL = p x impact and residual = EL x (1 - control reduction)
 * (brief section 19). It is one formulation among several and is labelled as such in the model registry.
 * Simulation treats deduplicated exposures as independent Bernoulli events; that independence is an assumption.
 */
import type { RiskExposure } from '@lumina/contracts'
import { EngineResult, invalid, ok } from './result'
import { createRng, RNG_VERSION } from './rng'

export const RISK_ENGINE_VERSION = 'RISK@1.0.0'

export function expectedLoss(probability: number, impact: number): EngineResult<number> {
  if (!Number.isFinite(probability) || probability < 0 || probability > 1) return invalid('probability must be in [0, 1]')
  if (!Number.isFinite(impact) || impact < 0) return invalid('impact must be a non-negative finite amount')
  return ok(probability * impact)
}

export function residualLoss(inherent: number, reduction: number): EngineResult<number> {
  if (!Number.isFinite(inherent) || inherent < 0) return invalid('inherent loss must be non-negative')
  if (!Number.isFinite(reduction) || reduction < 0 || reduction > 1) return invalid('reduction must be in [0, 1]')
  return ok(inherent * (1 - reduction))
}

export interface ExposureLine {
  riskId: string
  dedupKey: string
  probability: number
  impact: number
  impactYear: number
  reduction: number
  inherentEL: number
  residualEL: number
  controlCost: number
}

export interface Aggregation {
  lines: ExposureLine[]
  duplicatesRemoved: string[]
  inherentEL: number
  residualEL: number
  controlCost: number
}

/**
 * Aggregates exposures after removing duplicates that share a dedupKey.
 * The first exposure for a key is kept; the rest are reported in duplicatesRemoved and contribute nothing.
 */
export function aggregateExposures(risks: readonly RiskExposure[], mitigated: boolean): EngineResult<Aggregation> {
  const seen = new Set<string>()
  const lines: ExposureLine[] = []
  const duplicatesRemoved: string[] = []
  for (const r of risks) {
    if (seen.has(r.dedupKey)) {
      duplicatesRemoved.push(r.id)
      continue
    }
    seen.add(r.dedupKey)
    const el = expectedLoss(r.probability, r.impact)
    if (el.status !== 'ok') return invalid(`${r.id}: ${el.status === 'invalid' ? el.reason : 'undefined'}`)
    const reduction = mitigated && r.control ? r.control.reduction : 0
    const res = residualLoss(el.value, reduction)
    if (res.status !== 'ok') return invalid(`${r.id}: residual failed`)
    lines.push({
      riskId: r.id,
      dedupKey: r.dedupKey,
      probability: r.probability,
      impact: r.impact,
      impactYear: r.impactYear,
      reduction,
      inherentEL: el.value,
      residualEL: res.value,
      controlCost: mitigated && r.control ? r.control.cost : 0,
    })
  }
  const sum = (k: keyof ExposureLine) => lines.reduce((s, l) => s + (l[k] as number), 0)
  return ok(
    { lines, duplicatesRemoved, inherentEL: sum('inherentEL'), residualEL: sum('residualEL'), controlCost: sum('controlCost') },
    duplicatesRemoved.length ? [`Removed duplicate exposures: ${duplicatesRemoved.join(', ')}`] : [],
  )
}

export interface LossSimulation {
  generator: string
  seed: number
  iterations: number
  mean: number
  p50: number
  p90: number
  p95: number
  p99: number
  max: number
  /** Standard error of the simulated mean; a convergence indicator. */
  standardError: number
  /** Analytical mean for comparison (sum of residual EL). */
  analyticalMean: number
}

/**
 * Monte Carlo of combined loss. Mitigation scales probability by (1 - reduction) so that the
 * simulated mean converges to the residual EL used elsewhere; impact severity is unchanged.
 */
export function simulateLoss(lines: readonly ExposureLine[], seed: number, iterations: number): EngineResult<LossSimulation> {
  if (!Number.isInteger(iterations) || iterations < 100) return invalid('iterations must be an integer >= 100')
  const rng = createRng(seed)
  const losses = new Float64Array(iterations)
  let sum = 0
  let sumSq = 0
  for (let i = 0; i < iterations; i++) {
    let loss = 0
    for (const l of lines) {
      if (rng() < l.probability * (1 - l.reduction)) loss += l.impact
    }
    losses[i] = loss
    sum += loss
    sumSq += loss * loss
  }
  const sorted = Array.from(losses).sort((a, b) => a - b)
  const q = (p: number) => sorted[Math.min(sorted.length - 1, Math.ceil(p * sorted.length) - 1)]
  const mean = sum / iterations
  const variance = Math.max(0, sumSq / iterations - mean * mean)
  return ok({
    generator: RNG_VERSION,
    seed,
    iterations,
    mean,
    p50: q(0.5),
    p90: q(0.9),
    p95: q(0.95),
    p99: q(0.99),
    max: sorted[sorted.length - 1],
    standardError: Math.sqrt(variance / iterations),
    analyticalMean: lines.reduce((s, l) => s + l.residualEL, 0),
  })
}
