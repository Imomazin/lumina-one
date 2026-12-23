/**
 * Canonical decision contracts shared by Strategy, Risk, Finance, orchestration and the research layer.
 * Conventions (documented once, applied everywhere):
 * - Money: major units of the case currency in engine inputs and outputs; see money.ts for storage and rounding.
 * - Rates and probabilities: fractions (0.10 means 10%). Never percentages.
 * - Time: whole years from decision date t = 0; cash flows at year end.
 * - Values are nominal unless a case states otherwise.
 */
import { z } from 'zod'
import { CurrencyCode } from './money'

const Id = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._-]*$/, 'ids use letters, digits, dot, dash, underscore')
const Fraction = z.number().min(0).max(1)
const Finite = z.number().finite()
const NonNegative = z.number().finite().min(0)

export const EvidenceClass = z.enum([
  'observed_organisational_data',
  'user_assumption',
  'licensed_third_party',
  'derived_deterministic',
  'synthetic_fixture',
  'demonstration_record',
  'ai_interpretation',
  'empirical_research_result',
])
export type EvidenceClass = z.infer<typeof EvidenceClass>

export const EvidenceItem = z.object({
  id: Id,
  class: EvidenceClass,
  title: z.string().min(1),
  body: z.string().min(1),
  source: z.string().min(1),
  verification: z.enum(['unverified', 'reviewed', 'verified']),
})
export type EvidenceItem = z.infer<typeof EvidenceItem>

export const Control = z.object({
  id: Id,
  name: z.string().min(1),
  /** Fractional reduction applied to probability x impact of the exposure it mitigates. */
  reduction: Fraction,
  /** One-off cost at t = 0, major units. */
  cost: NonNegative,
})
export type Control = z.infer<typeof Control>

export const RiskExposure = z.object({
  id: Id,
  title: z.string().min(1),
  category: z.enum(['market', 'regulatory', 'operational', 'financial', 'execution', 'people', 'technology', 'reputational', 'third_party']),
  /** Probability that the event occurs at least once over the option horizon. */
  probability: Fraction,
  /** Loss if the event occurs, major units, positive number. */
  impact: NonNegative,
  /** Year in which the loss is assumed to fall (1..horizon). */
  impactYear: z.number().int().min(1),
  control: Control.optional(),
  evidenceIds: z.array(Id),
  /** Exposures sharing a key describe the same underlying event and must not be counted twice. */
  dedupKey: z.string().min(1),
})
export type RiskExposure = z.infer<typeof RiskExposure>

/** Implementation inputs for the Lumina R strategy-risk constructs (scales follow lumina-R types/index.ts:1032-1063). */
export const ImplementationProfile = z.object({
  dependencyDensity: z.number().min(1).max(5),
  technologyNovelty: z.number().min(1).max(5),
  organisationalChangeMagnitude: z.number().min(1).max(5),
  externalUncertainty: z.number().min(1).max(5),
  capabilityAlignmentScore: z.number().min(0).max(100),
  talentCapacityRatio: z.number().min(0).max(100),
  digitalMaturityIndex: z.number().min(0).max(100),
  capitalSecurityRatio: z.number().min(0).max(100),
  stakeholderAlignmentScore: z.number().min(0).max(100),
  governanceMaturityScore: z.number().min(0).max(100),
  criticalPathDependencies: z.number().int().min(0),
  crossFunctionalIntensity: z.number().min(1).max(5),
  culturalResistanceIndicator: z.number().min(1).max(5),
  leadershipTurnoverProbability: z.number().min(0).max(100),
  changeFatigueIndex: z.number().min(1).max(5),
})
export type ImplementationProfile = z.infer<typeof ImplementationProfile>

export const DecisionOption = z.object({
  id: Id,
  name: z.string().min(1),
  summary: z.string().min(1),
  /** Investment at t = 0, major units. */
  upfrontInvestment: NonNegative,
  /** Net operating cash flow before risk losses for years 1..n, major units. */
  cashflows: z.array(Finite).min(1),
  /** Strategic fit on a 1-5 rubric, scored by the case author against the stated objectives. */
  strategicFit: z.number().min(1).max(5),
  strategicFitRationale: z.string().min(1),
  risks: z.array(RiskExposure),
  implementation: ImplementationProfile,
  /** Portfolio mode only: ids that must also be selected. */
  requires: z.array(Id).default([]),
  /** Portfolio mode only: ids that cannot be selected together with this one. */
  excludes: z.array(Id).default([]),
  evidenceIds: z.array(Id),
})
export type DecisionOption = z.infer<typeof DecisionOption>

export const Criterion = z.object({
  id: z.enum(['risk_adjusted_npv', 'tail_loss_p95', 'strategic_fit', 'implementation_readiness']),
  name: z.string(),
  direction: z.enum(['max', 'min']),
  weight: z.number().min(0),
})
export type Criterion = z.infer<typeof Criterion>

export const CaseParameters = z.object({
  currency: CurrencyCode,
  /** Discount rate as a fraction, nominal, annual. */
  discountRate: z.number().gt(-1).lt(1),
  /** Capital available at t = 0 for investment plus mitigation, major units. */
  capitalBudget: NonNegative,
  /** Maximum acceptable 95th percentile combined loss, major units. */
  riskAppetiteP95: NonNegative,
  simulation: z.object({ seed: z.number().int().min(0), iterations: z.number().int().min(1000).max(200000) }),
})
export type CaseParameters = z.infer<typeof CaseParameters>

export const RubricDimension = z.object({
  id: Id,
  name: z.string(),
  description: z.string(),
  anchors: z.object({ low: z.string(), mid: z.string(), high: z.string() }),
})

export const ShockEvent = z.object({
  id: Id,
  title: z.string(),
  description: z.string(),
  /** Changes applied to produce the post-shock revision. */
  changes: z.array(
    z.object({
      optionId: Id,
      field: z.enum(['cashflows', 'upfrontInvestment', 'risk.probability', 'risk.impact']),
      riskId: Id.optional(),
      value: z.union([Finite, z.array(Finite)]),
    }),
  ),
  evidenceIds: z.array(Id),
})
export type ShockEvent = z.infer<typeof ShockEvent>

export const DecisionCase = z.object({
  caseId: Id,
  caseVersion: z.string().regex(/^\d+\.\d+\.\d+$/),
  title: z.string(),
  provenance: z.object({
    class: EvidenceClass,
    author: z.string(),
    created: z.string(),
    reviewStatus: z.enum(['not reviewed', 'under expert review', 'expert reviewed']),
    note: z.string(),
  }),
  selectionMode: z.enum(['single', 'portfolio']),
  narrative: z.array(z.string()).min(1),
  objectives: z.array(z.object({ id: Id, statement: z.string() })).min(1),
  parameters: CaseParameters,
  criteria: z.array(Criterion).min(1),
  evidence: z.array(EvidenceItem),
  options: z.array(DecisionOption).min(2),
  /** Exposures the case author judges material; draft reference for risk identification scoring, pending expert review. */
  referenceMaterialRiskKeys: z.array(z.string()),
  rubric: z.object({ version: z.string(), dimensions: z.array(RubricDimension).min(1) }),
  shock: ShockEvent.optional(),
})
export type DecisionCase = z.infer<typeof DecisionCase>
export type DecisionCaseInput = z.input<typeof DecisionCase>

export const RunStatus = z.enum(['pending', 'running', 'completed', 'invalid', 'failed', 'cancelled', 'stale'])
export type RunStatus = z.infer<typeof RunStatus>

export const ScenarioRevision = z.object({
  scenarioId: Id,
  revisionId: Id,
  parentRevisionId: Id.nullable(),
  revisionNumber: z.number().int().min(1),
  createdAt: z.string(),
  reason: z.string(),
  case: DecisionCase,
  /** sha256 of the canonical case content; identical content gives identical hash. */
  contentHash: z.string().length(64),
})
export type ScenarioRevision = z.infer<typeof ScenarioRevision>

export const ComputationalRun = z.object({
  runId: Id,
  organisationId: Id,
  workspaceId: Id,
  scenarioId: Id,
  scenarioRevisionId: Id,
  engineVersions: z.record(z.string(), z.string()),
  softwareSha: z.string(),
  datasetHash: z.string().length(64),
  parameterHash: z.string().length(64),
  seed: z.number().int().nullable(),
  timestamp: z.string(),
  inputSchemaVersion: z.string(),
  outputSchemaVersion: z.string(),
  unitBasis: z.string(),
  warnings: z.array(z.string()),
  status: RunStatus,
  outputHash: z.string().length(64).nullable(),
  evidenceIds: z.array(Id),
})
export type ComputationalRun = z.infer<typeof ComputationalRun>
