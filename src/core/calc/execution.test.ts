import { describe, expect, it } from 'vitest'
import {
  emptyExecution, executionSchema, progress, measureState, nextRef, addMonths, schedule, milestoneCycle, reviewDue, firedTriggers, summariseExecution, isDone,
  type Execution, type Initiative, type Measure, type Milestone,
} from './execution'
import { currentVersion, pillarVersions, versionLabel, type StrategyOutput } from '../pillarOutputs'

const today = '2026-12-20'
const measure = (id: string, p: Partial<Measure> = {}): Measure => ({ id, name: id, unit: '%', parentId: null, objectiveId: null, baseline: 0, target: 100, current: 50, due: '', owner: '', source: '', ...p })
const ms = (id: string, due: string, p: Partial<Milestone> = {}): Milestone => ({ id, title: id, owner: '', due, dependsOn: [], done: false, taskId: null, ...p })
const initiative = (p: Partial<Initiative> = {}): Initiative => ({
  id: 'i1', ref: 'I-001', title: 'Partner launch', optionId: null, objectiveIds: [], owner: 'COO', status: 'In delivery',
  fundingRequired: 10, fundingApproved: 8, fte: 4, start: '2026-01-15', end: '2027-06-30', reviewCycle: 'Quarterly', lastReview: '2026-10-01',
  milestones: [], benefits: [], risks: [], triggers: [], ...p,
})

describe('measures', () => {
  it('computes progress for rising and falling measures and caps it', () => {
    expect(progress(measure('a', { baseline: 20, target: 60, current: 30 }))).toBeCloseTo(0.25, 12)
    expect(progress(measure('b', { baseline: 40, target: 10, current: 25 }))).toBeCloseTo(0.5, 12) // cost falling
    expect(progress(measure('c', { current: 150 }))).toBe(1)
    expect(progress(measure('d', { current: -5 }))).toBe(0)
    expect(progress(measure('e', { current: null }))).toBeNull()
    expect(progress(measure('f', { target: 0 }))).toBeNull()
  })
  it('classifies measure state against the due date', () => {
    expect(measureState(measure('a', { current: 100 }), today)).toBe('Met')
    expect(measureState(measure('a', { due: '2026-06-30' }), today)).toBe('Missed')
    expect(measureState(measure('a', { due: '2027-06-30' }), today)).toBe('In progress')
    expect(measureState(measure('a', { current: null }), today)).toBe('No data')
  })
})

describe('dates and references', () => {
  it('adds months without overflowing short months', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28')
    expect(addMonths('2026-11-15', 3)).toBe('2027-02-15')
  })
  it('numbers references', () => {
    expect(nextRef('I', ['I-001', 'I-007'], 3)).toBe('I-008')
    expect(nextRef('O', [], 1)).toBe('O-1')
  })
})

describe('initiatives', () => {
  const i = initiative({ milestones: [
    ms('design', '2026-11-30'),
    ms('build', '2026-11-15', { dependsOn: ['design'] }),
    ms('launch', '2027-03-31', { dependsOn: ['build'], taskId: 't1' }),
    ms('train', '2026-10-01', { done: true }),
  ] })
  it('finds overdue, blocked and conflicting milestones', () => {
    const s = schedule(i, today)
    expect(s.overdue).toEqual(['design', 'build'])
    expect(s.blocked).toEqual([{ id: 'build', waitingOn: ['design'] }, { id: 'launch', waitingOn: ['build'] }])
    expect(s.conflicts).toEqual([{ id: 'build', dependsOn: 'design' }])
    expect(s.done).toBe(1)
  })
  it('counts a milestone done when its workflow task is completed', () => {
    expect(isDone(i.milestones[2], { t1: 'Completed' })).toBe(true)
    expect(isDone(i.milestones[2], { t1: 'In progress' })).toBe(false)
    expect(schedule(i, today, { t1: 'Completed' }).done).toBe(2)
  })
  it('detects dependency loops and rejects them', () => {
    const loop = [ms('a', '', { dependsOn: ['b'] }), ms('b', '', { dependsOn: ['a'] })]
    expect(milestoneCycle(loop)).toBe(true)
    expect(milestoneCycle(i.milestones)).toBe(false)
    expect(executionSchema.safeParse({ ...emptyExecution(), initiatives: [initiative({ milestones: loop })] }).success).toBe(false)
  })
  it('schedules reviews from the last review or the start date', () => {
    expect(reviewDue(i, today)).toEqual({ due: '2027-01-01', overdue: false })
    expect(reviewDue({ ...i, lastReview: '2026-06-01' }, today)).toEqual({ due: '2026-09-01', overdue: true })
    expect(reviewDue({ ...i, lastReview: '', start: '' }, today).overdue).toBe(true)
    expect(reviewDue({ ...i, status: 'Proposed' }, today).due).toBeNull()
  })
})

describe('execution register', () => {
  const e: Execution = {
    fundingUnit: '£m',
    objectives: [{ id: 'o1', ref: 'O-1', title: 'Grow partner revenue', description: '', owner: 'CEO' }],
    measures: [
      measure('rev', { name: 'Partner revenue', objectiveId: 'o1', baseline: 0, target: 20, current: 5 }),
      measure('nps', { name: 'Partner NPS', objectiveId: 'o1', parentId: 'rev', baseline: 20, target: 40, current: 30 }),
    ],
    initiatives: [
      initiative({ objectiveIds: ['o1'], triggers: [{ id: 't', measureId: 'rev', comparator: 'below', threshold: 8, action: 'Revisit partner terms' }],
        benefits: [{ id: 'b', description: 'Margin', measureId: 'rev', expected: 6, realised: 1.5, due: '2027-12-31' }],
        risks: [{ id: 'r', description: 'Partner exits', likelihood: 3, impact: 5, owner: '', mitigation: '' }] }),
      initiative({ id: 'i2', ref: 'I-002', status: 'Proposed', fundingRequired: 5, fundingApproved: 0 }),
    ],
  }
  it('validates references and the measure tree', () => {
    expect(executionSchema.safeParse(e).success).toBe(true)
    expect(executionSchema.safeParse({ ...e, measures: [measure('a', { parentId: 'b' }), measure('b', { parentId: 'a' })] }).success).toBe(false)
    expect(executionSchema.safeParse({ ...e, measures: [measure('a', { objectiveId: 'missing' })] }).success).toBe(false)
  })
  it('fires recalibration triggers only for live initiatives', () => {
    expect(firedTriggers(e)).toEqual([{ initiative: 'I-001', measure: 'Partner revenue', comparator: 'below', threshold: 8, current: 5, action: 'Revisit partner terms' }])
    expect(firedTriggers({ ...e, initiatives: e.initiatives.map(i => ({ ...i, status: 'Stopped' as const })) })).toEqual([])
  })
  it('summarises funding, benefits, risks and objective progress', () => {
    const s = summariseExecution(e, today)
    expect(s.liveInitiatives).toBe(1)
    expect(s.initiatives.Proposed).toBe(1)
    expect([s.fundingRequired, s.fundingApproved]).toEqual([10, 8])
    expect([s.benefitsExpected, s.benefitsRealised]).toEqual([6, 1.5])
    expect(s.highDeliveryRisks).toBe(1)
    expect(s.objectiveProgress[0]).toEqual({ ref: 'O-1', title: 'Grow partner revenue', progress: (0.25 + 0.5) / 2, keyResults: 2 })
  })
})

describe('strategy versions with execution', () => {
  const record = (values: Record<string, unknown>) => ({
    id: 'd1', name: 'STRATEGY · v1', organization: 'Org', scenarioId: 'sc', status: 'Active' as const, history: [],
    evidence: [{ id: 'e1', title: versionLabel('strategy'), url: '', notes: JSON.stringify({ version: 1, pillar: 'strategy', scenario: 'sc', values: { ...values, memo: '', sources: [] } }), added: '2026-12-20T10:00:00Z' }],
  })
  it('loads older versions without an execution register', () => {
    expect((currentVersion([record({})], 'strategy', 'sc')?.output as StrategyOutput).execution).toBeNull()
  })
  it('carries the register into ONE and rejects a broken one', () => {
    const e: Execution = { ...emptyExecution(), initiatives: [initiative({ milestones: [ms('a', '2020-01-01')] })] }
    const s = currentVersion([record({ execution: e })], 'strategy', 'sc')?.output as StrategyOutput
    expect(s.execution?.liveInitiatives).toBe(1)
    expect(s.execution?.overdueMilestones).toBe(1)
    const broken = { ...e, initiatives: [initiative({ objectiveIds: ['missing'] })] }
    expect(pillarVersions([record({ execution: broken })], 'strategy', 'sc').invalid).toBe(1)
  })
})
