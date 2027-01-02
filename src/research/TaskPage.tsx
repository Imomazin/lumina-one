import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import type { ResponseRecord } from '@lumina/contracts'
import { evaluateCaseCached } from '@lumina/orchestrator'
import { Button, Card } from '../components/ui'
import { CaseMaterials } from './CaseMaterials'
import { IntegratedAnalysis } from './IntegratedAnalysis'
import { ResearchShell } from './ResearchShell'
import { useResearchStore } from './store'

/** Active-time clock: excludes time while the page is hidden and records each interruption. */
function useActiveClock() {
  const active = useRef(0)
  const since = useRef<number | null>(typeof document !== 'undefined' && document.hidden ? null : Date.now())
  const [interruptions, setInterruptions] = useState<string[]>([])
  useEffect(() => {
    const onVis = () => {
      if (document.hidden) {
        if (since.current !== null) active.current += Date.now() - since.current
        since.current = null
        setInterruptions((xs) => [...xs, `hidden@${new Date().toISOString()}`])
      } else {
        since.current = Date.now()
      }
    }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])
  const seconds = () => (active.current + (since.current !== null ? Date.now() - since.current : 0)) / 1000
  return { seconds, interruptions }
}

const CONFIDENCE_ANCHORS: Record<number, string> = { 1: 'Not at all confident', 4: 'Moderately confident', 7: 'Completely confident' }

export function TaskPage() {
  const { assignmentId = '', taskId = '' } = useParams()
  const { assignments, revisions, records, startTask, submitTask } = useResearchStore()
  const assignment = assignments.find((a) => a.assignmentId === assignmentId)
  const task = assignment?.tasks.find((t) => t.taskId === taskId)
  const rev = revisions.find((r) => r.case.caseId === task?.caseId)
  const [startError, setStartError] = useState<string | null>(null)
  useEffect(() => {
    if (assignment && task) {
      try {
        startTask(assignment.assignmentId, task.taskId)
      } catch (e) {
        setStartError(e instanceof Error ? e.message : 'could not start task')
      }
    }
  }, [assignment, task, startTask])
  const clock = useActiveClock()
  const analysis = useMemo(() => (rev && task?.conditionId === 'D' ? evaluateCaseCached(rev.case) : null), [rev, task?.conditionId])

  const [selected, setSelected] = useState<string[]>([])
  const [mitigation, setMitigation] = useState<boolean | null>(null)
  const [material, setMaterial] = useState<string[]>([])
  const [justification, setJustification] = useState('')
  const [confidence, setConfidence] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  if (!assignment || !task || !rev) {
    return (
      <ResearchShell participant>
        <Card>
          <p className="text-gray-900 dark:text-white">This task link is not valid for the current rehearsal experiment.</p>
          <Link className="mt-3 inline-block text-blue-600 hover:underline" to="/research">Return to the researcher console</Link>
        </Card>
      </ResearchShell>
    )
  }
  const record = records[taskId]
  if (startError) {
    return (
      <ResearchShell participant>
        <Card><p role="alert" className="text-red-600">The task could not start: {startError}</p></Card>
      </ResearchShell>
    )
  }
  if (record?.taskCompletion === 'completed') {
    const next = assignment.tasks.find((t) => records[t.taskId]?.taskCompletion !== 'completed')
    return (
      <ResearchShell participant>
        <Card>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">Response recorded</h1>
          <p className="mt-2 text-gray-700 dark:text-gray-300">Thank you. Your decision for this task has been saved.</p>
          {next ? (
            <Link className="mt-4 inline-block font-medium text-blue-600 hover:underline" to={`/research/task/${assignment.assignmentId}/${next.taskId}`}>
              Continue to the next task
            </Link>
          ) : (
            <p className="mt-4 text-gray-700 dark:text-gray-300">All tasks in this session are complete.</p>
          )}
        </Card>
      </ResearchShell>
    )
  }

  const c = rev.case
  const single = c.selectionMode === 'single'
  const riskChoices = Array.from(new Map(c.options.flatMap((o) => o.risks.map((r) => [r.dedupKey, r.title] as const))).entries())
  const toggle = (xs: string[], x: string) => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (selected.length === 0) return setError(single ? 'Choose one option.' : 'Choose at least one initiative.')
    if (mitigation === null) return setError('Say whether you would fund the mitigation package.')
    if (confidence === null) return setError('Rate your confidence.')
    if (justification.trim().length < 20) return setError('Give your reasoning in at least a sentence or two.')
    const response: ResponseRecord = {
      responseVersion: '1.0.0',
      selectedOptionIds: selected,
      mitigationAdopted: mitigation,
      materialRiskKeys: material,
      justification: justification.trim(),
      confidence,
    }
    setError(null)
    submitTask(taskId, response, clock.seconds(), clock.interruptions)
  }

  return (
    <ResearchShell participant>
      <p className="text-sm text-gray-500">Task {task.order} of {assignment.tasks.length}</p>
      <CaseMaterials c={c} />
      {analysis && <IntegratedAnalysis c={c} a={analysis} revisionId={rev.revisionId} />}
      <Card>
        <form onSubmit={submit} className="space-y-6" noValidate>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Your decision</h2>
          <fieldset>
            <legend className="font-semibold text-gray-900 dark:text-white">{single ? 'Which option do you recommend?' : 'Which initiatives do you recommend funding?'}</legend>
            <div className="mt-2 space-y-2">
              {c.options.map((o) => (
                <label key={o.id} className="flex items-center gap-2 text-gray-800 dark:text-gray-200">
                  <input
                    type={single ? 'radio' : 'checkbox'}
                    name="selection"
                    value={o.id}
                    checked={selected.includes(o.id)}
                    onChange={() => setSelected(single ? [o.id] : toggle(selected, o.id))}
                  />
                  {o.name}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="font-semibold text-gray-900 dark:text-white">Would you fund the available mitigation for your selection?</legend>
            <div className="mt-2 flex gap-6">
              {[true, false].map((v) => (
                <label key={String(v)} className="flex items-center gap-2 text-gray-800 dark:text-gray-200">
                  <input type="radio" name="mitigation" checked={mitigation === v} onChange={() => setMitigation(v)} />
                  {v ? 'Yes' : 'No'}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="font-semibold text-gray-900 dark:text-white">Which risks do you consider material to your decision?</legend>
            <div className="mt-2 grid sm:grid-cols-2 gap-2">
              {riskChoices.map(([key, title]) => (
                <label key={key} className="flex items-center gap-2 text-gray-800 dark:text-gray-200">
                  <input type="checkbox" checked={material.includes(key)} onChange={() => setMaterial(toggle(material, key))} />
                  {title}
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor="justification" className="font-semibold text-gray-900 dark:text-white">Explain your reasoning to the board</label>
            <p className="text-sm text-gray-500">Please do not include your name or any personal information.</p>
            <textarea
              id="justification"
              className="mt-2 w-full min-h-40 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 p-3 text-gray-900 dark:text-gray-100"
              maxLength={4000}
              value={justification}
              onChange={(e) => setJustification(e.target.value)}
            />
          </div>
          <fieldset>
            <legend className="font-semibold text-gray-900 dark:text-white">How confident are you that this is a good decision?</legend>
            <div className="mt-2 flex flex-wrap gap-4">
              {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                <label key={n} className="flex flex-col items-center text-gray-800 dark:text-gray-200 text-sm">
                  <input type="radio" name="confidence" checked={confidence === n} onChange={() => setConfidence(n)} aria-label={`${n}${CONFIDENCE_ANCHORS[n] ? `, ${CONFIDENCE_ANCHORS[n]}` : ''}`} />
                  <span>{n}</span>
                  <span className="text-xs text-gray-500 max-w-24 text-center">{CONFIDENCE_ANCHORS[n] ?? ''}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {error && <p role="alert" className="text-red-600">{error}</p>}
          <Button type="submit">Submit decision</Button>
        </form>
      </Card>
    </ResearchShell>
  )
}
