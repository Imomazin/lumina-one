/**
 * Risk matrix views for Lumina R (brief §8.3).
 *
 * Ratings are recorded on a 1 to 5 scale. The 3 × 3 view groups them
 * (1–2 low, 3 medium, 4–5 high) without changing the recorded ratings.
 * Scores are ordinal and rank exposure; they are not loss amounts.
 */
import { score, limitFor, type Register, type Risk, type Position } from './risk'

export type Scale = 3 | 5
export type Layer = 'inherent' | 'residual' | 'target'

export const group = (rating: number, scale: Scale) => scale === 5 ? rating : rating <= 2 ? 1 : rating === 3 ? 2 : 3
export const cellOf = (p: Position, scale: Scale) => ({ l: group(p.l, scale), i: group(p.i, scale) })
/** Members of a grouped rating on the 1 to 5 scale. */
export const members = (g: number, scale: Scale) => scale === 5 ? [g] : g === 1 ? [1, 2] : g === 2 ? [3] : [4, 5]

export type Band = 'Low' | 'Moderate' | 'High' | 'Severe'
export function cellBand(l: number, i: number, scale: Scale): Band {
  if (scale === 5) { const s = l * i; return s >= 15 ? 'Severe' : s >= 10 ? 'High' : s >= 5 ? 'Moderate' : 'Low' }
  const s = l * i; return s >= 9 ? 'Severe' : s >= 6 ? 'High' : s >= 3 ? 'Moderate' : 'Low'
}

/** Whether a cell lies above the limit: all of the 1 to 5 combinations it holds, some of them, or none. */
export function appetiteOverlay(l: number, i: number, scale: Scale, limit: number): 'Above' | 'Partly above' | 'Within' {
  const scores = members(l, scale).flatMap(a => members(i, scale).map(b => a * b))
  const above = scores.filter(s => s > limit).length
  return above === scores.length ? 'Above' : above ? 'Partly above' : 'Within'
}

/** Positions as recorded on or before `date` (YYYY-MM-DD), from the latest history entry that carries them. */
export function positionsAt(r: Risk, date: string): Record<Layer, Position> | null {
  const e = r.history.filter(h => h.at && h.date.slice(0, 10) <= date).sort((a, b) => a.date.localeCompare(b.date)).pop()
  return e?.at ?? null
}

export interface Movement { ref: string; title: string; from: Position | null; to: Position; change: number | null }
export function movements(risks: Risk[], layer: Layer, since: string): Movement[] {
  return risks.map(r => {
    const then = positionsAt(r, since)?.[layer] ?? null
    return { ref: r.ref, title: r.title, from: then, to: r[layer], change: then ? score(r[layer]) - score(then) : null }
  }).sort((a, b) => (b.change ?? -99) - (a.change ?? -99) || a.ref.localeCompare(b.ref))
}

export interface Filters { businessUnit: string; category: string; includeClosed: boolean }
export function filterRisks(reg: Register, f: Filters): Risk[] {
  return reg.risks.filter(r => (f.includeClosed || r.status !== 'Closed') && (!f.businessUnit || r.businessUnit === f.businessUnit) && (!f.category || r.category === f.category))
}

/** The limit shown on the matrix: the category's own limit when one category is selected, otherwise the default. */
export const overlayLimit = (reg: Register, category: string) => category ? limitFor(reg, category) : reg.defaultLimit

export function cells(risks: Risk[], layer: Layer, scale: Scale): Map<string, Risk[]> {
  const out = new Map<string, Risk[]>()
  for (const r of risks) { const c = cellOf(r[layer], scale), k = c.l + '-' + c.i; out.set(k, [...(out.get(k) ?? []), r]) }
  for (const v of out.values()) v.sort((a, b) => score(b[layer]) - score(a[layer]) || a.ref.localeCompare(b.ref))
  return out
}
