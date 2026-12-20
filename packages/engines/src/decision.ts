/**
 * Decision analysis. Version DEC@1.0.0.
 * Weighted-sum MCDA with min-max normalisation over the alternatives compared, and exhaustive search for
 * capital-constrained portfolio selection. Results state the objective and constraints; the top weighted
 * score is "highest under stated weights", never "optimal decision".
 */
import { EngineResult, invalid, ok } from './result'

export const DECISION_ENGINE_VERSION = 'DEC@1.0.0'

export interface CriterionSpec {
  id: string
  direction: 'max' | 'min'
  weight: number
}

export interface McdaRow {
  alternativeId: string
  normalised: Record<string, number>
  score: number
  rank: number
}

export function weightedScores(
  alternatives: readonly { id: string; values: Record<string, number> }[],
  criteria: readonly CriterionSpec[],
): EngineResult<McdaRow[]> {
  if (alternatives.length === 0) return invalid('no alternatives')
  const totalW = criteria.reduce((s, c) => s + c.weight, 0)
  if (!(totalW > 0)) return invalid('criterion weights must sum to more than zero')
  for (const a of alternatives) for (const c of criteria) if (!Number.isFinite(a.values[c.id])) return invalid(`${a.id} has no finite value for ${c.id}`)
  const warnings: string[] = []
  const rows = alternatives.map((a) => ({ alternativeId: a.id, normalised: {} as Record<string, number>, score: 0, rank: 0 }))
  for (const c of criteria) {
    const vals = alternatives.map((a) => a.values[c.id])
    const min = Math.min(...vals)
    const max = Math.max(...vals)
    alternatives.forEach((a, i) => {
      // identical values carry no discriminating information: every alternative gets 1
      const n = max === min ? 1 : c.direction === 'max' ? (a.values[c.id] - min) / (max - min) : (max - a.values[c.id]) / (max - min)
      rows[i].normalised[c.id] = n
      rows[i].score += (c.weight / totalW) * n
    })
    if (max === min) warnings.push(`${c.id} does not vary across alternatives`)
  }
  const order = rows.slice().sort((a, b) => b.score - a.score || a.alternativeId.localeCompare(b.alternativeId))
  order.forEach((r, i) => (r.rank = i + 1))
  return ok(rows, warnings)
}

export interface PortfolioItem {
  id: string
  cost: number
  value: number
  requires: string[]
  excludes: string[]
}

export interface PortfolioCandidate {
  ids: string[]
  cost: number
  value: number
  feasible: boolean
  violations: string[]
}

/** Enumerates every subset (n <= 16) and checks budget, requires and excludes plus an optional extra check. */
export function enumeratePortfolios(
  items: readonly PortfolioItem[],
  budget: number,
  extraCheck?: (ids: string[]) => string[],
): EngineResult<PortfolioCandidate[]> {
  if (items.length > 16) return invalid('exhaustive search is limited to 16 items')
  if (!Number.isFinite(budget) || budget < 0) return invalid('budget must be non-negative')
  const out: PortfolioCandidate[] = []
  const n = items.length
  for (let mask = 1; mask < 1 << n; mask++) {
    const chosen = items.filter((_, i) => mask & (1 << i))
    const ids = chosen.map((c) => c.id)
    const cost = chosen.reduce((s, c) => s + c.cost, 0)
    const value = chosen.reduce((s, c) => s + c.value, 0)
    const violations: string[] = []
    if (cost > budget + 1e-9) violations.push('capital_budget')
    for (const c of chosen) {
      for (const r of c.requires) if (!ids.includes(r)) violations.push(`requires:${c.id}->${r}`)
      for (const x of c.excludes) if (ids.includes(x)) violations.push(`excludes:${c.id}<->${x}`)
    }
    if (extraCheck) violations.push(...extraCheck(ids))
    out.push({ ids, cost, value, feasible: violations.length === 0, violations })
  }
  return ok(out)
}
