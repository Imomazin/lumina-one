/**
 * Bowtie analysis for Lumina R (IEC 31010 bow-tie technique).
 *
 * A bowtie shows threats that can lead to a central event, the preventive
 * controls on each threat path, the consequences that can follow and the
 * mitigating controls on each consequence path. Escalation factors are
 * conditions that can defeat a control, with their own safeguards.
 *
 * A control record says nothing about effectiveness. A control counts as
 * verified only when the user records a verification result of Effective with
 * a date inside the verification window and evidence.
 */
import { z } from 'zod'

export const verification = ['Not verified', 'Effective', 'Partially effective', 'Failed'] as const
export type Verification = typeof verification[number]
const id = z.string().min(1)
const text = (max: number) => z.string().max(max)
const label = (max = 200) => z.string().trim().min(1, 'Describe it').max(max)
const isoDate = z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/, 'Use YYYY-MM-DD')

export const escalationSchema = z.object({ id, factor: label(), safeguard: text(200) })
export const barrierSchema = z.object({
  id,
  /** Threat id for a preventive control, consequence id for a mitigating control. */
  pathId: id,
  side: z.enum(['Preventive', 'Mitigating']),
  name: label(),
  owner: text(120),
  result: z.enum(verification),
  verified: isoDate,
  evidence: text(500),
  dependsOn: z.array(id).max(10),
  escalation: z.array(escalationSchema).max(6),
})
export const bowtieSchema = z.object({
  id,
  riskId: z.string().nullable(),
  hazard: text(200),
  event: label(),
  threats: z.array(z.object({ id, name: label() })).max(12),
  consequences: z.array(z.object({ id, name: label() })).max(12),
  barriers: z.array(barrierSchema).max(80),
}).superRefine((b, ctx) => {
  const threats = new Set(b.threats.map(t => t.id)), cons = new Set(b.consequences.map(c => c.id)), bars = new Set(b.barriers.map(x => x.id))
  b.barriers.forEach((x, i) => {
    if (!(x.side === 'Preventive' ? threats : cons).has(x.pathId)) ctx.addIssue({ code: 'custom', path: ['barriers', i, 'pathId'], message: 'Control on a path that does not exist' })
    if (x.dependsOn.some(d => d === x.id || !bars.has(d))) ctx.addIssue({ code: 'custom', path: ['barriers', i, 'dependsOn'], message: 'Dependency on a control that does not exist' })
  })
})
export const bowtiesSchema = z.object({ windowMonths: z.number().int().min(1).max(60), items: z.array(bowtieSchema).max(20) })
export type Barrier = z.infer<typeof barrierSchema>
export type Bowtie = z.infer<typeof bowtieSchema>
export type Bowties = z.infer<typeof bowtiesSchema>
export const emptyBowties = (): Bowties => ({ windowMonths: 12, items: [] })

export type BarrierState = 'Verified' | 'Not verified' | 'Out of date' | 'Partially effective' | 'Failed'
export function barrierState(x: Barrier, today: Date, windowMonths: number): BarrierState {
  if (x.result === 'Failed') return 'Failed'
  if (x.result === 'Not verified' || !x.verified) return 'Not verified'
  const limit = new Date(today); limit.setMonth(limit.getMonth() - windowMonths)
  if (new Date(x.verified + 'T00:00:00Z') < limit) return 'Out of date'
  if (x.result === 'Partially effective') return 'Partially effective'
  return x.evidence.trim() ? 'Verified' : 'Not verified'
}

/** Follows dependencies; a control that relies on a failed control is reported. */
function failedDependencies(b: Bowtie, x: Barrier, today: Date, w: number, seen = new Set<string>()): string[] {
  const out: string[] = []
  for (const d of x.dependsOn) {
    if (seen.has(d)) continue
    seen.add(d)
    const dep = b.barriers.find(y => y.id === d)
    if (!dep) continue
    if (barrierState(dep, today, w) === 'Failed') out.push(dep.name)
    out.push(...failedDependencies(b, dep, today, w, seen))
  }
  return out
}

export interface PathSummary { id: string; name: string; side: 'Threat' | 'Consequence'; controls: number; verified: number }
export interface BowtieSummary {
  event: string
  threats: number
  consequences: number
  controls: number
  verified: number
  failed: number
  paths: PathSummary[]
  findings: string[]
}

export function summariseBowtie(b: Bowtie, today: Date, windowMonths: number): BowtieSummary {
  const st = (x: Barrier) => barrierState(x, today, windowMonths)
  const paths: PathSummary[] = [
    ...b.threats.map(t => ({ id: t.id, name: t.name, side: 'Threat' as const })),
    ...b.consequences.map(c => ({ id: c.id, name: c.name, side: 'Consequence' as const })),
  ].map(p => { const xs = b.barriers.filter(x => x.pathId === p.id); return { ...p, controls: xs.length, verified: xs.filter(x => st(x) === 'Verified').length } })
  const findings: string[] = []
  for (const p of paths) {
    if (!p.controls) findings.push(`${p.side} “${p.name}” has no ${p.side === 'Threat' ? 'preventive' : 'mitigating'} control.`)
    else if (!p.verified) findings.push(`${p.side} “${p.name}” has ${p.controls} control${p.controls > 1 ? 's' : ''} but none verified as effective.`)
    else if (p.verified === 1 && p.controls === 1) findings.push(`${p.side} “${p.name}” relies on a single control.`)
  }
  for (const x of b.barriers) {
    const s = st(x)
    if (s === 'Failed') findings.push(`“${x.name}” is recorded as failed.`)
    if (s === 'Out of date') findings.push(`“${x.name}” was last verified ${x.verified}, outside the ${windowMonths}-month window.`)
    if (x.result === 'Effective' && x.verified && !x.evidence.trim()) findings.push(`“${x.name}” is marked effective without evidence, so it is not counted as verified.`)
    if (!x.owner.trim()) findings.push(`“${x.name}” has no owner.`)
    for (const e of x.escalation) if (!e.safeguard.trim()) findings.push(`Escalation factor “${e.factor}” on “${x.name}” has no safeguard.`)
    const fd = failedDependencies(b, x, today, windowMonths)
    if (fd.length) findings.push(`“${x.name}” depends on a failed control: ${[...new Set(fd)].join(', ')}.`)
  }
  return {
    event: b.event, threats: b.threats.length, consequences: b.consequences.length, controls: b.barriers.length,
    verified: b.barriers.filter(x => st(x) === 'Verified').length, failed: b.barriers.filter(x => st(x) === 'Failed').length, paths, findings,
  }
}
