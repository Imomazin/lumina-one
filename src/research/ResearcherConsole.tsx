import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { CASE_LIBRARY, RUBRIC_NOTE } from '@lumina/cases'
import { CONDITION_DESCRIPTIONS, IMPLEMENTED_CONDITIONS, type ConditionId } from '@lumina/contracts'
import { buildExport, replayBundle, type ReplayCheck } from '@lumina/research'
import { Badge, Button, Card, Section } from '../components/ui'
import { ResearchShell } from './ResearchShell'
import { RevisionExplorer } from './RevisionExplorer'
import { SOFTWARE_SHA, useResearchStore } from './store'

function download(name: string, body: string, type: string) {
  const url = URL.createObjectURL(new Blob([body], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function ResearcherConsole() {
  const { config, assignments, records, createExperiment, reset, bundle, storageOk } = useResearchStore()
  const [form, setForm] = useState({ experimentId: 'REHEARSAL-AD', protocolVersion: '0.1.0-draft', design: 'between_subjects' as const, participantCount: 8, randomSeed: 20270122 })
  const [formError, setFormError] = useState<string | null>(null)
  const [replay, setReplay] = useState<{ ok: boolean; checks: ReplayCheck[] } | null>(null)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    try {
      createExperiment({ ...form, conditions: ['A', 'D'], caseIds: CASE_LIBRARY.map((c) => c.caseId), aiConfiguration: 'disabled', mode: 'rehearsal_synthetic' })
      setFormError(null)
      setReplay(null)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Configuration is not valid')
    }
  }
  const b = bundle()
  const completed = b?.records.filter((r) => r.taskCompletion === 'completed').length ?? 0

  return (
    <ResearchShell>
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Research edition</h1>
        <p className="mt-2 max-w-3xl text-gray-600 dark:text-gray-400">
          Controlled comparison of conventional decision materials (condition A) with integrated strategy, risk and finance intelligence (condition D) on standardised synthetic cases. Build {SOFTWARE_SHA.slice(0, 12)}.
        </p>
        {!storageOk && <p role="alert" className="mt-2 text-red-600">Browser storage is unavailable, so this rehearsal will not survive a reload.</p>}
      </div>

      <Link to="/research/workbench" className="inline-flex rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">Open decision workbench</Link>

      <Section title="Case library" description="Version-controlled synthetic fixtures. Each needs independent expert review before use with participants.">
        <div className="grid gap-4 md:grid-cols-2">
          {CASE_LIBRARY.map((c) => (
            <Card key={c.caseId}>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-gray-400">{c.caseId} v{c.caseVersion}</span>
                <Badge variant="warning" size="sm">{c.provenance.reviewStatus}</Badge>
              </div>
              <h3 className="mt-1 font-semibold text-gray-900 dark:text-white">{c.title}</h3>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                {c.options.length} {c.selectionMode === 'single' ? 'options, choose one' : 'initiatives, choose a portfolio'}; {c.evidence.length} exhibits; rubric {c.rubric.version}{c.shock ? '; includes a shock event' : ''}.
              </p>
            </Card>
          ))}
        </div>
        <p className="text-sm text-gray-600 dark:text-gray-400">{RUBRIC_NOTE}</p>
      </Section>

      <Section title="Scenario revisions" description="Integrated analysis of each case and the effect of its declared shock, computed from immutable revisions.">
        <RevisionExplorer />
      </Section>

      <Section title="Rehearsal experiment" description="Seeded assignment to conditions. Only conditions A and D are implemented in this release.">
        <Card>
          <form onSubmit={submit} className="grid gap-4 md:grid-cols-3" noValidate>
            <Field label="Experiment id" value={form.experimentId} onChange={(v) => setForm({ ...form, experimentId: v })} />
            <Field label="Protocol version" value={form.protocolVersion} onChange={(v) => setForm({ ...form, protocolVersion: v })} />
            <label className="text-sm text-gray-700 dark:text-gray-300">
              Design
              <select className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 p-2" value={form.design} onChange={(e) => setForm({ ...form, design: e.target.value as typeof form.design })}>
                <option value="between_subjects">Between subjects</option>
                <option value="within_subjects_counterbalanced">Within subjects, counterbalanced</option>
              </select>
            </label>
            <Field label="Rehearsal sessions" type="number" value={String(form.participantCount)} onChange={(v) => setForm({ ...form, participantCount: Number(v) })} />
            <Field label="Random seed" type="number" value={String(form.randomSeed)} onChange={(v) => setForm({ ...form, randomSeed: Number(v) })} />
            <div className="text-sm text-gray-700 dark:text-gray-300">
              Conditions
              <ul className="mt-1 space-y-1">
                {(['A', 'D'] as ConditionId[]).map((id) => (
                  <li key={id}><span className="font-semibold">{id}</span> {CONDITION_DESCRIPTIONS[id]}</li>
                ))}
              </ul>
              <p className="mt-1 text-xs text-gray-400">Defined but not available: {(['B', 'C', 'E'] as ConditionId[]).filter((x) => !IMPLEMENTED_CONDITIONS.includes(x)).join(', ')}</p>
            </div>
            <div className="md:col-span-3 flex flex-wrap gap-3">
              <Button type="submit">{config ? 'Replace experiment' : 'Create experiment'}</Button>
              {config && <Button type="button" variant="ghost" onClick={() => { reset(); setReplay(null) }}>Clear rehearsal data</Button>}
            </div>
            {formError && <p role="alert" className="md:col-span-3 text-red-600">{formError}</p>}
          </form>
        </Card>
      </Section>

      {config && (
        <Section title="Assignments" description={`${assignments.length} sessions, seed ${config.randomSeed}, ${config.design.replace(/_/g, ' ')}. ${completed} of ${assignments.reduce((n, a) => n + a.tasks.length, 0)} tasks completed.`}>
          <Card><div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Assignments">
            <table className="min-w-full text-sm">
              <caption className="sr-only">Assignments</caption>
              <thead>
                <tr className="text-left text-gray-400">
                  <th scope="col" className="pr-3 font-medium">Session</th>
                  <th scope="col" className="pr-3 font-medium">Participant key</th>
                  <th scope="col" className="pr-3 font-medium">Tasks</th>
                </tr>
              </thead>
              <tbody className="text-gray-900 dark:text-gray-100">
                {assignments.map((a) => (
                  <tr key={a.assignmentId} className="border-t border-gray-100 dark:border-gray-800">
                    <td className="pr-3 py-2 font-mono">{a.assignmentId}</td>
                    <td className="pr-3 font-mono">{a.participantKey}</td>
                    <td className="pr-3">
                      <div className="flex flex-wrap gap-2">
                        {a.tasks.map((t) => {
                          const r = records[t.taskId]
                          return (
                            <Link key={t.taskId} to={`/research/task/${a.assignmentId}/${t.taskId}`} className="inline-flex items-center gap-1 rounded-md border border-gray-200 dark:border-gray-700 px-2 py-1 hover:border-blue-500">
                              <span className="font-semibold">{t.conditionId}</span>
                              <span>{t.caseId}</span>
                              <Badge size="sm" variant={r?.taskCompletion === 'completed' ? 'success' : r ? 'warning' : 'neutral'}>
                                {r?.taskCompletion === 'completed' ? 'done' : r ? 'started' : 'open'}
                              </Badge>
                            </Link>
                          )
                        })}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div></Card>
        </Section>
      )}

      {b && (
        <Section title="Export and replay" description="Analytic CSV without free text, data dictionary, manifest and the restricted JSON bundle. Replay recomputes every deterministic value.">
          <Card className="space-y-4">
            <div className="flex flex-wrap gap-3">
              {(() => {
                const { files } = buildExport(b)
                return Object.entries(files).map(([name, body]) => (
                  <Button key={name} variant="outline" size="sm" onClick={() => download(name, body, name.endsWith('.csv') ? 'text/csv' : 'application/json')}>
                    Download {name}
                  </Button>
                ))
              })()}
              <Button size="sm" onClick={() => setReplay(replayBundle(b))}>Run replay</Button>
            </div>
            {replay && (
              <div role="status">
                <p className={replay.ok ? 'text-green-700 dark:text-green-400 font-semibold' : 'text-red-600 font-semibold'}>
                  {replay.ok ? `All ${replay.checks.length} checks reproduced.` : `${replay.checks.filter((c) => !c.ok).length} of ${replay.checks.length} checks differ.`}
                </p>
                <ul className="mt-2 text-sm text-gray-700 dark:text-gray-300 space-y-1">
                  {replay.checks.filter((c) => !c.ok).map((c, i) => (
                    <li key={i}>{c.check} · {c.subject} · {c.detail}</li>
                  ))}
                </ul>
              </div>
            )}
          </Card>
        </Section>
      )}
    </ResearchShell>
  )
}

function Field({ label, value, onChange, type = 'text' }: { label: string; value: string; onChange: (v: string) => void; type?: string }) {
  return (
    <label className="text-sm text-gray-700 dark:text-gray-300">
      {label}
      <input type={type} className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 p-2 text-gray-900 dark:text-gray-100" value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  )
}
