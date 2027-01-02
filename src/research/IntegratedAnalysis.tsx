/** Condition D analysis layer: computed outputs from the same declared inputs as the case materials. */
import type { DecisionCase } from '@lumina/contracts'
import { analysisHash, type Analysis } from '@lumina/orchestrator'
import { Badge, Card } from '../components/ui'
import { money, pct, violationLabel } from './format'

export function IntegratedAnalysis({ c, a, revisionId }: { c: DecisionCase; a: Analysis; revisionId: string }) {
  const cur = c.parameters.currency
  const rank = (id: string) => a.mcda.find((m) => m.alternativeId === id)?.rank
  const totalW = a.criteria.reduce((s, x) => s + x.weight, 0)
  return (
    <Card className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">Integrated strategy, risk and finance analysis</h2>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
          Computed from the declared assumptions in this case. Risk-adjusted NPV subtracts each risk’s expected loss once, in the year it falls, and any mitigation cost at decision. The P95 loss comes from a seeded simulation that treats risks as independent. Weighted scores reflect the stated weights and are not a judgement of the correct decision.
        </p>
      </div>
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Comparison of alternatives">
        <table className="min-w-full text-sm">
          <caption className="sr-only">Comparison of alternatives</caption>
          <thead>
            <tr className="text-left text-gray-400">
              <th scope="col" className="pr-3 font-medium">Alternative</th>
              <th scope="col" className="pr-3 font-medium">Capital</th>
              <th scope="col" className="pr-3 font-medium">NPV before risk</th>
              <th scope="col" className="pr-3 font-medium">Risk-adjusted NPV</th>
              <th scope="col" className="pr-3 font-medium">IRR</th>
              <th scope="col" className="pr-3 font-medium">Payback</th>
              <th scope="col" className="pr-3 font-medium">Expected loss</th>
              <th scope="col" className="pr-3 font-medium">P95 loss</th>
              <th scope="col" className="pr-3 font-medium">Readiness (IRS)</th>
              <th scope="col" className="pr-3 font-medium">Constraints</th>
              <th scope="col" className="pr-3 font-medium">Weighted rank</th>
            </tr>
          </thead>
          <tbody className="text-gray-900 dark:text-gray-100 tabular-nums">
            {a.alternatives.map((x) => (
              <tr key={x.alternativeId} className="border-t border-gray-100 dark:border-gray-800 align-top">
                <td className="pr-3 py-2">
                  <div className="font-medium">{x.optionName}</div>
                  <div className="text-xs text-gray-400">{x.mitigated ? 'with mitigation' : 'without mitigation'}</div>
                </td>
                <td className="pr-3">{money(x.capitalRequired, cur)}</td>
                <td className="pr-3">{money(x.baseNpv, cur)}</td>
                <td className="pr-3 font-semibold">{money(x.riskAdjustedNpv, cur)}</td>
                <td className="pr-3">{x.irr === null ? <span className="text-gray-400">{x.irrKind === 'multiple' ? 'several' : 'none'}</span> : pct(x.irr)}</td>
                <td className="pr-3">{x.paybackYears === null ? 'not within horizon' : `${x.paybackYears.toFixed(1)} yrs`}</td>
                <td className="pr-3">{money(x.residualEL, cur)}</td>
                <td className="pr-3">{money(x.lossP95, cur)}</td>
                <td className="pr-3">{x.irs.toFixed(1)}</td>
                <td className="pr-3">
                  {x.feasible ? (
                    <Badge variant="success" size="sm">Within constraints</Badge>
                  ) : (
                    <div className="space-y-1">
                      {x.violations.map((v) => (
                        <Badge key={v} variant="danger" size="sm">{violationLabel(v)}</Badge>
                      ))}
                    </div>
                  )}
                </td>
                <td className="pr-3">{rank(x.alternativeId)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-gray-400">
        Weights: {a.criteria.map((k) => `${k.name} ${pct(k.weight / totalW, 0)}`).join(', ')}. Each criterion is rescaled from worst (0) to best (1) across the alternatives shown. Readiness (IRS) is a provisional, uncalibrated index from Lumina R.
      </p>
      {a.alternatives.some((x) => x.warnings.length > 0) && (
        <div>
          <h3 className="font-semibold text-gray-900 dark:text-white">Warnings</h3>
          <ul className="mt-1 list-disc pl-5 text-sm text-gray-700 dark:text-gray-300">
            {a.alternatives.flatMap((x) => x.warnings.map((w) => <li key={x.alternativeId + w}>{x.optionName}{x.mitigated ? ' (mitigated)' : ''}: {w}</li>))}
          </ul>
        </div>
      )}
      {a.portfolio && (
        <div className="rounded-lg border border-gray-200 dark:border-gray-800 p-4">
          <h3 className="font-semibold text-gray-900 dark:text-white">Portfolio search</h3>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
            Objective: {a.portfolio.objective}. {a.portfolio.candidatesEvaluated} combinations checked exhaustively.
          </p>
          {a.portfolio.best ? (
            <ol className="mt-3 space-y-1 text-sm text-gray-900 dark:text-gray-100">
              {a.portfolio.topFeasible.map((t, i) => (
                <li key={i} className="tabular-nums">
                  {i + 1}. {t.ids.map((id) => c.options.find((o) => o.id === id)?.name ?? id).join(' + ')} {t.mitigated ? '(mitigated)' : ''}: capital {money(t.cost, cur)}, risk-adjusted NPV {money(t.riskAdjustedNpv, cur)}, P95 loss {money(t.lossP95, cur)}
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-2 text-sm text-red-600">No combination satisfies every constraint.</p>
          )}
          <p className="mt-2 text-sm text-gray-700 dark:text-gray-300">
            Binding constraints: {a.portfolio.bindingConstraints.length ? a.portfolio.bindingConstraints.map(violationLabel).join('; ') : 'none (relaxing one constraint alone would not raise the objective)'}
          </p>
        </div>
      )}
      <p className="text-xs text-gray-400 font-mono break-all">
        revision {revisionId} · output {analysisHash(a).slice(0, 16)} · {Object.entries(a.engineVersions).map(([k, v]) => `${k} ${v}`).join(' · ')}
      </p>
    </Card>
  )
}
