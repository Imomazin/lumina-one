import { describe, expect, it } from 'vitest'
import { STAGES, draftStage, emptyDraft, recordStage, NO_ACTION } from './lifecycle'
import { startPlan, reviewPlan, readPlan, type Plan } from './corrections'

const met = (v: number) => v <= 8
const now = '2027-01-02T10:00:00Z'
const base: Plan = { pillar: 'risk', source: 'January', version: 'v1', owner: 'Operations', due: '2027-02-01', metric: 'R-101 residual score', baseline: 16, target: 8, action: 'Test the weakest control', reviews: [] }
const kase = {
  finding: 'R-101 residual score', diagnosis: { cause: 'Covenant monitoring control is manual', evidence: 'Control test CT-7' },
  options: [{ action: 'Test the weakest control', effect: 'Residual falls to 8', effort: 'Medium' as const, risk: 'Test finds deeper failure' }, { action: NO_ACTION, effect: 'Stays at 16', effort: 'Low' as const, risk: 'Breach' }],
  chosen: 0, rationale: 'Only option that tests the cause',
  approval: { by: 'A. Finance', role: 'CFO', at: now, affected: ['New corrective action'], implications: 'Commits Operations', confirmed: true as const },
}

describe('intervention lifecycle', () => {
  it('has the nine stages in order', () => {
    expect(STAGES).toEqual(['Identify', 'Diagnose', 'Evaluate', 'Recommend', 'Approve', 'Execute', 'Monitor', 'Verify', 'Reassess'])
  })

  it('advances the draft only as each stage is completed', () => {
    const d = emptyDraft()
    expect(draftStage(d)).toBe('Identify')
    d.finding = 'Gap'; expect(draftStage(d)).toBe('Diagnose')
    d.cause = 'Cause'; d.evidence = 'Ref'; expect(draftStage(d)).toBe('Evaluate')
    d.options[0] = { action: 'Pilot', effect: 'Closes gap', effort: 'Low', risk: 'Delay' }
    d.options[1] = { ...d.options[1], risk: 'No change' }
    expect(draftStage(d)).toBe('Recommend')
    d.chosen = 0; expect(draftStage(d)).toBe('Recommend')
    d.rationale = 'Cheapest'; expect(draftStage(d)).toBe('Approve')
    d.options = d.options.slice(0, 1); expect(draftStage(d)).toBe('Evaluate')
  })

  it('stores the approved case once and keeps it through reviews', () => {
    const record = startPlan({ ...base, case: kase }, 's', 'Test', now)
    expect(record.history[0].event).toBe('Approved by A. Finance (CFO)')
    const reviewed = reviewPlan(record, { actual: 12, evidence: 'Retest CT-8', reviewer: 'QA', at: now, next: 'Automate the check', due: '2027-03-01' })
    expect(readPlan(reviewed)?.case).toEqual(kase)
  })

  it('refuses an action that differs from the approved option, or approving no action', () => {
    expect(() => startPlan({ ...base, action: 'Something else', case: kase }, 's', 'Test', now)).toThrow()
    expect(() => startPlan({ ...base, action: NO_ACTION, case: { ...kase, chosen: 1 } }, 's', 'Test', now)).toThrow()
    expect(() => startPlan({ ...base, case: { ...kase, approval: { ...kase.approval, confirmed: false as unknown as true } } }, 's', 'Test', now)).toThrow()
    expect(() => startPlan({ ...base, case: { ...kase, options: kase.options.slice(0, 1) } }, 's', 'Test', now)).toThrow()
  })

  it('still reads actions created before the lifecycle', () => {
    expect(readPlan(startPlan(base, 's', 'Test', now))?.case).toBeUndefined()
  })

  it('places saved actions in Execute, Monitor, Verify and Reassess', () => {
    const at = (reviews: number[], status = 'Active', reviewState?: 'Pending' | 'Verified' | 'Returned') => recordStage({ status, reviewState, reviews: reviews.map(actual => ({ actual })), met })
    expect(at([])).toMatchObject({ stage: 'Execute', done: false })
    expect(at([12])).toMatchObject({ stage: 'Reassess', done: false })
    expect(at([12, 8], 'Active', 'Pending')).toMatchObject({ stage: 'Verify', done: false })
    expect(at([8], 'Active', 'Returned')).toMatchObject({ stage: 'Reassess' })
    expect(at([8], 'Closed', 'Verified')).toMatchObject({ stage: 'Verify', done: true })
    expect(at([8], 'Active')).toMatchObject({ stage: 'Monitor' })
  })
})
