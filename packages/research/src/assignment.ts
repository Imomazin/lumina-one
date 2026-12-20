/**
 * Seeded, auditable condition assignment. ASSIGN@1.0.0.
 * between_subjects: permuted blocks of the condition list (block size = number of conditions), so arms stay
 * balanced; every participant completes every case in a seeded random order under one condition.
 * within_subjects_counterbalanced: number of cases must equal number of conditions; condition order follows
 * a rotated sequence and case-to-condition pairing alternates so each pairing occurs equally often across
 * complete blocks.
 */
import { type Assignment, type ExperimentConfig, IMPLEMENTED_CONDITIONS, sha256Hex } from '@lumina/contracts'
import { createRng, seededShuffle } from '@lumina/engines'

export const ASSIGNMENT_VERSION = 'ASSIGN@1.0.0'

export function participantKey(experimentId: string, seed: number, index: number): string {
  return `P-${sha256Hex(`${experimentId}|${seed}|${index}`).slice(0, 10)}`
}

export function generateAssignments(cfg: ExperimentConfig): Assignment[] {
  for (const c of cfg.conditions) {
    if (!IMPLEMENTED_CONDITIONS.includes(c)) throw new Error(`condition ${c} is not implemented in this release`)
  }
  const rng = createRng(cfg.randomSeed)
  const out: Assignment[] = []
  if (cfg.design === 'between_subjects') {
    let block: typeof cfg.conditions = []
    for (let i = 0; i < cfg.participantCount; i++) {
      if (block.length === 0) block = seededShuffle(cfg.conditions, rng)
      const conditionId = block.shift()!
      const order = seededShuffle(cfg.caseIds, rng)
      const key = participantKey(cfg.experimentId, cfg.randomSeed, i)
      out.push({
        assignmentId: `${cfg.experimentId}.A${String(i + 1).padStart(3, '0')}`,
        experimentId: cfg.experimentId,
        participantKey: key,
        tasks: order.map((caseId, k) => ({ taskId: `${key}.T${k + 1}`, caseId, conditionId, order: k + 1 })),
      })
    }
    return out
  }
  if (cfg.caseIds.length !== cfg.conditions.length) throw new Error('within-subject design needs as many cases as conditions')
  const n = cfg.conditions.length
  // 2n sequences: n rotations of the condition order x 2 case pairings (forward and reversed), shuffled per block
  const sequences: { conditions: typeof cfg.conditions; cases: string[] }[] = []
  for (let r = 0; r < n; r++) {
    const conds = cfg.conditions.map((_, i) => cfg.conditions[(i + r) % n])
    sequences.push({ conditions: conds, cases: cfg.caseIds.map((_, i) => cfg.caseIds[(i + r) % n]) })
    sequences.push({ conditions: conds, cases: cfg.caseIds.map((_, i) => cfg.caseIds[(i + r + 1) % n]) })
  }
  let block: typeof sequences = []
  for (let i = 0; i < cfg.participantCount; i++) {
    if (block.length === 0) block = seededShuffle(sequences, rng)
    const seq = block.shift()!
    const key = participantKey(cfg.experimentId, cfg.randomSeed, i)
    out.push({
      assignmentId: `${cfg.experimentId}.A${String(i + 1).padStart(3, '0')}`,
      experimentId: cfg.experimentId,
      participantKey: key,
      tasks: seq.conditions.map((conditionId, k) => ({ taskId: `${key}.T${k + 1}`, caseId: seq.cases[k], conditionId, order: k + 1 })),
    })
  }
  return out
}
