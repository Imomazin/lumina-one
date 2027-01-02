/**
 * Replay: recomputes everything deterministic in a bundle and compares it with what was stored.
 * Checks: case revisions re-derive to the same hashes; assignments regenerate identically from config and seed;
 * every condition-D record's displayed analysis hash is reproduced; every completed record's feasibility is reproduced.
 */
import { analysisHash, evaluateCase as evaluateFresh, assessSelection } from '@lumina/orchestrator'
import { canonicalJson } from '@lumina/contracts'
import { generateAssignments } from './assignment'
import { frozenRevisions, type ResearchBundle } from './records'

export interface ReplayCheck {
  check: string
  subject: string
  ok: boolean
  detail: string
}

export function replayBundle(b: ResearchBundle): { ok: boolean; checks: ReplayCheck[] } {
  const checks: ReplayCheck[] = []
  const regenerated = frozenRevisions(b.config.caseIds)
  for (const stored of b.caseRevisions) {
    const fresh = regenerated.find((r) => r.case.caseId === stored.case.caseId)
    checks.push({ check: 'case revision hash', subject: stored.case.caseId, ok: !!fresh && fresh.contentHash === stored.contentHash, detail: fresh ? `${stored.contentHash.slice(0, 12)} vs ${fresh.contentHash.slice(0, 12)}` : 'case missing from library' })
  }
  const assignments = generateAssignments(b.config)
  checks.push({ check: 'assignments regenerate from seed', subject: b.config.experimentId, ok: canonicalJson(assignments) === canonicalJson(b.assignments), detail: `${assignments.length} assignments` })
  // replay recomputes from scratch (no cache), once per revision
  const fresh = new Map<string, ReturnType<typeof evaluateFresh>>()
  for (const r of b.records) {
    const rev = b.caseRevisions.find((x) => x.revisionId === r.scenarioRevisionId)
    if (!rev) {
      checks.push({ check: 'revision present', subject: r.taskId, ok: false, detail: 'revision missing' })
      continue
    }
    if (!fresh.has(rev.revisionId)) fresh.set(rev.revisionId, evaluateFresh(rev.case))
    const analysis = fresh.get(rev.revisionId)!
    if (r.conditionId === 'D') {
      const h = analysisHash(analysis)
      checks.push({ check: 'displayed analysis reproduced', subject: r.taskId, ok: h === r.displayedOutputHash, detail: h.slice(0, 12) })
    }
    if (r.response) {
      const f = assessSelection(rev.case, analysis, r.response.selectedOptionIds, r.response.mitigationAdopted)
      const expected = f.feasible ? 'feasible' : 'infeasible'
      checks.push({ check: 'feasibility reproduced', subject: r.taskId, ok: expected === r.feasibility, detail: expected })
    }
  }
  return { ok: checks.every((c) => c.ok), checks }
}
