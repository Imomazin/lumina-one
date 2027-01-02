/**
 * Intervention lifecycle: Identify, Diagnose, Evaluate, Recommend, Approve,
 * Execute, Monitor, Verify, Reassess.
 *
 * The first five stages are completed before anything is saved. Approval
 * writes one corrective action whose case (diagnosis, options, recommendation
 * and approval) is fixed from then on; the database guard rejects any later
 * change to it. Execute, Monitor, Verify and Reassess follow from the
 * measured reviews that are appended afterwards.
 */
import { z } from 'zod'

export const STAGES = ['Identify', 'Diagnose', 'Evaluate', 'Recommend', 'Approve', 'Execute', 'Monitor', 'Verify', 'Reassess'] as const
export type Stage = typeof STAGES[number]

const text = (max: number) => z.string().trim().min(1).max(max)
export const NO_ACTION = 'Take no action and keep monitoring the measure.'

export const optionSchema = z.object({
  action: text(1500),
  /** Expected effect on the measure, in the person's own words. Not a forecast from the model. */
  effect: text(600),
  effort: z.enum(['Low', 'Medium', 'High']),
  risk: text(600),
})
export type Option = z.infer<typeof optionSchema>

export const caseSchema = z.object({
  finding: text(300),
  diagnosis: z.object({ cause: text(1500), evidence: text(1000) }),
  options: z.array(optionSchema).min(2).max(5),
  chosen: z.number().int().min(0),
  rationale: text(1500),
  approval: z.object({
    by: text(100),
    role: text(100),
    at: text(40),
    affected: z.array(text(300)).min(1).max(10),
    implications: text(1500),
    confirmed: z.literal(true),
  }),
}).refine(c => c.chosen < c.options.length, { message: 'Choose one of the options' })
export type Case = z.infer<typeof caseSchema>

/** Draft of the pre-approval stages, held in the browser only. */
export interface Draft {
  finding: string
  cause: string
  evidence: string
  options: Option[]
  chosen: number | null
  rationale: string
}

/** The furthest pre-approval stage the draft has completed. Approval is the next step after Recommend. */
export function draftStage(d: Draft): Stage {
  if (!d.finding.trim()) return 'Identify'
  if (!d.cause.trim() || !d.evidence.trim()) return 'Diagnose'
  if (d.options.length < 2 || d.options.some(o => !optionSchema.safeParse(o).success)) return 'Evaluate'
  if (d.chosen === null || d.chosen >= d.options.length || !d.rationale.trim()) return 'Recommend'
  return 'Approve'
}

export interface Tracked {
  status: string
  reviewState?: 'Pending' | 'Verified' | 'Returned' | null
  reviews: { actual: number }[]
  met: (value: number) => boolean
}

/** Stage of a saved action, and whether the lifecycle has ended. */
export function recordStage(t: Tracked): { stage: Stage; done: boolean; note: string } {
  const last = t.reviews[t.reviews.length - 1]
  if (t.reviewState === 'Pending') return { stage: 'Verify', done: false, note: 'Target reported met. A different editor must check the evidence.' }
  if (t.reviewState === 'Returned') return { stage: 'Reassess', done: false, note: 'Returned by the verifier for a retest.' }
  if (!last) return { stage: 'Execute', done: false, note: 'Approved and assigned. No measured result yet.' }
  if (!t.met(last.actual)) return { stage: 'Reassess', done: false, note: 'Target missed. A revised intervention is in place until the next review.' }
  if (t.status === 'Closed') return { stage: 'Verify', done: true, note: t.reviewState === 'Verified' ? 'Verified by a second editor and closed.' : 'Target reported met and closed.' }
  return { stage: 'Monitor', done: false, note: 'Measured results are being recorded.' }
}

export function emptyDraft(finding = '', action = ''): Draft {
  return {
    finding, cause: '', evidence: '',
    options: [
      { action, effect: '', effort: 'Medium', risk: '' },
      { action: NO_ACTION, effect: 'The measure stays where it is unless conditions change.', effort: 'Low', risk: '' },
    ],
    chosen: null, rationale: '',
  }
}
