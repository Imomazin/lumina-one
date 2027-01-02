import { z } from 'zod'
import type { Project } from '../pages/EnterpriseWorkspaceData'
import type { PillarOutput } from './pillarOutputs'
import { caseSchema, NO_ACTION } from './lifecycle'

const required = z.string().trim().min(1)
const day = required.refine(s => /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().startsWith(s))
const measure = z.object({
  metric: required, baseline: z.number().finite(), target: z.number().finite(), action: required
})
export type Measure = z.infer<typeof measure>
const review = z.object({
  actual: z.number().finite(), evidence: required, reviewer: required, at: required,
  next: z.string(), due: day
})
const schema = measure.extend({
  pillar: z.enum(['strategy','risk','finance']), version: required, source: required,
  assignedUserId:z.string().uuid().optional(), owner: required, due: day, reviews: z.array(review),
  /** Diagnosis, options, recommendation and approval, fixed when the action is approved. Absent on actions created before the lifecycle. */
  case: caseSchema.optional()
}).refine(p => p.target !== p.baseline)
  .refine(p => !p.case || (p.case.options[p.case.chosen].action === p.action && p.action !== NO_ACTION), { message: 'The action must be the approved option' })
export type Plan = z.infer<typeof schema>
const marker = 'Corrective action v1'
export function suggestions(o: PillarOutput): Measure[] {
  const out: Measure[] = []
  function add(metric: string, baseline: number, target: number, action: string) {
    if (baseline > target) out.push({ metric, baseline, target, action })
  }
  if (o.pillar === 'strategy') {
    for (const g of o.diagnosis?.capabilityGaps ?? []) add(g.area + ' / ' + g.name + ' gap (points)', g.gap, 0,
      'Run a pilot in ' + g.area + ' for ' + g.name + '. Compare a repeat assessment against the original capability criteria before scaling.')
    const e = o.execution
    if (e) {
      add('Overdue milestones', e.overdueMilestones, 0, 'Identify the blocking dependency for each late milestone. Reallocate capacity and collect delivery acceptance against the original deadlines.')
      add('Missed performance measures', e.measures.missed, 0, 'Trace each miss to an initiative. Change one delivery assumption and repeat the same measures at the next review.')
    }
  } else if (o.pillar === 'risk') {
    for (const r of o.register.aboveAppetiteRisks) add(r.ref + ' ' + r.title + ' residual score', r.residual, r.limit,
      'Test the weakest control for ' + r.ref + ', repair the failure and rescore likelihood and impact using the same scale. Attach the test reference.')
    if (o.bowtieUsed) {
      add((o.event || 'Event') + ' residual score', o.residual, o.limit, 'Add an independent barrier to the highest exposure path. Exercise it and reassess residual exposure against the original limit.')
      add('Failed barriers', o.controls.failed, 0, 'Replace or repair failed barriers. Repeat the failure scenario and record the test results.')
    }
    add('Overdue control remedies', o.controlLibrary?.overdueRemediation ?? 0, 0, 'Escalate overdue controls to their owners. Test operating effectiveness before accepting remediation.')
  } else {
    const v = o.variance
    if (v?.latest) {
      const y = v.latest
      for (const k of ['revenue','ebitda','netIncome'] as const) {
        const [budget, actual] = y[k]
        if (actual < budget) out.push({
          metric: ({ revenue:'Revenue', ebitda:'EBITDA', netIncome:'Net income' })[k] + ' (' + v.currency + ' millions, ' + y.label + ' through ' + y.through + ')',
          baseline: actual, target: budget,
          action: (k === 'revenue' ? 'Separate volume and price effects. Test a recovery offer on the largest lost segment.' : k === 'ebitda' ? 'Separate margin erosion from excess operating costs. Renegotiate the largest controllable cost.' : 'Reconcile interest, tax and operating movements. Assign the largest controllable variance to its budget holder.') + ' Reconcile the result to a comparable ledger period.'
        })
      }
    }
    if (o.dcfUsed && o.result.npv !== null && o.result.npv < 0) out.push({
      metric:'Modelled NPV (millions)', baseline:o.result.npv, target:0,
      action:'Test staged investment. Holding other cash flows fixed, break-even requires a reduction of ' + (-o.result.npv).toFixed(3) + ' million in upfront cost.' + (-o.result.npv > o.inputs.initialInvestment ? ' This exceeds the initial investment. Rework operating cash flows or reject the proposal.' : ' Obtain a revised quote and rerun the downside case.') + ' This is a forecast only.'
    })
  }
  return out
}

export function met(plan: Plan, value: number) {
  return plan.target > plan.baseline ? value >= plan.target : value <= plan.target
}
export function readPlan(p: Project): Plan | null {
  const item = p.evidence.find(e => e.title === marker)
  if (!item) return null
  try { return schema.parse(JSON.parse(item.notes)) } catch { return null }
}
export function queue(records: Project[], scenario: string | null) {
  return records.flatMap(record => {
    if (record.scenarioId !== scenario) return []
    const plan = readPlan(record)
    if (!plan) return []
    const last = plan.reviews[plan.reviews.length-1]
    const closed=!!last && met(plan,last.actual) && record.status==='Closed'
    const label=record.reviewState==='Pending'?'Awaiting verification':record.reviewState==='Returned'?'Returned for retest':
      closed?(record.reviewState==='Verified'?'Verified':'Reported met'):last?'Retest':'Open'
    return [{record,plan,due:last?.due??plan.due,closed,label}]
  }).sort((a,b) => Number(a.closed)-Number(b.closed) || a.due.localeCompare(b.due))
}
export function startPlan(input: Plan, scenarioId: string | null, organization: string, now: string): Project {
  const p = schema.parse(input)
  if (p.reviews.length || p.due < now.slice(0,10)) throw Error('Choose today or a later deadline.')
  const approved = p.case ? [{date:now,event:'Approved by ' + p.case.approval.by + ' (' + p.case.approval.role + ')'}] : []
  return { id:crypto.randomUUID(), name:('Action · ' + p.pillar + ' · ' + p.metric).slice(0,110), organization, scenarioId, status:'Active',
    history:[...approved,{date:now,event:'Assigned to ' + p.owner + ' by ' + p.due}],
    evidence:[{id:crypto.randomUUID(),title:marker,added:now,url:'',notes:JSON.stringify(p)}] }
}
export function reviewPlan(record: Project, input: z.infer<typeof review>): Project {
  const p = readPlan(record)
  const r = review.parse(input)
  const last = p?.reviews[p.reviews.length-1]
  if (!p || record.reviewState==='Pending' || (last && met(p,last.actual) && record.reviewState!=='Returned')) throw Error('Action unavailable or already closed.')
  const done = met(p,r.actual)
  if (!done && (!r.next.trim() || r.due <= r.at.slice(0,10))) throw Error('Set a revised action and a future deadline.')
  const notes = JSON.stringify({...p,reviews:[...p.reviews,r]})
  return {...record,status:done?'Closed':'Active',
    history:[...record.history,{date:r.at,event:(done?'Target met':'Further work required') + ' · ' + r.actual + ' · ' + r.reviewer}],
    evidence:record.evidence.map(e => e.title === marker ? {...e,notes} : e)}
}
