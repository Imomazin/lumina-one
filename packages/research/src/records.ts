/** Builds task run records and the research bundle. Only pseudonymous keys are stored. */
import {
  CONTRACTS_SCHEMA_VERSION, type Assignment, type ExperimentConfig, type ResponseRecord, type ScenarioRevision,
  type TaskRunRecord, hashOf,
} from '@lumina/contracts'
import { analysisHash, assessSelection, evaluateCaseCached as evaluateCase, ORCHESTRATOR_VERSION, createRevision } from '@lumina/orchestrator'
import { ENGINE_VERSIONS } from '@lumina/engines'
import { CASE_LIBRARY } from '@lumina/cases'
import { ASSIGNMENT_VERSION } from './assignment'

export const BUNDLE_VERSION = '1.0.0'

export interface ResearchBundle {
  bundleVersion: string
  config: ExperimentConfig
  softwareSha: string
  modelVersions: Record<string, string>
  caseRevisions: ScenarioRevision[]
  assignments: Assignment[]
  records: TaskRunRecord[]
}

export function modelVersions(): Record<string, string> {
  return { ...ENGINE_VERSIONS, orchestrator: ORCHESTRATOR_VERSION, assignment: ASSIGNMENT_VERSION, contracts: CONTRACTS_SCHEMA_VERSION }
}

/** Frozen initial revisions of every case used by the experiment. createdAt is fixed so the revision id is content-derived. */
export function frozenRevisions(caseIds: string[]): ScenarioRevision[] {
  return caseIds.map((id) => {
    const c = CASE_LIBRARY.find((x) => x.caseId === id)
    if (!c) throw new Error(`unknown case ${id}`)
    return createRevision(c, null, 'frozen research baseline', '1970-01-01T00:00:00Z')
  })
}

export function startRecord(
  cfg: ExperimentConfig, a: Assignment, taskId: string, rev: ScenarioRevision, softwareSha: string, startedAt: string,
): TaskRunRecord {
  const task = a.tasks.find((t) => t.taskId === taskId)
  if (!task) throw new Error(`unknown task ${taskId}`)
  const analysis = evaluateCase(rev.case)
  return {
    experimentId: cfg.experimentId,
    protocolVersion: cfg.protocolVersion,
    participantKey: a.participantKey,
    conditionId: task.conditionId,
    assignmentId: a.assignmentId,
    taskId,
    caseId: rev.case.caseId,
    caseVersion: rev.case.caseVersion,
    scenarioRevisionId: rev.revisionId,
    softwareSha,
    modelVersions: modelVersions(),
    datasetHash: rev.contentHash,
    parameterHash: hashOf(rev.case.parameters),
    randomSeed: cfg.randomSeed,
    aiConfiguration: cfg.aiConfiguration,
    startedAt,
    completedAt: null,
    durationSeconds: null,
    interruptionFlags: [],
    taskCompletion: 'in_progress',
    response: null,
    feasibility: 'not_assessed',
    displayedOutputHash: task.conditionId === 'D' ? analysisHash(analysis) : null,
    missingDataReason: null,
  }
}

export function completeRecord(rec: TaskRunRecord, rev: ScenarioRevision, response: ResponseRecord, completedAt: string, activeSeconds: number): TaskRunRecord {
  const analysis = evaluateCase(rev.case)
  const f = assessSelection(rev.case, analysis, response.selectedOptionIds, response.mitigationAdopted)
  return {
    ...rec,
    completedAt,
    durationSeconds: Math.round(activeSeconds),
    taskCompletion: 'completed',
    response,
    feasibility: f.feasible ? 'feasible' : 'infeasible',
  }
}
