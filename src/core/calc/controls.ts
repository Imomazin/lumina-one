/**
 * Control assurance register for Lumina R (brief §8.6).
 *
 * Operating effectiveness comes from recorded tests, not from the control
 * record. A control is assured only when design is rated Effective, the latest
 * test concluded Effective within its test cycle, the test had evidence, no
 * remediation is overdue and, where required, an independent review agrees.
 */
import { z } from 'zod'

export const testMethods = ['Inquiry', 'Observation', 'Inspection', 'Re-performance', 'Data analytics'] as const
export const conclusions = ['Effective', 'Partially effective', 'Ineffective'] as const
export const designRatings = ['Not assessed', 'Effective', 'Partially effective', 'Ineffective'] as const
export const cycles = { Monthly: 1, Quarterly: 3, 'Half-yearly': 6, Annual: 12, Biennial: 24 } as const
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')
const optDate = z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/, 'Use YYYY-MM-DD')

export const testSchema = z.object({
  id: z.string().min(1),
  date: isoDate,
  method: z.enum(testMethods),
  population: z.number().int().min(0),
  sample: z.number().int().min(0),
  exceptions: z.number().int().min(0),
  evidence: z.string().max(500),
  tester: z.string().max(120),
  independent: z.boolean(),
  conclusion: z.enum(conclusions),
  rationale: z.string().max(500),
}).superRefine((t, ctx) => {
  if (t.sample > t.population) ctx.addIssue({ code: 'custom', path: ['sample'], message: 'Sample cannot exceed the population' })
  if (t.exceptions > t.sample) ctx.addIssue({ code: 'custom', path: ['exceptions'], message: 'Exceptions cannot exceed the sample' })
  if (t.conclusion === 'Effective' && t.exceptions > 0 && !t.rationale.trim()) ctx.addIssue({ code: 'custom', path: ['rationale'], message: 'Explain why the control is effective despite exceptions' })
})

export const controlSchema = z.object({
  id: z.string().min(1),
  ref: z.string().trim().min(1).max(20),
  name: z.string().trim().min(1, 'Name the control').max(160),
  objective: z.string().trim().min(1, 'State the control objective').max(400),
  owner: z.string().max(120),
  riskIds: z.array(z.string()).max(50),
  design: z.enum(designRatings),
  cycle: z.enum(Object.keys(cycles) as [keyof typeof cycles, ...(keyof typeof cycles)[]]),
  reviewRequired: z.boolean(),
  review: z.object({ by: z.string().max(120), date: optDate, agrees: z.boolean(), note: z.string().max(500) }),
  tests: z.array(testSchema).max(60),
  remediation: z.array(z.object({ id: z.string().min(1), action: z.string().trim().min(1).max(300), owner: z.string().max(120), due: optDate, done: z.boolean(), closedOn: optDate })).max(40),
})
export const controlRegisterSchema = z.object({ controls: z.array(controlSchema).max(300) })
export type ControlTest = z.infer<typeof testSchema>
export type LibraryControl = z.infer<typeof controlSchema>
export type ControlRegister = z.infer<typeof controlRegisterSchema>
export const emptyControls = (): ControlRegister => ({ controls: [] })

export type AssuranceStatus = 'Assured' | 'Design gap' | 'Not tested' | 'Test overdue' | 'Operating gap' | 'Remediation overdue' | 'Review outstanding'
export interface ControlAssurance { status: AssuranceStatus; reasons: string[]; latest: ControlTest | null; nextTestDue: string | null; exceptionRate: number | null; openRemediation: number }

const day = (d: Date) => d.toISOString().slice(0, 10)
function addMonths(iso: string, months: number) { const d = new Date(iso + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + months); return day(d) }

export function assess(c: LibraryControl, today: Date): ControlAssurance {
  const t = day(today), reasons: string[] = []
  const latest = [...c.tests].sort((a, b) => b.date.localeCompare(a.date))[0] ?? null
  const nextTestDue = latest ? addMonths(latest.date, cycles[c.cycle]) : null
  const open = c.remediation.filter(r => !r.done)
  const overdue = open.filter(r => r.due && r.due < t)
  if (c.design !== 'Effective') reasons.push(c.design === 'Not assessed' ? 'Design not assessed' : 'Design ' + c.design.toLowerCase())
  if (!latest) reasons.push('No operating test recorded')
  else {
    if (latest.conclusion !== 'Effective') reasons.push('Latest test ' + latest.conclusion.toLowerCase())
    if (!latest.evidence.trim()) reasons.push('Latest test has no evidence')
    if (nextTestDue! < t) reasons.push('Test due ' + nextTestDue)
  }
  if (overdue.length) reasons.push(`${overdue.length} remediation action${overdue.length > 1 ? 's' : ''} overdue`)
  const reviewed = c.review.date && c.review.by.trim() && c.review.agrees && (!latest || c.review.date >= latest.date)
  if (c.reviewRequired && !reviewed) reasons.push('Independent review outstanding')
  if (!c.owner.trim()) reasons.push('No owner')
  const status: AssuranceStatus = c.design !== 'Effective' ? 'Design gap' : !latest ? 'Not tested' : latest.conclusion !== 'Effective' || !latest.evidence.trim() ? 'Operating gap'
    : overdue.length ? 'Remediation overdue' : nextTestDue! < t ? 'Test overdue' : c.reviewRequired && !reviewed ? 'Review outstanding' : reasons.length ? 'Operating gap' : 'Assured'
  return { status, reasons, latest, nextTestDue, exceptionRate: latest && latest.sample ? latest.exceptions / latest.sample : null, openRemediation: open.length }
}

export interface ControlSummary { total: number; assured: number; byStatus: Record<AssuranceStatus, number>; testsDue30: number; overdueRemediation: number; effectiveWithExceptions: number }
export function summariseControls(reg: ControlRegister, today: Date): ControlSummary {
  const byStatus = { Assured: 0, 'Design gap': 0, 'Not tested': 0, 'Test overdue': 0, 'Operating gap': 0, 'Remediation overdue': 0, 'Review outstanding': 0 } as Record<AssuranceStatus, number>
  const soon = new Date(today); soon.setUTCDate(soon.getUTCDate() + 30)
  let testsDue30 = 0, overdueRemediation = 0, effectiveWithExceptions = 0
  for (const c of reg.controls) {
    const a = assess(c, today); byStatus[a.status]++
    if (a.nextTestDue && a.nextTestDue <= day(soon)) testsDue30++
    overdueRemediation += c.remediation.filter(r => !r.done && r.due && r.due < day(today)).length
    if (a.latest?.conclusion === 'Effective' && a.latest.exceptions > 0) effectiveWithExceptions++
  }
  return { total: reg.controls.length, assured: byStatus.Assured, byStatus, testsDue30, overdueRemediation, effectiveWithExceptions }
}

export function nextControlRef(controls: LibraryControl[]): string {
  const n = Math.max(0, ...controls.map(c => Number(/^C-(\d+)$/.exec(c.ref)?.[1] ?? 0)))
  return 'C-' + String(n + 1).padStart(3, '0')
}
