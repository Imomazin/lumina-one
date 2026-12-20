/**
 * Strategic option development and portfolio analysis for Lumina S.
 *
 * Scores are user-assessed ordinal ratings from 1 to 5 against user-defined
 * criteria. A criterion marked "lower is better" (cost, risk) is reversed
 * (6 − rating) before weighting, so every adjusted rating reads "higher is
 * preferred". The weighted score is an ordinal preference index on the same
 * 1 to 5 scale. It is not a probability or a value estimate, and the low and
 * high ratings are the assessor's stated range, not a statistical interval.
 */
import { z } from 'zod'

export const horizons = ['Core', 'Adjacent', 'Transformational'] as const
export const linkKinds = ['exclusive', 'complementary', 'requires'] as const
export type Horizon = typeof horizons[number]
export type LinkKind = typeof linkKinds[number]

const rating = z.number().int().min(1).max(5)
const id = z.string().min(1)

export const criterionSchema = z.object({
  id,
  name: z.string().trim().min(1, 'Name the criterion').max(80),
  lowerIsBetter: z.boolean(),
  description: z.string().max(500),
})

export const scoreSchema = z.object({ value: rating, low: rating, high: rating })
  .refine(s => s.low <= s.value && s.value <= s.high, 'Low must not exceed the rating and high must not be below it')

export const optionSchema = z.object({
  id,
  name: z.string().trim().min(1, 'Name the option').max(120),
  horizon: z.enum(horizons),
  rationale: z.string().max(2000),
  evidence: z.string().max(2000),
  resources: z.number().finite().min(0),
  financial: z.string().max(1000),
  timing: z.string().max(200),
  dependencies: z.string().max(1000),
  opportunityCost: z.string().max(1000),
  competitiveResponse: z.string().max(1000),
  riskAssumptions: z.string().max(1000),
  implementation: z.string().max(1000),
  scores: z.record(z.string(), scoreSchema),
})

export const linkSchema = z.object({ id, a: id, b: id, kind: z.enum(linkKinds) })
  .refine(l => l.a !== l.b, 'An option cannot be linked to itself')

export const policySchema = z.object({
  id,
  name: z.string().trim().min(1, 'Name the policy').max(80),
  weights: z.record(z.string(), z.number().finite().min(0).max(100)),
})

export const portfolioSchema = z.object({
  criteria: z.array(criterionSchema).min(1).max(10),
  options: z.array(optionSchema).max(16),
  links: z.array(linkSchema).max(60),
  policies: z.array(policySchema).min(1).max(8),
  activePolicy: id,
  resourceLimit: z.number().finite().min(0),
  resourceUnit: z.string().trim().min(1).max(20),
}).superRefine((p, ctx) => {
  const crit = new Set(p.criteria.map(c => c.id)), opts = new Set(p.options.map(o => o.id))
  if (!p.policies.some(x => x.id === p.activePolicy)) ctx.addIssue({ code: 'custom', message: 'Active policy not found' })
  for (const o of p.options) for (const c of crit) if (!o.scores[c]) ctx.addIssue({ code: 'custom', message: `${o.name} has no rating for every criterion` })
  for (const l of p.links) if (!opts.has(l.a) || !opts.has(l.b)) ctx.addIssue({ code: 'custom', message: 'A link refers to a missing option' })
})

export type Criterion = z.infer<typeof criterionSchema>
export type Score = z.infer<typeof scoreSchema>
export type StrategicOption = z.infer<typeof optionSchema>
export type Link = z.infer<typeof linkSchema>
export type Policy = z.infer<typeof policySchema>
export type Portfolio = z.infer<typeof portfolioSchema>

/** Default criteria match the existing opportunity assessment so the two remain comparable. */
export function emptyPortfolio(): Portfolio {
  return {
    criteria: [
      { id: 'attractiveness', name: 'Market attractiveness', lowerIsBetter: false, description: '' },
      { id: 'capability', name: 'Organisational capability', lowerIsBetter: false, description: '' },
      { id: 'feasibility', name: 'Execution feasibility', lowerIsBetter: false, description: '' },
    ],
    options: [],
    links: [],
    policies: [{ id: 'balanced', name: 'Balanced', weights: { attractiveness: 40, capability: 30, feasibility: 30 } }],
    activePolicy: 'balanced',
    resourceLimit: 0,
    resourceUnit: '£m',
  }
}

export function blankOption(criteria: Criterion[], idValue: string, name: string): StrategicOption {
  return {
    id: idValue, name, horizon: 'Core', rationale: '', evidence: '', resources: 0, financial: '', timing: '', dependencies: '',
    opportunityCost: '', competitiveResponse: '', riskAssumptions: '', implementation: '',
    scores: Object.fromEntries(criteria.map(c => [c.id, { value: 3, low: 3, high: 3 }])),
  }
}

/** Weights normalised to sum to one over the given criteria. Equal weights when all are zero. */
export function normalise(criteria: Criterion[], weights: Record<string, number>): Record<string, number> {
  const total = criteria.reduce((a, c) => a + (weights[c.id] ?? 0), 0)
  return Object.fromEntries(criteria.map(c => [c.id, total > 0 ? (weights[c.id] ?? 0) / total : 1 / criteria.length]))
}

const adjust = (c: Criterion, v: number) => (c.lowerIsBetter ? 6 - v : v)

export function weightedScore(o: StrategicOption, criteria: Criterion[], weights: Record<string, number>, which: 'value' | 'low' | 'high' = 'value'): number {
  const w = normalise(criteria, weights)
  return criteria.reduce((a, c) => {
    const s = o.scores[c.id]
    // For a reversed criterion the pessimistic adjusted rating comes from the high end of the stated range
    const v = which === 'value' ? s.value : (which === 'low') !== c.lowerIsBetter ? s.low : s.high
    return a + w[c.id] * adjust(c, v)
  }, 0)
}

export interface Ranked { id: string; name: string; score: number; low: number; high: number; rank: number }

export function rank(options: StrategicOption[], criteria: Criterion[], weights: Record<string, number>): Ranked[] {
  const rows = options.map(o => ({ id: o.id, name: o.name, score: weightedScore(o, criteria, weights), low: weightedScore(o, criteria, weights, 'low'), high: weightedScore(o, criteria, weights, 'high'), rank: 0 }))
  rows.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
  rows.forEach((r, j) => { r.rank = j > 0 && Math.abs(r.score - rows[j - 1].score) < 1e-9 ? rows[j - 1].rank : j + 1 })
  return rows
}

/** Options that are no better on any criterion and worse on at least one, whatever the weights. */
export function dominated(options: StrategicOption[], criteria: Criterion[]): { id: string; by: string[] }[] {
  const out: { id: string; by: string[] }[] = []
  for (const b of options) {
    const by = options.filter(a => a.id !== b.id && criteria.every(c => adjust(c, a.scores[c.id].value) >= adjust(c, b.scores[c.id].value))
      && criteria.some(c => adjust(c, a.scores[c.id].value) > adjust(c, b.scores[c.id].value))).map(a => a.id)
    if (by.length) out.push({ id: b.id, by })
  }
  return out
}

export interface Sensitivity {
  criterion: string
  /** Leaders as this criterion's weight runs from 0% to 100%, other weights keeping their relative proportions. */
  points: { weight: number; leaders: string[] }[]
  /** Weights (percent) at which the leader changes. */
  reversals: number[]
}

export function sensitivity(options: StrategicOption[], criteria: Criterion[], weights: Record<string, number>, step = 5): Sensitivity[] {
  if (!options.length) return []
  const base = normalise(criteria, weights)
  return criteria.map(c => {
    const restTotal = criteria.filter(x => x.id !== c.id).reduce((a, x) => a + base[x.id], 0)
    const points: { weight: number; leaders: string[] }[] = []
    for (let w = 0; w <= 100; w += step) {
      const ws = Object.fromEntries(criteria.map(x => [x.id, x.id === c.id ? w : restTotal > 0 ? base[x.id] / restTotal * (100 - w) : (100 - w) / Math.max(1, criteria.length - 1)]))
      const scores = options.map(o => weightedScore(o, criteria, ws))
      const top = Math.max(...scores)
      points.push({ weight: w, leaders: options.filter((_, j) => Math.abs(scores[j] - top) < 1e-9).map(o => o.id) })
    }
    const reversals = points.slice(1).filter((p, j) => p.leaders.join('|') !== points[j].leaders.join('|')).map(p => p.weight)
    return { criterion: c.id, points, reversals }
  })
}

/** Leaders under every saved policy. */
export function policyLeaders(p: Portfolio): { policy: string; leaders: string[] }[] {
  return p.policies.map(x => {
    const r = rank(p.options, p.criteria, x.weights)
    return { policy: x.id, leaders: r.filter(y => y.rank === 1).map(y => y.id) }
  })
}

export interface Selection {
  chosen: string[]
  score: number
  resources: number
  /** Options left out only because of the resource limit or links. */
  excluded: { id: string; reason: string }[]
  feasible: boolean
}

/** True when a set of option ids respects every exclusive and requires link. */
export function respectsLinks(ids: Set<string>, links: Link[]): string | null {
  for (const l of links) {
    if (l.kind === 'exclusive' && ids.has(l.a) && ids.has(l.b)) return 'exclusive'
    if (l.kind === 'requires' && ids.has(l.a) && !ids.has(l.b)) return 'requires'
  }
  return null
}

/**
 * Best set of options under the resource limit and the links, by total
 * weighted score (a ranking aid over ordinal scores, not a value estimate).
 * Ties go to the set using fewer resources, then fewer options.
 * Exhaustive over all subsets; the schema caps options at 16.
 */
export function selectPortfolio(p: Portfolio, weights: Record<string, number> = activeWeights(p)): Selection {
  const opts = p.options
  const scores = opts.map(o => weightedScore(o, p.criteria, weights))
  let best = { mask: 0, score: 0, resources: 0, count: 0 }
  for (let mask = 1; mask < 1 << opts.length; mask++) {
    let res = 0, sc = 0, count = 0
    const ids = new Set<string>()
    for (let j = 0; j < opts.length; j++) if (mask & (1 << j)) { res += opts[j].resources; sc += scores[j]; count++; ids.add(opts[j].id) }
    if (res > p.resourceLimit + 1e-9 || respectsLinks(ids, p.links)) continue
    const better = sc > best.score + 1e-9 || (Math.abs(sc - best.score) <= 1e-9 && (res < best.resources - 1e-9 || (Math.abs(res - best.resources) <= 1e-9 && count < best.count)))
    if (better) best = { mask, score: sc, resources: res, count }
  }
  const chosen = opts.filter((_, j) => best.mask & (1 << j)).map(o => o.id)
  const chosenSet = new Set(chosen)
  const excluded = opts.filter(o => !chosenSet.has(o.id)).map(o => {
    const withIt = new Set([...chosen, o.id])
    const link = respectsLinks(withIt, p.links)
    const reason = link === 'exclusive' ? 'Mutually exclusive with a chosen option'
      : link === 'requires' ? 'Requires an option that is not chosen'
      : best.resources + o.resources > p.resourceLimit + 1e-9 ? 'Exceeds the remaining resource limit'
      : 'Not part of the highest-scoring combination'
    return { id: o.id, reason }
  })
  return { chosen, score: best.score, resources: best.resources, excluded, feasible: chosen.length > 0 }
}

export function activeWeights(p: Portfolio): Record<string, number> {
  return (p.policies.find(x => x.id === p.activePolicy) ?? p.policies[0]).weights
}

export interface Balance {
  byHorizon: { horizon: Horizon; resources: number; share: number; count: number }[]
  /** Herfindahl–Hirschman index of resource shares across horizons, 0 to 1 (1 = all in one horizon). */
  concentration: number | null
}

export function balance(options: StrategicOption[], ids?: string[]): Balance {
  const set = ids ? new Set(ids) : null
  const chosen = options.filter(o => !set || set.has(o.id))
  const total = chosen.reduce((a, o) => a + o.resources, 0)
  const byHorizon = horizons.map(h => {
    const xs = chosen.filter(o => o.horizon === h)
    const resources = xs.reduce((a, o) => a + o.resources, 0)
    return { horizon: h, resources, share: total > 0 ? resources / total : 0, count: xs.length }
  })
  return { byHorizon, concentration: total > 0 ? byHorizon.reduce((a, x) => a + x.share ** 2, 0) : null }
}

/** Links that conflict: two options both exclusive and required by each other, or cycles of requirements. */
export function linkWarnings(p: Portfolio): string[] {
  const name = (i: string) => p.options.find(o => o.id === i)?.name ?? i
  const out: string[] = []
  const requires = p.links.filter(l => l.kind === 'requires')
  for (const l of requires) {
    if (p.links.some(x => x.kind === 'exclusive' && ((x.a === l.a && x.b === l.b) || (x.a === l.b && x.b === l.a)))) out.push(`${name(l.a)} requires ${name(l.b)} but they are also marked mutually exclusive, so ${name(l.a)} can never be chosen.`)
  }
  const seen = new Set<string>()
  for (let i = 0; i < p.links.length; i++) for (let j = i + 1; j < p.links.length; j++) {
    const x = p.links[i], y = p.links[j]
    const key = [x.a, x.b].sort().join('|')
    if (key === [y.a, y.b].sort().join('|') && x.kind === y.kind && x.kind !== 'requires' && !seen.has(key + x.kind)) { seen.add(key + x.kind); out.push(`${name(x.a)} and ${name(x.b)} are linked twice as ${x.kind}.`) }
  }
  return out
}

/** Converts the existing three-criterion opportunity list into options. */
export function fromOpportunities(items: { id: string; name: string; attractiveness: number; capability: number; feasibility: number; evidence: string }[], marketWeight: number): Portfolio {
  const p = emptyPortfolio()
  return {
    ...p,
    options: items.map(o => ({
      ...blankOption(p.criteria, o.id, o.name),
      evidence: o.evidence,
      scores: { attractiveness: { value: o.attractiveness, low: o.attractiveness, high: o.attractiveness }, capability: { value: o.capability, low: o.capability, high: o.capability }, feasibility: { value: o.feasibility, low: o.feasibility, high: o.feasibility } },
    })),
    policies: [{ id: 'market', name: `Market weight ${marketWeight}%`, weights: { attractiveness: marketWeight, capability: (100 - marketWeight) / 2, feasibility: (100 - marketWeight) / 2 } }],
    activePolicy: 'market',
  }
}

export interface PortfolioSummary {
  policy: string
  ranked: { name: string; score: number; low: number; high: number; horizon: Horizon; resources: number }[]
  dominated: { name: string; by: string[] }[]
  chosen: string[]
  chosenScore: number
  resources: number
  resourceLimit: number
  resourceUnit: string
  reversals: { criterion: string; weights: number[] }[]
  policyLeaders: { policy: string; leaders: string[] }[]
  concentration: number | null
}

export function summarisePortfolio(p: Portfolio): PortfolioSummary {
  const name = (i: string) => p.options.find(o => o.id === i)?.name ?? i
  const weights = activeWeights(p)
  const sel = selectPortfolio(p, weights)
  return {
    policy: (p.policies.find(x => x.id === p.activePolicy) ?? p.policies[0]).name,
    ranked: rank(p.options, p.criteria, weights).map(r => { const o = p.options.find(x => x.id === r.id)!; return { name: r.name, score: r.score, low: r.low, high: r.high, horizon: o.horizon, resources: o.resources } }),
    dominated: dominated(p.options, p.criteria).map(d => ({ name: name(d.id), by: d.by.map(name) })),
    chosen: sel.chosen.map(name),
    chosenScore: sel.score,
    resources: sel.resources,
    resourceLimit: p.resourceLimit,
    resourceUnit: p.resourceUnit,
    reversals: sensitivity(p.options, p.criteria, weights).filter(s => s.reversals.length).map(s => ({ criterion: p.criteria.find(c => c.id === s.criterion)!.name, weights: s.reversals })),
    policyLeaders: policyLeaders(p).map(x => ({ policy: p.policies.find(y => y.id === x.policy)!.name, leaders: x.leaders.map(name) })),
    concentration: balance(p.options, sel.chosen).concentration,
  }
}
