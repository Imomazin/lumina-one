import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Sparkles } from 'lucide-react'
import { askAboutWorkspace } from '../assistant/store'
import { ENGINE, ROUTES, type Attention, type Approval, type Outcome, type Freshness, type DependencyMap } from '../core/commandCentre'
import type { StrategyOutput } from '../core/pillarOutputs'
import type { StrategyScenario } from '../store/strategyStore'

const num = (x: number) => x.toLocaleString('en-GB', { maximumFractionDigits: 2 })
const m = (x: number | null, ccy: string) => x === null ? 'not defined' : (x < 0 ? '−' : '') + (ccy ? ccy + ' ' : '') + Math.abs(x).toFixed(1) + 'm'
const date = (iso: string | null) => iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : ''

export function Section({ id, title, intro, children }: { id: string; title: string; intro?: string; children: ReactNode }) {
  return <section aria-labelledby={id} className="rounded-2xl border border-slate-700 bg-slate-900 p-5 md:p-6">
    <h2 id={id} className="text-xl">{title}</h2>
    {intro && <p className="text-sm text-slate-400 mt-1">{intro}</p>}
    <div className="mt-4">{children}</div>
  </section>
}

/** Shown in place of an empty panel: what is missing and where to enter it. */
export function Missing({ children, to, action }: { children: ReactNode; to: string; action: string }) {
  return <p className="text-sm text-slate-300">{children} <Link to={to} className="text-cyan-300 underline whitespace-nowrap">{action}</Link></p>
}

const engineTone: Record<string, string> = { strategy: 'text-violet-300', risk: 'text-rose-300', finance: 'text-amber-200' }

export function Brief({ status, text, items, readiness }: { status: string; text: string; items: Attention[]; readiness: { pillar: string; reason: string }[] }) {
  const [all, setAll] = useState(false)
  const shown = all ? items : items.slice(0, 6)
  return <Section id="cc-brief" title="Executive decision brief" intro="Built from the versions saved in each engine for this scenario and from recorded corrective actions.">
    <p className="text-lg text-white">{status}</p>
    <p className="text-slate-300 mt-1">{text}</p>
    {items.length > 0 && <ol className="mt-4 divide-y divide-slate-800 border-y border-slate-800">
      {shown.map((x, i) => <li key={i} className="py-3 flex flex-col md:flex-row md:items-center gap-2 md:gap-4">
        <div className="flex-1 min-w-0">
          <p className="text-xs uppercase tracking-widest"><span className={x.level === 'breach' ? 'text-rose-300' : 'text-amber-200'}>{x.level === 'breach' ? 'Exceeded' : 'Watch'}</span> · <span className={engineTone[x.pillar]}>{ENGINE[x.pillar]}</span></p>
          <p className="text-white mt-0.5">{x.title}</p>
          <p className="text-sm text-slate-400">{x.detail}</p>
        </div>
        <div className="flex flex-wrap gap-2 text-sm">
          <Link to={ROUTES[x.pillar]} className="rounded-lg border border-slate-600 px-3 py-1.5">Investigate<span className="sr-only">: {x.title}</span></Link>
          {x.actionable && <Link to={ROUTES[x.pillar] + '#corrections'} className="rounded-lg bg-cyan-700 px-3 py-1.5 text-white">Start corrective action<span className="sr-only">: {x.title}</span></Link>}
          <button type="button" onClick={() => askAboutWorkspace(`Explain the cause of "${x.title}" (${x.detail}) using the saved ${ENGINE[x.pillar]} version, and set out the options the saved models support. Do not calculate new figures.`)} className="rounded-lg border border-slate-600 px-3 py-1.5 inline-flex items-center gap-1.5"><Sparkles size={14} aria-hidden /> Ask Lumina<span className="sr-only"> about {x.title}</span></button>
        </div>
      </li>)}
    </ol>}
    {items.length > 6 && <button type="button" className="mt-3 text-sm text-cyan-300 underline" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Show fewer' : 'Show all ' + items.length}</button>}
    {readiness.length > 0 && <div className="mt-5"><h3 className="text-sm uppercase tracking-widest text-slate-400">Before board review</h3>
      <ul className="mt-2 space-y-1.5">{readiness.map(r => <li key={r.reason}><Link className="text-amber-200 underline" to={ROUTES[r.pillar as keyof typeof ROUTES]}>{r.reason}</Link></li>)}</ul>
      <p className="text-xs text-slate-400 mt-2">Readiness checks support a board decision. They do not authorise expenditure or risk acceptance.</p></div>}
  </Section>
}

export function Approvals({ items }: { items: Approval[] }) {
  return <Section id="cc-approvals" title="Decisions awaiting approval" intro="Saved versions without an approver, results awaiting independent verification and results returned for retest.">
    {items.length ? <ul className="divide-y divide-slate-800">{items.map((x, i) => <li key={i} className="py-3">
      <Link to={x.route} className="flex justify-between gap-3"><span><span className={'block text-xs uppercase tracking-widest ' + engineTone[x.pillar]}>{ENGINE[x.pillar]}</span><span className="text-white">{x.title}</span><span className="block text-sm text-slate-400">{x.detail}</span></span><ArrowRight size={16} className="shrink-0 mt-1" aria-hidden /></Link>
    </li>)}</ul> : <p className="text-sm text-slate-400">Nothing is awaiting approval or verification for this scenario.</p>}
  </Section>
}

export function Outcomes({ items }: { items: Outcome[] }) {
  return <Section id="cc-outcomes" title="Interventions: actual against anticipated" intro="Each approved corrective action, the target set at approval and the latest reported result.">
    {items.length ? <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Interventions, actual against anticipated"><table className="w-full text-sm">
      <thead className="text-left text-slate-400"><tr><th className="py-2 pr-3 font-normal">Measure</th><th className="py-2 pr-3 font-normal">Baseline</th><th className="py-2 pr-3 font-normal">Target</th><th className="py-2 pr-3 font-normal">Latest result</th><th className="py-2 font-normal">Status</th></tr></thead>
      <tbody>{items.map((x, i) => <tr key={i} className="border-t border-slate-800 align-top">
        <td className="py-2 pr-3"><Link to={x.route} className="underline">{x.metric}</Link><span className="block text-slate-400">{ENGINE[x.pillar]} · {x.owner}</span></td>
        <td className="py-2 pr-3 lo-num">{num(x.baseline)}</td><td className="py-2 pr-3 lo-num">{num(x.target)}</td>
        <td className="py-2 pr-3 lo-num">{x.actual === null ? <span className="text-slate-400">Not yet reported</span> : <>{num(x.actual)}<span className="block text-slate-400">{date(x.reviewed)}</span></>}</td>
        <td className={'py-2 ' + (x.met === false ? 'text-amber-200' : x.met ? 'text-emerald-300' : 'text-slate-300')}>{x.status}{x.met === false ? ' · target missed' : ''}</td>
      </tr>)}</tbody></table></div>
      : <Missing to="/app/risk-studio#corrections" action="Start one from a finding in any engine">No corrective actions recorded for this scenario.</Missing>}
  </Section>
}

function Column({ title, children }: { title: string; children: ReactNode }) {
  return <div className="rounded-xl border border-slate-700 bg-slate-950/40 p-4 min-w-0"><h3 className="text-xs uppercase tracking-widest text-slate-400">{title}</h3><div className="mt-3 space-y-2">{children}</div></div>
}

export function Dependencies({ map }: { map: DependencyMap }) {
  const known = map.options.every(o => o.resources !== null)
  const used = map.options.reduce((a, o) => a + (o.resources ?? 0), 0)
  const max = Math.max(1, ...(map.cash ?? []).map(c => Math.abs(c.value)))
  return <Section id="cc-deps" title="Decision dependencies" intro="How the chosen strategy draws on resources, the exposure it carries and the cash and value it leads to, for the active scenario.">
    <div className="grid gap-3 lg:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] items-stretch">
      <Column title="Strategic choices">
        {map.options.length ? <>{map.options.map(o => <div key={o.name} className="rounded-lg border border-violet-400/40 p-2.5">
          <p className="text-white">{o.name}</p>
          <p className="text-xs text-slate-400">{o.horizon}{o.resources !== null ? ' · ' + num(o.resources) + ' ' + map.resourceUnit : ''}</p>
          <p className="text-xs mt-1">{o.project ? <span className="text-amber-200">Investment “{o.project.name.trim()}”: NPV {num(o.project.npv)}m on {num(o.project.outlay)}m outlay{o.project.chosen ? '' : ' · outside the capital budget'}</span> : <span className="text-slate-400">No investment of this name in Lumina F</span>}</p>
        </div>)}
          {known && <div><p className="text-xs text-slate-400">Resources used: {num(used)} of {num(map.resourceLimit)} {map.resourceUnit}</p>
            <div className="h-2 rounded bg-slate-800 mt-1" role="img" aria-label={`Resources used ${num(used)} of ${num(map.resourceLimit)} ${map.resourceUnit}`}><div className="h-2 rounded bg-violet-400" style={{ width: Math.min(100, map.resourceLimit ? used / map.resourceLimit * 100 : 0) + '%' }} /></div></div>}</>
          : <Missing to="/app/strategic-studio" action="Compare options in Lumina S">No chosen options.</Missing>}
      </Column>
      <ArrowRight className="hidden lg:block self-center text-slate-500" aria-hidden />
      <Column title="Risk exposure">
        {map.risks.length ? map.risks.map(r => <div key={r.ref} className="rounded-lg border border-rose-400/40 p-2.5"><p className="text-white">{r.ref} · {r.title}</p><p className="text-xs text-slate-400">Residual {r.residual} against a limit of {r.limit}</p></div>)
          : <p className="text-sm text-slate-400">No risk above appetite in the saved register.</p>}
      </Column>
      <ArrowRight className="hidden lg:block self-center text-slate-500" aria-hidden />
      <Column title={'Free cash flow' + (map.currency ? ' (' + map.currency + ' m)' : '')}>
        {map.cash?.length ? <ul className="space-y-1" aria-label="Free cash flow by year">{map.cash.map(c => <li key={c.year} className="grid grid-cols-[3rem_1fr_3.5rem] items-center gap-2 text-xs">
          <span className="text-slate-400">{c.year}</span>
          <span className="h-2 rounded bg-slate-800 relative" aria-hidden><span className={'absolute h-2 rounded ' + (c.value < 0 ? 'bg-rose-400 right-1/2' : 'bg-amber-300 left-1/2')} style={{ width: Math.abs(c.value) / max * 50 + '%' }} /></span>
          <span className="text-right lo-num">{num(c.value)}</span></li>)}</ul>
          : <Missing to="/app/financial-studio" action="Build a forecast in Lumina F">No cash flow forecast.</Missing>}
      </Column>
      <ArrowRight className="hidden lg:block self-center text-slate-500" aria-hidden />
      <Column title="Organisational value">
        {map.value ? <><p className="text-2xl text-white lo-num">{m(map.value.amount, map.currency)}</p><p className="text-xs text-slate-400">{map.value.label}, from the saved Lumina F version</p></>
          : <Missing to="/app/financial-studio" action="Value the plan in Lumina F">No valuation saved.</Missing>}
      </Column>
    </div>
    <ul className="mt-4 space-y-1 text-xs text-slate-400">{map.gaps.map(g => <li key={g}>{g}</li>)}</ul>
  </Section>
}

export function Priorities({ scenario, strategy }: { scenario: StrategyScenario | null; strategy: StrategyOutput | null }) {
  const e = strategy?.execution, d = strategy?.diagnosis
  return <div className="grid xl:grid-cols-2 gap-5">
    <Section id="cc-priorities" title="Strategic priorities and implementation">
      <p className="text-slate-200">{scenario?.objective || 'No decision objective recorded for this scenario.'}</p>
      <h3 className="mt-4 text-sm uppercase tracking-widest text-slate-400">Objectives</h3>
      {e?.objectiveProgress.length ? <ul className="mt-2 space-y-2">{e.objectiveProgress.map(o => <li key={o.ref}>
        <div className="flex justify-between gap-3 text-sm"><span>{o.ref} · {o.title}</span><span className="lo-num">{o.progress === null ? 'No key result data' : Math.round(o.progress) + '%'}</span></div>
        {o.progress !== null && <div className="h-1.5 rounded bg-slate-800 mt-1" aria-hidden><div className="h-1.5 rounded bg-cyan-400" style={{ width: Math.min(100, Math.max(0, o.progress)) + '%' }} /></div>}
      </li>)}</ul> : <Missing to="/app/strategic-studio" action="Add objectives in Lumina S">No objectives in a saved execution register.</Missing>}
      <h3 className="mt-4 text-sm uppercase tracking-widest text-slate-400">Milestones</h3>
      {e?.milestones ? <p className="text-sm mt-1">{e.milestonesDone} of {e.milestones} done{e.overdueMilestones ? ' · ' + e.overdueMilestones + ' overdue' : ''} · {e.liveInitiatives} live initiative{e.liveInitiatives === 1 ? '' : 's'}</p>
        : <Missing to="/app/strategic-studio" action="Plan initiatives in Lumina S">No milestones recorded.</Missing>}
      <h3 className="mt-4 text-sm uppercase tracking-widest text-slate-400">Strategic KPIs</h3>
      {scenario?.kpis?.length ? scenario.kpis.map(k => <div key={k.id} className="flex flex-wrap justify-between gap-2 border-b border-slate-800 py-2 text-sm"><span>{k.name}</span><span>Current: {k.current || 'Not recorded'} · Target: {k.target} {k.unit || ''}</span></div>)
        : <Missing to="/app/strategy" action="Add KPIs to the scenario">No KPIs recorded.</Missing>}
      <h3 className="mt-4 text-sm uppercase tracking-widest text-slate-400">Decision assumptions</h3>
      {scenario?.assumptions.length ? scenario.assumptions.map((a, j) => <p key={j} className="text-sm border-b border-slate-800 py-2">{a}</p>)
        : <Missing to="/app/strategy" action="Record assumptions">No assumptions recorded.</Missing>}
    </Section>
    <Section id="cc-ot" title="Opportunities and threats" intro="From the strategic diagnosis saved in Lumina S.">
      {d ? <>
        <dl className="grid grid-cols-4 gap-2 text-center">{(['Strength', 'Weakness', 'Opportunity', 'Threat'] as const).map(k => <div key={k} className="rounded-lg bg-slate-800/60 p-2"><dt className="text-xs text-slate-400">{k === 'Opportunity' ? 'Opportunities' : k === 'Threat' ? 'Threats' : k + 's'}</dt><dd className="text-xl lo-num">{d.counts[k]}</dd></div>)}</dl>
        {d.keyFindings.filter(f => f.kind === 'Opportunity' || f.kind === 'Threat').slice(0, 6).map(f => <p key={f.id} className="text-sm border-b border-slate-800 py-2"><span className={f.kind === 'Threat' ? 'text-rose-300' : 'text-emerald-300'}>{f.kind}</span> · {f.text}{f.source ? <span className="text-slate-400"> · {f.source}</span> : null}</p>)}
        {d.tows.length > 0 && <p className="text-sm text-slate-400 mt-3">{d.tows.length} TOWS strateg{d.tows.length === 1 ? 'y' : 'ies'}, {d.tows.filter(t => t.option).length} carried into the option portfolio.</p>}
      </> : <Missing to="/app/strategic-studio" action="Run a diagnosis in Lumina S">No strategic diagnosis saved.</Missing>}
    </Section>
  </div>
}

export function Evidence({ rows }: { rows: Freshness[] }) {
  return <Section id="cc-evidence" title="Evidence quality and data freshness" intro="Age and basis of the version each engine contributes. Approve a version in its engine to replace a draft.">
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Evidence quality and data freshness"><table className="w-full text-sm">
      <thead className="text-left text-slate-400"><tr><th className="py-2 pr-3 font-normal">Engine</th><th className="py-2 pr-3 font-normal">Version</th><th className="py-2 pr-3 font-normal">Saved</th><th className="py-2 pr-3 font-normal">Sources cited</th><th className="py-2 font-normal">Data checks</th></tr></thead>
      <tbody>{rows.map(r => <tr key={r.pillar} className="border-t border-slate-800 align-top">
        <td className="py-2 pr-3"><Link to={ROUTES[r.pillar]} className={'underline ' + engineTone[r.pillar]}>{ENGINE[r.pillar]}</Link></td>
        <td className={'py-2 pr-3 ' + (r.state === 'Approved' ? 'text-emerald-300' : r.state === 'Missing' ? 'text-slate-400' : 'text-amber-200')}>{r.state === 'Missing' ? 'None saved' : r.state}</td>
        <td className="py-2 pr-3">{r.savedAt ? <>{date(r.savedAt)}<span className="block text-slate-400">{r.ageDays === 0 ? 'today' : r.ageDays + ' day' + (r.ageDays === 1 ? '' : 's') + ' ago'}</span></> : 'None'}</td>
        <td className="py-2 pr-3 lo-num">{r.state === 'Missing' ? 'None' : r.sources}</td>
        <td className="py-2">{r.state === 'Missing' ? <Link to={ROUTES[r.pillar]} className="text-cyan-300 underline">Save a version</Link> : r.checks.length ? r.checks.join(' · ') : 'No checks recorded'}</td>
      </tr>)}</tbody></table></div>
  </Section>
}
