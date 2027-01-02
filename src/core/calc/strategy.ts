/**
 * Opportunity scoring shared by Lumina S and Lumina ONE.
 *
 * Each opportunity carries three user-assessed ordinal scores from 1 to 5.
 * The weighted score puts `marketWeight` percent on attractiveness and splits the
 * remainder equally between capability and feasibility. The result is an ordinal
 * preference score on the same 1 to 5 scale. It is not a probability.
 */
export interface Opportunity { id: string; name: string; attractiveness: number; capability: number; feasibility: number; evidence: string }

export function opportunityScore(o: Opportunity, marketWeight: number): number {
  return o.attractiveness * marketWeight / 100 + (o.capability + o.feasibility) * (100 - marketWeight) / 200
}

export function rankOpportunities(items: Opportunity[], marketWeight: number): (Opportunity & { score: number })[] {
  return items.map(o => ({ ...o, score: opportunityScore(o, marketWeight) })).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
}

/** Leaders (ties included) at each market weight from 0 to 100 in the given step. */
export function leadersByWeight(items: Opportunity[], step = 10): { weight: number; leaders: string[] }[] {
  if (!items.length) return []
  const out: { weight: number; leaders: string[] }[] = []
  for (let w = 0; w <= 100; w += step) {
    const scores = items.map(o => opportunityScore(o, w))
    const top = Math.max(...scores)
    out.push({ weight: w, leaders: items.filter((_, i) => Math.abs(scores[i] - top) < 1e-9).map(o => o.name) })
  }
  return out
}

/** Weights at which the leading option changes. An empty list means the ranking leader is stable across all weights. */
export function rankReversals(items: Opportunity[], step = 10): number[] {
  const series = leadersByWeight(items, step)
  return series.slice(1).filter((p, i) => p.leaders.join('|') !== series[i].leaders.join('|')).map(p => p.weight)
}
