/** Immutable scenario revisions. A changed assumption always produces a new revision with its own hash. */
import { DecisionCase, hashOf, type ScenarioRevision } from '@lumina/contracts'

export function createRevision(c: DecisionCase, parent: ScenarioRevision | null, reason: string, createdAt: string): ScenarioRevision {
  const parsed = DecisionCase.parse(c)
  const contentHash = hashOf(parsed)
  const number = parent ? parent.revisionNumber + 1 : 1
  return Object.freeze({
    scenarioId: parent?.scenarioId ?? `${parsed.caseId}.scenario`,
    revisionId: `${parsed.caseId}.r${number}.${contentHash.slice(0, 12)}`,
    parentRevisionId: parent?.revisionId ?? null,
    revisionNumber: number,
    createdAt,
    reason,
    case: parsed,
    contentHash,
  })
}

/** Applies the case's declared shock event to produce the post-shock case content. */
export function applyShock(c: DecisionCase): DecisionCase {
  if (!c.shock) throw new Error(`${c.caseId} declares no shock event`)
  const next: DecisionCase = JSON.parse(JSON.stringify(c)) as DecisionCase
  for (const ch of c.shock.changes) {
    const o = next.options.find((x) => x.id === ch.optionId)
    if (!o) throw new Error(`shock references unknown option ${ch.optionId}`)
    if (ch.field === 'cashflows') o.cashflows = ch.value as number[]
    else if (ch.field === 'upfrontInvestment') o.upfrontInvestment = ch.value as number
    else {
      const r = o.risks.find((x) => x.id === ch.riskId)
      if (!r) throw new Error(`shock references unknown risk ${ch.riskId}`)
      if (ch.field === 'risk.probability') r.probability = ch.value as number
      else r.impact = ch.value as number
    }
  }
  next.caseVersion = c.caseVersion.replace(/(\d+)$/, (m) => String(Number(m) + 1))
  delete next.shock
  return DecisionCase.parse(next)
}
