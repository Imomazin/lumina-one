/** Case materials shown identically in every condition, so arms differ only in the analysis layer. */
import type { DecisionCase } from '@lumina/contracts'
import { Card, Badge } from '../components/ui'
import { money, pct } from './format'

export function CaseMaterials({ c }: { c: DecisionCase }) {
  const p = c.parameters
  const years = Math.max(...c.options.map((o) => o.cashflows.length))
  return (
    <div className="space-y-6">
      <Card>
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">{c.title}</h2>
        <div className="mt-3 space-y-3 text-gray-700 dark:text-gray-300">
          {c.narrative.map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </div>
        <h3 className="mt-5 font-semibold text-gray-900 dark:text-white">Objectives</h3>
        <ul className="mt-2 list-disc pl-5 text-gray-700 dark:text-gray-300">
          {c.objectives.map((o) => (
            <li key={o.id}>
              <span className="font-mono text-xs text-gray-400">{o.id}</span> {o.statement}
            </li>
          ))}
        </ul>
        <dl className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Fact label="Capital available at decision" value={money(p.capitalBudget, p.currency)} />
          <Fact label="Risk appetite (95th percentile combined loss)" value={money(p.riskAppetiteP95, p.currency)} />
          <Fact label="Cost of capital (nominal, annual)" value={pct(p.discountRate, 0)} />
        </dl>
      </Card>

      <Card>
        <h3 className="font-semibold text-gray-900 dark:text-white">Exhibits</h3>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {c.evidence.map((e) => (
            <div key={e.id} className="rounded-lg border border-gray-200 dark:border-gray-800 p-4">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-gray-400">{e.id}</span>
                <span className="font-medium text-gray-900 dark:text-white">{e.title}</span>
              </div>
              <p className="mt-2 text-sm text-gray-700 dark:text-gray-300">{e.body}</p>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <h3 className="font-semibold text-gray-900 dark:text-white">{c.selectionMode === 'single' ? 'Options (choose one)' : 'Initiatives (choose any combination)'}</h3>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
          Cash flows are net operating cash flows before risk losses, at year end. Mitigation costs are paid at decision and draw on the same capital.
        </p>
        <div className="mt-4 space-y-5">
          {c.options.map((o) => (
            <div key={o.id} className="rounded-lg border border-gray-200 dark:border-gray-800 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs text-gray-400">{o.id}</span>
                <span className="font-semibold text-gray-900 dark:text-white">{o.name}</span>
                {o.requires.map((r) => (
                  <Badge key={r} variant="neutral" size="sm">Requires {r}</Badge>
                ))}
                {o.excludes.map((r) => (
                  <Badge key={r} variant="neutral" size="sm">Not with {r}</Badge>
                ))}
              </div>
              <p className="mt-1 text-sm text-gray-700 dark:text-gray-300">{o.summary}</p>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Case author’s fit assessment: {o.strategicFit} of 5. {o.strategicFitRationale}</p>
              <div className="mt-3 overflow-x-auto" tabIndex={0} role="region" aria-label={`Cash flows for ${o.name}`}>
                <table className="min-w-full text-sm">
                  <caption className="sr-only">Cash flows for {o.name}</caption>
                  <thead>
                    <tr className="text-left text-gray-400">
                      <th scope="col" className="pr-4 font-medium">Year 0 investment</th>
                      {Array.from({ length: years }, (_, i) => (
                        <th scope="col" key={i} className="pr-4 font-medium">Year {i + 1}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="text-gray-900 dark:text-gray-100 tabular-nums">
                      <td className="pr-4">{money(-o.upfrontInvestment, p.currency)}</td>
                      {Array.from({ length: years }, (_, i) => (
                        <td key={i} className="pr-4">{o.cashflows[i] === undefined ? '—' : money(o.cashflows[i], p.currency)}</td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className="mt-3 overflow-x-auto" tabIndex={0} role="region" aria-label="Risk register entries">
                <table className="min-w-full text-sm">
                  <caption className="text-left text-gray-400 font-medium pb-1">Risk register entries</caption>
                  <thead>
                    <tr className="text-left text-gray-400">
                      <th scope="col" className="pr-4 font-medium">Risk</th>
                      <th scope="col" className="pr-4 font-medium">Probability over horizon</th>
                      <th scope="col" className="pr-4 font-medium">Loss if it occurs</th>
                      <th scope="col" className="pr-4 font-medium">Year</th>
                      <th scope="col" className="pr-4 font-medium">Available mitigation</th>
                    </tr>
                  </thead>
                  <tbody className="text-gray-900 dark:text-gray-100">
                    {o.risks.map((r) => (
                      <tr key={r.id} className="border-t border-gray-100 dark:border-gray-800">
                        <td className="pr-4 py-1">{r.title}</td>
                        <td className="pr-4 tabular-nums">{pct(r.probability, 0)}</td>
                        <td className="pr-4 tabular-nums">{money(r.impact, p.currency)}</td>
                        <td className="pr-4 tabular-nums">{r.impactYear}</td>
                        <td className="pr-4">
                          {r.control ? `${r.control.name}: cuts expected loss by ${pct(r.control.reduction, 0)}, costs ${money(r.control.cost, p.currency)}` : 'None proposed'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3">
      <dt className="text-xs text-gray-400 dark:text-gray-400">{label}</dt>
      <dd className="text-lg font-semibold text-gray-900 dark:text-white tabular-nums">{value}</dd>
    </div>
  )
}
