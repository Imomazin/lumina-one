/** Research layer contracts. Pseudonymous by design: no names, emails or other identifiers. */
import { z } from 'zod'

const Id = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._-]*$/)

export const ConditionId = z.enum(['A', 'B', 'C', 'D', 'E'])
export type ConditionId = z.infer<typeof ConditionId>

export const CONDITION_DESCRIPTIONS: Record<ConditionId, string> = {
  A: 'Conventional decision materials and a structured response form',
  B: 'Strategy-only support',
  C: 'Strategy plus risk intelligence',
  D: 'Integrated strategy, risk and finance intelligence',
  E: 'Integrated intelligence plus AI explanation (requires separate approval)',
}

/** Conditions implemented in this release. B, C and E are defined but not yet available. */
export const IMPLEMENTED_CONDITIONS: ConditionId[] = ['A', 'D']

export const ExperimentConfig = z.object({
  experimentId: Id,
  protocolVersion: z.string().min(1),
  design: z.enum(['between_subjects', 'within_subjects_counterbalanced']),
  conditions: z.array(ConditionId).min(1),
  caseIds: z.array(Id).min(1),
  participantCount: z.number().int().min(1).max(500),
  randomSeed: z.number().int().min(0),
  aiConfiguration: z.literal('disabled'),
  mode: z.enum(['rehearsal_synthetic']),
})
export type ExperimentConfig = z.infer<typeof ExperimentConfig>

export const Assignment = z.object({
  assignmentId: Id,
  experimentId: Id,
  participantKey: Id,
  /** Ordered tasks; within-subject designs carry more than one. */
  tasks: z.array(z.object({ taskId: Id, caseId: Id, conditionId: ConditionId, order: z.number().int().min(1) })).min(1),
})
export type Assignment = z.infer<typeof Assignment>

export const ResponseRecord = z.object({
  responseVersion: z.literal('1.0.0'),
  selectedOptionIds: z.array(Id).min(1),
  mitigationAdopted: z.boolean(),
  materialRiskKeys: z.array(z.string()),
  justification: z.string().max(4000),
  /** 1-7 scale; anchors 1 = not at all confident, 4 = moderately confident, 7 = completely confident. */
  confidence: z.number().int().min(1).max(7),
})
export type ResponseRecord = z.infer<typeof ResponseRecord>

export const TaskRunRecord = z.object({
  experimentId: Id,
  protocolVersion: z.string(),
  participantKey: Id,
  conditionId: ConditionId,
  assignmentId: Id,
  taskId: Id,
  caseId: Id,
  caseVersion: z.string(),
  scenarioRevisionId: Id,
  softwareSha: z.string(),
  modelVersions: z.record(z.string(), z.string()),
  datasetHash: z.string(),
  parameterHash: z.string(),
  randomSeed: z.number().int(),
  aiConfiguration: z.string(),
  startedAt: z.string(),
  completedAt: z.string().nullable(),
  durationSeconds: z.number().nullable(),
  interruptionFlags: z.array(z.string()),
  taskCompletion: z.enum(['completed', 'abandoned', 'in_progress']),
  response: ResponseRecord.nullable(),
  /** Derived, deterministic: does the chosen selection satisfy the case's declared constraints? */
  feasibility: z.enum(['feasible', 'infeasible', 'not_assessed']),
  /** Hash of the analysis shown in condition D (null for A); replay must reproduce it. */
  displayedOutputHash: z.string().nullable(),
  missingDataReason: z.string().nullable(),
})
export type TaskRunRecord = z.infer<typeof TaskRunRecord>
