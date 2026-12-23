/**
 * Enterprise risk register logic for Lumina R.
 *
 * Likelihood and impact are user-assessed ordinal ratings from 1 to 5. Their
 * product (1 to 25) ranks exposure; it is not a probability or a loss amount.
 * Control assurance is never inferred from a control's existence: it needs both
 * design and operating effectiveness rated Effective and a test within the
 * assurance window.
 */
import { z } from 'zod'

export const categories = ['Strategic', 'Operational', 'Financial', 'Compliance', 'Technology', 'Supply chain', 'People', 'Reputational', 'Environmental'] as const
export const velocities = ['Slow', 'Moderate', 'Fast', 'Immediate'] as const
export const proximities = ['Within 3 months', '3 to 12 months', 'Beyond 12 months'] as const
export const treatments = ['Reduce', 'Transfer', 'Avoid', 'Accept'] as const
export const statuses = ['Open', 'Monitoring', 'Closed'] as const
export const controlTypes = ['Preventive', 'Detective', 'Corrective'] as const
export const effectiveness = ['Not assessed', 'Effective', 'Partially effective', 'Ineffective'] as const

const rating = z.number().int().min(1).max(5)
const position = z.object({ l: rating, i: rating })
const isoDate = z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/, 'Use YYYY-MM-DD')

export const controlSchema = z.object({
  id: z.string(),
  description: z.string().min(1),
  type: z.enum(controlTypes),
  owner: z.string(),
  design: z.enum(effectiveness),
  operating: z.enum(effectiveness),
  lastTested: isoDate,
})

export const riskSchema = z.object({
  id: z.string(),
  ref: z.string().min(1),
  title: z.string().min(1).max(160),
  category: z.enum(categories),
  businessUnit: z.string().max(120),
  objective: z.string().max(240),
  cause: z.string().max(600),
  event: z.string().max(600),
  consequence: z.string().max(600),
  owner: z.string().max(120),
  inherent: position,
  residual: position,
  target: position,
  velocity: z.enum(velocities),
  proximity: z.enum(proximities),
  treatment: z.enum(treatments),
  status: z.enum(statuses),
  reviewDate: isoDate,
  controls: z.array(controlSchema),
  /** `at` records the three positions when the entry was written, for movement and time comparison. Older entries have none. */
  history: z.array(z.object({ date: z.string(), event: z.string(), at: z.object({ inherent: position, residual: position, target: position }).optional() })),
})

export const registerSchema = z.object({
  defaultLimit: z.number().int().min(1).max(25),
  limits: z.record(z.string(), z.number().int().min(1).max(25)),
  risks: z.array(riskSchema),
})

export type Control = z.infer<typeof controlSchema>
export type Risk = z.infer<typeof riskSchema>
export type Register = z.infer<typeof registerSchema>
export type Position = Risk['inherent']

export const emptyRegister = (defaultLimit = 9): Register => ({ defaultLimit, limits: {}, risks: [] })

export const score = (p: Position) => p.l * p.i
export function band(s: number): 'Low' | 'Moderate' | 'High' | 'Severe' {
  return s >= 15 ? 'Severe' : s >= 10 ? 'High' : s >= 5 ? 'Moderate' : 'Low'
}

export const limitFor = (register: Register, category: string) => register.limits[category] ?? register.defaultLimit
export const aboveAppetite = (register: Register, risk: Risk) => risk.status !== 'Closed' && score(risk.residual) > limitFor(register, risk.category)

/** Residual is assessed by the user. These checks flag assessments that need a second look; they do not change the scores. */
export function assessmentWarnings(risk: Risk): string[] {
  const w: string[] = []
  if (score(risk.residual) > score(risk.inherent)) w.push('Residual exposure is above inherent exposure.')
  if (score(risk.target) > score(risk.residual)) w.push('Target exposure is above residual exposure.')
  if (score(risk.residual) < score(risk.inherent) && !risk.controls.some(c => assurance(c, new Date()).state === 'Assured'))
    w.push('Residual exposure is reduced but no control is assured.')
  if (!risk.owner.trim()) w.push('No risk owner.')
  return w
}

export const ASSURANCE_WINDOW_DAYS = 365

export function assurance(control: Control, today: Date): { state: 'Assured' | 'Gap' | 'Not assessed'; reasons: string[] } {
  if (control.design === 'Not assessed' && control.operating === 'Not assessed') return { state: 'Not assessed', reasons: ['Design and operation not assessed'] }
  const reasons: string[] = []
  if (control.design !== 'Effective') reasons.push('Design ' + control.design.toLowerCase())
  if (control.operating !== 'Effective') reasons.push('Operation ' + control.operating.toLowerCase())
  if (!control.lastTested) reasons.push('Never tested')
  else if ((today.getTime() - Date.parse(control.lastTested)) / 86400000 > ASSURANCE_WINDOW_DAYS) reasons.push('Last test older than 12 months')
  if (!control.owner.trim()) reasons.push('No owner')
  return { state: reasons.length ? 'Gap' : 'Assured', reasons }
}

export const reviewOverdue = (risk: Risk, today: Date) =>
  risk.status !== 'Closed' && !!risk.reviewDate && Date.parse(risk.reviewDate) < Date.parse(today.toISOString().slice(0, 10))

export interface RegisterSummary {
  total: number
  open: number
  aboveAppetite: number
  overdueReviews: number
  controls: number
  assuredControls: number
  highestResidual: { ref: string; title: string; score: number } | null
}

export function summarise(register: Register, today: Date): RegisterSummary {
  const live = register.risks.filter(r => r.status !== 'Closed')
  const controls = live.flatMap(r => r.controls)
  const top = [...live].sort((a, b) => score(b.residual) - score(a.residual) || a.ref.localeCompare(b.ref))[0]
  return {
    total: register.risks.length,
    open: live.length,
    aboveAppetite: live.filter(r => aboveAppetite(register, r)).length,
    overdueReviews: live.filter(r => reviewOverdue(r, today)).length,
    controls: controls.length,
    assuredControls: controls.filter(c => assurance(c, today).state === 'Assured').length,
    highestResidual: top ? { ref: top.ref, title: top.title, score: score(top.residual) } : null,
  }
}

export function nextRef(risks: Risk[]): string {
  const n = Math.max(0, ...risks.map(r => Number(/^R-(\d+)$/.exec(r.ref)?.[1] ?? 0)))
  return 'R-' + String(n + 1).padStart(3, '0')
}

/** Counts of live risks in each likelihood × impact cell for the chosen position. */
export function heat(risks: Risk[], which: 'inherent' | 'residual' | 'target'): number[][] {
  const grid = Array.from({ length: 5 }, () => Array<number>(5).fill(0))
  for (const r of risks) if (r.status !== 'Closed') grid[r[which].l - 1][r[which].i - 1]++
  return grid
}

// ---------------------------------------------------------------- CSV

export const csvColumns = ['ref', 'title', 'category', 'businessUnit', 'objective', 'cause', 'event', 'consequence', 'owner',
  'inherentLikelihood', 'inherentImpact', 'residualLikelihood', 'residualImpact', 'targetLikelihood', 'targetImpact',
  'velocity', 'proximity', 'treatment', 'status', 'reviewDate'] as const

function cell(v: string | number) {
  let s = String(v)
  if (/^[\s]*[=+@-]/.test(s) && typeof v !== 'number') s = "'" + s
  return '"' + s.replace(/"/g, '""') + '"'
}

export function toCsv(risks: Risk[]): string {
  const rows = risks.map(r => [r.ref, r.title, r.category, r.businessUnit, r.objective, r.cause, r.event, r.consequence, r.owner,
    r.inherent.l, r.inherent.i, r.residual.l, r.residual.i, r.target.l, r.target.i, r.velocity, r.proximity, r.treatment, r.status, r.reviewDate])
  return '\uFEFF' + [csvColumns as readonly string[], ...rows].map(row => row.map(cell).join(',')).join('\r\n')
}

/** RFC 4180 parser: quoted fields, doubled quotes, CRLF or LF line ends. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = [], field = '', quoted = false
  const src = text.replace(/^\uFEFF/, '')
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') { field += '"'; i++ }
      else if (ch === '"') quoted = false
      else field += ch
    } else if (ch === '"' && field === '') quoted = true
    else if (ch === ',') { row.push(field); field = '' }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++
      row.push(field); rows.push(row); row = []; field = ''
    } else field += ch
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row) }
  return rows.filter(r => r.some(c => c.trim() !== ''))
}

export interface ImportResult { risks: Risk[]; errors: string[] }

/**
 * Validates every row before anything is imported. Unknown columns, missing
 * columns, invalid ratings and duplicate references are reported by row; a
 * file with any error imports nothing.
 */
export function importCsv(text: string, existing: Risk[], now: string, id: () => string): ImportResult {
  const rows = parseCsv(text)
  if (!rows.length) return { risks: [], errors: ['The file is empty.'] }
  const header = rows[0].map(h => h.trim())
  const missing = csvColumns.filter(c => !header.includes(c))
  const unknown = header.filter(h => !(csvColumns as readonly string[]).includes(h))
  if (missing.length || unknown.length) return { risks: [], errors: [
    ...(missing.length ? ['Missing columns: ' + missing.join(', ')] : []),
    ...(unknown.length ? ['Unknown columns: ' + unknown.join(', ')] : []),
  ] }
  const errors: string[] = [], risks: Risk[] = []
  const refs = new Set(existing.map(r => r.ref))
  rows.slice(1).forEach((values, index) => {
    const line = index + 2
    if (values.length !== header.length) { errors.push(`Row ${line}: expected ${header.length} values, found ${values.length}.`); return }
    const v = Object.fromEntries(header.map((h, j) => [h, values[j].trim().replace(/^'(?=[=+@-])/, '')]))
    const num = (k: string) => /^\d+$/.test(v[k]) ? Number(v[k]) : NaN
    const ref = v.ref || nextRef([...existing, ...risks])
    const candidate = {
      id: id(), ref, title: v.title, category: v.category, businessUnit: v.businessUnit, objective: v.objective,
      cause: v.cause, event: v.event, consequence: v.consequence, owner: v.owner,
      inherent: { l: num('inherentLikelihood'), i: num('inherentImpact') },
      residual: { l: num('residualLikelihood'), i: num('residualImpact') },
      target: { l: num('targetLikelihood'), i: num('targetImpact') },
      velocity: v.velocity, proximity: v.proximity, treatment: v.treatment, status: v.status || 'Open', reviewDate: v.reviewDate,
      controls: [], history: [{ date: now, event: 'Imported from CSV' }] as Risk['history'],
    }
    if (Number.isInteger(candidate.inherent.l) && Number.isInteger(candidate.residual.l) && Number.isInteger(candidate.target.l)) candidate.history[0].at = { inherent: candidate.inherent, residual: candidate.residual, target: candidate.target }
    const parsed = riskSchema.safeParse(candidate)
    if (!parsed.success) {
      for (const issue of parsed.error.issues) errors.push(`Row ${line}: ${issue.path.join('.') || 'value'}: ${issue.message}`)
      return
    }
    if (refs.has(ref)) { errors.push(`Row ${line}: reference ${ref} already exists.`); return }
    refs.add(ref)
    risks.push(parsed.data)
  })
  return errors.length ? { risks: [], errors } : { risks, errors }
}

export const csvTemplate = () => '\uFEFF' + csvColumns.join(',') + '\r\n' +
  ['', 'Key supplier insolvency', 'Supply chain', 'Manufacturing', 'Maintain production continuity', 'Single-source dependency',
    'Supplier ceases trading', 'Production stoppage', 'Head of procurement', 4, 4, 3, 4, 2, 3, 'Fast', '3 to 12 months', 'Reduce', 'Open', '']
    .map(cell).join(',') + '\r\n'
