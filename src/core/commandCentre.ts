/**
 * Command centre brief. Everything here is read from the versions saved in each engine for the active scenario
 * and from recorded corrective actions. Nothing is estimated: where an engine holds no data the brief says so
 * and names where to enter it.
 */
import type { Project } from '../pages/EnterpriseWorkspaceData'
import { pillarVersions, type Pillar, type PillarVersion } from './pillarOutputs'
import { queue, suggestions } from './corrections'
import type { DecisionLink } from './decisionLinks'

export type Versions = Record<Pillar, PillarVersion | null>
export const ROUTES: Record<Pillar, string> = { strategy: '/app/strategic-studio', risk: '/app/risk-studio', finance: '/app/financial-studio' }
export const ENGINE: Record<Pillar, string> = { strategy: 'Lumina S', risk: 'Lumina R', finance: 'Lumina F' }

export interface Attention {
  pillar: Pillar
  /** breach: a limit, covenant, deadline or budget recorded in the model is exceeded. watch: recorded but not yet a breach. */
  level: 'breach' | 'watch'
  title: string
  detail: string
  /** True when the engine suggests a corrective action for this finding, so one can be started from its corrective actions panel. */
  actionable: boolean
}

const plural = (n: number, one: string, many = one + 's') => n + ' ' + (n === 1 ? one : many)
const list = (xs: (string | number)[]) => xs.length < 3 ? xs.join(' and ') : xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1]

export function attention(v: Versions, records: Project[], scenario: string | null, today: string): Attention[] {
  const out: Attention[] = []
  const add = (pillar: Pillar, level: Attention['level'], title: string, detail: string, metric?: string) => {
    const o = v[pillar]?.output
    out.push({ pillar, level, title, detail, actionable: !!o && !!metric && suggestions(o).some(m => m.metric.startsWith(metric)) })
  }
  const s = v.strategy?.output.pillar === 'strategy' ? v.strategy.output : null
  const r = v.risk?.output.pillar === 'risk' ? v.risk.output : null
  const f = v.finance?.output.pillar === 'finance' ? v.finance.output : null

  if (r) {
    for (const x of r.register.aboveAppetiteRisks) add('risk', 'breach', x.ref + ' ' + x.title + ' is above appetite', 'Residual score ' + x.residual + ' against a limit of ' + x.limit + (x.owner ? ' · owner ' + x.owner : ' · no owner recorded'), x.ref + ' ')
    if (r.bowtieUsed && !r.withinAppetite) add('risk', 'breach', (r.event || 'Risk event') + ' is above appetite', 'Residual ' + r.residual + ' against a limit of ' + r.limit, (r.event || 'Event') + ' residual')
    if (r.controls.failed) add('risk', 'breach', plural(r.controls.failed, 'barrier') + ' failed', 'Recorded against ' + (r.event || 'the bowtie event'), 'Failed barriers')
    for (const k of r.indicators?.reportable ?? []) add('risk', 'breach', k.name + ' is ' + k.level.toLowerCase(), 'Latest reading ' + k.value + (k.unit ? ' ' + k.unit : '') + ' · ' + plural(k.breachDays, 'day') + ' in breach' + (k.owner ? ' · owner ' + k.owner : ''))
    if (r.controlLibrary?.overdueRemediation) add('risk', 'breach', plural(r.controlLibrary.overdueRemediation, 'control remedy', 'control remedies') + ' overdue', 'Past the due date in the control register', 'Overdue control remedies')
    if (r.incidents?.escalationsOverdue) add('risk', 'breach', plural(r.incidents.escalationsOverdue, 'incident escalation') + ' overdue', 'Open incidents past their escalation deadline')
    if (r.register.overdueReviews) add('risk', 'watch', plural(r.register.overdueReviews, 'risk review') + ' overdue', 'Review date passed as of ' + r.register.asOf.slice(0, 10))
  }
  if (f) {
    const st = f.statements
    if (st?.shortfallYears.length) add('finance', 'breach', 'Cash shortfall forecast in ' + list(st.shortfallYears), st.scenario + ' case of the three-statement forecast')
    for (const b of st?.breaches ?? []) add('finance', 'breach', b.test + ' covenant breached in ' + list(b.years), st!.scenario + ' case of the three-statement forecast')
    if (st && !(st.balances && st.reconciles)) add('finance', 'breach', 'Financial statements do not balance', 'Resolve before relying on the forecast')
    const y = f.variance?.latest
    if (y) for (const [k, label] of [['revenue', 'Revenue'], ['ebitda', 'EBITDA'], ['netIncome', 'Net income']] as const) {
      const [budget, actual] = y[k]
      if (actual < budget) add('finance', 'breach', label + ' below budget', y.label + ' through ' + y.through + ': ' + actual.toFixed(2) + ' against ' + budget.toFixed(2) + ' ' + f.variance!.currency + ' m', label + ' (')
    }
    if (f.dcfUsed && f.result.npv !== null && f.result.npv < 0) add('finance', 'watch', 'Modelled NPV is negative', 'NPV ' + f.result.npv.toFixed(2) + ' m at a ' + f.inputs.discountRate + '% discount rate', 'Modelled NPV')
    if (f.actuals?.issues) add('finance', 'watch', plural(f.actuals.issues, 'data check') + ' open on imported actuals', 'Reconcile before using actuals in a decision')
  }
  if (s) {
    const e = s.execution
    if (e?.overdueMilestones) add('strategy', 'breach', plural(e.overdueMilestones, 'milestone') + ' overdue', e.milestonesDone + ' of ' + e.milestones + ' milestones done', 'Overdue milestones')
    for (const t of e?.triggersFired ?? []) add('strategy', 'breach', t.initiative + ' recalibration trigger fired', t.measure + ' is ' + t.current + ', ' + t.comparator + ' the threshold of ' + t.threshold)
    if (e && e.fundingRequired > e.fundingApproved) add('strategy', 'breach', 'Initiative funding shortfall', e.fundingApproved + ' of ' + e.fundingRequired + ' ' + e.fundingUnit + ' approved')
    if (e?.measures.missed) add('strategy', 'watch', plural(e.measures.missed, 'performance measure') + ' missed', e.measures.met + ' of ' + e.measures.total + ' met', 'Missed performance measures')
    if (e?.reviewsOverdue.length) add('strategy', 'watch', 'Initiative reviews overdue', list(e.reviewsOverdue))
    if (s.portfolio && !s.portfolio.chosen.length) add('strategy', 'watch', 'No option fits the portfolio constraints', s.portfolio.resourceLimit + ' ' + s.portfolio.resourceUnit + ' available')
    for (const g of s.diagnosis?.capabilityGaps ?? []) add('strategy', 'watch', g.name + ' capability gap', g.area + ' · ' + g.gap + ' points below the required level', g.area + ' / ' + g.name)
  }
  for (const a of queue(records, scenario)) if (!a.closed && a.due < today) add(a.plan.pillar, 'breach', 'Corrective action overdue: ' + a.plan.metric, a.plan.owner + ' · due ' + a.due)
  return out.sort((a, b) => Number(a.level === 'watch') - Number(b.level === 'watch'))
}

export interface Approval { pillar: Pillar; kind: 'version' | 'verification' | 'returned'; title: string; detail: string; route: string }

/** Drafts waiting for an approver, actions waiting for an independent reviewer, and actions returned for retest. */
export function approvals(records: Project[], scenario: string | null): Approval[] {
  const out: Approval[] = []
  for (const pillar of ['strategy', 'risk', 'finance'] as Pillar[]) {
    for (const x of pillarVersions(records, pillar, scenario).versions.filter(x => x.provenance.state === 'Awaiting approval'))
      out.push({ pillar, kind: 'version', title: ENGINE[pillar] + ' version awaiting approval', detail: x.provenance.name + ' · saved ' + x.provenance.savedAt.slice(0, 10), route: ROUTES[pillar] })
  }
  for (const a of queue(records, scenario)) {
    if (a.record.reviewState === 'Pending') out.push({ pillar: a.plan.pillar, kind: 'verification', title: 'Verify reported result: ' + a.plan.metric, detail: 'Reported by ' + (a.record.reporter ?? a.plan.owner) + '. A different editor must check the evidence.', route: ROUTES[a.plan.pillar] + '#corrections' })
    if (a.record.reviewState === 'Returned') out.push({ pillar: a.plan.pillar, kind: 'returned', title: 'Returned for retest: ' + a.plan.metric, detail: a.record.verificationNote ?? 'The reviewer returned the result', route: ROUTES[a.plan.pillar] + '#corrections' })
  }
  return out
}

export interface Outcome { pillar: Pillar; metric: string; owner: string; baseline: number; target: number; actual: number | null; reviewed: string | null; status: string; met: boolean | null; route: string }

/** Corrective actions with the target set at approval and the latest reported result. */
export function outcomes(records: Project[], scenario: string | null): Outcome[] {
  return queue(records, scenario).map(({ plan, label }) => {
    const last = plan.reviews[plan.reviews.length - 1]
    const met = last ? (plan.target > plan.baseline ? last.actual >= plan.target : last.actual <= plan.target) : null
    return { pillar: plan.pillar, metric: plan.metric, owner: plan.owner, baseline: plan.baseline, target: plan.target, actual: last?.actual ?? null, reviewed: last?.at?.slice(0, 10) ?? null, status: label, met, route: ROUTES[plan.pillar] + '#corrections' }
  })
}

export interface Freshness { pillar: Pillar; state: 'Missing' | 'Awaiting approval' | 'Approved'; savedAt: string | null; ageDays: number | null; sources: number; approvedAt: string | null; checks: string[] }

const days = (from: string, to: string) => Math.max(0, Math.floor((Date.parse(to) - Date.parse(from)) / 86400000))

/** Age and evidence basis of each engine's current version, with the data checks recorded in it. */
export function freshness(v: Versions, today: string): Freshness[] {
  return (['strategy', 'risk', 'finance'] as Pillar[]).map(pillar => {
    const x = v[pillar]
    if (!x) return { pillar, state: 'Missing', savedAt: null, ageDays: null, sources: 0, approvedAt: null, checks: [] }
    const o = x.output, checks: string[] = []
    if (o.pillar === 'risk') {
      if (o.register.controls) checks.push(o.register.assuredControls + ' of ' + o.register.controls + ' register controls assured')
      if (o.indicators?.noReadings) checks.push(plural(o.indicators.noReadings, 'indicator') + ' without readings')
      if (o.controlLibrary?.testsDue30) checks.push(plural(o.controlLibrary.testsDue30, 'control test') + ' due within 30 days')
    }
    if (o.pillar === 'finance') {
      if (o.actuals) checks.push('Actuals ' + (o.actuals.firstPeriod ?? '') + ' to ' + (o.actuals.lastPeriod ?? '') + ' · ' + (o.actuals.issues ? plural(o.actuals.issues, 'data check') + ' open' : 'data checks pass'))
      else checks.push('No actuals imported')
      if (o.variance?.awaiting) checks.push(plural(o.variance.awaiting, 'budget period') + ' awaiting actuals')
    }
    if (o.pillar === 'strategy') {
      if (o.execution) checks.push(o.execution.measures.noData ? plural(o.execution.measures.noData, 'measure') + ' without data' : 'All measures have data')
      if (o.diagnosis && o.diagnosis.coherenceIssues) checks.push(plural(o.diagnosis.coherenceIssues, 'diagnosis coherence issue'))
    }
    return { pillar, state: x.provenance.state === 'Approved' ? 'Approved' : 'Awaiting approval', savedAt: x.provenance.savedAt, ageDays: days(x.provenance.savedAt, today), sources: x.sources.length, approvedAt: x.provenance.approvedAt, checks }
  })
}

type Investment = { name: string; npv: number; outlay: number; chosen: boolean }
type LinkedRisk = { ref: string; title: string; residual: number; limit: number; aboveAppetite: boolean }

export interface DependencyMap {
  /** Chosen portfolio options, or the leading scored opportunity when no portfolio was saved (resources then unknown). */
  options: {
    name: string; resources: number | null; horizon: string
    project: Investment | null
    /** recorded: a person linked it. name: the appraisal holds a project of the same name and no link was recorded. */
    projectBasis: 'recorded' | 'name' | null
    risks: LinkedRisk[]
    link: DecisionLink | null
  }[]
  resourceUnit: string
  resourceLimit: number
  /** Risks above appetite that no option is linked to. When no links are recorded this is every risk above appetite. */
  unlinkedRisks: LinkedRisk[]
  linksRecorded: boolean
  /** What a link can point to in the current versions. */
  choices: { risks: LinkedRisk[]; projects: string[] }
  cash: { year: number; value: number }[] | null
  /** Reporting currency where the model records one; empty when it does not (the investment appraisal has no currency). */
  currency: string
  value: { label: string; amount: number | null } | null
  /** Plain statements of what is not recorded or no longer matches, so the map never implies links it does not hold. */
  gaps: string[]
}

/**
 * Decision dependency map for one scenario. The scenario is the shared basis: the chosen options, the risks, the
 * cash forecast and the value all come from versions saved for it. Links between an option and its risks or its
 * investment come from links a person recorded; without one, an investment with the same name as the option is
 * shown and marked as matched by name.
 */
export function dependencyMap(v: Versions, links: DecisionLink[] = []): DependencyMap {
  const s = v.strategy?.output.pillar === 'strategy' ? v.strategy.output : null
  const r = v.risk?.output.pillar === 'risk' ? v.risk.output : null
  const f = v.finance?.output.pillar === 'finance' ? v.finance.output : null
  const gaps: string[] = []
  const key = (x: string) => x.trim().toLowerCase()
  const projects = new Map((f?.appraisal?.projects ?? []).map(p => [key(p.name), p]))
  const chosen = new Set(f?.appraisal?.chosen ?? [])
  const investment = (name: string): Investment | null => { const p = projects.get(key(name)); return p ? { name: p.name.trim(), npv: p.npv, outlay: p.outlay, chosen: chosen.has(p.name) } : null }
  const live: LinkedRisk[] = r ? r.register.liveRisks ?? r.register.aboveAppetiteRisks.map(x => ({ ref: x.ref, title: x.title, residual: x.residual, limit: x.limit, aboveAppetite: true })) : []
  const byRef = new Map(live.map(x => [x.ref, x]))
  const recorded = new Map(links.map(l => [l.option, l]))
  const base = s?.portfolio
    ? s.portfolio.ranked.filter(o => s.portfolio!.chosen.includes(o.name)).map(o => ({ name: o.name, resources: o.resources, horizon: o.horizon }))
    : s?.leader ? [{ name: s.leader, resources: null, horizon: 'Leading opportunity' }] : []
  const options = base.map(o => {
    const link = recorded.get(o.name) ?? null
    const fromLink = link?.project ? investment(link.project) : null
    if (link?.project && !fromLink) gaps.push('The link for ' + o.name + ' names investment “' + link.project + '”, which is not in the saved Lumina F appraisal.')
    for (const ref of link?.risks ?? []) if (!byRef.has(ref)) gaps.push('The link for ' + o.name + ' names risk ' + ref + ', which is not open in the saved Lumina R register.')
    const byName = link ? null : investment(o.name)
    return { ...o, project: fromLink ?? byName, projectBasis: fromLink ? 'recorded' as const : byName ? 'name' as const : null, risks: (link?.risks ?? []).flatMap(ref => byRef.get(ref) ?? []), link }
  })
  for (const l of links) if (!base.some(o => o.name === l.option)) gaps.push('A link was recorded for ' + l.option + ', which is not a chosen option in the saved Lumina S version.')
  const linked = new Set(options.flatMap(o => o.risks.map(x => x.ref)))
  if (!s?.portfolio) gaps.push(s?.leader ? 'No option portfolio saved in Lumina S, so the leading scored opportunity is shown and resource use is not known.' : 'No strategic option portfolio saved in Lumina S.')
  else if (!options.length) gaps.push('No option in the portfolio fits the current constraints.')
  if (!r) gaps.push('No risk version saved in Lumina R.')
  const noRisk = options.filter(o => !o.risks.length).length
  if (options.length && noRisk) gaps.push(noRisk === options.length ? 'No risks are linked to the chosen options. Record links to show which exposures each option carries.' : plural(noRisk, 'chosen option') + ' ' + (noRisk === 1 ? 'has' : 'have') + ' no linked risks.')
  const st = f?.statements
  const cash = st ? st.freeCashFlow : f?.dcfUsed ? f.result.rows.map(x => ({ year: x.year, value: x.fcf })) : null
  if (!f) gaps.push('No financial version saved in Lumina F.')
  else if (!cash) gaps.push('No cash flow forecast in the Lumina F version.')
  const value = st && !f?.dcfUsed ? { label: 'Enterprise value', amount: st.enterpriseValue } : f?.dcfUsed ? { label: 'Net present value', amount: f.result.npv } : f?.appraisal ? { label: 'NPV of investments within budget', amount: f.appraisal.totalNpv } : null
  return {
    options, resourceUnit: s?.portfolio?.resourceUnit ?? '', resourceLimit: s?.portfolio?.resourceLimit ?? 0,
    unlinkedRisks: live.filter(x => x.aboveAppetite && !linked.has(x.ref)).slice(0, 8),
    linksRecorded: links.length > 0,
    choices: { risks: live, projects: (f?.appraisal?.projects ?? []).map(p => p.name.trim()) },
    cash, currency: st?.currency ?? (f?.dcfUsed ? 'GBP' : ''), value, gaps,
  }
}

/** One-paragraph executive summary, built only from the counts above. */
export function summary(items: Attention[], pending: Approval[], v: Versions): string {
  const missing = (['strategy', 'risk', 'finance'] as Pillar[]).filter(p => !v[p]).map(p => ENGINE[p])
  if (missing.length === 3) return 'No engine has a saved version for this scenario yet. Start with the engine closest to the decision and save a version; the brief fills in from saved work.'
  const breaches = items.filter(x => x.level === 'breach'), watch = items.length - breaches.length
  const parts = [
    breaches.length ? plural(breaches.length, 'matter') + (breaches.length === 1 ? ' exceeds' : ' exceed') + ' a recorded limit, deadline or budget' : 'No recorded limit, deadline or budget is exceeded',
    watch ? plural(watch, 'further item') + ' to watch' : '',
    pending.length ? plural(pending.length, 'decision') + ' awaiting approval or verification' : '',
  ].filter(Boolean)
  return parts.join('; ') + '.' + (missing.length ? ' ' + list(missing) + (missing.length === 1 ? ' has' : ' have') + ' no saved version, so ' + (missing.length === 1 ? 'its' : 'their') + ' findings are not included.' : '')
}
