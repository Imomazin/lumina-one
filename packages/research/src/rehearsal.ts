/**
 * Synthetic rehearsal: fills an experiment with machine-generated responses so the pipeline
 * (assignment, records, export, replay) can be exercised end to end. These are not participant data
 * and must never be analysed as outcomes.
 */
import { ExperimentConfig, type ResponseRecord } from '@lumina/contracts'
import { createRng } from '@lumina/engines'
import { generateAssignments } from './assignment'
import { completeRecord, frozenRevisions, modelVersions, startRecord, type ResearchBundle } from './records'

export function syntheticRehearsal(cfgInput: ExperimentConfig, softwareSha: string): ResearchBundle {
  const cfg = ExperimentConfig.parse(cfgInput)
  const revisions = frozenRevisions(cfg.caseIds)
  const assignments = generateAssignments(cfg)
  const rng = createRng(cfg.randomSeed + 1)
  const base = Date.UTC(2027, 0, 4, 9, 0, 0)
  const records = assignments.flatMap((a, i) =>
    a.tasks.map((t, k) => {
      const rev = revisions.find((r) => r.case.caseId === t.caseId)!
      const start = new Date(base + i * 3600_000 + k * 1500_000).toISOString()
      const rec = startRecord(cfg, a, t.taskId, rev, softwareSha, start)
      const opts = rev.case.options.map((o) => o.id)
      const selected = rev.case.selectionMode === 'single' ? [opts[Math.floor(rng() * opts.length)]] : opts.filter(() => rng() < 0.5).concat(opts.length ? [] : [])
      const response: ResponseRecord = {
        responseVersion: '1.0.0',
        selectedOptionIds: selected.length ? selected : [opts[0]],
        mitigationAdopted: rng() < 0.5,
        materialRiskKeys: rev.case.options.flatMap((o) => o.risks.map((r) => r.dedupKey)).filter(() => rng() < 0.4),
        justification: 'SYNTHETIC REHEARSAL RESPONSE - not participant data',
        confidence: 1 + Math.floor(rng() * 7),
      }
      const seconds = 600 + Math.floor(rng() * 900)
      return completeRecord(rec, rev, response, new Date(Date.parse(start) + seconds * 1000).toISOString(), seconds)
    }),
  )
  return { bundleVersion: '1.0.0', config: cfg, softwareSha, modelVersions: modelVersions(), caseRevisions: revisions, assignments, records }
}
