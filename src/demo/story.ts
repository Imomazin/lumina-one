/**
 * End-to-end public demonstration on a fictional organisation.
 *
 * Everything here is held in memory and built from synthetic fixtures. It
 * never reads or writes Supabase, browser storage or any other person's
 * records. Every figure comes from the same engines and release review the
 * product uses; the text that joins them is derived from those figures.
 */
import { demoWorkspace, DEMO_PROVENANCE } from '../assistant/fixtures'
import { executeTool, type Provenance as ToolProvenance } from '../assistant/tools'
import type { WorkspaceContext } from '../assistant/context'
import { startPlan, reviewPlan, queue, type Plan } from '../core/corrections'
import { NO_ACTION, type Case } from '../core/lifecycle'
import { releaseReview } from '../core/releaseReview'
import { currentVersion } from '../core/pillarOutputs'
import type { Project } from '../pages/EnterpriseWorkspaceData'

/** The demonstration is told as of this fixed date so it reads the same on every visit. */
export const DEMO_AS_OF = '2027-04-01T09:00:00Z'
export const DEMO_LABEL = DEMO_PROVENANCE

export interface Ranked { name: string; score: number; attractiveness: number; capability: number; feasibility: number; evidence: string }
export interface StrategyData { scale: string; marketWeightPercent: number; ranked: Ranked[]; leader: string; reversalWeights: number[]; leadersByWeight: { weight: number; leaders: string[] }[] }
export interface RiskItem { ref: string; title: string; category: string; owner: string | null; residual: number; limit: number; target: number; aboveAppetite: boolean; reviewOverdue: boolean }
export interface RiskData { scale: string; risks: RiskItem[] }
export interface LossStats { mean: number; median: number; valueAtRisk: number; expectedShortfall: number; probabilityOfNoLoss: number }
export interface LossData { currency: string; runs: number; seed: number; confidence: number; base: LossStats; treated: LossStats | null; stressed: LossStats; disclosures: string[] }
export interface Appraised { name: string; outlay: number; npv: number; irr: string; paybackYears: number | null; profitabilityIndex: number }
export interface FinanceData { units: string; discountRatePercent: number; capitalBudget: number; projects: Appraised[]; rationing: { chosen: string[]; spend: number; totalNpv: number } }

export interface Step<T> { data: T; provenance: ToolProvenance }

function run<T>(name: string, ctx: WorkspaceContext): Step<T> {
  const r = executeTool(name, {}, ctx)
  if (!r.ok) throw new Error('Demonstration engine failed: ' + r.error)
  return { data: r.data as T, provenance: r.provenance }
}

const option = (action: string, effect: string, effort: 'Low' | 'Medium' | 'High', risk: string) => ({ action, effect, effort, risk })

function approvedCase(finding: string, cause: string, evidence: string, options: Case['options'], rationale: string, by: string, role: string, at: string, implications: string): Case {
  return { finding, diagnosis: { cause, evidence }, options, chosen: 0, rationale, approval: { by, role, at, affected: ['New corrective action for risk: ' + finding, 'Linked workflow task with reminders', 'Approved risk model (read only, not changed)'], implications, confirmed: true } }
}

/** Two synthetic interventions: one meets its target and is verified, one misses twice and is being reassessed. */
function interventions(organisation: string, scenarioId: string): Project[] {
  const common = { pillar: 'risk' as const, source: organisation + ' risk model', version: 'demo-fenmoor-risk-v1', reviews: [] }
  const covenantAction = 'Automate a daily covenant headroom test from the thirteen-week cash forecast and escalate any projected breach to the Chief Financial Officer within one day.'
  const covenant: Plan = {
    ...common, metric: 'R-101 Covenant breach on the revolving facility residual score', baseline: 16, target: 8, owner: 'Treasury Manager (synthetic)', due: '2027-02-15', action: covenantAction,
    case: approvedCase('R-101 residual score 16 against a Financial appetite limit of 8',
      'The covenant test is run by hand at month end, so a breach can build for weeks before anyone sees it.',
      'Synthetic control test CT-17: the thirteen-week forecast control is rated partially effective and was last tested on 30 June 2026.',
      [option(covenantAction, 'Earlier warning should lower likelihood by at least two points', 'Medium', 'Forecast quality limits the value of an automated test'),
       option('Ask the lender to reset the covenant thresholds now.', 'Lowers likelihood if the lender agrees', 'High', 'Signals weakness to the lender and may cost a fee'),
       option(NO_ACTION, 'Residual stays at 16', 'Low', 'A breach is found at month end with no time to act')],
      'Tests the cause directly and keeps the lender conversation for later if needed.', 'A. Morgan (synthetic)', 'Chief Financial Officer', '2027-01-15T10:00:00Z',
      'Commits the Treasury Manager to the daily test. Success means moving the residual score from 16 to 8 by 15 February 2027.'),
  }
  const retailerAction = 'Restart monthly joint business plan reviews with the key retailer and agree a shared promotion calendar.'
  const retailer: Plan = {
    ...common, metric: 'R-102 Key retailer delists the core range residual score', baseline: 12, target: 9, owner: 'Commercial Director (synthetic)', due: '2027-02-20', action: retailerAction,
    case: approvedCase('R-102 residual score 12 against a Strategic appetite limit of 9',
      'Joint business plan reviews lapsed, so the retailer sees falling range performance without a recovery plan.',
      'Synthetic control test CT-21: joint business plan reviews rated ineffective, last held on 30 September 2025.',
      [option(retailerAction, 'Should lower likelihood by three points within a quarter', 'Low', 'The retailer may not engage'),
       option('Move a share of volume to a second retailer.', 'Lowers impact over a year', 'High', 'Needs new listings and margin'),
       option(NO_ACTION, 'Residual stays at 12', 'Low', 'Delisting at the next range review')],
      'Cheapest step and it repairs the failed control first.', 'A. Morgan (synthetic)', 'Chief Financial Officer', '2027-01-20T10:00:00Z',
      'Commits the Commercial Director to monthly reviews. Success means moving the residual score from 12 to 9 by 20 February 2027.'),
  }

  let a = startPlan(covenant, scenarioId, organisation, '2027-01-15T10:00:00Z')
  a = reviewPlan(a, { actual: 12, evidence: 'Synthetic rescoring 15 Feb 2027: daily test live but two false alarms from stale forecast data.', reviewer: 'Treasury Manager (synthetic)', at: '2027-02-15T10:00:00Z', next: 'Refresh the forecast inputs daily and add a weekly headroom report to the lender.', due: '2027-03-15' })
  a = reviewPlan(a, { actual: 8, evidence: 'Synthetic rescoring 15 Mar 2027: four weeks without a false alarm and headroom reported weekly.', reviewer: 'Treasury Manager (synthetic)', at: '2027-03-15T10:00:00Z', next: '', due: '2027-03-15' })
  a = { ...a, reporter: 'treasury', reviewState: 'Verified', verifier: 'internal-audit', reviewedAt: '2027-03-18T10:00:00Z',
    verificationNote: 'Internal Audit (synthetic) re-ran control test CT-17 and agrees the residual score of 8.',
    history: [...a.history, { date: '2027-03-18T10:00:00Z', event: 'Verified by Internal Audit (synthetic)' }] }

  let b = startPlan(retailer, scenarioId, organisation, '2027-01-20T10:00:00Z')
  b = reviewPlan(b, { actual: 12, evidence: 'Synthetic rescoring 20 Feb 2027: two reviews held, the retailer did not commit to the promotion calendar.', reviewer: 'Commercial Director (synthetic)', at: '2027-02-20T10:00:00Z', next: 'Escalate to the retailer category director with a margin recovery proposal.', due: '2027-03-20' })
  b = reviewPlan(b, { actual: 12, evidence: 'Synthetic rescoring 20 Mar 2027: proposal declined and the range review date is unchanged.', reviewer: 'Commercial Director (synthetic)', at: '2027-03-20T10:00:00Z', next: 'Start listing talks with a second retailer to reduce dependence on one account.', due: '2027-05-20' })
  return [a, b]
}

export function demoStory() {
  const w = demoWorkspace('fenmoor')
  if (!w) throw new Error('Demonstration workspace missing')
  const records = [...w.records, ...interventions(w.organisation, w.scenarioId)]
  const ctx: WorkspaceContext = { dataset: 'demo', label: DEMO_LABEL, organisation: w.organisation, scenarioId: w.scenarioId, records, asOf: new Date(DEMO_AS_OF) }
  const strategy = run<StrategyData>('get_strategy_analysis', ctx)
  const risk = run<RiskData>('get_risk_analysis', ctx)
  const loss = run<LossData>('run_loss_simulation', ctx)
  const finance = run<FinanceData>('get_finance_analysis', ctx)
  const actions = queue(records, w.scenarioId)
  const versions = { strategy: currentVersion(records, 'strategy', w.scenarioId), risk: currentVersion(records, 'risk', w.scenarioId), finance: currentVersion(records, 'finance', w.scenarioId) }
  const review = releaseReview(versions, records, w.scenarioId)

  // Cross-engine findings, each derived from the figures above.
  const s = strategy.data, f = finance.data
  const atWeight = s.leadersByWeight.find(l => l.weight === s.marketWeightPercent)?.leaders ?? [s.leader]
  const npvOf = (name: string) => f.projects.find(p => p.name === name)?.npv ?? null
  const tied = atWeight.length > 1
  const negative = atWeight.filter(n => { const v = npvOf(n); return v !== null && v < 0 })
  const above = risk.data.risks.filter(r => r.aboveAppetite)
  const findings: string[] = []
  if (tied) findings.push('Strategy ranks ' + atWeight.join(' and ') + ' level at a ' + s.marketWeightPercent + '% market weighting, so the strategic scores alone do not decide between them.')
  for (const n of negative) findings.push('Finance breaks the tie: ' + n + ' has a negative NPV of ' + String(npvOf(n)) + ' at a ' + f.discountRatePercent + '% discount rate and is left out of the funded set.')
  findings.push('Within the capital budget of ' + f.capitalBudget + ', the funded set is ' + f.rationing.chosen.join(' and ') + ', spending ' + f.rationing.spend + ' for a total NPV of ' + f.rationing.totalNpv + ' (' + f.units.toLowerCase() + ').')
  if (above.length) findings.push(above.map(r => r.ref + ' (' + r.residual + ' against a limit of ' + r.limit + ')').join(' and ') + ' sit above appetite in the approved risk model.')

  // Verified results that the approved model does not yet reflect.
  const stale = actions.filter(x => x.record.reviewState === 'Verified').flatMap(x => {
    const item = above.find(r => x.plan.metric.startsWith(r.ref + ' '))
    const last = x.plan.reviews[x.plan.reviews.length - 1]
    return item && last ? [item.ref + ' was verified at ' + last.actual + ' on ' + (x.record.reviewedAt ?? '').slice(0, 10) + ', but the approved risk model still records ' + item.residual + '. Rescore and approve the model again before relying on the improved position.'] : []
  })
  return { workspace: w, ctx, records, strategy, risk, loss, finance, actions, review, findings, stale, asOf: DEMO_AS_OF }
}
export type DemoStory = ReturnType<typeof demoStory>
