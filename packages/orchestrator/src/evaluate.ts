/**
 * Orchestrator: evaluates one immutable scenario revision across Strategy, Risk and Finance.
 * Version ORCH@1.0.0. Pure and deterministic: same revision content and seed give the same output hash.
 *
 * Risk-to-finance convention (applied once, so expected loss is never counted twice):
 *   base cash flows   = [-upfrontInvestment, ...option.cashflows]
 *   risk-adjusted     = base, minus control costs at t = 0 when mitigated,
 *                       minus each deduplicated exposure's residual expected loss in its impactYear.
 * Margins and revenues in option.cashflows are stated before risk losses by every case author.
 */
import type { DecisionCase, DecisionOption } from '@lumina/contracts'
import { hashOf, roundHalfEven } from '@lumina/contracts'
import {
  aggregateExposures,
  enumeratePortfolios,
  ENGINE_VERSIONS,
  irr,
  irs,
  npv,
  paybackYears,
  presentValue,
  sci,
  sefs,
  simulateLoss,
  weightedScores,
  type ExposureLine,
  type McdaRow,
} from '@lumina/engines'

export const ORCHESTRATOR_VERSION = 'ORCH@1.0.0'
export const ANALYSIS_SCHEMA_VERSION = '1.0.0'

export interface AlternativeResult {
  alternativeId: string
  optionId: string
  optionName: string
  mitigated: boolean
  capitalRequired: number
  controlCost: number
  baseCashflows: number[]
  riskAdjustedCashflows: number[]
  baseNpv: number
  riskAdjustedNpv: number
  irrKind: 'unique' | 'multiple' | 'none'
  irr: number | null
  paybackYears: number | null
  inherentEL: number
  residualEL: number
  pvResidualEL: number
  lossMean: number
  lossP95: number
  lossStandardError: number
  strategicFit: number
  sci: number
  sciClass: string
  irs: number
  irsClass: string
  sefs: number
  sefsStructural: boolean
  feasible: boolean
  violations: string[]
  warnings: string[]
  exposures: ExposureLine[]
}

export interface PortfolioResult {
  objective: string
  candidatesEvaluated: number
  best: { ids: string[]; mitigated: boolean; cost: number; riskAdjustedNpv: number; lossP95: number } | null
  topFeasible: { ids: string[]; mitigated: boolean; cost: number; riskAdjustedNpv: number; lossP95: number }[]
  bindingConstraints: string[]
  infeasibleSingles: { id: string; mitigated: boolean; reasons: string[] }[]
}

export interface Analysis {
  analysisSchemaVersion: string
  orchestratorVersion: string
  engineVersions: Record<string, string>
  caseId: string
  caseVersion: string
  revisionContentHash: string
  parameters: DecisionCase['parameters']
  criteria: DecisionCase['criteria']
  alternatives: AlternativeResult[]
  mcda: McdaRow[]
  portfolio: PortfolioResult | null
  warnings: string[]
}

export class EvaluationError extends Error {}

function unwrap<T>(r: { status: string; value?: T; reason?: string }, what: string): T {
  if (r.status !== 'ok') throw new EvaluationError(`${what}: ${r.reason ?? r.status}`)
  return r.value as T
}

function evaluateAlternative(c: DecisionCase, o: DecisionOption, mitigated: boolean, seed: number): AlternativeResult {
  const p = c.parameters
  const warnings: string[] = []
  const agg = aggregateExposures(o.risks, mitigated)
  const a = unwrap(agg, `${o.id} exposures`)
  if (agg.status === 'ok') warnings.push(...agg.warnings)
  const base = [-o.upfrontInvestment, ...o.cashflows]
  const adj = base.slice()
  adj[0] -= a.controlCost
  for (const l of a.lines) {
    if (l.impactYear > o.cashflows.length) throw new EvaluationError(`${l.riskId}: impactYear beyond option horizon`)
    adj[l.impactYear] -= l.residualEL
  }
  const baseNpv = unwrap(npv(p.discountRate, base), `${o.id} base NPV`)
  const raNpv = unwrap(npv(p.discountRate, adj), `${o.id} risk-adjusted NPV`)
  const irrR = unwrap(irr(adj), `${o.id} IRR`)
  const pb = paybackYears(adj)
  const sim = unwrap(simulateLoss(a.lines, seed, p.simulation.iterations), `${o.id} simulation`)
  const pvEL = a.lines.reduce((s, l) => s + presentValue(l.residualEL, p.discountRate, l.impactYear), 0)
  const capital = o.upfrontInvestment + a.controlCost
  const violations: string[] = []
  if (capital > p.capitalBudget + 1e-9) violations.push('capital_budget')
  if (sim.p95 > p.riskAppetiteP95 + 1e-9) violations.push('risk_appetite_p95')
  if (raNpv < 0) warnings.push('risk-adjusted NPV is negative')
  if (irrR.kind !== 'unique') warnings.push(`IRR ${irrR.kind}`)
  const signChanges = adj.filter((x) => x !== 0).reduce((n, x, i, xs) => (i > 0 && Math.sign(x) !== Math.sign(xs[i - 1]) ? n + 1 : n), 0)
  if (signChanges !== 1 || adj[0] > 0) warnings.push('non-conventional cash flows: IRR is not a reliable hurdle comparison; use NPV')
  const s = sci(o.implementation)
  const r = irs(o.implementation)
  const f = sefs(o.implementation)
  return {
    alternativeId: `${o.id}${mitigated ? '+mitigation' : ''}`,
    optionId: o.id,
    optionName: o.name,
    mitigated,
    capitalRequired: capital,
    controlCost: a.controlCost,
    baseCashflows: base,
    riskAdjustedCashflows: adj,
    baseNpv,
    riskAdjustedNpv: raNpv,
    irrKind: irrR.kind,
    irr: irrR.irr,
    paybackYears: pb.status === 'ok' ? pb.value : null,
    inherentEL: a.inherentEL,
    residualEL: a.residualEL,
    pvResidualEL: pvEL,
    lossMean: sim.mean,
    lossP95: sim.p95,
    lossStandardError: sim.standardError,
    strategicFit: o.strategicFit,
    sci: s.score,
    sciClass: s.classification,
    irs: r.score,
    irsClass: r.classification,
    sefs: f.score,
    sefsStructural: f.isStructuralRisk,
    feasible: violations.length === 0,
    violations,
    warnings,
    exposures: a.lines,
  }
}

function portfolioSearch(c: DecisionCase, alts: AlternativeResult[]): PortfolioResult {
  const p = c.parameters
  const results: PortfolioResult['topFeasible'] = []
  const all: { ids: string[]; mitigated: boolean; cost: number; value: number; p95: number; violations: string[] }[] = []
  for (const mitigated of [false, true]) {
    const items = c.options.map((o) => {
      const alt = alts.find((x) => x.optionId === o.id && x.mitigated === (mitigated && o.risks.some((r) => r.control)))
      if (!alt) throw new EvaluationError(`missing alternative for ${o.id}`)
      return { id: o.id, cost: alt.capitalRequired, value: alt.riskAdjustedNpv, requires: o.requires, excludes: o.excludes }
    })
    const cands = unwrap(enumeratePortfolios(items, p.capitalBudget), 'portfolio enumeration')
    for (const cand of cands) {
      const lines = cand.ids.flatMap((id) => alts.find((x) => x.optionId === id && x.mitigated === (mitigated && c.options.find((o) => o.id === id)!.risks.some((r) => r.control)))!.exposures)
      // deduplicate across initiatives that share the same underlying event
      const seen = new Set<string>()
      const unique = lines.filter((l) => (seen.has(l.dedupKey) ? false : (seen.add(l.dedupKey), true)))
      const sim = unwrap(simulateLoss(unique, p.simulation.seed, p.simulation.iterations), 'portfolio simulation')
      const violations = cand.violations.slice()
      if (sim.p95 > p.riskAppetiteP95 + 1e-9) violations.push('risk_appetite_p95')
      all.push({ ids: cand.ids, mitigated, cost: cand.cost, value: cand.value, p95: sim.p95, violations })
    }
  }
  const rank = (xs: typeof all) => xs.slice().sort((a, b) => b.value - a.value || a.cost - b.cost || a.ids.join().localeCompare(b.ids.join()))
  const feasible = rank(all.filter((x) => x.violations.length === 0))
  for (const x of feasible.slice(0, 5)) results.push({ ids: x.ids, mitigated: x.mitigated, cost: x.cost, riskAdjustedNpv: x.value, lossP95: x.p95 })
  const best = feasible[0] ?? null
  const binding: string[] = []
  for (const k of ['capital_budget', 'risk_appetite_p95']) {
    const relaxed = rank(all.filter((x) => x.violations.every((v) => v === k)))[0]
    if (relaxed && (!best || relaxed.value > best.value + 1e-6)) binding.push(k)
  }
  const infeasibleSingles = alts.filter((a) => !a.feasible).map((a) => ({ id: a.optionId, mitigated: a.mitigated, reasons: a.violations }))
  return {
    objective: 'maximise total risk-adjusted NPV subject to capital budget, risk appetite (P95 combined loss), requires and excludes',
    candidatesEvaluated: all.length,
    best: best ? { ids: best.ids, mitigated: best.mitigated, cost: best.cost, riskAdjustedNpv: best.value, lossP95: best.p95 } : null,
    topFeasible: results,
    bindingConstraints: binding,
    infeasibleSingles,
  }
}

/** Round every number to 6 decimal places so output hashes are stable across JavaScript engines. */
function canonicalNumbers<T>(v: T): T {
  if (typeof v === 'number') return (Number.isFinite(v) ? roundHalfEven(v, 6) : v) as T
  if (Array.isArray(v)) return v.map(canonicalNumbers) as T
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, canonicalNumbers(x)])) as T
  return v
}

export function evaluateCase(c: DecisionCase): Analysis {
  const p = c.parameters
  const alternatives: AlternativeResult[] = []
  c.options.forEach((o, i) => {
    // per-option seed offset keeps option simulations independent yet reproducible
    const seed = p.simulation.seed + i * 7919
    alternatives.push(evaluateAlternative(c, o, false, seed))
    if (o.risks.some((r) => r.control)) alternatives.push(evaluateAlternative(c, o, true, seed))
  })
  const values = alternatives.map((a) => ({
    id: a.alternativeId,
    values: { risk_adjusted_npv: a.riskAdjustedNpv, tail_loss_p95: a.lossP95, strategic_fit: a.strategicFit, implementation_readiness: a.irs },
  }))
  const m = weightedScores(values, c.criteria)
  const mcda = unwrap(m, 'MCDA')
  const warnings = m.status === 'ok' ? m.warnings.slice() : []
  const portfolio = c.selectionMode === 'portfolio' ? portfolioSearch(c, alternatives) : null
  const analysis: Analysis = {
    analysisSchemaVersion: ANALYSIS_SCHEMA_VERSION,
    orchestratorVersion: ORCHESTRATOR_VERSION,
    engineVersions: { ...ENGINE_VERSIONS, orchestrator: ORCHESTRATOR_VERSION },
    caseId: c.caseId,
    caseVersion: c.caseVersion,
    revisionContentHash: hashOf(c),
    parameters: p,
    criteria: c.criteria,
    alternatives,
    mcda,
    portfolio,
    warnings,
  }
  return canonicalNumbers(analysis)
}

export function analysisHash(a: Analysis): string {
  return hashOf(a)
}

/** Deterministic feasibility of a participant's selection against the declared constraints. */
export function assessSelection(c: DecisionCase, a: Analysis, selectedIds: string[], mitigated: boolean): { feasible: boolean; reasons: string[] } {
  const known = new Set(c.options.map((o) => o.id))
  if (selectedIds.length === 0 || selectedIds.some((id) => !known.has(id))) return { feasible: false, reasons: ['unknown or empty selection'] }
  if (c.selectionMode === 'single') {
    if (selectedIds.length !== 1) return { feasible: false, reasons: ['exactly one option must be selected'] }
    const o = c.options.find((x) => x.id === selectedIds[0])!
    const useMit = mitigated && o.risks.some((r) => r.control)
    const alt = a.alternatives.find((x) => x.optionId === o.id && x.mitigated === useMit)!
    return { feasible: alt.feasible, reasons: alt.violations }
  }
  const cost = selectedIds.reduce((s, id) => {
    const o = c.options.find((x) => x.id === id)!
    const alt = a.alternatives.find((x) => x.optionId === id && x.mitigated === (mitigated && o.risks.some((r) => r.control)))!
    return s + alt.capitalRequired
  }, 0)
  const reasons: string[] = []
  if (cost > c.parameters.capitalBudget + 1e-9) reasons.push('capital_budget')
  for (const id of selectedIds) {
    const o = c.options.find((x) => x.id === id)!
    for (const r of o.requires) if (!selectedIds.includes(r)) reasons.push(`requires:${id}->${r}`)
    for (const x of o.excludes) if (selectedIds.includes(x)) reasons.push(`excludes:${id}<->${x}`)
  }
  // appetite: reuse the deterministic simulation via a one-off evaluation of the union of exposures
  const lines = selectedIds.flatMap((id) => {
    const o = c.options.find((x) => x.id === id)!
    return a.alternatives.find((x) => x.optionId === id && x.mitigated === (mitigated && o.risks.some((r) => r.control)))!.exposures
  })
  const seen = new Set<string>()
  const unique = lines.filter((l) => (seen.has(l.dedupKey) ? false : (seen.add(l.dedupKey), true)))
  const sim = simulateLoss(unique, c.parameters.simulation.seed, c.parameters.simulation.iterations)
  if (sim.status === 'ok' && sim.value.p95 > c.parameters.riskAppetiteP95 + 1e-9) reasons.push('risk_appetite_p95')
  return { feasible: reasons.length === 0, reasons }
}

const memo = new Map<string, Analysis>()

/**
 * Memoised evaluation keyed by the canonical content hash. Safe because evaluateCase is pure and the
 * hash covers every input including the seed. Returns a deep copy so callers cannot mutate the cache.
 */
export function evaluateCaseCached(c: DecisionCase): Analysis {
  const key = hashOf(c)
  let a = memo.get(key)
  if (!a) {
    a = evaluateCase(c)
    memo.set(key, a)
  }
  return JSON.parse(JSON.stringify(a)) as Analysis
}
