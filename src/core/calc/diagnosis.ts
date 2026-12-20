/**
 * Strategic diagnosis for Lumina S: an organisation profile and a set of
 * established diagnostic frameworks whose findings feed a TOWS matrix and,
 * from there, the strategic options portfolio.
 *
 * Every rating here is the assessor's judgement on a stated ordinal scale.
 * None is a validated measurement instrument, and no composite score is
 * formed across frameworks. Derived results are limited to rules published
 * with each framework:
 * - VRIO implications follow Barney and Hesterly's table (valuable, rare,
 *   costly to imitate, organised to exploit).
 * - Stakeholder priorities follow Mendelow's power and interest grid.
 * - Capability gaps are required level less current level.
 * - Ambidexterity is reported as the share of options and approved funding
 *   by horizon; no target balance is assumed.
 * - Execution readiness is reported as counts of register items that have
 *   what delivery needs (owner, funding, dates, mitigation, baseline).
 */
import { z } from 'zod'
import { live, type Execution } from './execution'
import { horizons, type Portfolio, type Horizon } from './options'

const id = z.string().min(1)
const text = (max: number) => z.string().max(max)
const label = (what: string, max = 200) => z.string().trim().min(1, 'Describe the ' + what).max(max)
const rating = z.number().int().min(1).max(5)

// ---------------------------------------------------------------- profile

export const profileFields = [
  ['units', 'Organisation and business units'], ['products', 'Products and services'], ['markets', 'Markets and geographies'],
  ['customers', 'Customers'], ['competitors', 'Competitors'], ['valueChain', 'Value chain'], ['revenueModel', 'Revenue model'],
  ['assets', 'Strategic assets'], ['workforce', 'Workforce capabilities'], ['partnerships', 'Partnerships'],
  ['constraints', 'Strategic constraints'], ['performance', 'Historical performance'],
] as const
export type ProfileKey = typeof profileFields[number][0]

const list = z.array(z.string().trim().min(1).max(200)).max(40)
export const profileSchema = z.object({
  name: z.string().max(120),
  sector: z.string().max(120),
  summary: text(1000),
  ...Object.fromEntries(profileFields.map(([k]) => [k, list])) as Record<ProfileKey, typeof list>,
})

// ---------------------------------------------------------------- frameworks

export const pestle = ['Political', 'Economic', 'Social', 'Technological', 'Legal', 'Environmental'] as const
export const levels = ['Low', 'Medium', 'High'] as const
export const timings = ['Now', 'Within 3 years', 'Beyond 3 years'] as const
export const forces = ['Rivalry among existing competitors', 'Threat of new entrants', 'Bargaining power of suppliers', 'Bargaining power of buyers', 'Threat of substitutes'] as const
export const capabilityAreas = ['Operations', 'Commercial', 'Innovation', 'Digital', 'People and leadership', 'Finance and governance', 'Other'] as const
export const stakeholderGroups = ['Customer', 'Investor', 'Employee', 'Regulator', 'Supplier', 'Partner', 'Community', 'Other'] as const
export const stances = ['Supportive', 'Neutral', 'Opposed'] as const
export const canvasBlocks = [
  ['segments', 'Customer segments'], ['value', 'Value propositions'], ['channels', 'Channels'], ['relationships', 'Customer relationships'],
  ['revenue', 'Revenue streams'], ['resources', 'Key resources'], ['activities', 'Key activities'], ['partners', 'Key partnerships'], ['costs', 'Cost structure'],
] as const
export type CanvasKey = typeof canvasBlocks[number][0]
export const quadrants = ['SO', 'ST', 'WO', 'WT'] as const
export type Quadrant = typeof quadrants[number]

export const factorSchema = z.object({
  id, category: z.enum(pestle), description: label('factor', 300), effect: z.enum(['Opportunity', 'Threat']),
  impact: z.enum(levels), timing: z.enum(timings), evidence: text(500),
})
export const forceSchema = z.object({ level: z.enum(levels).nullable(), drivers: text(600), evidence: text(500) })
export const canvasSchema = z.object({
  factors: z.array(z.object({ id, name: label('factor', 60) })).max(12),
  players: z.array(z.object({ id, name: label('player', 60), own: z.boolean() })).max(6),
  levels: z.record(z.string(), z.record(z.string(), rating)),
})
export const resourceSchema = z.object({
  id, name: label('resource', 120), kind: z.enum(['Tangible', 'Intangible', 'Capability']),
  valuable: z.boolean(), rare: z.boolean(), inimitable: z.boolean(), organised: z.boolean(), evidence: text(500),
})
export const capabilitySchema = z.object({
  id, name: label('capability', 120), area: z.enum(capabilityAreas), current: rating, required: rating,
  criticality: z.enum(levels), evidence: text(500),
})
export const stakeholderSchema = z.object({
  id, name: label('stakeholder', 120), group: z.enum(stakeholderGroups), power: z.enum(['Low', 'High']), interest: z.enum(['Low', 'High']),
  stance: z.enum(stances), needs: text(500),
})
export const manualFindingSchema = z.object({ id, kind: z.enum(['Strength', 'Weakness', 'Opportunity', 'Threat']), text: label('finding', 300), source: text(200) })
export const towsSchema = z.object({ id, quadrant: z.enum(quadrants), text: label('strategy', 400), findingIds: z.array(z.string()).max(12), optionId: z.string().nullable() })

export const diagnosisSchema = z.object({
  profile: profileSchema,
  factors: z.array(factorSchema).max(40),
  forces: z.object(Object.fromEntries(forces.map(f => [f, forceSchema])) as Record<typeof forces[number], typeof forceSchema>),
  canvas: canvasSchema,
  resources: z.array(resourceSchema).max(30),
  capabilities: z.array(capabilitySchema).max(30),
  businessModel: z.object(Object.fromEntries(canvasBlocks.map(([k]) => [k, text(800)])) as Record<CanvasKey, ReturnType<typeof text>>),
  stakeholders: z.array(stakeholderSchema).max(30),
  choices: z.object({ aspiration: text(600), whereToPlay: text(800), howToWin: text(800), capabilityIds: z.array(z.string()).max(30), systems: text(600) }),
  ambidexterity: text(800),
  findings: z.array(manualFindingSchema).max(30),
  key: z.array(z.string()).max(60),
  tows: z.array(towsSchema).max(30),
}).superRefine((d, ctx) => {
  const caps = new Set(d.capabilities.map(c => c.id))
  d.choices.capabilityIds.forEach((c, i) => { if (!caps.has(c)) ctx.addIssue({ code: 'custom', path: ['choices', 'capabilityIds', i], message: 'Capability not found' }) })
  const players = new Set(d.canvas.players.map(p => p.id)), factors = new Set(d.canvas.factors.map(f => f.id))
  for (const [p, row] of Object.entries(d.canvas.levels)) {
    if (!players.has(p)) ctx.addIssue({ code: 'custom', path: ['canvas', 'levels', p], message: 'Player not found' })
    for (const f of Object.keys(row)) if (!factors.has(f)) ctx.addIssue({ code: 'custom', path: ['canvas', 'levels', p, f], message: 'Factor not found' })
  }
})

export type Profile = z.infer<typeof profileSchema>
export type Factor = z.infer<typeof factorSchema>
export type Resource = z.infer<typeof resourceSchema>
export type Capability = z.infer<typeof capabilitySchema>
export type Stakeholder = z.infer<typeof stakeholderSchema>
export type Tows = z.infer<typeof towsSchema>
export type Diagnosis = z.infer<typeof diagnosisSchema>

export function emptyDiagnosis(): Diagnosis {
  return {
    profile: { name: '', sector: '', summary: '', ...Object.fromEntries(profileFields.map(([k]) => [k, []])) as unknown as Record<ProfileKey, string[]> },
    factors: [],
    forces: Object.fromEntries(forces.map(f => [f, { level: null, drivers: '', evidence: '' }])) as Diagnosis['forces'],
    canvas: { factors: [], players: [], levels: {} },
    resources: [], capabilities: [],
    businessModel: Object.fromEntries(canvasBlocks.map(([k]) => [k, ''])) as Diagnosis['businessModel'],
    stakeholders: [],
    choices: { aspiration: '', whereToPlay: '', howToWin: '', capabilityIds: [], systems: '' },
    ambidexterity: '', findings: [], key: [], tows: [],
  }
}

// ---------------------------------------------------------------- rules

export type VrioResult = 'Competitive disadvantage' | 'Competitive parity' | 'Temporary competitive advantage' | 'Unused competitive advantage' | 'Sustained competitive advantage'
/** Barney and Hesterly's VRIO table. */
export function vrio(r: Pick<Resource, 'valuable' | 'rare' | 'inimitable' | 'organised'>): VrioResult {
  if (!r.valuable) return 'Competitive disadvantage'
  if (!r.rare) return 'Competitive parity'
  if (!r.inimitable) return 'Temporary competitive advantage'
  if (!r.organised) return 'Unused competitive advantage'
  return 'Sustained competitive advantage'
}

export type Priority = 'Manage closely' | 'Keep satisfied' | 'Keep informed' | 'Monitor'
/** Mendelow's power and interest grid. */
export function priority(s: Pick<Stakeholder, 'power' | 'interest'>): Priority {
  return s.power === 'High' ? (s.interest === 'High' ? 'Manage closely' : 'Keep satisfied') : (s.interest === 'High' ? 'Keep informed' : 'Monitor')
}

export const gap = (c: Pick<Capability, 'current' | 'required'>) => c.required - c.current

// ---------------------------------------------------------------- findings

export type FindingKind = 'Strength' | 'Weakness' | 'Opportunity' | 'Threat'
export interface Finding { id: string; kind: FindingKind; text: string; source: string }

/**
 * Findings derived from each framework by stated rules, plus findings entered
 * directly. Rules: PESTLE factors by their stated effect; forces rated High as
 * threats and Low as opportunities; VRIO advantages as strengths and
 * disadvantages as weaknesses; capability gaps of two or more on a capability
 * of high criticality as weaknesses, and capabilities at or above the
 * required level with high criticality as strengths; opposed stakeholders
 * with high power as threats.
 */
export function findings(d: Diagnosis): Finding[] {
  const out: Finding[] = []
  for (const f of d.factors) out.push({ id: 'env:' + f.id, kind: f.effect, text: f.description, source: `PESTLE · ${f.category} · ${f.impact} impact · ${f.timing.toLowerCase()}` })
  for (const name of forces) {
    const f = d.forces[name]
    if (f.level === 'High') out.push({ id: 'force:' + name, kind: 'Threat', text: `${name} is high${f.drivers ? ': ' + f.drivers : ''}`, source: 'Five Forces' })
    if (f.level === 'Low') out.push({ id: 'force:' + name, kind: 'Opportunity', text: `${name} is low${f.drivers ? ': ' + f.drivers : ''}`, source: 'Five Forces' })
  }
  for (const r of d.resources) {
    const v = vrio(r)
    if (v === 'Sustained competitive advantage' || v === 'Temporary competitive advantage' || v === 'Unused competitive advantage') out.push({ id: 'res:' + r.id, kind: 'Strength', text: `${r.name}: ${v.toLowerCase()}`, source: 'VRIO' })
    if (v === 'Competitive disadvantage') out.push({ id: 'res:' + r.id, kind: 'Weakness', text: `${r.name}: competitive disadvantage`, source: 'VRIO' })
  }
  for (const c of d.capabilities) {
    if (c.criticality === 'High' && gap(c) >= 2) out.push({ id: 'cap:' + c.id, kind: 'Weakness', text: `${c.name} is ${gap(c)} levels below what the strategy requires`, source: 'Capability assessment · ' + c.area })
    else if (c.criticality === 'High' && gap(c) <= 0) out.push({ id: 'cap:' + c.id, kind: 'Strength', text: `${c.name} meets what the strategy requires`, source: 'Capability assessment · ' + c.area })
  }
  for (const s of d.stakeholders) if (s.power === 'High' && s.stance === 'Opposed') out.push({ id: 'stk:' + s.id, kind: 'Threat', text: `${s.name} (${s.group.toLowerCase()}) has high power and opposes`, source: 'Stakeholder map' })
  for (const f of d.findings) out.push({ id: 'man:' + f.id, kind: f.kind, text: f.text, source: f.source || 'Entered directly' })
  return out
}

/** The two finding kinds each TOWS quadrant pairs. */
export const pairs: Record<Quadrant, [FindingKind, FindingKind]> = { SO: ['Strength', 'Opportunity'], ST: ['Strength', 'Threat'], WO: ['Weakness', 'Opportunity'], WT: ['Weakness', 'Threat'] }

// ---------------------------------------------------------------- coherence

export interface Coherence { missing: string[]; weakCapabilities: string[]; unaddressed: Finding[]; staleLinks: number; unrelated: string[] }

/**
 * Mechanical coherence checks (choice cascade after Lafley and Martin):
 * unanswered choices, capabilities the strategy relies on that are assessed
 * two or more levels short, key findings no TOWS strategy addresses, TOWS
 * strategies citing findings that no longer exist, and TOWS strategies whose
 * findings do not match their quadrant.
 */
export function coherence(d: Diagnosis): Coherence {
  const missing: string[] = ([['aspiration', 'Winning aspiration'], ['whereToPlay', 'Where to play'], ['howToWin', 'How to win'], ['systems', 'Management systems']] as const)
    .filter(([k]) => !d.choices[k].trim()).map(([, n]) => n)
  if (!d.choices.capabilityIds.length) missing.push('Capabilities the strategy relies on')
  const weakCapabilities = d.capabilities.filter(c => d.choices.capabilityIds.includes(c.id) && gap(c) >= 2).map(c => `${c.name} (${c.current} of ${c.required} required)`)
  const all = findings(d)
  const byId = new Map(all.map(f => [f.id, f]))
  const cited = new Set(d.tows.flatMap(t => t.findingIds))
  const unaddressed = all.filter(f => d.key.includes(f.id) && !cited.has(f.id))
  const staleLinks = d.tows.reduce((n, t) => n + t.findingIds.filter(x => !byId.has(x)).length, 0)
  const unrelated = d.tows.filter(t => t.findingIds.some(x => { const f = byId.get(x); return f && !pairs[t.quadrant].includes(f.kind) })).map(t => t.text)
  return { missing, weakCapabilities, unaddressed, staleLinks, unrelated }
}

// ---------------------------------------------------------------- ambidexterity and readiness

export interface Balance { horizon: Horizon; options: number; funding: number }

/** Options and approved funding of live initiatives by the horizon of their linked option. Unlinked funding is reported separately. */
export function balance(p: Portfolio | null, e: Execution | null): { rows: Balance[]; unlinkedFunding: number; totalFunding: number } {
  const horizonOf = new Map((p?.options ?? []).map(o => [o.id, o.horizon]))
  const rows = horizons.map(h => ({ horizon: h, options: (p?.options ?? []).filter(o => o.horizon === h).length, funding: 0 }))
  let unlinked = 0, total = 0
  for (const i of (e?.initiatives ?? []).filter(live)) {
    total += i.fundingApproved
    const h = i.optionId ? horizonOf.get(i.optionId) : undefined
    if (h) rows.find(r => r.horizon === h)!.funding += i.fundingApproved
    else unlinked += i.fundingApproved
  }
  return { rows, unlinkedFunding: unlinked, totalFunding: total }
}

export interface ReadinessItem { item: string; met: number; of: number }

/** Counts of execution register items that have what delivery needs. */
export function readiness(e: Execution | null): ReadinessItem[] {
  if (!e) return []
  const ins = e.initiatives.filter(i => i.status !== 'Stopped' && i.status !== 'Complete')
  const ms = ins.flatMap(i => i.milestones)
  const risks = ins.flatMap(i => i.risks)
  return [
    { item: 'Open initiatives with an owner', met: ins.filter(i => i.owner.trim()).length, of: ins.length },
    { item: 'Open initiatives funded in full', met: ins.filter(i => i.fundingApproved >= i.fundingRequired && i.fundingRequired > 0).length, of: ins.length },
    { item: 'Open initiatives with milestones', met: ins.filter(i => i.milestones.length > 0).length, of: ins.length },
    { item: 'Open initiatives linked to an objective', met: ins.filter(i => i.objectiveIds.length > 0).length, of: ins.length },
    { item: 'Milestones with an owner and due date', met: ms.filter(m => m.owner.trim() && m.due).length, of: ms.length },
    { item: 'Delivery risks with a mitigation', met: risks.filter(r => r.mitigation.trim()).length, of: risks.length },
    { item: 'Objectives with at least one measure', met: e.objectives.filter(o => e.measures.some(m => m.objectiveId === o.id)).length, of: e.objectives.length },
    { item: 'Measures with a current value', met: e.measures.filter(m => m.current !== null).length, of: e.measures.length },
  ]
}

// ---------------------------------------------------------------- options

/** A new option record for the portfolio built from a TOWS strategy. Ratings are left at the neutral 3 for the user to assess. */
export function optionFromTows(t: Tows, d: Diagnosis, newId: string, criteria: { id: string }[]) {
  const byId = new Map(findings(d).map(f => [f.id, f]))
  const cited = t.findingIds.map(x => byId.get(x)).filter((f): f is Finding => !!f)
  return {
    id: newId, name: t.text.slice(0, 120), horizon: 'Core' as Horizon,
    rationale: `${t.quadrant} strategy from the diagnosis: ${t.text}`.slice(0, 2000),
    evidence: cited.map(f => `${f.kind}: ${f.text} (${f.source})`).join('\n').slice(0, 2000),
    resources: 0, financial: '', timing: '', dependencies: '', opportunityCost: '', competitiveResponse: '', riskAssumptions: '', implementation: '',
    scores: Object.fromEntries(criteria.map(c => [c.id, { value: 3, low: 3, high: 3 }])),
  }
}

// ---------------------------------------------------------------- summary for ONE

export interface DiagnosisSummary {
  organisation: string
  sector: string
  counts: Record<FindingKind, number>
  keyFindings: Finding[]
  forces: { force: string; level: string }[]
  advantages: { name: string; result: VrioResult }[]
  capabilityGaps: { name: string; area: string; gap: number }[]
  tows: { quadrant: Quadrant; text: string; option: string | null }[]
  coherenceIssues: number
}

export function summariseDiagnosis(d: Diagnosis, p: Portfolio | null): DiagnosisSummary {
  const all = findings(d)
  const c = coherence(d)
  const optionName = new Map((p?.options ?? []).map(o => [o.id, o.name]))
  return {
    organisation: d.profile.name, sector: d.profile.sector,
    counts: { Strength: 0, Weakness: 0, Opportunity: 0, Threat: 0, ...Object.fromEntries((['Strength', 'Weakness', 'Opportunity', 'Threat'] as const).map(k => [k, all.filter(f => f.kind === k).length])) },
    keyFindings: all.filter(f => d.key.includes(f.id)),
    forces: forces.filter(f => d.forces[f].level).map(f => ({ force: f, level: d.forces[f].level as string })),
    advantages: d.resources.map(r => ({ name: r.name, result: vrio(r) })).filter(r => r.result !== 'Competitive parity'),
    capabilityGaps: d.capabilities.filter(x => gap(x) > 0).sort((a, b) => gap(b) - gap(a)).map(x => ({ name: x.name, area: x.area, gap: gap(x) })),
    tows: d.tows.map(t => ({ quadrant: t.quadrant, text: t.text, option: t.optionId ? optionName.get(t.optionId) ?? null : null })),
    coherenceIssues: c.missing.length + c.weakCapabilities.length + c.unaddressed.length + c.staleLinks + c.unrelated.length,
  }
}

export function diagnosisUsed(d: Diagnosis): boolean {
  return !!(d.profile.name || d.factors.length || forces.some(f => d.forces[f].level) || d.resources.length || d.capabilities.length || d.stakeholders.length || d.findings.length || d.tows.length || d.canvas.factors.length)
}

/** "1 strength", "2 opportunities". */
export function countLabel(n: number, kind: FindingKind): string {
  return n + ' ' + (n === 1 ? kind.toLowerCase() : pluralOf(kind))
}
export const pluralOf = (kind: FindingKind) => ({ Strength: 'strengths', Weakness: 'weaknesses', Opportunity: 'opportunities', Threat: 'threats' })[kind]
