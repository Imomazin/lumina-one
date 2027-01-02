/**
 * Analytic export: flat CSV of task records, a data dictionary, and a manifest of versions and hashes.
 * Free-text justification is included only in the JSON bundle, never in the analytic CSV, so the CSV carries
 * no participant-written text.
 */
import { canonicalJson, sha256Hex, type TaskRunRecord } from '@lumina/contracts'
import type { ResearchBundle } from './records'
import { BUNDLE_VERSION } from './records'

export const MISSING = { notApplicable: '.n', notCollected: '.m', notCompleted: '.c' } as const

interface Column {
  name: string
  type: 'string' | 'integer' | 'number' | 'boolean' | 'datetime' | 'category'
  unit: string
  description: string
  get: (r: TaskRunRecord, b: ResearchBundle) => string | number | boolean | null
}

const COLUMNS: Column[] = [
  { name: 'experiment_id', type: 'string', unit: '', description: 'Experiment identifier', get: (r) => r.experimentId },
  { name: 'protocol_version', type: 'string', unit: '', description: 'Protocol version in force', get: (r) => r.protocolVersion },
  { name: 'participant_key', type: 'string', unit: '', description: 'Pseudonymous participant key derived from experiment id, seed and index; carries no identity', get: (r) => r.participantKey },
  { name: 'condition_id', type: 'category', unit: '', description: 'A conventional materials; D integrated S-R-F intelligence', get: (r) => r.conditionId },
  { name: 'assignment_id', type: 'string', unit: '', description: 'Assignment identifier', get: (r) => r.assignmentId },
  { name: 'task_id', type: 'string', unit: '', description: 'Task identifier', get: (r) => r.taskId },
  { name: 'task_order', type: 'integer', unit: 'position', description: 'Order of the task within the participant session', get: (r, b) => b.assignments.find((a) => a.assignmentId === r.assignmentId)?.tasks.find((t) => t.taskId === r.taskId)?.order ?? null },
  { name: 'case_id', type: 'string', unit: '', description: 'Case identifier', get: (r) => r.caseId },
  { name: 'case_version', type: 'string', unit: '', description: 'Case semantic version', get: (r) => r.caseVersion },
  { name: 'scenario_revision_id', type: 'string', unit: '', description: 'Immutable revision used for the task', get: (r) => r.scenarioRevisionId },
  { name: 'software_sha', type: 'string', unit: '', description: 'Git commit of the instrument build', get: (r) => r.softwareSha },
  { name: 'dataset_hash', type: 'string', unit: 'sha256', description: 'Hash of the canonical case content', get: (r) => r.datasetHash },
  { name: 'parameter_hash', type: 'string', unit: 'sha256', description: 'Hash of case parameters (rate, budget, appetite, seed, iterations)', get: (r) => r.parameterHash },
  { name: 'random_seed', type: 'integer', unit: '', description: 'Experiment assignment seed', get: (r) => r.randomSeed },
  { name: 'ai_configuration', type: 'category', unit: '', description: 'AI factor setting; disabled in this release', get: (r) => r.aiConfiguration },
  { name: 'started_at', type: 'datetime', unit: 'ISO 8601 UTC', description: 'Task start', get: (r) => r.startedAt },
  { name: 'completed_at', type: 'datetime', unit: 'ISO 8601 UTC', description: 'Final decision submitted', get: (r) => r.completedAt },
  { name: 'duration_seconds', type: 'integer', unit: 'seconds', description: 'Active time from start to submission; time while the page was hidden is excluded', get: (r) => r.durationSeconds },
  { name: 'interruption_count', type: 'integer', unit: 'count', description: 'Number of times the task page was hidden', get: (r) => r.interruptionFlags.length },
  { name: 'task_completion', type: 'category', unit: '', description: 'completed, abandoned or in_progress', get: (r) => r.taskCompletion },
  { name: 'selected_option_ids', type: 'string', unit: '', description: 'Selected option ids separated by |', get: (r) => r.response?.selectedOptionIds.join('|') ?? null },
  { name: 'mitigation_adopted', type: 'boolean', unit: '', description: 'Participant funded the mitigation package', get: (r) => r.response?.mitigationAdopted ?? null },
  { name: 'material_risk_keys', type: 'string', unit: '', description: 'Risk keys the participant marked as material, separated by |', get: (r) => r.response?.materialRiskKeys.join('|') ?? null },
  { name: 'confidence', type: 'integer', unit: '1-7', description: '1 not at all, 4 moderately, 7 completely confident', get: (r) => r.response?.confidence ?? null },
  { name: 'justification_chars', type: 'integer', unit: 'characters', description: 'Length of the justification; the text itself is only in the restricted JSON bundle', get: (r) => r.response?.justification.length ?? null },
  { name: 'feasibility', type: 'category', unit: '', description: 'Deterministic check of the selection against declared constraints', get: (r) => r.feasibility },
  { name: 'displayed_output_hash', type: 'string', unit: 'sha256', description: 'Hash of the analysis displayed in condition D', get: (r) => r.displayedOutputHash },
  { name: 'missing_data_reason', type: 'string', unit: '', description: 'Reason for missing outcome data', get: (r) => r.missingDataReason },
]

function cell(v: string | number | boolean | null, missing: string): string {
  if (v === null || v === undefined) return missing
  const s = String(v)
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function recordsCsv(b: ResearchBundle): string {
  const lines = [COLUMNS.map((c) => c.name).join(',')]
  for (const r of b.records) {
    const missing = r.taskCompletion === 'completed' ? MISSING.notApplicable : MISSING.notCompleted
    lines.push(COLUMNS.map((c) => cell(c.get(r, b), missing)).join(','))
  }
  return lines.join('\n') + '\n'
}

export function dictionaryCsv(): string {
  const lines = ['variable,type,unit,description']
  for (const c of COLUMNS) lines.push([c.name, c.type, c.unit, c.description].map((x) => cell(x, '')).join(','))
  lines.push(`missing codes,,,"${MISSING.notApplicable} not applicable; ${MISSING.notCollected} not collected; ${MISSING.notCompleted} task not completed"`)
  return lines.join('\n') + '\n'
}

export interface Manifest {
  bundleVersion: string
  experimentId: string
  protocolVersion: string
  softwareSha: string
  modelVersions: Record<string, string>
  randomSeed: number
  design: string
  conditions: string[]
  cases: { caseId: string; caseVersion: string; revisionId: string; contentHash: string; reviewStatus: string }[]
  counts: { assignments: number; records: number; completed: number }
  files: { name: string; sha256: string }[]
  dataClassification: string
}

export function buildExport(b: ResearchBundle): { files: Record<string, string>; manifest: Manifest } {
  const files: Record<string, string> = {
    'records.csv': recordsCsv(b),
    'dictionary.csv': dictionaryCsv(),
    'bundle.json': canonicalJson(b),
  }
  const manifest: Manifest = {
    bundleVersion: BUNDLE_VERSION,
    experimentId: b.config.experimentId,
    protocolVersion: b.config.protocolVersion,
    softwareSha: b.softwareSha,
    modelVersions: b.modelVersions,
    randomSeed: b.config.randomSeed,
    design: b.config.design,
    conditions: b.config.conditions,
    cases: b.caseRevisions.map((r) => ({ caseId: r.case.caseId, caseVersion: r.case.caseVersion, revisionId: r.revisionId, contentHash: r.contentHash, reviewStatus: r.case.provenance.reviewStatus })),
    counts: { assignments: b.assignments.length, records: b.records.length, completed: b.records.filter((r) => r.taskCompletion === 'completed').length },
    files: Object.entries(files).map(([name, body]) => ({ name, sha256: sha256Hex(body) })),
    dataClassification: 'Synthetic rehearsal data. No participant data. Pseudonymous keys only.',
  }
  files['manifest.json'] = JSON.stringify(manifest, null, 2)
  return { files, manifest }
}
