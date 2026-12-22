import { describe, expect, it } from 'vitest'
import { assess, summariseControls, controlSchema, testSchema, nextControlRef, type LibraryControl, type ControlTest } from './controls'
import { classify, status, summariseIndicators, indicatorSchema, type Indicator } from './indicators'

const today = new Date('2026-12-01T00:00:00Z')
const test = (p: Partial<ControlTest>): ControlTest => ({ id: 't', date: '2026-10-01', method: 'Re-performance', population: 400, sample: 25, exceptions: 0, evidence: 'WP-12', tester: 'Internal audit', independent: true, conclusion: 'Effective', rationale: '', ...p })
const ctl = (p: Partial<LibraryControl>): LibraryControl => ({ id: 'c', ref: 'C-001', name: 'Payment approval', objective: 'Only authorised payments are released', owner: 'Finance', riskIds: [], design: 'Effective', cycle: 'Quarterly', reviewRequired: false, review: { by: '', date: '', agrees: false, note: '' }, tests: [test({})], remediation: [], ...p })

describe('control assurance', () => {
  it('assures a control only with effective design, a current evidenced effective test and nothing overdue', () => {
    expect(assess(ctl({}), today)).toMatchObject({ status: 'Assured', nextTestDue: '2027-01-01', exceptionRate: 0 })
    expect(assess(ctl({ design: 'Not assessed' }), today).status).toBe('Design gap')
    expect(assess(ctl({ tests: [] }), today).status).toBe('Not tested')
    expect(assess(ctl({ tests: [test({ conclusion: 'Partially effective' })] }), today).status).toBe('Operating gap')
    expect(assess(ctl({ tests: [test({ evidence: '' })] }), today).status).toBe('Operating gap')
    expect(assess(ctl({ tests: [test({ date: '2026-06-01' })] }), today).status).toBe('Test overdue')
    expect(assess(ctl({ remediation: [{ id: 'r', action: 'Fix', owner: '', due: '2026-11-01', done: false, closedOn: '' }] }), today).status).toBe('Remediation overdue')
    expect(assess(ctl({ reviewRequired: true }), today).status).toBe('Review outstanding')
    expect(assess(ctl({ reviewRequired: true, review: { by: 'Audit', date: '2026-10-15', agrees: true, note: '' } }), today).status).toBe('Assured')
    expect(assess(ctl({ owner: '' }), today).status).toBe('Operating gap')
  })

  it('validates samples and requires a reason for an effective conclusion with exceptions', () => {
    expect(testSchema.safeParse(test({ sample: 500 })).success).toBe(false)
    expect(testSchema.safeParse(test({ exceptions: 30 })).success).toBe(false)
    expect(testSchema.safeParse(test({ exceptions: 1 })).success).toBe(false)
    expect(testSchema.safeParse(test({ exceptions: 1, rationale: 'Isolated keying error, corrected same day' })).success).toBe(true)
    expect(controlSchema.safeParse(ctl({ objective: ' ' })).success).toBe(false)
    expect(nextControlRef([ctl({}), ctl({ ref: 'C-009' })])).toBe('C-010')
  })

  it('summarises the register', () => {
    const s = summariseControls({ controls: [ctl({}), ctl({ id: 'd', tests: [] }), ctl({ id: 'e', tests: [test({ exceptions: 2, rationale: 'x' })] })] }, today)
    expect(s).toMatchObject({ total: 3, assured: 2, effectiveWithExceptions: 1 })
    expect(s.byStatus['Not tested']).toBe(1)
  })
})

const kri = (p: Partial<Indicator>): Indicator => ({ id: 'k', name: 'Overdue patches', definition: '', owner: 'CISO', unit: '%', source: 'Patch tool', riskIds: [], direction: 'Higher is worse', warning: 5, appetite: 10, tolerance: 15, capacity: 25, allowedBreachDays: 30, escalateTo: 'Risk committee', reportFrom: 'Above appetite', readings: [], ...p })

describe('risk indicators', () => {
  it('classifies readings in either direction', () => {
    const k = kri({})
    expect([3, 5, 10, 11, 16, 30].map(v => classify(k, v))).toEqual(['Within appetite', 'Early warning', 'Early warning', 'Above appetite', 'Above tolerance', 'Capacity breached'])
    const low = kri({ direction: 'Lower is worse', warning: 95, appetite: 90, tolerance: 85, capacity: null })
    expect([99, 92, 89, 80].map(v => classify(low, v))).toEqual(['Within appetite', 'Early warning', 'Above appetite', 'Above tolerance'])
  })

  it('measures breach duration from the first consecutive breach and decides escalation', () => {
    const k = kri({ readings: [{ date: '2026-08-01', value: 12, note: '' }, { date: '2026-09-01', value: 4, note: '' }, { date: '2026-10-01', value: 11, note: '' }, { date: '2026-11-01', value: 12, note: '' }] })
    expect(status(k, today)).toMatchObject({ level: 'Above appetite', breachSince: '2026-10-01', breachDays: 61, escalationDue: true, reportable: true, trend: 'Worsening', stale: false })
    expect(status(kri({ allowedBreachDays: 90, readings: k.readings }), today).escalationDue).toBe(false)
    expect(status(kri({ allowedBreachDays: 90, readings: [{ date: '2026-11-20', value: 16, note: '' }] }), today).escalationDue).toBe(true)
    expect(status(kri({}), today).level).toBeNull()
  })

  it('refuses thresholds out of order and duplicate dates, and summarises', () => {
    expect(indicatorSchema.safeParse(kri({ tolerance: 8 })).success).toBe(false)
    expect(indicatorSchema.safeParse(kri({ direction: 'Lower is worse' })).success).toBe(false)
    expect(indicatorSchema.safeParse(kri({ readings: [{ date: '2026-01-01', value: 1, note: '' }, { date: '2026-01-01', value: 2, note: '' }] })).success).toBe(false)
    const s = summariseIndicators({ indicators: [kri({ readings: [{ date: '2026-11-01', value: 20, note: '' }] }), kri({ id: 'z', name: 'Staff turnover', readings: [{ date: '2026-11-01', value: 2, note: '' }] }), kri({ id: 'n' })] }, today)
    expect(s).toMatchObject({ total: 3, noReadings: 1, escalationsDue: 1 })
    expect(s.reportable.map(r => r.name)).toEqual(['Overdue patches'])
  })
})
