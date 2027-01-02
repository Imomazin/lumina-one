import { DecisionCase } from '@lumina/contracts'
import { expansionCase } from './expansion'
import { turnaroundCase } from './turnaround'
export { RUBRIC_NOTE } from './common'

/** Parsed, validated case library. Parsing throws if any fixture breaks the contract. */
export const CASE_LIBRARY: DecisionCase[] = [DecisionCase.parse(expansionCase), DecisionCase.parse(turnaroundCase)]

export function getCase(caseId: string): DecisionCase {
  const c = CASE_LIBRARY.find((x) => x.caseId === caseId)
  if (!c) throw new Error(`unknown case ${caseId}`)
  return c
}
