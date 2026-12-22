/**
 * Incident and near-miss management for Lumina R (brief §8.10).
 *
 * Escalation follows the organisation's own rules: the first rule whose
 * minimum potential severity is met sets who is told and by when. Closure is
 * refused until the root cause, actions, control reassessment, lessons and
 * closure evidence are recorded. Closed records feed the review of the risks
 * they are linked to.
 */
import { z } from 'zod'
import { categories } from './risk'

export const kinds = ['Incident', 'Near miss'] as const
export const stages = ['Reported', 'Under investigation', 'Actions in progress', 'Closed'] as const
export const rcaMethods = ['Five whys', 'Cause and effect', 'Fault tree', 'Timeline analysis', 'Other'] as const
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')
const optDate = z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/, 'Use YYYY-MM-DD')

export const ruleSchema = z.object({ minSeverity: z.number().int().min(1).max(5), to: z.string().trim().min(1).max(120), withinHours: z.number().int().min(1).max(24 * 60) })
export const incidentSchema = z.object({
  id: z.string().min(1),
  ref: z.string().trim().min(1).max(20),
  kind: z.enum(kinds),
  title: z.string().trim().min(1, 'Give the incident a title').max(160),
  description: z.string().max(2000),
  category: z.enum(categories),
  businessUnit: z.string().max(120),
  occurred: isoDate,
  reported: isoDate,
  reporter: z.string().max(120),
  owner: z.string().max(120),
  severity: z.number().int().min(1).max(5),
  actualLoss: z.number().finite().min(0).nullable(),
  riskIds: z.array(z.string()).max(30),
  controlIds: z.array(z.string()).max(30),
  stage: z.enum(stages),
  escalatedTo: z.string().max(120),
  escalatedOn: optDate,
  rca: z.object({ method: z.enum(rcaMethods), immediateCause: z.string().max(600), rootCauses: z.array(z.string().trim().min(1).max(400)).max(10), factors: z.string().max(1000) }),
  actions: z.array(z.object({ id: z.string().min(1), action: z.string().trim().min(1).max(300), owner: z.string().max(120), due: optDate, done: z.boolean(), closedOn: optDate, evidence: z.string().max(400) })).max(30),
  reassessments: z.array(z.object({ controlId: z.string().min(1), date: isoDate, outcome: z.enum(['Still effective', 'Needs improvement', 'Failed']), note: z.string().max(400) })).max(30),
  lessons: z.string().max(2000),
  closure: z.object({ by: z.string().max(120), date: optDate, evidence: z.string().max(600) }),
  history: z.array(z.object({ date: z.string(), event: z.string() })).max(200),
}).superRefine((x, ctx) => {
  if (x.reported < x.occurred) ctx.addIssue({ code: 'custom', path: ['reported'], message: 'Reported before it occurred' })
  if (x.kind === 'Near miss' && x.actualLoss) ctx.addIssue({ code: 'custom', path: ['actualLoss'], message: 'A near miss has no actual loss; record it as an incident' })
  if (x.stage === 'Closed') for (const g of closureGaps(x)) ctx.addIssue({ code: 'custom', path: ['stage'], message: g })
})
export const incidentLogSchema = z.object({ rules: z.array(ruleSchema).max(10), incidents: z.array(incidentSchema).max(1000) })
export type Incident = z.infer<typeof incidentSchema>
export type IncidentLog = z.infer<typeof incidentLogSchema>
export type EscalationRule = z.infer<typeof ruleSchema>
/** Starting rules for the user to replace with their own policy. */
export const emptyIncidentLog = (): IncidentLog => ({ rules: [{ minSeverity: 4, to: 'Executive committee', withinHours: 24 }, { minSeverity: 3, to: 'Risk committee', withinHours: 72 }], incidents: [] })

export function closureGaps(x: Incident): string[] {
  const g: string[] = []
  if (!x.rca.immediateCause.trim() || !x.rca.rootCauses.length) g.push('Record the immediate cause and at least one root cause')
  if (x.actions.some(a => !a.done)) g.push('Complete every corrective action')
  if (x.actions.some(a => a.done && !a.evidence.trim())) g.push('Record evidence for each completed action')
  const reassessed = new Set(x.reassessments.map(r => r.controlId))
  if (x.controlIds.some(c => !reassessed.has(c))) g.push('Reassess every linked control')
  if (!x.lessons.trim()) g.push('Record the lessons learned')
  if (!x.closure.by.trim() || !x.closure.date || !x.closure.evidence.trim()) g.push('Record who closed it, when and the closure evidence')
  return g
}

export function escalationRule(rules: EscalationRule[], severity: number): EscalationRule | null {
  return [...rules].sort((a, b) => b.minSeverity - a.minSeverity).find(r => severity >= r.minSeverity) ?? null
}

export interface EscalationState { rule: EscalationRule | null; dueBy: string | null; state: 'Not required' | 'Escalated' | 'Escalated late' | 'Due' | 'Overdue' }
export function escalation(x: Incident, rules: EscalationRule[], now: Date): EscalationState {
  const rule = escalationRule(rules, x.severity)
  if (!rule) return { rule, dueBy: null, state: 'Not required' }
  const due = new Date(Date.parse(x.reported + 'T00:00:00Z') + rule.withinHours * 3600000), dueBy = due.toISOString().slice(0, 16).replace('T', ' ')
  if (x.escalatedOn) return { rule, dueBy, state: Date.parse(x.escalatedOn + 'T00:00:00Z') <= due.getTime() ? 'Escalated' : 'Escalated late' }
  return { rule, dueBy, state: now.getTime() > due.getTime() ? 'Overdue' : 'Due' }
}

export function nextIncidentRef(xs: Incident[]): string {
  const n = Math.max(0, ...xs.map(x => Number(/^INC-(\d+)$/.exec(x.ref)?.[1] ?? 0)))
  return 'INC-' + String(n + 1).padStart(3, '0')
}

export interface RiskFeedback { riskId: string; incidents: number; nearMisses: number; open: number; actualLoss: number; latest: string; lessons: { ref: string; text: string }[]; controlsFailed: number }
/** What the incident log tells each linked risk's next review: counts in the last 12 months, losses and closed lessons. */
export function feedbackForRisks(log: IncidentLog, today: Date): Map<string, RiskFeedback> {
  const since = new Date(today); since.setUTCFullYear(since.getUTCFullYear() - 1)
  const from = since.toISOString().slice(0, 10), out = new Map<string, RiskFeedback>()
  for (const x of log.incidents) {
    if (x.occurred < from) continue
    for (const id of x.riskIds) {
      const f = out.get(id) ?? { riskId: id, incidents: 0, nearMisses: 0, open: 0, actualLoss: 0, latest: '', lessons: [], controlsFailed: 0 }
      if (x.kind === 'Incident') f.incidents++; else f.nearMisses++
      if (x.stage !== 'Closed') f.open++
      f.actualLoss += x.actualLoss ?? 0
      if (x.occurred > f.latest) f.latest = x.occurred
      if (x.stage === 'Closed' && x.lessons.trim()) f.lessons.push({ ref: x.ref, text: x.lessons.trim() })
      f.controlsFailed += x.reassessments.filter(r => r.outcome === 'Failed').length
      out.set(id, f)
    }
  }
  return out
}

export interface IncidentSummary { total: number; open: number; nearMisses: number; escalationsOverdue: number; actionsOverdue: number; closed12m: number; actualLoss12m: number; byStage: Record<string, number> }
export function summariseIncidents(log: IncidentLog, today: Date): IncidentSummary {
  const t = today.toISOString().slice(0, 10), since = new Date(today); since.setUTCFullYear(since.getUTCFullYear() - 1)
  const from = since.toISOString().slice(0, 10)
  const byStage = Object.fromEntries(stages.map(s => [s, 0]))
  for (const x of log.incidents) byStage[x.stage]++
  const recent = log.incidents.filter(x => x.occurred >= from)
  return {
    total: log.incidents.length,
    open: log.incidents.filter(x => x.stage !== 'Closed').length,
    nearMisses: recent.filter(x => x.kind === 'Near miss').length,
    escalationsOverdue: log.incidents.filter(x => x.stage !== 'Closed' && escalation(x, log.rules, today).state === 'Overdue').length,
    actionsOverdue: log.incidents.flatMap(x => x.actions).filter(a => !a.done && a.due && a.due < t).length,
    closed12m: recent.filter(x => x.stage === 'Closed').length,
    actualLoss12m: recent.reduce((a, x) => a + (x.actualLoss ?? 0), 0),
    byStage,
  }
}
