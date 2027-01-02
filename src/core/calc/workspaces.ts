/**
 * Specialist workspaces for five strategy frameworks in the library.
 *
 * Every rating, cut-off and amount is entered by the user. The functions here
 * only classify, count and check what was recorded: they do not estimate
 * attractiveness, probability or performance.
 */
import { z } from 'zod'

const id = z.string().min(1)
const name = (max = 120) => z.string().trim().min(1, 'Name it').max(max)
const note = (max = 600) => z.string().max(max)
const num = z.number().finite()

// ---------- BCG growth-share matrix ----------
export const bcgSchema = z.object({
  shareCut: num.positive().max(100),
  growthCut: num.min(-100).max(1000),
  units: z.array(z.object({ id, name: name(), revenue: num.min(0), share: num.positive().max(100), growth: num.min(-100).max(1000) })).max(25),
})
export type Bcg = z.infer<typeof bcgSchema>
export const bcgCells = ['Star', 'Question mark', 'Cash cow', 'Dog'] as const
export type BcgCell = typeof bcgCells[number]
export const emptyBcg = (): Bcg => ({ shareCut: 1, growthCut: 10, units: [] })
export function bcgCell(u: { share: number; growth: number }, b: Pick<Bcg, 'shareCut' | 'growthCut'>): BcgCell {
  const high = u.share >= b.shareCut, fast = u.growth >= b.growthCut
  return fast ? (high ? 'Star' : 'Question mark') : (high ? 'Cash cow' : 'Dog')
}
export function summariseBcg(b: Bcg) {
  const total = b.units.reduce((a, u) => a + u.revenue, 0)
  const rows = b.units.map(u => ({ ...u, cell: bcgCell(u, b), weight: total > 0 ? u.revenue / total : 0 }))
  const byCell = bcgCells.map(cell => ({ cell, count: rows.filter(r => r.cell === cell).length, weight: rows.filter(r => r.cell === cell).reduce((a, r) => a + r.weight, 0) }))
  const notes: string[] = []
  if (rows.length && !rows.some(r => r.cell === 'Cash cow')) notes.push('No unit sits in the cash cow cell, so the matrix shows no unit expected to fund the others. Check the cash flows in Lumina F.')
  if (rows.length && !rows.some(r => r.cell === 'Star' || r.cell === 'Question mark')) notes.push('No unit is in a high-growth market, so the portfolio has no recorded source of future growth.')
  return { rows, byCell, total, notes }
}

// ---------- Ansoff matrix ----------
export const ansoffSchema = z.object({
  options: z.array(z.object({ id, name: name(), product: z.enum(['Existing', 'New']), market: z.enum(['Existing', 'New']), investment: num.min(0), note: note(300) })).max(25),
})
export type Ansoff = z.infer<typeof ansoffSchema>
export const ansoffCells = ['Market penetration', 'Product development', 'Market development', 'Diversification'] as const
export type AnsoffCell = typeof ansoffCells[number]
export const emptyAnsoff = (): Ansoff => ({ options: [] })
export const ansoffCell = (o: { product: 'Existing' | 'New'; market: 'Existing' | 'New' }): AnsoffCell =>
  o.market === 'Existing' ? (o.product === 'Existing' ? 'Market penetration' : 'Product development') : (o.product === 'Existing' ? 'Market development' : 'Diversification')
export function summariseAnsoff(a: Ansoff) {
  const total = a.options.reduce((s, o) => s + o.investment, 0)
  const byCell = ansoffCells.map(cell => { const os = a.options.filter(o => ansoffCell(o) === cell); const inv = os.reduce((s, o) => s + o.investment, 0); return { cell, count: os.length, investment: inv, share: total > 0 ? inv / total : 0 } })
  const notes: string[] = []
  const div = byCell[3]
  if (div.count && div.share > 0.5) notes.push('More than half of the recorded investment is in diversification, the cell that moves furthest from current products and markets.')
  return { byCell, total, notes }
}

// ---------- Balanced Scorecard ----------
export const perspectives = ['Financial', 'Customer', 'Internal process', 'Learning and growth'] as const
export type Perspective = typeof perspectives[number]
export const scorecardSchema = z.object({
  objectives: z.array(z.object({ id, perspective: z.enum(perspectives), title: name(160), owner: z.string().max(120) })).max(30),
  measures: z.array(z.object({ id, objectiveId: id, name: name(), unit: z.string().max(20), baseline: num, target: num, current: num.nullable() })).max(60),
  initiatives: z.array(z.object({ id, objectiveId: id, name: name(), owner: z.string().max(120) })).max(60),
  links: z.array(z.object({ from: id, to: id })).max(80),
}).superRefine((s, ctx) => {
  const ids = new Set(s.objectives.map(o => o.id))
  s.measures.forEach((m, i) => { if (!ids.has(m.objectiveId)) ctx.addIssue({ code: 'custom', path: ['measures', i], message: 'Measure on a missing objective' }) })
  s.initiatives.forEach((m, i) => { if (!ids.has(m.objectiveId)) ctx.addIssue({ code: 'custom', path: ['initiatives', i], message: 'Initiative on a missing objective' }) })
  s.links.forEach((l, i) => { if (!ids.has(l.from) || !ids.has(l.to) || l.from === l.to) ctx.addIssue({ code: 'custom', path: ['links', i], message: 'Link between missing objectives' }) })
})
export type Scorecard = z.infer<typeof scorecardSchema>
export const emptyScorecard = (): Scorecard => ({ objectives: [], measures: [], initiatives: [], links: [] })
/** Progress from baseline to target, capped to 0–1; works whether the measure should rise or fall. */
export const progress = (m: { baseline: number; target: number; current: number | null }) =>
  m.current === null || m.target === m.baseline ? null : Math.min(1, Math.max(0, (m.current - m.baseline) / (m.target - m.baseline)))
export function checkScorecard(s: Scorecard) {
  const issues: string[] = []
  const level = (p: Perspective) => perspectives.indexOf(p)
  for (const p of perspectives) if (!s.objectives.some(o => o.perspective === p)) issues.push(`No objective in the ${p.toLowerCase()} perspective.`)
  for (const o of s.objectives) {
    if (!o.owner.trim()) issues.push(`“${o.title}” has no owner.`)
    if (!s.measures.some(m => m.objectiveId === o.id)) issues.push(`“${o.title}” has no measure.`)
    if (!s.initiatives.some(m => m.objectiveId === o.id)) issues.push(`“${o.title}” has no initiative.`)
    if (o.perspective !== 'Financial' && !s.links.some(l => l.from === o.id)) issues.push(`“${o.title}” does not lead to any objective above it on the strategy map.`)
  }
  for (const l of s.links) {
    const a = s.objectives.find(o => o.id === l.from), b = s.objectives.find(o => o.id === l.to)
    if (a && b && level(b.perspective) > level(a.perspective)) issues.push(`“${a.title}” leads to “${b.title}”, which sits in a lower perspective. Strategy maps usually run upwards to financial results.`)
  }
  for (const m of s.initiatives) if (!m.owner.trim()) issues.push(`Initiative “${m.name}” has no owner.`)
  return issues
}

// ---------- McKinsey 7S ----------
export const sevenS = ['Shared values', 'Strategy', 'Structure', 'Systems', 'Style', 'Staff', 'Skills'] as const
export type Element = typeof sevenS[number]
export const fitLevels = ['Consistent', 'Tension', 'Conflict'] as const
export type Fit = typeof fitLevels[number]
export const pairs = sevenS.flatMap((a, i) => sevenS.slice(i + 1).map(b => `${a}|${b}`))
export const sevenSSchema = z.object({
  elements: z.record(z.enum(sevenS), z.string().max(800)),
  fit: z.record(z.string(), z.object({ level: z.enum(fitLevels), note: note(400) })),
}).refine(s => Object.keys(s.fit).every(k => pairs.includes(k)), 'Unknown pair')
export type SevenS = z.infer<typeof sevenSSchema>
export const emptySevenS = (): SevenS => ({ elements: Object.fromEntries(sevenS.map(e => [e, ''])) as Record<Element, string>, fit: {} })
export function summariseSevenS(s: SevenS) {
  const rated = pairs.filter(p => s.fit[p])
  const by = (l: Fit) => rated.filter(p => s.fit[p].level === l)
  const strain = sevenS.map(e => ({ element: e, conflicts: by('Conflict').filter(p => p.split('|').includes(e)).length, tensions: by('Tension').filter(p => p.split('|').includes(e)).length }))
    .sort((x, y) => y.conflicts - x.conflicts || y.tensions - x.tensions)
  return { assessed: rated.length, total: pairs.length, conflicts: by('Conflict'), tensions: by('Tension'), strain }
}

// ---------- Scenario planning ----------
export const responseLevels = ['Fails', 'Weak', 'Acceptable', 'Strong'] as const
export type Response = typeof responseLevels[number]
const axis = z.object({ name: z.string().max(120), low: z.string().max(80), high: z.string().max(80) })
export const scenarioSchema = z.object({
  focus: z.string().max(300),
  horizon: z.string().max(40),
  x: axis, y: axis,
  /** Quadrants in order: x low/y high, x high/y high, x low/y low, x high/y low. */
  scenarios: z.array(z.object({ name: z.string().max(80), narrative: z.string().max(1500), signposts: z.string().max(600) })).length(4),
  options: z.array(z.object({ id, name: name(), ratings: z.array(z.enum(responseLevels).nullable()).length(4) })).max(15),
})
export type ScenarioSet = z.infer<typeof scenarioSchema>
export const emptyScenarios = (): ScenarioSet => ({ focus: '', horizon: '', x: { name: '', low: '', high: '' }, y: { name: '', low: '', high: '' }, scenarios: Array.from({ length: 4 }, () => ({ name: '', narrative: '', signposts: '' })), options: [] })
export function classifyOption(o: { ratings: (Response | null)[] }): 'Robust' | 'Contingent' | 'Fragile' | 'Not fully assessed' {
  if (o.ratings.some(r => r === null)) return 'Not fully assessed'
  const ok = o.ratings.filter(r => r === 'Acceptable' || r === 'Strong').length
  return ok === 4 ? 'Robust' : o.ratings.includes('Fails') ? 'Fragile' : 'Contingent'
}
export function summariseScenarios(s: ScenarioSet) {
  return s.options.map(o => ({ name: o.name, result: classifyOption(o), worksIn: s.scenarios.filter((_, i) => o.ratings[i] === 'Acceptable' || o.ratings[i] === 'Strong').map((x, i) => x.name || 'Scenario ' + (i + 1)) }))
}

// ---------- registry ----------
export const workspaceFor = {
  'BCG growth-share matrix': { schema: bcgSchema, empty: emptyBcg },
  'Ansoff matrix': { schema: ansoffSchema, empty: emptyAnsoff },
  'Balanced Scorecard': { schema: scorecardSchema, empty: emptyScorecard },
  'McKinsey 7S': { schema: sevenSSchema, empty: emptySevenS },
  'Scenario planning': { schema: scenarioSchema, empty: emptyScenarios },
} as const
export type WorkspaceName = keyof typeof workspaceFor
export const hasWorkspace = (n: string): n is WorkspaceName => n in workspaceFor

const pct = (x: number) => (x * 100).toFixed(0) + '%'
/** Plain-text summary for notes, dossiers and exports. */
export function workspaceText(n: WorkspaceName, w: unknown): string[] {
  const parsed = workspaceFor[n].schema.safeParse(w)
  if (!parsed.success) return []
  if (n === 'BCG growth-share matrix') { const b = parsed.data as Bcg, s = summariseBcg(b); return [`Cut-offs: relative share ${b.shareCut}×, market growth ${b.growthCut}%`, ...s.rows.map(r => `${r.name}: ${r.cell} (share ${r.share}×, growth ${r.growth}%, ${pct(r.weight)} of revenue)`), ...s.notes] }
  if (n === 'Ansoff matrix') { const s = summariseAnsoff(parsed.data as Ansoff); return [...(parsed.data as Ansoff).options.map(o => `${o.name}: ${ansoffCell(o)}, investment ${o.investment}`), ...s.byCell.filter(c => c.count).map(c => `${c.cell}: ${c.count} option(s), ${pct(c.share)} of investment`), ...s.notes] }
  if (n === 'Balanced Scorecard') { const s = parsed.data as Scorecard; return [...s.objectives.map(o => `${o.perspective}: ${o.title} (owner ${o.owner || 'none'}); measures: ${s.measures.filter(m => m.objectiveId === o.id).map(m => `${m.name} ${m.current ?? '?'} against ${m.target}${m.unit}`).join(', ') || 'none'}; initiatives: ${s.initiatives.filter(m => m.objectiveId === o.id).map(m => m.name).join(', ') || 'none'}`), ...checkScorecard(s).map(i => 'Check: ' + i)] }
  if (n === 'McKinsey 7S') { const s = parsed.data as SevenS, r = summariseSevenS(s); return [`${r.assessed} of ${r.total} pairs assessed`, ...r.conflicts.map(p => `Conflict: ${p.replace('|', ' and ')}${s.fit[p].note ? ' (' + s.fit[p].note + ')' : ''}`), ...r.tensions.map(p => `Tension: ${p.replace('|', ' and ')}${s.fit[p].note ? ' (' + s.fit[p].note + ')' : ''}`)] }
  const s = parsed.data as ScenarioSet
  return [`Focus: ${s.focus}`, `Uncertainties: ${s.x.name} (${s.x.low} to ${s.x.high}); ${s.y.name} (${s.y.low} to ${s.y.high})`, ...s.scenarios.map((x, i) => `Scenario ${i + 1} ${x.name}: ${x.narrative}${x.signposts ? ' Signposts: ' + x.signposts : ''}`), ...summariseScenarios(s).map(o => `${o.name}: ${o.result}`)]
}
