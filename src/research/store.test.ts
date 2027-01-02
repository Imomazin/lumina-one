// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { analysisHash, evaluateCaseCached } from '@lumina/orchestrator'
import { replayBundle } from '@lumina/research'
import { useResearchStore } from './store'
import type { ExperimentConfig, ResponseRecord } from '@lumina/contracts'

const config: ExperimentConfig = {
  experimentId: 'STORE-TEST',
  protocolVersion: '0.1.0-draft',
  design: 'between_subjects',
  conditions: ['A', 'D'],
  caseIds: ['CASE-EXP', 'CASE-TURN'],
  participantCount: 4,
  randomSeed: 7,
  aiConfiguration: 'disabled',
  mode: 'rehearsal_synthetic',
}

function responseFor(caseId: string): ResponseRecord {
  return {
    responseVersion: '1.0.0',
    selectedOptionIds: caseId === 'CASE-EXP' ? ['EXP-O2'] : ['TURN-I2', 'TURN-I3'],
    mitigationAdopted: true,
    materialRiskKeys: [],
    justification: 'Synthetic store test response, not participant data.',
    confidence: 4,
  }
}

describe('research store', () => {
  beforeEach(() => {
    window.localStorage.clear()
    useResearchStore.getState().reset()
  })

  it('creates seeded assignments and frozen revisions', () => {
    useResearchStore.getState().createExperiment(config)
    const s = useResearchStore.getState()
    expect(s.assignments).toHaveLength(4)
    expect(s.revisions.map((r) => r.case.caseId).sort()).toEqual(['CASE-EXP', 'CASE-TURN'])
    expect(Object.isFrozen(s.revisions[0])).toBe(true)
  })

  it('binds every record to the revision it displayed and never restarts a task', () => {
    useResearchStore.getState().createExperiment(config)
    const s = useResearchStore.getState()
    for (const a of s.assignments) {
      for (const t of a.tasks) {
        const first = s.startTask(a.assignmentId, t.taskId)
        const again = useResearchStore.getState().startTask(a.assignmentId, t.taskId)
        expect(again).toBe(first)
        const rev = s.revisions.find((r) => r.revisionId === first.scenarioRevisionId)!
        expect(rev.case.caseId).toBe(t.caseId)
        if (t.conditionId === 'D') expect(first.displayedOutputHash).toBe(analysisHash(evaluateCaseCached(rev.case)))
        else expect(first.displayedOutputHash).toBeNull()
      }
    }
  })

  it('ignores a second submit and a stale submit after the experiment is replaced', () => {
    const st = useResearchStore.getState
    st().createExperiment(config)
    const a = st().assignments[0]
    const t = a.tasks[0]
    st().startTask(a.assignmentId, t.taskId)
    st().submitTask(t.taskId, responseFor(t.caseId), 120, [])
    const done = st().records[t.taskId]
    expect(done.taskCompletion).toBe('completed')
    st().submitTask(t.taskId, { ...responseFor(t.caseId), confidence: 1 }, 999, ['late'])
    expect(st().records[t.taskId]).toBe(done)

    st().createExperiment({ ...config, randomSeed: 8 })
    st().submitTask(t.taskId, responseFor(t.caseId), 10, [])
    expect(st().records).toEqual({})
  })

  it('produces a bundle that replays', () => {
    const st = useResearchStore.getState
    st().createExperiment(config)
    for (const a of st().assignments) {
      for (const t of a.tasks) {
        st().startTask(a.assignmentId, t.taskId)
        st().submitTask(t.taskId, responseFor(t.caseId), 60, [])
      }
    }
    const b = st().bundle()!
    expect(b.records).toHaveLength(st().assignments.reduce((n, a) => n + a.tasks.length, 0))
    expect(replayBundle(b).ok).toBe(true)
  })

  it('reports when browser storage is unavailable', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    useResearchStore.getState().createExperiment(config)
    expect(useResearchStore.getState().storageOk).toBe(false)
    spy.mockRestore()
  })
})
