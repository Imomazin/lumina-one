import {releaseReview} from '../core/releaseReview'
import { attention, approvals, outcomes, freshness, dependencyMap, summary } from '../core/commandCentre'
import { Brief, Approvals, Outcomes, Dependencies, Priorities, Evidence } from './CommandCentre'
import { useOrganisation } from '../auth/OrganisationContextData'
import { useAuth } from '../auth/AuthContextData'
import { readLinks, saveLink, removeLink } from '../core/decisionLinks'
import { scaleLabel } from '../core/calc/ledger'
import Portfolio from './Portfolio'
import { useState } from 'react'
import { RevolvingDiamond } from '../components/RevolvingDiamond'
import { ModuleCube } from '../components/ModuleCube'
import type { CSSProperties, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Activity, Shield, TrendingUp, DollarSign, Download, Search } from 'lucide-react'
import { useStrategyStore } from '../store'
import { getAllModules } from '../modules'
import { useWorkspaceRecords } from '../auth/useWorkspaceRecords'
import { dossierAdapter } from './EnterpriseWorkspaceData'
import { currentVersion, type PillarVersion, type StrategyOutput, type RiskOutput, type FinanceOutput } from '../core/pillarOutputs'

const amount = (v: number | null, ccy: string) => v === null ? 'Not defined' : (v < 0 ? '−' : '') + ccy + ' ' + Math.abs(v).toFixed(1) + 'm'
const money = (v: number | null) => v === null ? 'Not defined' : (v < 0 ? '−£' : '£') + Math.abs(v).toFixed(2) + 'm'
const when = (iso: string | null) => iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : ''

function Basis({ version, pillar, route }: { version: PillarVersion | null; pillar: string; route: string }) {
  if (!version) return <p className="lo-basis lo-basis-missing">No saved version for this scenario. <Link to={route}>Open {pillar} and save a version</Link></p>
  const p = version.provenance
  return <p className={'lo-basis ' + (p.state === 'Approved' ? 'lo-basis-approved' : 'lo-basis-draft')}>
    {p.state === 'Approved' ? 'Approved' : 'Awaiting approval'} · {p.name} · saved {when(p.savedAt)}{p.approvedAt ? ' · approved ' + when(p.approvedAt) : ''}
  </p>
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return <section className="rounded-2xl border border-slate-700 bg-slate-900 p-6"><h2 className="text-xl mb-4">{title}</h2>{children}</section>
}

export default function Overview() {
  const scenario = useStrategyStore(s => s.scenario)
  const scenarios = useStrategyStore(s => s.scenarios)
  const select = useStrategyStore(s => s.setActiveScenario)
  const activity = useStrategyStore(s => s.activityLog)
  const { records, ready, error, refresh, save, busy, canWrite } = useWorkspaceRecords(dossierAdapter)
  const { user } = useAuth()
  const [query, setQuery] = useState('')
  const { organisation } = useOrganisation()
  const [today] = useState(() => new Date().toISOString())
  const scenarioId = scenario?.id ?? null
  const sv = ready ? currentVersion(records, 'strategy', scenarioId) : null
  const rv = ready ? currentVersion(records, 'risk', scenarioId) : null
  const fv = ready ? currentVersion(records, 'finance', scenarioId) : null
  const review=releaseReview({strategy:sv,risk:rv,finance:fv},records,scenarioId)
  const s = sv?.output as StrategyOutput | undefined
  const r = rv?.output as RiskOutput | undefined
  const f = fv?.output as FinanceOutput | undefined
  const fs = f?.statements ?? null
  const versions = { strategy: sv, risk: rv, finance: fv }
  const items = ready ? attention(versions, records, scenarioId, today.slice(0, 10)) : []
  const pending = ready ? approvals(records, scenarioId) : []
  const linked = readLinks(records, scenarioId)
  const actor = user?.email || 'Guest on this device'
  const linkEditing = {
    canEdit: canWrite && !linked.invalid && !!scenarioId, actor, busy,
    onSave: (l: Parameters<typeof saveLink>[2]) => save(saveLink(linked.record, linked.links, l, scenarioId, organisation?.name ?? 'Private workspace')),
    onRemove: (option: string) => linked.record ? save(removeLink(linked.record, linked.links, option, actor, new Date().toISOString())) : Promise.resolve(false),
  }

  const engines = [
    { name: 'Lumina S', label: 'Strategy intelligence', icon: TrendingUp, color: '#4385ff', route: '/app/strategic-studio', cube: 'strategy' as const, version: sv,
      value: !s ? 'Not assessed' : s.portfolio ? (s.portfolio.chosen.length ? s.portfolio.chosen.join(', ') : 'No option fits the limit') : (s.leader ?? 'No opportunities'), detail: !s ? '' : s.portfolio ? `Recommended portfolio · ${s.portfolio.resources} of ${s.portfolio.resourceLimit} ${s.portfolio.resourceUnit} · policy ${s.portfolio.policy}` : `Leading option at ${s.marketWeight}% market weight` },
    { name: 'Lumina R', label: 'Risk intelligence', icon: Shield, color: '#ff4d4d', route: '/app/risk-studio', cube: 'risk' as const, version: rv,
      value: r ? (r.register.open ? `${r.register.aboveAppetite} of ${r.register.open} risks above appetite` : `Residual ${r.residual} / 25`) : 'Not assessed', detail: r ? (r.register.open ? `${r.register.assuredControls} of ${r.register.controls} controls assured · ${r.register.overdueReviews} reviews overdue` : (r.withinAppetite ? 'Within' : 'Above') + ` appetite limit of ${r.limit}`) : '' },
    { name: 'Lumina F', label: 'Financial intelligence', icon: DollarSign, color: '#e9b900', route: '/app/financial-studio', cube: 'finance' as const, version: fv,
      value: !f ? 'Not modelled' : fs && !f.dcfUsed ? 'Equity value ' + amount(fs.equityValue, fs.currency) : 'NPV ' + money(f.result.npv), detail: !f ? '' : fs && !f.dcfUsed ? `${fs.scenario} case · ${fs.balances && fs.reconciles ? 'statements balance' : 'statements do not balance'}${fs.shortfallYears.length ? ' · cash shortfall ' + fs.shortfallYears.join(', ') : ''}` : `Discount rate ${f.inputs.discountRate}% · terminal growth ${f.inputs.terminalGrowth}%` },
  ]

  function exportSnapshot() {
    const pick = (v: PillarVersion | null) => v && { provenance: v.provenance, output: v.output, memo: v.memo, sources: v.sources }
    const blob = new Blob([JSON.stringify({ version: 2, exportedAt: new Date().toISOString(), basis: 'saved pillar versions', scenario, strategy: pick(sv), risk: pick(rv), finance: pick(fv) }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'lumina-decision-snapshot.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  // Chart the three-statement forecast when the five-year model was left at its starting values
  const useStatements = !!fs && !f?.dcfUsed
  const flows = useStatements ? fs.freeCashFlow.map(x => ({ year: x.year, fcf: x.value })) : f?.result.rows ?? []
  const flowUnit = useStatements ? fs.currency + ' m' : '£m'
  const maxFlow = Math.max(1, ...flows.map(x => Math.abs(x.fcf)))

  return <div className="min-h-full bg-[#000000] text-slate-100 p-4 md:p-8 space-y-6">
    <section className="lo-overview-hero"><div><div className="obs-eyebrow">Decision intelligence / ONE</div><h1>Command centre</h1><p>{scenario?.objective || 'Connect strategy, exposure and capital to a decision that matters.'}</p><div className="flex gap-3 flex-wrap"><Link className="obs-primary" to="/app/decision-execution">Evaluate and execute a decision <ArrowUpRight size={16} /></Link><Link className="obs-secondary" to="/app/business">Business register</Link></div></div><div className="lo-overview-diamond" aria-hidden="true"><RevolvingDiamond size={120} /><span className="overview-diamond-label">ONE</span></div></section>
    <div className="flex flex-wrap gap-3 items-center">
      <p className="text-sm text-slate-300">{organisation ? 'Organisation: ' + organisation.name : 'Private workspace'}</p>
      <label className="text-sm text-slate-300">Scenario <select value={scenarioId ?? ''} onChange={e => select(e.target.value)} className="ml-2 bg-slate-900 border border-slate-600 rounded-lg p-2"><option value="" disabled>Select scenario</option>{scenarios.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
      <Link to="/app/strategy" className="rounded-lg bg-cyan-700 px-4 py-2">Manage scenarios</Link>
      <button disabled={!sv && !rv && !fv} onClick={exportSnapshot} className="flex gap-2 items-center rounded-lg border border-slate-600 px-4 py-2 disabled:opacity-40"><Download size={16} /> Export snapshot</button>
    </div>
    {error && <p role="alert" className="text-sm text-rose-300">{error} <button className="underline" onClick={() => void refresh()}>Retry</button></p>}
    {!ready && !error && <p className="text-sm text-slate-400" role="status">Loading saved versions…</p>}
    {ready && !error && <Brief status={review.status} text={summary(items, pending, versions)} items={items} readiness={review.issues} />}
    <div className="grid md:grid-cols-3 gap-4">{engines.map(e => <article key={e.name} className="lo-overview-engine rounded-2xl border border-slate-700 bg-slate-900 p-5" style={{ '--engine-color': e.color } as CSSProperties}>
      <div className="lo-overview-engine-cube" aria-hidden="true"><ModuleCube color={e.cube} size={32} /></div>
      <e.icon size={28} style={{ color: e.color }} />
      <p className="text-xs uppercase tracking-widest mt-4" style={{ color: e.color }}>{e.name}</p>
      <h2 className="text-xl mt-2">{e.label}</h2>
      <p className="text-2xl mt-3 break-words lo-num">{e.value}</p>
      {e.detail && <p className="text-sm text-slate-400 mt-1">{e.detail}</p>}
      <Basis version={e.version} pillar={e.name} route={e.route} />
      <div className="flex flex-wrap gap-4 mt-4 text-sm"><Link to={e.route} className="text-cyan-300">Open pillar ↗</Link></div>
    </article>)}</div>
    <p className="text-xs text-slate-400">Figures come only from versions saved in each pillar for the active scenario. An approved version is used when one exists; otherwise the newest saved version is shown and marked as awaiting approval. Approve versions from the version panel inside each pillar.</p>

    {ready && !error && <>
      <div className="grid xl:grid-cols-2 gap-5"><Approvals items={pending} /><Outcomes items={outcomes(records, scenarioId)} /></div>
      {linked.invalid && <p role="alert" className="text-sm text-rose-300">The decision links for this scenario could not be read, so they are not shown and cannot be edited here.</p>}
      <Dependencies map={dependencyMap(versions, linked.links)} edit={linkEditing} />
      <Priorities scenario={scenario} strategy={s ?? null} />
      <Evidence rows={freshness(versions, today)} />
    </>}
    <Panel title="Model detail">
      <div className="grid md:grid-cols-3 gap-4">
        <Link to="/app/strategic-studio" className="rounded-xl border border-slate-600 p-4"><p className="text-xs uppercase tracking-widest">Strategy</p>
          {s ? (s.portfolio ? <><p className="text-lg mt-2">{s.portfolio.ranked[0]?.name} leads</p><p className="text-sm mt-2 text-slate-400">{s.portfolio.ranked.length} options under “{s.portfolio.policy}” · recommended: {s.portfolio.chosen.join(', ') || 'none'}{s.portfolio.dominated.length ? ' · ' + s.portfolio.dominated.length + ' dominated' : ''}{s.portfolio.reversals.length ? ' · leader sensitive to ' + s.portfolio.reversals.map(r => r.criterion).join(', ') : ''}</p></> : <><p className="text-lg mt-2">{s.leader ?? 'No opportunities recorded'}</p><p className="text-sm mt-2 text-slate-400">{s.ranked.length} options scored · {s.reversals.length ? 'leader changes at ' + s.reversals.map(w => w + '%').join(', ') + ' market weight' : 'leader stable across all weights'}</p></>) : <p className="text-sm mt-2 text-slate-400">Not assessed</p>}
          {s?.diagnosis && (dg => <p className="text-sm mt-2 text-slate-400">Diagnosis{dg.organisation ? ' of ' + dg.organisation : ''}: {dg.counts.Strength} S · {dg.counts.Weakness} W · {dg.counts.Opportunity} O · {dg.counts.Threat} T · {dg.tows.length} TOWS strateg{dg.tows.length === 1 ? 'y' : 'ies'}, {dg.tows.filter(t => t.option).length} in the portfolio · {dg.coherenceIssues ? dg.coherenceIssues + ' coherence issue' + (dg.coherenceIssues === 1 ? '' : 's') : 'coherent'}</p>)(s.diagnosis)}
          {s?.execution && <p className="text-sm mt-2 text-slate-400">Execution: {s.execution.liveInitiatives} live initiative{s.execution.liveInitiatives === 1 ? '' : 's'} · milestones {s.execution.milestonesDone} of {s.execution.milestones} done{s.execution.overdueMilestones ? ' · ' + s.execution.overdueMilestones + ' overdue' : ''}{s.execution.triggersFired.length ? ' · ' + s.execution.triggersFired.length + ' recalibration trigger' + (s.execution.triggersFired.length > 1 ? 's' : '') + ' fired' : ''}{s.execution.reviewsOverdue.length ? ' · reviews overdue for ' + s.execution.reviewsOverdue.join(', ') : ''}</p>}</Link>
        <Link to="/app/risk-studio" className="rounded-xl border border-slate-600 p-4"><p className="text-xs uppercase tracking-widest">Risk</p>
          {r ? <><p className="text-lg mt-2">{r.register.highestResidual ? r.register.highestResidual.ref + ' · ' + r.register.highestResidual.title : r.event || 'Unnamed risk event'}</p><p className="text-sm mt-2 text-slate-400">{r.register.open ? `Highest residual ${r.register.highestResidual?.score ?? 0} of 25 · ${r.register.aboveAppetite} of ${r.register.open} live risks above appetite` : `Inherent ${r.inherent} → residual ${r.residual} (ordinal, 1–25) · ${r.controls.verified} of ${r.controls.total} controls verified by user`}</p></> : <p className="text-sm mt-2 text-slate-400">Not assessed</p>}</Link>
        <Link to="/app/financial-studio" className="rounded-xl border border-slate-600 p-4"><p className="text-xs uppercase tracking-widest">Finance</p>
          {f ? <>{(f.dcfUsed || (!fs && !f.actuals)) && <><p className="text-lg mt-2 lo-num">NPV {money(f.result.npv)}</p><p className="text-sm mt-2 text-slate-400">Investment £{f.inputs.initialInvestment}m · five-year IRR {f.result.irr === null ? 'not defined' : f.result.irr.toFixed(1) + '%'} · revenue shock {f.inputs.revenueShock}%</p></>}
            {fs && <><p className="text-lg mt-2 lo-num">EV {amount(fs.enterpriseValue, fs.currency)} · equity {amount(fs.equityValue, fs.currency)}</p><p className="text-sm mt-2 text-slate-400">{fs.scenario} case to {fs.lastYear} · closing cash {amount(fs.finalCash, fs.currency)} · {fs.balances && fs.reconciles ? 'statements balance' : 'statements do not balance'}{fs.shortfallYears.length ? ' · cash shortfall in ' + fs.shortfallYears.join(', ') : ''}{fs.breaches.map(b => ' · ' + b.test.toLowerCase() + ' covenant breached in ' + b.years.join(', ')).join('')}{fs.translation ? ` · translation reserve ${amount(fs.translation.reserve, fs.currency)} by ${fs.lastYear}` : ''}{fs.periods?.low ? ` · lowest ${fs.periods.view === 'Monthly' ? 'month' : 'quarter'}-end cash ${amount(fs.periods.low.cash, fs.currency)} (${fs.periods.low.label})` : ''}{fs.periods?.revolver ? ` · revolving facility peaks at ${amount(fs.periods.revolver.peak, fs.currency)} within the year (${fs.periods.revolver.label})` : ''}</p>{fs.analysis && fs.analysis.top[0] && <p className="text-sm mt-1 text-slate-400">Most sensitive driver: {fs.analysis.top[0].label.toLowerCase()} ({fs.analysis.metric.toLowerCase()} {amount(fs.analysis.top[0].low, fs.currency)} to {amount(fs.analysis.top[0].high, fs.currency)}){fs.analysis.simulation ? ` · simulated enterprise value ${amount(fs.analysis.simulation.p10, fs.currency)} to ${amount(fs.analysis.simulation.p90, fs.currency)} (10th to 90th percentile of ${fs.analysis.simulation.runs} runs)` : ''}</p>}
            {fs.units > 0 && <p className="text-sm mt-1 text-slate-400">{fs.units} business unit{fs.units > 1 ? 's' : ''} · final-year revenue {fs.revenueByCurrency.map(c => c.currency + ' ' + (fs.finalRevenue > 0 ? Math.round(c.revenue / fs.finalRevenue * 100) : 0) + '%').join(', ')}</p>}</>}
            {f.actuals && (a => <p className="text-sm mt-2 text-slate-400">Actuals {a.firstPeriod} to {a.lastPeriod}{a.latestYear ? ` · FY${a.latestYear.year} revenue ${a.latestYear.revenue.toLocaleString('en-GB', { maximumFractionDigits: 1 })} · EBITDA ${a.latestYear.ebitda.toLocaleString('en-GB', { maximumFractionDigits: 1 })} (${scaleLabel(a)})` : ' · no complete year with every account mapped'} · {a.units} unit{a.units === 1 ? '' : 's'} · {a.issues ? a.issues + ' data check' + (a.issues === 1 ? '' : 's') + ' open' : 'data checks pass'}</p>)(f.actuals)}
            {f.variance && (v => { const am = (x: number) => (x < 0 ? '−' : '') + v.currency + ' ' + Math.abs(x).toFixed(Math.abs(x) < 10 ? 2 : 1) + 'm'; return <p className="text-sm mt-2 text-slate-400">Budget “{v.budget}”{v.latest ? ` · ${v.latest.label} to date, through ${v.latest.through}: EBITDA ${am(v.latest.ebitda[1])} against ${am(v.latest.ebitda[0])} budget (${v.latest.ebitda[1] >= v.latest.ebitda[0] ? 'favourable' : 'adverse'} ${am(Math.abs(v.latest.ebitda[1] - v.latest.ebitda[0]))})` : ' · ' + (v.reason ?? 'no period compared yet')}</p> })(f.variance)}
            {f.appraisal && <p className="text-sm mt-2 text-slate-400">{f.appraisal.projects.length} investment{f.appraisal.projects.length > 1 ? 's' : ''} appraised · within budget: {f.appraisal.chosen.length ? f.appraisal.chosen.join(', ') : 'none'}{f.appraisal.options?.filter(o => o.expandedNpv !== null).map(o => ` · ${o.project} with the option to ${o.kind.toLowerCase()}: expanded NPV ${(o.expandedNpv as number).toFixed(1)}m against ${o.staticNpv.toFixed(1)}m static`).join('')}</p>}</> : <p className="text-sm mt-2 text-slate-400">Not modelled</p>}</Link>
      </div>
      <h3 className="mt-5">Decision workspaces</h3><div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-3">{[['Strategic portfolio', '/app/strategic-studio'], ['Bowtie risk analysis', '/app/risk-studio'], ['DCF valuation', '/app/financial-studio'], ['Monte Carlo laboratory', '/app/simulation-lab'], ['Recommendation engine', '/app/recommendations'], ['Board report', '/app/reporting-studio']].map(([n, p]) => <Link key={p} to={p} className="rounded border border-slate-600 p-3">{n} ↗</Link>)}</div>
    </Panel>

    <div className="grid xl:grid-cols-2 gap-5">
      <Panel title="Risk exposure">
        <div className="grid grid-cols-5 gap-1" role="img" aria-label={r ? `Inherent score ${r.inherent}, residual score ${r.residual}, appetite limit ${r.limit}` : 'No risk version saved'}>
          {Array.from({ length: 25 }, (_, i) => {
            const likelihood = 5 - Math.floor(i / 5), impact = i % 5 + 1, score = likelihood * impact
            const above = r ? score > r.limit : false
            return <div key={i} className="aspect-square rounded-md flex items-center justify-center text-xs lo-num" style={{ background: !r ? '#1e293b' : above ? '#7f1d1d' : '#14532d', opacity: r ? 1 : .6 }}>{score}</div>
          })}
        </div>
        <p className="text-xs text-slate-400 mt-3">Impact increases left to right; likelihood increases bottom to top. Red cells exceed the approved appetite limit. Scores are ordinal ratings, not loss estimates.</p>
        <Basis version={rv} pillar="Lumina R" route="/app/risk-studio" />
      </Panel>
      <Panel title={'Free cash flow by year (' + flowUnit + ')'}>
        {f ? <>
          <svg viewBox="0 0 500 200" className="w-full" role="img" aria-label={'Free cash flow by year: ' + flows.map(x => x.fcf.toFixed(1)).join(', ')}>
            <line x1="20" x2="490" y1="100" y2="100" stroke="#475569" />
            {flows.map((x, j) => { const h = Math.abs(x.fcf) / maxFlow * 80, step = 450 / Math.max(5, flows.length), cx = 45 + step * (j + 0.5); return <g key={j}><rect x={cx - step * 0.28} y={x.fcf >= 0 ? 100 - h : 100} width={step * 0.56} height={h} fill={x.fcf >= 0 ? '#e9b900' : '#ff4d4d'} /><text x={cx} y="196" textAnchor="middle" fill="#cbd5e1" fontSize="10">{useStatements ? x.year : 'Y' + x.year}</text><text x={cx} y={x.fcf >= 0 ? 94 - h : 114 + h} textAnchor="middle" fill="#f8fafc" fontSize="10">{x.fcf.toFixed(1)}</text></g> })}
          </svg>
          {useStatements ? <p className="text-sm text-slate-300 mt-2 lo-num">Unlevered free cash flow, {fs.scenario} case · enterprise value {amount(fs.enterpriseValue, fs.currency)} · equity value {amount(fs.equityValue, fs.currency)}</p> : <p className="text-sm text-slate-300 mt-2 lo-num">Years 1–5 NPV {money(f.result.explicitNpv)} · terminal PV {money(f.result.terminalPresentValue)} · total {money(f.result.npv)}</p>}
        </> : <p className="text-slate-400">No financial version saved for this scenario.</p>}
        <Basis version={fv} pillar="Lumina F" route="/app/financial-studio" />
      </Panel>
    </div>

    <Portfolio />
    <div className="grid lg:grid-cols-2 gap-5">
      <section className="rounded-2xl border border-slate-700 bg-slate-900 p-6"><h2 className="text-xl mb-4 flex items-center gap-2"><Search size={20} /> Workspace search</h2><input aria-label="Find an intelligence tool" value={query} onChange={e => setQuery(e.target.value)} placeholder="Find an intelligence tool" className="w-full rounded-lg bg-slate-800 border border-slate-600 p-3" />{[...getAllModules().map(m => ({ label: m.label, path: ({ strategy: '/app/strategic-studio', risk: '/app/risk-studio', finance: '/app/financial-studio' } as Record<string, string>)[m.id] || '/app' + m.baseRoute })), { label: 'Decision Workbench', path: '/research/workbench' }, { label: 'Control Plane', path: '/app/control-plane' }, { label: 'Research Workspace', path: '/research' }].filter(m => m.label.toLowerCase().includes(query.toLowerCase())).map(m => <Link key={m.path} to={m.path} className="flex justify-between py-3 border-b border-slate-800">{m.label}<ArrowUpRight size={16} /></Link>)}</section>
      <section className="rounded-2xl border border-slate-700 bg-slate-900 p-6"><h2 className="text-xl mb-4 flex items-center gap-2"><Activity size={20} /> Decision activity</h2>{activity.length ? activity.slice(0, 6).map(a => <div key={a.id} className="py-3 border-b border-slate-800"><p className="text-sm">{a.description}</p><p className="text-xs text-slate-400">{new Date(a.timestamp).toLocaleString()}</p></div>) : <p className="text-slate-400">No activity recorded.</p>}</section>
    </div>
  </div>
}
