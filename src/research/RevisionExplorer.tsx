/** Shows one case's integrated analysis and how a declared shock changes it through a new immutable revision. */
import { useMemo, useState } from 'react'
import { CASE_LIBRARY } from '@lumina/cases'
import { applyShock, createRevision, evaluateCaseCached, type Analysis } from '@lumina/orchestrator'
import { Badge, Button, Card } from '../components/ui'
import { IntegratedAnalysis } from './IntegratedAnalysis'
import { money } from './format'

const FIXED_TIME = '1970-01-01T00:00:00Z'

const signed = (v: number, currency: 'GBP' | 'USD' | 'EUR') => (v > 0 ? '+' : '') + money(v, currency)

export function RevisionExplorer() {
  const [caseId, setCaseId] = useState(CASE_LIBRARY[0].caseId)
  const [shocked, setShocked] = useState(false)
  const c = CASE_LIBRARY.find((x) => x.caseId === caseId)!
  const r1 = useMemo(() => createRevision(c, null, 'frozen research baseline', FIXED_TIME), [c])
  const r2 = useMemo(() => (shocked && c.shock ? createRevision(applyShock(c), r1, `shock ${c.shock.id}`, FIXED_TIME) : null), [shocked, c, r1])
  const a1 = useMemo(() => evaluateCaseCached(r1.case), [r1])
  const a2 = useMemo(() => (r2 ? evaluateCaseCached(r2.case) : null), [r2])
  const shown = r2 ?? r1
  const shownA = a2 ?? a1
  return (
    <div className="space-y-4">
      <Card className="space-y-3">
        <div className="flex flex-wrap items-end gap-4">
          <label className="text-sm text-gray-700 dark:text-gray-300 min-w-0 max-w-full">
            Case
            <select
              className="mt-1 block w-full max-w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 p-2"
              value={caseId}
              onChange={(e) => {
                setCaseId(e.target.value)
                setShocked(false)
              }}
            >
              {CASE_LIBRARY.map((x) => (
                <option key={x.caseId} value={x.caseId}>{x.title}</option>
              ))}
            </select>
          </label>
          {c.shock && (
            <Button variant="outline" size="sm" onClick={() => setShocked((v) => !v)}>
              {shocked ? 'Return to revision 1' : `Apply shock: ${c.shock.title}`}
            </Button>
          )}
          <Badge variant="warning" size="sm">Synthetic, {c.provenance.reviewStatus}</Badge>
        </div>
        <p className="text-sm text-gray-600 dark:text-gray-400 font-mono break-all">
          Showing revision {shown.revisionNumber}: {shown.revisionId}
          {shown.parentRevisionId ? ` (parent ${shown.parentRevisionId})` : ''}
        </p>
        {c.shock && shocked && <p className="text-sm text-gray-700 dark:text-gray-300">{c.shock.description}</p>}
        {a2 && <RevisionDelta before={a1} after={a2} currency={c.parameters.currency} />}
      </Card>
      <IntegratedAnalysis c={shown.case} a={shownA} revisionId={shown.revisionId} />
    </div>
  )
}

function RevisionDelta({ before, after, currency }: { before: Analysis; after: Analysis; currency: 'GBP' | 'USD' | 'EUR' }) {
  const rows = after.alternatives.map((x) => {
    const b = before.alternatives.find((y) => y.alternativeId === x.alternativeId)!
    return { x, b, dNpv: x.riskAdjustedNpv - b.riskAdjustedNpv, dP95: x.lossP95 - b.lossP95, feasChanged: x.feasible !== b.feasible }
  })
  return (
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Change from revision 1">
      <table className="min-w-full text-sm">
        <caption className="text-left font-medium text-gray-900 dark:text-white pb-1">Change from revision 1</caption>
        <thead>
          <tr className="text-left text-gray-400">
            <th scope="col" className="pr-3 font-medium">Alternative</th>
            <th scope="col" className="pr-3 font-medium">Risk-adjusted NPV change</th>
            <th scope="col" className="pr-3 font-medium">P95 loss change</th>
            <th scope="col" className="pr-3 font-medium">Constraints</th>
          </tr>
        </thead>
        <tbody className="tabular-nums text-gray-900 dark:text-gray-100">
          {rows.map(({ x, dNpv, dP95, feasChanged }) => (
            <tr key={x.alternativeId} className="border-t border-gray-100 dark:border-gray-800">
              <td className="pr-3 py-1">{x.optionName}{x.mitigated ? ' (mitigated)' : ''}</td>
              <td className="pr-3">{Math.abs(dNpv) < 0.5 ? 'unchanged' : signed(dNpv, currency)}</td>
              <td className="pr-3">{Math.abs(dP95) < 0.5 ? 'unchanged' : signed(dP95, currency)}</td>
              <td className="pr-3">{feasChanged ? (x.feasible ? 'now within constraints' : 'now breaches constraints') : 'unchanged'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
