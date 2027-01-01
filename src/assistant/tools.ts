/**
 * Typed analytical tools for the Lumina AI Assistant.
 *
 * Every number the assistant reports must come from one of these tools. Each
 * tool validates its input with zod, runs an existing deterministic engine from
 * src/core/calc, and returns a result that carries its provenance: which record
 * and version it read, which engine produced the figures, and which inputs were
 * assumptions supplied in the conversation.
 *
 * Only `propose_intervention` describes a change, and it writes nothing. The
 * person approves a proposal in the interface, which then saves it with their
 * own permissions.
 */
import { z } from 'zod'
import { loadPillar, scenariosIn, type WorkspaceContext, type LoadedPillar } from './context'
import { appraise, irrLabel, npv, type Appraisal } from '../core/calc/appraisal'
import { analyse, type QuantModel } from '../core/calc/quantRisk'
import { aboveAppetite, limitFor, score, type Register } from '../core/calc/risk'
import { leadersByWeight, type Opportunity } from '../core/calc/strategy'
import type { Pillar, RiskOutput, StrategyOutput, FinanceOutput } from '../core/pillarOutputs'

export type ToolKind = 'read' | 'calculate' | 'propose'

export interface Provenance {
  dataset: string
  /** Record and version read, as `dossier/<id>/version/<id>`, or null for a calculation on conversation inputs only. */
  source: string | null
  versionState: string | null
  engine: string
  /** Inputs supplied in the conversation rather than read from a saved record. */
  assumptions: string[]
}

export interface ToolOutput { ok: true; data: unknown; provenance: Provenance; missing: string[] }
export interface ToolError { ok: false; error: string; missing: string[] }
export type ToolResult = ToolOutput | ToolError

export interface Proposal {
  id: string
  title: string
  problem: string
  pillar: Pillar | 'one'
  evidence: string[]
  owner: string
  due: string
  measure: string
  baseline: string
  target: string
  reviewDate: string
  dataset: string
  scenarioId: string | null
  state: 'Awaiting approval'
}

export interface ToolDefinition<S extends z.ZodType = z.ZodType> {
  name: string
  kind: ToolKind
  description: string
  input: S
  run: (input: z.infer<S>, ctx: WorkspaceContext) => ToolResult
}

const r = (v: number | null | undefined, dp = 3) => v === null || v === undefined || !Number.isFinite(v) ? null : Math.round(v * 10 ** dp) / 10 ** dp
const sourceOf = (p: LoadedPillar) => `dossier/${p.dossierId}/version/${p.evidenceId}`
const prov = (ctx: WorkspaceContext, p: LoadedPillar | null, engine: string, assumptions: string[] = []): Provenance =>
  ({ dataset: ctx.label, source: p ? sourceOf(p) : null, versionState: p?.state ?? null, engine, assumptions })
const none = (ctx: WorkspaceContext, pillar: Pillar): ToolError => ({
  ok: false,
  error: `No saved ${pillar} version exists for scenario ${ctx.scenarioId ?? '(none)'} in ${ctx.label}.`,
  missing: [`Save a ${pillar} model version for this scenario in Lumina ${pillar === 'strategy' ? 'S' : pillar === 'risk' ? 'R' : 'F'}, then approve it.`],
})

const empty = z.strictObject({})

const overview: ToolDefinition<typeof empty> = {
  name: 'get_workspace_overview', kind: 'read', input: empty,
  description: 'Lists the organisation, the active scenario and which Strategy, Risk and Finance versions exist, with their approval state and record identifiers. Call this first to learn what evidence is available.',
  run: (_i, ctx) => {
    const pillars = (['strategy', 'risk', 'finance'] as const).map(p => {
      const v = loadPillar(ctx, p)
      return v ? { pillar: p, state: v.state, source: sourceOf(v), name: v.dossierName, savedAt: v.savedAt } : { pillar: p, state: 'Missing', source: null, name: null, savedAt: null }
    })
    const missing = pillars.filter(p => p.state === 'Missing').map(p => `No ${p.pillar} version for this scenario.`)
      .concat(pillars.filter(p => p.state === 'Awaiting approval').map(p => `The ${p.pillar} version is awaiting approval, so its figures are not yet approved for decisions.`))
    return { ok: true, data: { organisation: ctx.organisation, scenarioId: ctx.scenarioId, scenarios: scenariosIn(ctx.records), asOf: ctx.asOf.toISOString().slice(0, 10), pillars }, provenance: prov(ctx, null, 'context/loadPillar'), missing }
  },
}

const strategyAnalysis: ToolDefinition<typeof empty> = {
  name: 'get_strategy_analysis', kind: 'calculate', input: empty,
  description: 'Ranks the strategic options in the saved Strategy version by weighted score (user-rated attractiveness, capability and feasibility, each 1 to 5) and reports the market weights at which the leading option changes.',
  run: (_i, ctx) => {
    const v = loadPillar(ctx, 'strategy'); if (!v) return none(ctx, 'strategy')
    const out = v.output as StrategyOutput
    const items = v.values['1'] as Opportunity[]
    const missing = items.length ? [] : ['No strategic options have been entered.']
    if (items.some(o => !o.evidence.trim())) missing.push('Some options have no supporting evidence recorded.')
    return {
      ok: true, provenance: prov(ctx, v, 'calc/strategy.rankOpportunities'), missing,
      data: {
        scale: 'Ordinal preference score from 1 to 5. Not a probability.',
        marketWeightPercent: out.marketWeight,
        ranked: out.ranked.map(o => ({ name: o.name, score: r(o.score, 2), attractiveness: o.attractiveness, capability: o.capability, feasibility: o.feasibility, evidence: o.evidence })),
        leader: out.leader,
        reversalWeights: out.reversals,
        leadersByWeight: leadersByWeight(items, 20),
        execution: out.execution, portfolio: out.portfolio,
      },
    }
  },
}

const riskAnalysis: ToolDefinition<typeof empty> = {
  name: 'get_risk_analysis', kind: 'calculate', input: empty,
  description: 'Analyses the saved risk register: residual scores against category appetite limits, controls that are ineffective, untested or unowned, overdue reviews, and the saved loss-simulation headline. Scores are ordinal (likelihood 1 to 5 times impact 1 to 5).',
  run: (_i, ctx) => {
    const v = loadPillar(ctx, 'risk'); if (!v) return none(ctx, 'risk')
    const out = v.output as RiskOutput
    const reg = v.values.register as Register
    const today = ctx.asOf.toISOString().slice(0, 10)
    const risks = reg.risks.map(x => ({
      ref: x.ref, title: x.title, category: x.category, owner: x.owner || null, status: x.status,
      inherent: score(x.inherent), residual: score(x.residual), target: score(x.target), limit: limitFor(reg, x.category),
      aboveAppetite: aboveAppetite(reg, x), reviewOverdue: !!x.reviewDate && x.reviewDate < today && x.status !== 'Closed',
      controls: x.controls.map(c => ({ description: c.description, owner: c.owner || null, design: c.design, operating: c.operating, lastTested: c.lastTested || null })),
    }))
    const weakControls = risks.flatMap(x => x.controls.filter(c => c.operating === 'Ineffective' || c.operating === 'Partially effective' || c.operating === 'Not assessed' || !c.lastTested).map(c => ({ risk: x.ref, ...c })))
    const missing: string[] = []
    if (!reg.risks.length) missing.push('The risk register is empty.')
    if (risks.some(x => !x.owner)) missing.push('At least one risk has no owner.')
    if (!out.quant) missing.push('No loss scenarios are saved, so there is no money estimate of exposure.')
    return {
      ok: true, provenance: prov(ctx, v, 'calc/risk.summarise + calc/quantRisk.headline'), missing,
      data: {
        scale: 'Ordinal score 1 to 25 (likelihood x impact). Scores are not added together or converted to money.',
        asOf: today, risks, aboveAppetite: out.register.aboveAppetiteRisks, weakControls,
        lossSimulationHeadline: out.quant ? { ...out.quant, units: `${out.quant.currency} in the units entered in the loss model` } : null,
      },
    }
  },
}

const simInput = z.strictObject({
  frequencyFactor: z.number().min(0).max(10).optional().describe('Multiplier applied to every event frequency for a stress test. Omit for the saved settings.'),
  severityFactor: z.number().min(0).max(10).optional().describe('Multiplier applied to every severity. Omit for the saved settings.'),
  runs: z.number().int().min(1000).max(50000).optional().describe('Simulated years. Omit to use the saved value.'),
})
const lossSimulation: ToolDefinition<typeof simInput> = {
  name: 'run_loss_simulation', kind: 'calculate', input: simInput,
  description: 'Re-runs the seeded Monte Carlo loss simulation from the saved Risk version (Poisson frequency, lognormal or triangular severity). Returns mean annual loss, value at risk, expected shortfall, stressed results, per-scenario contributions and treatment net benefit. Optional factors apply a stress across all scenarios.',
  run: (i, ctx) => {
    const v = loadPillar(ctx, 'risk'); if (!v) return none(ctx, 'risk')
    const saved = v.values.quant as QuantModel
    if (!saved.scenarios.length) return { ok: false, error: 'The saved Risk version has no loss scenarios.', missing: ['Add loss scenarios with frequency and severity estimates in Quantitative risk analysis.'] }
    const f = i.frequencyFactor ?? 1, s = i.severityFactor ?? 1
    const model: QuantModel = { ...saved, runs: i.runs ?? saved.runs, scenarios: saved.scenarios.map(x => ({ ...x, frequency: Math.min(365, x.frequency * f), severity: x.severity.kind === 'Lognormal' ? { kind: 'Lognormal', p10: x.severity.p10 * s, p90: x.severity.p90 * s } : { kind: 'Triangular', min: x.severity.min * s, mode: x.severity.mode * s, max: x.severity.max * s } })) }
    const res = analyse(model)!
    const m = (x: typeof res.base) => ({ mean: r(x.mean), median: r(x.median), valueAtRisk: r(x.valueAtRisk), expectedShortfall: r(x.expectedShortfall), probabilityOfNoLoss: r(x.zeroShare) })
    const assumptions = [i.frequencyFactor !== undefined ? `Frequency multiplied by ${f}` : '', i.severityFactor !== undefined ? `Severity multiplied by ${s}` : '', i.runs !== undefined ? `${i.runs} runs` : ''].filter(Boolean)
    return {
      ok: true, provenance: prov(ctx, v, 'calc/quantRisk.analyse', assumptions), missing: [],
      data: {
        currency: res.currency, units: 'Amounts in the units entered in the loss model', runs: res.runs, seed: res.seed, confidence: res.confidence,
        base: m(res.base), valueAtRiskWithNextSeed: r(res.valueAtRiskReseeded), stressed: { frequencyFactor: model.stress.frequencyFactor, severityFactor: model.stress.severityFactor, ...m(res.stressed) },
        treated: res.treated ? m(res.treated) : null,
        scenarios: res.scenarios.map(x => ({ name: x.name, analyticMean: r(x.analyticMean), simulatedMean: r(x.simulatedMean), valueAtRiskWithoutThisScenario: r(x.valueAtRiskWithout) })),
        treatments: res.treatments.map(x => ({ name: x.name, cost: r(x.cost), meanReduction: r(x.meanReduction), netBenefit: r(x.netBenefit) })),
        disclosures: res.disclosures,
      },
    }
  },
}

const financeAnalysis: ToolDefinition<typeof empty> = {
  name: 'get_finance_analysis', kind: 'calculate', input: empty,
  description: 'Appraises every project in the saved Finance version: NPV, IRR (reporting multiple or absent roots), MIRR, payback, discounted payback, profitability index, capital rationing within the budget, and any saved budget variance. Amounts are in millions of the reporting currency; flows[0] is at time zero and later flows at period end.',
  run: (_i, ctx) => {
    const v = loadPillar(ctx, 'finance'); if (!v) return none(ctx, 'finance')
    const out = v.output as FinanceOutput
    const a = v.values.appraisal as Appraisal
    const missing = a.projects.length ? [] : ['No investment projects are saved in the Finance version.']
    const projects = a.projects.map(p => {
      const x = appraise(p, a)
      return { name: x.name, flows: p.flows, outlay: r(x.outlay), npv: r(x.npv), irr: irrLabel(x.irr), irrStatus: x.irr.status, mirrPercent: r(x.mirr, 2), paybackYears: r(x.payback.period, 2), discountedPaybackYears: r(x.discountedPayback.period, 2), profitabilityIndex: r(x.profitabilityIndex, 3), warnings: x.warnings }
    })
    return {
      ok: true, provenance: prov(ctx, v, 'calc/appraisal.appraise + rationCapital'), missing,
      data: {
        units: 'Millions of the reporting currency', discountRatePercent: a.discountRate, financeRatePercent: a.financeRate, reinvestRatePercent: a.reinvestRate, capitalBudget: a.budget, projects,
        rationing: out.appraisal ? { chosen: out.appraisal.chosen, spend: r(out.appraisal.spend), totalNpv: r(out.appraisal.totalNpv) } : null,
        variance: out.variance ?? null,
      },
    }
  },
}

const flowsInput = z.strictObject({
  flows: z.array(z.number().finite()).min(2).max(31).describe('Cash flows per period. flows[0] at time zero, later flows at period end.'),
  discountRatePercent: z.number().min(0).max(100),
  financeRatePercent: z.number().min(0).max(100).optional(),
  reinvestRatePercent: z.number().min(0).max(100).optional(),
})
const appraiseFlows: ToolDefinition<typeof flowsInput> = {
  name: 'appraise_cash_flows', kind: 'calculate', input: flowsInput,
  description: 'Appraises a cash-flow series supplied in the conversation with the same engine as Lumina F: NPV, IRR (all roots, or none), MIRR, payback and profitability index. Use for what-if questions. The inputs are recorded as assumptions.',
  run: (i, ctx) => {
    const x = appraise({ id: 'conversation', name: 'Conversation input', flows: i.flows }, { discountRate: i.discountRatePercent, financeRate: i.financeRatePercent ?? i.discountRatePercent, reinvestRate: i.reinvestRatePercent ?? i.discountRatePercent })
    return {
      ok: true, missing: [], provenance: prov(ctx, null, 'calc/appraisal.appraise', [`Cash flows ${JSON.stringify(i.flows)}`, `Discount rate ${i.discountRatePercent}%`]),
      data: { npv: r(x.npv), irr: irrLabel(x.irr), irrStatus: x.irr.status, irrRatesPercent: x.irr.rates.map(v => r(v, 3)), mirrPercent: r(x.mirr, 2), paybackYears: r(x.payback.period, 2), discountedPaybackYears: r(x.discountedPayback.period, 2), profitabilityIndex: r(x.profitabilityIndex, 3), warnings: x.warnings },
    }
  },
}

const sensInput = z.strictObject({
  project: z.string().min(1).describe('Project name exactly as saved in the Finance version.'),
  rateShiftsPercent: z.array(z.number().min(-20).max(20)).max(9).optional().describe('Changes to the discount rate in percentage points. Default -4, -2, 0, +2, +4.'),
  inflowScales: z.array(z.number().min(0).max(3)).max(9).optional().describe('Multipliers on every inflow after time zero. Default 0.7, 0.85, 1, 1.15.'),
})
const sensitivity: ToolDefinition<typeof sensInput> = {
  name: 'appraisal_sensitivity', kind: 'calculate', input: sensInput,
  description: 'Shows how a saved project\'s NPV changes with the discount rate and with inflows scaled up or down, and the inflow scale at which NPV reaches zero. Use it to say what would reverse an investment decision.',
  run: (i, ctx) => {
    const v = loadPillar(ctx, 'finance'); if (!v) return none(ctx, 'finance')
    const a = v.values.appraisal as Appraisal
    const p = a.projects.find(x => x.name.toLowerCase() === i.project.toLowerCase())
    if (!p) return { ok: false, error: `No project named "${i.project}". Saved projects: ${a.projects.map(x => x.name).join('; ') || 'none'}.`, missing: [] }
    const shifts = i.rateShiftsPercent ?? [-4, -2, 0, 2, 4], scales = i.inflowScales ?? [0.7, 0.85, 1, 1.15]
    const scaled = (k: number) => p.flows.map((f, t) => t === 0 ? f : f * k)
    const inflowPv = npv(scaled(1), a.discountRate) - p.flows[0]
    const breakEvenScale = inflowPv > 0 ? -p.flows[0] / inflowPv : null
    return {
      ok: true, missing: [], provenance: prov(ctx, v, 'calc/appraisal.npv'),
      data: {
        project: p.name, units: 'Millions of the reporting currency', baseRatePercent: a.discountRate, baseNpv: r(npv(p.flows, a.discountRate)),
        byRate: shifts.map(s => ({ ratePercent: a.discountRate + s, npv: r(npv(p.flows, Math.max(0, a.discountRate + s))) })),
        byInflowScale: scales.map(k => ({ scale: k, npv: r(npv(scaled(k), a.discountRate)) })),
        breakEvenInflowScale: r(breakEvenScale, 3),
        note: 'Break-even scale is the multiple of every post-outlay inflow at which NPV equals zero at the saved discount rate.',
      },
    }
  },
}

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')
const proposalInput = z.strictObject({
  title: z.string().trim().min(3).max(300),
  problem: z.string().trim().min(10).max(1200).describe('The finding this intervention addresses, citing the tool result it came from.'),
  pillar: z.enum(['strategy', 'risk', 'finance', 'one']),
  evidence: z.array(z.string().max(200)).min(1).max(10).describe('Record sources from tool provenance, for example dossier/<id>/version/<id>, plus the risk ref or project name.'),
  owner: z.string().trim().min(1).max(200).describe('Role or person accountable. Use a role from the records when no person is named.'),
  due: isoDate,
  measure: z.string().trim().min(3).max(300).describe('How success will be measured.'),
  baseline: z.string().trim().min(1).max(200),
  target: z.string().trim().min(1).max(200),
  reviewDate: isoDate,
})
let proposalCounter = 0
const propose: ToolDefinition<typeof proposalInput> = {
  name: 'propose_intervention', kind: 'propose', input: proposalInput,
  description: 'Drafts a corrective intervention for the person to review. It saves nothing: the proposal is shown with an Approve button, and only the person\'s approval creates an action in the workspace. Include the baseline, a measurable target and a review date so the outcome can be verified later.',
  run: (i, ctx) => {
    if (i.due < ctx.asOf.toISOString().slice(0, 10)) return { ok: false, error: 'The due date is in the past.', missing: [] }
    if (i.reviewDate < i.due) return { ok: false, error: 'The review date must fall on or after the due date so the outcome can be checked.', missing: [] }
    const proposal: Proposal = { ...i, id: `proposal-${Date.now().toString(36)}-${(++proposalCounter).toString(36)}`, dataset: ctx.label, scenarioId: ctx.scenarioId, state: 'Awaiting approval' }
    return { ok: true, missing: [], provenance: prov(ctx, null, 'assistant/propose_intervention'), data: { proposal, note: 'Nothing has been saved. The person must approve this proposal in the interface.' } }
  },
}

export const TOOLS: ToolDefinition[] = [overview, strategyAnalysis, riskAnalysis, lossSimulation, financeAnalysis, appraiseFlows, sensitivity, propose]

export const toolByName = (name: string) => TOOLS.find(t => t.name === name) ?? null

/** JSON Schema for each tool, for the model provider. */
export function toolSchemas() {
  return TOOLS.map(t => ({ name: t.name, description: t.description, input_schema: z.toJSONSchema(t.input, { target: 'draft-2020-12' }) }))
}

/** Validates model-supplied input and runs the tool. Unknown tools and invalid input return an error result; nothing throws. */
export function executeTool(name: string, rawInput: unknown, ctx: WorkspaceContext): ToolResult {
  const tool = toolByName(name)
  if (!tool) return { ok: false, error: `Unknown tool ${name}.`, missing: [] }
  const parsed = tool.input.safeParse(rawInput)
  if (!parsed.success) return { ok: false, error: 'Invalid input: ' + parsed.error.issues.map(x => `${x.path.join('.') || 'input'} ${x.message}`).join('; '), missing: [] }
  try { return tool.run(parsed.data, ctx) } catch (e) { return { ok: false, error: 'The calculation failed: ' + (e instanceof Error ? e.message : String(e)), missing: [] } }
}
