/**
 * Research workspace state. Revision-keyed and synchronous: every analysis is derived on demand from an
 * immutable revision with evaluateCaseCached, so a view can never show outputs from another revision.
 */
import { create } from 'zustand'
import { ExperimentConfig, type Assignment, type ResponseRecord, type ScenarioRevision, type TaskRunRecord } from '@lumina/contracts'
import { BUNDLE_VERSION, completeRecord, frozenRevisions, generateAssignments, modelVersions, startRecord, type ResearchBundle } from '@lumina/research'
import { clearState, loadState, saveState } from './storage'

export const SOFTWARE_SHA: string = import.meta.env.VITE_SOFTWARE_SHA ?? 'unknown'

interface Persisted {
  config: ExperimentConfig | null
  assignments: Assignment[]
  records: Record<string, TaskRunRecord>
}

interface ResearchState extends Persisted {
  revisions: ScenarioRevision[]
  storageOk: boolean
  createExperiment: (cfg: ExperimentConfig) => void
  startTask: (assignmentId: string, taskId: string) => TaskRunRecord
  submitTask: (taskId: string, response: ResponseRecord, activeSeconds: number, interruptions: string[]) => void
  reset: () => void
  bundle: () => ResearchBundle | null
}

const initial = loadState<Persisted>()

export const useResearchStore = create<ResearchState>((set, get) => {
  const persist = (p: Partial<Persisted>) => {
    const s = { ...get(), ...p }
    const ok = saveState({ config: s.config, assignments: s.assignments, records: s.records })
    set({ ...p, storageOk: ok })
  }
  return {
    config: initial?.config ?? null,
    assignments: initial?.assignments ?? [],
    records: initial?.records ?? {},
    revisions: initial?.config ? frozenRevisions(initial.config.caseIds) : [],
    storageOk: true,
    createExperiment: (cfgInput) => {
      const config = ExperimentConfig.parse(cfgInput)
      set({ revisions: frozenRevisions(config.caseIds) })
      persist({ config, assignments: generateAssignments(config), records: {} })
    },
    startTask: (assignmentId, taskId) => {
      const s = get()
      const existing = s.records[taskId]
      if (existing) return existing
      const a = s.assignments.find((x) => x.assignmentId === assignmentId)
      const task = a?.tasks.find((t) => t.taskId === taskId)
      if (!s.config || !a || !task) throw new Error('unknown task')
      const rev = s.revisions.find((r) => r.case.caseId === task.caseId)
      if (!rev) throw new Error('case revision missing')
      const rec = startRecord(s.config, a, taskId, rev, SOFTWARE_SHA, new Date().toISOString())
      persist({ records: { ...s.records, [taskId]: rec } })
      return rec
    },
    submitTask: (taskId, response, activeSeconds, interruptions) => {
      const s = get()
      const rec = s.records[taskId]
      if (!rec || rec.taskCompletion === 'completed') return
      const rev = s.revisions.find((r) => r.revisionId === rec.scenarioRevisionId)
      if (!rev) throw new Error('revision missing')
      const done = { ...completeRecord(rec, rev, response, new Date().toISOString(), activeSeconds), interruptionFlags: interruptions }
      persist({ records: { ...s.records, [taskId]: done } })
    },
    reset: () => {
      clearState()
      set({ config: null, assignments: [], records: {}, revisions: [] })
    },
    bundle: () => {
      const s = get()
      if (!s.config) return null
      return {
        bundleVersion: BUNDLE_VERSION,
        config: s.config,
        softwareSha: SOFTWARE_SHA,
        modelVersions: modelVersions(),
        caseRevisions: s.revisions,
        assignments: s.assignments,
        records: s.assignments.flatMap((a) => a.tasks.map((t) => s.records[t.taskId]).filter((r): r is TaskRunRecord => !!r)),
      }
    },
  }
})
