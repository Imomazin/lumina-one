import { describe, expect, it } from 'vitest'
import { incidentSchema, closureGaps, escalation, escalationRule, feedbackForRisks, summariseIncidents, nextIncidentRef, emptyIncidentLog, type Incident } from './incidents'

const now = new Date('2026-12-01T12:00:00Z')
const inc = (p: Partial<Incident>): Incident => ({
  id: 'i', ref: 'INC-001', kind: 'Incident', title: 'Payment sent to fraudulent account', description: '', category: 'Financial', businessUnit: 'Treasury',
  occurred: '2026-11-20', reported: '2026-11-21', reporter: 'AP clerk', owner: 'Head of treasury', severity: 4, actualLoss: 48000, riskIds: ['r1'], controlIds: ['c1'],
  stage: 'Reported', escalatedTo: '', escalatedOn: '', rca: { method: 'Five whys', immediateCause: '', rootCauses: [], factors: '' }, actions: [], reassessments: [], lessons: '', closure: { by: '', date: '', evidence: '' }, history: [], ...p,
})
const complete = (p: Partial<Incident> = {}) => inc({
  rca: { method: 'Five whys', immediateCause: 'Bank details changed by email', rootCauses: ['Call-back step skipped under time pressure'], factors: '' },
  actions: [{ id: 'a', action: 'Enforce call-back in the payment system', owner: 'IT', due: '2026-11-30', done: true, closedOn: '2026-11-28', evidence: 'Change ticket 881' }],
  reassessments: [{ controlId: 'c1', date: '2026-11-29', outcome: 'Failed', note: 'Manual step bypassed' }],
  lessons: 'Manual call-backs fail under pressure; make them system-enforced.', closure: { by: 'CRO', date: '2026-11-30', evidence: 'Closure memo' }, stage: 'Closed', ...p,
})

describe('incidents', () => {
  it('refuses closure until each step is recorded', () => {
    expect(closureGaps(inc({}))).toHaveLength(4)
    expect(incidentSchema.safeParse(inc({ stage: 'Closed' })).success).toBe(false)
    expect(closureGaps(complete())).toEqual([])
    expect(incidentSchema.safeParse(complete()).success).toBe(true)
    expect(closureGaps(complete({ reassessments: [] }))).toEqual(['Reassess every linked control'])
    expect(closureGaps(complete({ actions: [{ id: 'a', action: 'x', owner: '', due: '', done: true, closedOn: '', evidence: '' }] }))).toEqual(['Record evidence for each completed action'])
  })

  it('checks dates and near-miss losses', () => {
    expect(incidentSchema.safeParse(inc({ reported: '2026-11-19' })).success).toBe(false)
    expect(incidentSchema.safeParse(inc({ kind: 'Near miss', actualLoss: 10 })).success).toBe(false)
    expect(incidentSchema.safeParse(inc({ kind: 'Near miss', actualLoss: null })).success).toBe(true)
  })

  it('applies the most severe matching escalation rule and its deadline', () => {
    const rules = emptyIncidentLog().rules
    expect(escalationRule(rules, 5)?.to).toBe('Executive committee')
    expect(escalationRule(rules, 3)?.to).toBe('Risk committee')
    expect(escalationRule(rules, 2)).toBeNull()
    expect(escalation(inc({}), rules, now)).toMatchObject({ state: 'Overdue', dueBy: '2026-11-22 00:00' })
    expect(escalation(inc({ escalatedOn: '2026-11-21' }), rules, now).state).toBe('Escalated')
    expect(escalation(inc({ escalatedOn: '2026-11-25' }), rules, now).state).toBe('Escalated late')
    expect(escalation(inc({ severity: 2 }), rules, now).state).toBe('Not required')
    expect(escalation(inc({ reported: '2026-12-01' }), rules, now).state).toBe('Due')
  })

  it('feeds closed lessons, losses and control failures into risk reviews and summarises the log', () => {
    const log = { ...emptyIncidentLog(), incidents: [complete(), inc({ id: 'j', ref: 'INC-002', kind: 'Near miss', actualLoss: null, severity: 2, occurred: '2026-11-25', reported: '2026-11-25' }), inc({ id: 'k', ref: 'INC-003', occurred: '2025-06-01', reported: '2025-06-01' })] }
    const f = feedbackForRisks(log, now).get('r1')!
    expect(f).toMatchObject({ incidents: 1, nearMisses: 1, open: 1, actualLoss: 48000, latest: '2026-11-25', controlsFailed: 1 })
    expect(f.lessons[0].ref).toBe('INC-001')
    expect(summariseIncidents(log, now)).toMatchObject({ total: 3, open: 2, nearMisses: 1, escalationsOverdue: 1, closed12m: 1, actualLoss12m: 48000 })
    expect(nextIncidentRef(log.incidents)).toBe('INC-004')
  })
})
