/**
 * Strategic execution register for Lumina S: objectives, measures (KPI tree
 * and key results), initiatives with milestones, funding, benefits, delivery
 * risks, review cycles and recalibration triggers.
 *
 * Every figure is user-entered. Progress on a measure is
 * (current − baseline) ÷ (target − baseline), capped to 0–100%, which works
 * for measures that should rise or fall. Nothing is projected or estimated.
 */
import { z } from 'zod'

export const initiativeStatuses = ['Proposed', 'Approved', 'In delivery', 'Complete', 'Stopped'] as const
export const reviewCycles = ['Monthly', 'Quarterly', 'Half-yearly', 'Annual'] as const
export type InitiativeStatus = typeof initiativeStatuses[number]
export type ReviewCycle = typeof reviewCycles[number]
const cycleMonths: Record<ReviewCycle, number> = { Monthly: 1, Quarterly: 3, 'Half-yearly': 6, Annual: 12 }

const id = z.string().min(1)
const date = z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/, 'Use a date')
const text = (max: number) => z.string().max(max)
const name = (label: string, max = 160) => z.string().trim().min(1, `Name the ${label}`).max(max)
const rating = z.number().int().min(1).max(5)

export const objectiveSchema = z.object({ id, ref: z.string().min(1), title: name('objective'), description: text(1000), owner: text(120) })

export const measureSchema = z.object({
  id,
  name: name('measure'),
  unit: text(20),
  parentId: z.string().nullable(),
  objectiveId: z.string().nullable(),
  baseline: z.number().finite(),
  target: z.number().finite(),
  current: z.number().finite().nullable(),
  due: date,
  owner: text(120),
  source: text(300),
})

export const milestoneSchema = z.object({
  id, title: name('milestone'), owner: text(120), due: date, dependsOn: z.array(id), done: z.boolean(), taskId: z.string().nullable(),
})
export const benefitSchema = z.object({ id, description: name('benefit', 300), measureId: z.string().nullable(), expected: z.number().finite().min(0), realised: z.number().finite().min(0).nullable(), due: date })
export const deliveryRiskSchema = z.object({ id, description: name('risk', 300), likelihood: rating, impact: rating, owner: text(120), mitigation: text(500) })
export const triggerSchema = z.object({ id, measureId: id, comparator: z.enum(['below', 'above']), threshold: z.number().finite(), action: text(300) })

export const initiativeSchema = z.object({
  id,
  ref: z.string().min(1),
  title: name('initiative'),
  optionId: z.string().nullable(),
  objectiveIds: z.array(id),
  owner: text(120),
  status: z.enum(initiativeStatuses),
  fundingRequired: z.number().finite().min(0),
  fundingApproved: z.number().finite().min(0),
  fte: z.number().finite().min(0),
  start: date,
  end: date,
  reviewCycle: z.enum(reviewCycles),
  lastReview: date,
  milestones: z.array(milestoneSchema).max(40),
  benefits: z.array(benefitSchema).max(20),
  risks: z.array(deliveryRiskSchema).max(20),
  triggers: z.array(triggerSchema).max(10),
})

export const executionSchema = z.object({
  fundingUnit: z.string().trim().min(1).max(20),
  objectives: z.array(objectiveSchema).max(20),
  measures: z.array(measureSchema).max(60),
  initiatives: z.array(initiativeSchema).max(40),
}).superRefine((e, ctx) => {
  const objectives = new Set(e.objectives.map(o => o.id)), measures = new Set(e.measures.map(m => m.id))
  for (const m of e.measures) {
    if (m.parentId && !measures.has(m.parentId)) ctx.addIssue({ code: 'custom', message: `${m.name} has a missing parent measure` })
    if (m.objectiveId && !objectives.has(m.objectiveId)) ctx.addIssue({ code: 'custom', message: `${m.name} refers to a missing objective` })
  }
  if (measureCycle(e.measures)) ctx.addIssue({ code: 'custom', message: 'The measure tree contains a loop' })
  for (const i of e.initiatives) {
    if (i.objectiveIds.some(o => !objectives.has(o))) ctx.addIssue({ code: 'custom', message: `${i.ref} refers to a missing objective` })
    const ms = new Set(i.milestones.map(m => m.id))
    if (i.milestones.some(m => m.dependsOn.some(d => !ms.has(d))) || milestoneCycle(i.milestones)) ctx.addIssue({ code: 'custom', message: `${i.ref} has a milestone dependency that is missing or circular` })
    if ([...i.benefits.map(b => b.measureId), ...i.triggers.map(t => t.measureId)].some(m => m && !measures.has(m))) ctx.addIssue({ code: 'custom', message: `${i.ref} refers to a missing measure` })
  }
})

export type Objective = z.infer<typeof objectiveSchema>
export type Measure = z.infer<typeof measureSchema>
export type Milestone = z.infer<typeof milestoneSchema>
export type Initiative = z.infer<typeof initiativeSchema>
export type Execution = z.infer<typeof executionSchema>

export const emptyExecution = (): Execution => ({ fundingUnit: '£m', objectives: [], measures: [], initiatives: [] })

export function measureCycle(measures: Measure[]): boolean {
  const parent = new Map(measures.map(m => [m.id, m.parentId]))
  for (const m of measures) {
    const seen = new Set<string>()
    let at: string | null | undefined = m.id
    while (at) { if (seen.has(at)) return true; seen.add(at); at = parent.get(at) }
  }
  return false
}

/** Share of the way from baseline to target, capped to 0–1. Null without a current value or when target equals baseline. */
export function progress(m: Measure): number | null {
  if (m.current === null || m.target === m.baseline) return null
  return Math.min(1, Math.max(0, (m.current - m.baseline) / (m.target - m.baseline)))
}

export type MeasureState = 'Met' | 'In progress' | 'Missed' | 'No data'
export function measureState(m: Measure, today: string): MeasureState {
  const p = progress(m)
  if (p === null) return 'No data'
  if (p >= 1) return 'Met'
  return m.due && m.due < today ? 'Missed' : 'In progress'
}

export function nextRef(prefix: string, refs: string[], width: number): string {
  const n = refs.map(r => Number(r.slice(prefix.length + 1))).filter(Number.isFinite)
  return prefix + '-' + String((n.length ? Math.max(...n) : 0) + 1).padStart(width, '0')
}

export function addMonths(isoDate: string, months: number): string {
  const [y, m, d] = isoDate.split('-').map(Number)
  const target = new Date(Date.UTC(y, m - 1 + months, 1))
  const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate()
  target.setUTCDate(Math.min(d, last))
  return target.toISOString().slice(0, 10)
}

export const live = (i: Initiative) => i.status === 'Approved' || i.status === 'In delivery'

/** A milestone counts as done when ticked here or when its linked workflow task is completed. */
export function isDone(m: Milestone, taskStatus: Record<string, string> = {}): boolean {
  return m.done || (m.taskId !== null && taskStatus[m.taskId] === 'Completed')
}

export interface Schedule {
  overdue: string[]
  blocked: { id: string; waitingOn: string[] }[]
  /** Milestones due before a milestone they depend on. */
  conflicts: { id: string; dependsOn: string }[]
  /** Number of milestones done. */
  done: number
}

export function schedule(i: Initiative, today: string, taskStatus: Record<string, string> = {}): Schedule {
  const byId = new Map(i.milestones.map(m => [m.id, m]))
  const done = (m: Milestone) => isDone(m, taskStatus)
  return {
    overdue: i.milestones.filter(m => !done(m) && m.due && m.due < today).map(m => m.id),
    blocked: i.milestones.filter(m => !done(m)).map(m => ({ id: m.id, waitingOn: m.dependsOn.filter(d => { const x = byId.get(d); return x && !done(x) }) })).filter(b => b.waitingOn.length > 0),
    conflicts: i.milestones.flatMap(m => m.dependsOn.filter(d => { const x = byId.get(d); return x && x.due && m.due && m.due < x.due }).map(d => ({ id: m.id, dependsOn: d }))),
    done: i.milestones.filter(done).length,
  }
}

export function milestoneCycle(ms: Milestone[]): boolean {
  const deps = new Map(ms.map(m => [m.id, m.dependsOn]))
  const state = new Map<string, number>()
  const visit = (n: string): boolean => {
    if (state.get(n) === 1) return true
    if (state.get(n) === 2) return false
    state.set(n, 1)
    for (const d of deps.get(n) ?? []) if (visit(d)) return true
    state.set(n, 2)
    return false
  }
  return ms.some(m => visit(m.id))
}

export function reviewDue(i: Initiative, today: string): { due: string | null; overdue: boolean } {
  if (!live(i)) return { due: null, overdue: false }
  const from = i.lastReview || i.start
  if (!from) return { due: null, overdue: true }
  const due = addMonths(from, cycleMonths[i.reviewCycle])
  return { due, overdue: due < today }
}

export interface Fired { initiative: string; measure: string; comparator: 'below' | 'above'; threshold: number; current: number; action: string }

export function firedTriggers(e: Execution): Fired[] {
  const measures = new Map(e.measures.map(m => [m.id, m]))
  return e.initiatives.filter(live).flatMap(i => i.triggers.flatMap(t => {
    const m = measures.get(t.measureId)
    if (!m || m.current === null) return []
    const fired = t.comparator === 'below' ? m.current < t.threshold : m.current > t.threshold
    return fired ? [{ initiative: i.ref, measure: m.name, comparator: t.comparator, threshold: t.threshold, current: m.current, action: t.action }] : []
  }))
}

export interface ExecutionSummary {
  objectives: number
  initiatives: Record<InitiativeStatus, number>
  liveInitiatives: number
  fundingRequired: number
  fundingApproved: number
  fundingUnit: string
  benefitsExpected: number
  benefitsRealised: number
  milestones: number
  milestonesDone: number
  overdueMilestones: number
  reviewsOverdue: string[]
  triggersFired: Fired[]
  highDeliveryRisks: number
  measures: { total: number; met: number; missed: number; noData: number }
  objectiveProgress: { ref: string; title: string; progress: number | null; keyResults: number }[]
}

export function summariseExecution(e: Execution, today: string, taskStatus: Record<string, string> = {}): ExecutionSummary {
  const liveOnes = e.initiatives.filter(live)
  const states = e.measures.map(m => measureState(m, today))
  return {
    objectives: e.objectives.length,
    initiatives: Object.fromEntries(initiativeStatuses.map(s => [s, e.initiatives.filter(i => i.status === s).length])) as Record<InitiativeStatus, number>,
    liveInitiatives: liveOnes.length,
    fundingRequired: liveOnes.reduce((a, i) => a + i.fundingRequired, 0),
    fundingApproved: liveOnes.reduce((a, i) => a + i.fundingApproved, 0),
    fundingUnit: e.fundingUnit,
    benefitsExpected: e.initiatives.filter(i => i.status !== 'Stopped').reduce((a, i) => a + i.benefits.reduce((b, x) => b + x.expected, 0), 0),
    benefitsRealised: e.initiatives.reduce((a, i) => a + i.benefits.reduce((b, x) => b + (x.realised ?? 0), 0), 0),
    milestones: liveOnes.reduce((a, i) => a + i.milestones.length, 0),
    milestonesDone: liveOnes.reduce((a, i) => a + schedule(i, today, taskStatus).done, 0),
    overdueMilestones: liveOnes.reduce((a, i) => a + schedule(i, today, taskStatus).overdue.length, 0),
    reviewsOverdue: liveOnes.filter(i => reviewDue(i, today).overdue).map(i => i.ref),
    triggersFired: firedTriggers(e),
    highDeliveryRisks: liveOnes.reduce((a, i) => a + i.risks.filter(r => r.likelihood * r.impact >= 15).length, 0),
    measures: { total: e.measures.length, met: states.filter(s => s === 'Met').length, missed: states.filter(s => s === 'Missed').length, noData: states.filter(s => s === 'No data').length },
    objectiveProgress: e.objectives.map(o => {
      const krs = e.measures.filter(m => m.objectiveId === o.id)
      const ps = krs.map(progress).filter((p): p is number => p !== null)
      return { ref: o.ref, title: o.title, progress: ps.length ? ps.reduce((a, p) => a + p, 0) / ps.length : null, keyResults: krs.length }
    }),
  }
}
