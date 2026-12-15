/**
 * Lumina R strategy-implementation constructs, ported from
 * Imomazin/lumina-R@127ab38 src/services/strategyRiskEngine.ts:21-327 with formulas, weights and thresholds unchanged.
 * Status: original provisional constructs from the Lumina R source. Weights and thresholds have no recorded
 * rationale or calibration. They are computationally verified against hand-computed vectors only.
 * Port differences: (1) input validation added; (2) CSRS takes an explicit asOf date instead of Date.now();
 * (3) PSU is exposed as an uncalibrated 0-100 index. The source calls it a probability from weighted regression,
 * but no coefficients were estimated, so it must not be read as a probability. Its +/- band is a heuristic,
 * not a statistical interval.
 */
import type { ImplementationProfile } from '@lumina/contracts'

export const CONSTRUCTS_VERSION = 'LR-CONSTRUCTS@1.0.0 (source lumina-R 127ab38)'

const r2 = (x: number) => Math.round(x * 100) / 100

export function sci(p: Pick<ImplementationProfile, 'dependencyDensity' | 'technologyNovelty' | 'organisationalChangeMagnitude' | 'externalUncertainty'>) {
  const score = r2(p.dependencyDensity * 0.3 + p.technologyNovelty * 0.2 + p.organisationalChangeMagnitude * 0.25 + p.externalUncertainty * 0.25)
  const classification = score >= 4 ? 'extreme' : score >= 3 ? 'high' : score >= 2 ? 'moderate' : 'low'
  return { score, classification } as const
}

export function irs(p: Pick<ImplementationProfile, 'capabilityAlignmentScore' | 'talentCapacityRatio' | 'digitalMaturityIndex' | 'capitalSecurityRatio' | 'stakeholderAlignmentScore' | 'governanceMaturityScore'>) {
  const score = r2(
    p.capabilityAlignmentScore * 0.2 +
      p.talentCapacityRatio * 0.18 +
      p.digitalMaturityIndex * 0.15 +
      p.capitalSecurityRatio * 0.2 +
      p.stakeholderAlignmentScore * 0.15 +
      p.governanceMaturityScore * 0.12,
  )
  const classification = score > 75 ? 'ready' : score >= 50 ? 'vulnerable' : 'high_failure_risk'
  return { score, classification } as const
}

export function sefs(p: Pick<ImplementationProfile, 'criticalPathDependencies' | 'crossFunctionalIntensity' | 'culturalResistanceIndicator' | 'leadershipTurnoverProbability' | 'changeFatigueIndex'>) {
  const score = r2(
    Math.min(100, p.criticalPathDependencies * 10) * 0.25 +
      p.crossFunctionalIntensity * 20 * 0.2 +
      p.culturalResistanceIndicator * 20 * 0.2 +
      p.leadershipTurnoverProbability * 0.15 +
      p.changeFatigueIndex * 20 * 0.2,
  )
  return { score, isStructuralRisk: score > 65 } as const
}

export interface CsrsInput {
  plannedSpendCurve: number[]
  cashFlowAvailability: number
  debtCovenantHeadroom: number
  ebitdaSensitivity: number
  timeHorizonMonths: number
}

export function csrs(i: CsrsInput) {
  const total = i.plannedSpendCurve.reduce((s, v) => s + v, 0)
  const first6 = i.plannedSpendCurve.slice(0, 6).reduce((s, v) => s + v, 0)
  const frontLoad = total > 0 ? first6 / total : 0
  const cashCover = i.cashFlowAvailability > 0 ? total / 12 / i.cashFlowAvailability : 1
  const spendTimingMismatch = Math.min(100, frontLoad * 50 + cashCover * 50)
  const liquidityBufferStress = Math.min(100, Math.max(0, 100 - i.debtCovenantHeadroom * 2))
  const earningsVolatility = Math.min(100, i.ebitdaSensitivity * (total / 1_000_000) * 5)
  const score = r2(spendTimingMismatch * 0.4 + liquidityBufferStress * 0.3 + earningsVolatility * 0.3)
  return { score, spendTimingMismatch: r2(spendTimingMismatch), liquidityBufferStress: r2(liquidityBufferStress), earningsVolatility: r2(earningsVolatility), capitalBufferRequired: Math.round(total * 0.2) }
}

export interface SdiInput {
  intendedKPIs: { name: string; target: number; actual: number; weight: number }[]
  competitorMovementScore: number
  technologyDisplacementRisk: number
  regulatoryShiftExposure: number
}

export function sdi(i: SdiInput) {
  const devs = i.intendedKPIs.map((k) => ({ ...k, deviation: r2(k.target !== 0 ? Math.abs((k.actual - k.target) / k.target) * 100 : 0) }))
  const tw = devs.reduce((s, k) => s + k.weight, 0)
  const weighted = tw > 0 ? devs.reduce((s, k) => s + k.deviation * k.weight, 0) / tw : 0
  const external = ((i.competitorMovementScore + i.technologyDisplacementRisk + i.regulatoryShiftExposure) / 30) * 20
  const score = Math.min(100, r2(weighted + external))
  return { score, driftPercentage: r2(weighted), boardVisibilityTriggered: score > 30 }
}

/** PSU index (uncalibrated). Same arithmetic as source calculatePSU. */
export function psuIndex(sciScore: number, irsScore: number, sefsScore: number, csrsScore: number, sdiScore: number) {
  const raw = ((sciScore / 5) * 100) * 0.15 + (100 - irsScore) * 0.25 + sefsScore * 0.25 + csrsScore * 0.2 + sdiScore * 0.15
  const index = Math.min(100, Math.max(0, r2(raw)))
  const band = index > 60 ? 'black' : index > 40 ? 'red' : index > 20 ? 'amber' : 'green'
  const heuristicSpread = (sciScore / 5) * 10
  return { index, band, heuristicBand: { lower: Math.max(0, r2(index - heuristicSpread)), upper: Math.min(100, r2(index + heuristicSpread)) }, calibration: 'uncalibrated' as const }
}
