import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { CASE_LIBRARY } from '@lumina/cases'
import { DecisionCase, type ScenarioRevision } from '@lumina/contracts'
import { analysisHash, createRevision, evaluateCase, type Analysis } from '@lumina/orchestrator'
import { Button, Card, Badge } from '../components/ui'
import { IntegratedAnalysis } from './IntegratedAnalysis'
import { ResearchShell } from './ResearchShell'
import { money } from './format'

type Run = { revision: ScenarioRevision; analysis: Analysis }
const labelStyle = 'block text-sm text-gray-700 dark:text-gray-300'
const inputStyle = 'mt-1 w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 p-2 text-gray-900 dark:text-white'
function initial(c: DecisionCase): Run {
  const revision = createRevision(c, null, 'Synthetic starting case', new Date().toISOString())
  return { revision, analysis: evaluateCase(revision.case) }
}
function NumberField({ label, value, onChange, min, max, step = 'any' }: { label: string; value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number | 'any' }) {
  return <label className={labelStyle}>{label}<input className={inputStyle} type="number" required value={Number.isFinite(value) ? value : ''} min={min} max={max} step={step} onChange={e => onChange(e.target.valueAsNumber)} /></label>
}
function exportRun(run: Run) {
  const data = { mode: 'synthetic_workbench', revision: run.revision, analysis: run.analysis, outputHash: analysisHash(run.analysis) }
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = run.revision.revisionId + '.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function DecisionWorkbench() {
  const [history, setHistory] = useState<Run[]>(() => [initial(CASE_LIBRARY[0])])
  const [draft, setDraft] = useState<DecisionCase>(() => structuredClone(CASE_LIBRARY[0]))
  const [reason, setReason] = useState('Assumption revision')
  const [error, setError] = useState('')
  const [view, setView] = useState<number | null>(null)
  const last = history[history.length - 1]
  const run = view === null ? last : history[view]
  const currency = draft.parameters.currency
  const changeParams = <K extends keyof DecisionCase['parameters'],>(key: K, value: DecisionCase['parameters'][K]) => setDraft(c => ({ ...c, parameters: { ...c.parameters, [key]: value } }))
  const changeOption = (id: string, fn: (o: DecisionCase['options'][number]) => DecisionCase['options'][number]) => setDraft(c => ({ ...c, options: c.options.map(o => o.id === id ? fn(o) : o) }))
  const resetCase = (id: string) => {
    const c = CASE_LIBRARY.find(x => x.caseId === id)
    if (!c) return
    setHistory([initial(c)])
    setDraft(structuredClone(c))
    setView(null)
    setError('')
  }
  const calculate = (e: FormEvent) => {
    e.preventDefault()
    try {
      const parsed = DecisionCase.parse(draft)
      if (parsed.criteria.every(x => x.weight === 0)) throw new Error('At least one decision weight must be positive.')
      const revision = createRevision(parsed, last.revision, reason.trim() || 'Assumption revision', new Date().toISOString())
      if (revision.contentHash === last.revision.contentHash) throw new Error('Change an assumption before creating another revision.')
      const analysis = evaluateCase(revision.case)
      setHistory(xs => [...xs, { revision, analysis }])
      setView(null)
      setError('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Calculation failed.')
    }
  }
  return (
    <ResearchShell>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><h1 className="text-3xl font-bold text-gray-900 dark:text-white">Decision workbench</h1><p className="mt-2 text-gray-600 dark:text-gray-400">Compare strategy, risk and finance on a shared scenario. Test assumptions, retain revisions and export reproducible results. Fictional inputs only.</p></div>
        <Link to="/app/overview" className="text-blue-600 dark:text-blue-400 font-medium hover:underline">Platform overview</Link>
      </div>
      <Card>
        <label className={labelStyle}>Synthetic scenario<select className={inputStyle} value={draft.caseId} onChange={e => resetCase(e.target.value)}>{CASE_LIBRARY.map(c => <option key={c.caseId} value={c.caseId}>{c.title}</option>)}</select></label>
        <div className="mt-4 space-y-2 text-sm text-gray-700 dark:text-gray-300">{draft.narrative.map((n, i) => <p key={i}>{n}</p>)}</div>
      </Card>
      <form onSubmit={calculate} className="space-y-5">
        <Card className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Scenario constraints and decision weights</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <NumberField label={`Capital budget (${currency})`} value={draft.parameters.capitalBudget} min={0} onChange={v => changeParams('capitalBudget', v)} />
            <NumberField label={`P95 risk appetite (${currency})`} value={draft.parameters.riskAppetiteP95} min={0} onChange={v => changeParams('riskAppetiteP95', v)} />
            <NumberField label="Annual discount rate (%)" value={draft.parameters.discountRate * 100} min={-99} max={99} onChange={v => changeParams('discountRate', v / 100)} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{draft.criteria.map((k, i) => <NumberField key={k.id} label={k.name + ' weight'} value={k.weight} min={0} onChange={value => setDraft(c => ({ ...c, criteria: c.criteria.map((x, j) => j === i ? { ...x, weight: value } : x) }))} />)}</div>
        </Card>
        {draft.options.map(o => <Card key={o.id} className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">{o.name}</h2>
          <p className="text-sm text-gray-600 dark:text-gray-400">{o.summary}</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <NumberField label="Strategic fit (1–5)" value={o.strategicFit} min={1} max={5} onChange={v => changeOption(o.id, x => ({ ...x, strategicFit: v }))} />
            <NumberField label={`Initial investment (${currency})`} value={o.upfrontInvestment} min={0} onChange={v => changeOption(o.id, x => ({ ...x, upfrontInvestment: v }))} />
          </div>
          <h3 className="font-medium text-gray-900 dark:text-white">Annual net cash flows before risk</h3>
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">{o.cashflows.map((v, i) => <NumberField key={i} label={`Year ${i + 1} (${currency})`} value={v} onChange={value => changeOption(o.id, x => ({ ...x, cashflows: x.cashflows.map((n, j) => j === i ? value : n) }))} />)}</div>
          <h3 className="font-medium text-gray-900 dark:text-white">Risk exposures</h3>
          {o.risks.map(r => <div key={r.id} className="rounded-lg border border-gray-200 dark:border-gray-700 p-3 space-y-2">
            <p className="text-sm font-medium text-gray-900 dark:text-white">{r.title}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <NumberField label="Event probability (%)" value={r.probability * 100} min={0} max={100} onChange={v => changeOption(o.id, x => ({ ...x, risks: x.risks.map(y => y.id === r.id ? { ...y, probability: v / 100 } : y) }))} />
              <NumberField label={`Event loss (${currency})`} value={r.impact} min={0} onChange={v => changeOption(o.id, x => ({ ...x, risks: x.risks.map(y => y.id === r.id ? { ...y, impact: v } : y) }))} />
            </div>
            {r.control && <div className="grid gap-3 sm:grid-cols-2">
              <NumberField label="Control reduction (%)" value={r.control.reduction * 100} min={0} max={100} onChange={v => changeOption(o.id, x => ({ ...x, risks: x.risks.map(y => y.id === r.id && y.control ? { ...y, control: { ...y.control, reduction: v / 100 } } : y) }))} />
              <NumberField label={`Control cost (${currency})`} value={r.control.cost} min={0} onChange={v => changeOption(o.id, x => ({ ...x, risks: x.risks.map(y => y.id === r.id && y.control ? { ...y, control: { ...y.control, cost: v } } : y) }))} />
            </div>}
          </div>)}
        </Card>)}
        <Card className="space-y-3">
          <label className={labelStyle}>Reason for revision<input className={inputStyle} value={reason} onChange={e => setReason(e.target.value)} /></label>
          <div className="flex flex-wrap gap-3"><Button type="submit">Recalculate all three modules</Button><Button type="button" variant="outline" onClick={() => { setDraft(structuredClone(last.revision.case)); setError('') }}>Discard uncalculated edits</Button></div>
          {error && <p role="alert" className="text-sm text-red-600 break-words">{error}</p>}
        </Card>
      </form>
      <div className="flex flex-wrap items-center gap-3"><h2 className="text-xl font-bold text-gray-900 dark:text-white">Results</h2><Badge variant="warning">Synthetic</Badge><Button size="sm" variant="outline" onClick={() => exportRun(run)}>Export revision and analysis</Button></div>
      <Card>
        <label className={labelStyle}>Revision history<select className={inputStyle} value={view ?? history.length - 1} onChange={e => setView(Number(e.target.value))}>{history.map((r, i) => <option key={r.revision.revisionId} value={i}>Revision {r.revision.revisionNumber} — {r.revision.reason}</option>)}</select></label>
        {history.length > 1 && <div className="mt-4 overflow-x-auto" tabIndex={0} role="region" aria-label="Change from initial revision"><table className="w-full text-sm tabular-nums text-left"><caption className="text-left mb-2 font-medium">Change from initial revision</caption><thead><tr><th>Alternative</th><th>Δ Risk-adjusted NPV</th><th>Δ P95 loss</th></tr></thead><tbody>{run.analysis.alternatives.map(a => { const base = history[0].analysis.alternatives.find(x => x.alternativeId === a.alternativeId); return base ? <tr key={a.alternativeId} className="border-t border-gray-200 dark:border-gray-700"><td className="py-2">{a.optionName}{a.mitigated ? ' (mitigated)' : ''}</td><td>{money(a.riskAdjustedNpv - base.riskAdjustedNpv, currency)}</td><td>{money(a.lossP95 - base.lossP95, currency)}</td></tr> : null })}</tbody></table></div>}
      </Card>
      <IntegratedAnalysis c={run.revision.case} a={run.analysis} revisionId={run.revision.revisionId} />
      <p className="text-sm text-gray-400">Revisions are held in this browser tab only. Export before leaving. Workbench edits do not alter the fixed research cases or rehearsal records.</p>
    </ResearchShell>
  )
}
