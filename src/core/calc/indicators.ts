/**
 * Risk appetite and key risk indicators for Lumina R (brief §8.7).
 *
 * Each indicator has up to four thresholds in order of severity: early
 * warning, appetite, tolerance and capacity. A reading is classified against
 * them in the indicator's direction. Breach duration counts from the first of
 * the consecutive latest readings beyond appetite. Escalation is due when that
 * duration reaches the indicator's allowed days, or at once beyond tolerance.
 */
import { z } from 'zod'

export const levels = ['Within appetite', 'Early warning', 'Above appetite', 'Above tolerance', 'Capacity breached'] as const
export type Level = typeof levels[number]
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')
const threshold = z.number().finite().nullable()

export const indicatorSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1, 'Name the indicator').max(160),
  definition: z.string().max(400),
  owner: z.string().max(120),
  unit: z.string().max(20),
  source: z.string().max(200),
  riskIds: z.array(z.string()).max(50),
  direction: z.enum(['Higher is worse', 'Lower is worse']),
  warning: threshold,
  appetite: z.number().finite(),
  tolerance: threshold,
  capacity: threshold,
  allowedBreachDays: z.number().int().min(0).max(365),
  escalateTo: z.string().max(160),
  reportFrom: z.enum(levels),
  readings: z.array(z.object({ date: isoDate, value: z.number().finite(), note: z.string().max(300) })).max(500),
}).superRefine((k, ctx) => {
  const worse = (a: number, b: number) => k.direction === 'Higher is worse' ? a <= b : a >= b
  const chain: [string, number | null][] = [['warning', k.warning], ['appetite', k.appetite], ['tolerance', k.tolerance], ['capacity', k.capacity]]
  const set = chain.filter(([, v]) => v !== null) as [string, number][]
  for (let i = 1; i < set.length; i++) if (!worse(set[i - 1][1], set[i][1]))
    ctx.addIssue({ code: 'custom', path: [set[i][0]], message: `${set[i][0][0].toUpperCase() + set[i][0].slice(1)} must be ${k.direction === 'Higher is worse' ? 'at or above' : 'at or below'} ${set[i - 1][0]}` })
  const dates = k.readings.map(r => r.date)
  if (new Set(dates).size !== dates.length) ctx.addIssue({ code: 'custom', path: ['readings'], message: 'One reading per date' })
})
export const indicatorsSchema = z.object({ indicators: z.array(indicatorSchema).max(100) })
export type Indicator = z.infer<typeof indicatorSchema>
export type Indicators = z.infer<typeof indicatorsSchema>
export const emptyIndicators = (): Indicators => ({ indicators: [] })

export function classify(k: Indicator, value: number): Level {
  const beyond = (t: number | null) => t !== null && (k.direction === 'Higher is worse' ? value > t : value < t)
  if (beyond(k.capacity)) return 'Capacity breached'
  if (beyond(k.tolerance)) return 'Above tolerance'
  if (beyond(k.appetite)) return 'Above appetite'
  if (k.warning !== null && (k.direction === 'Higher is worse' ? value >= k.warning : value <= k.warning)) return 'Early warning'
  return 'Within appetite'
}

export interface IndicatorStatus {
  level: Level | null
  latest: { date: string; value: number } | null
  trend: 'Worsening' | 'Improving' | 'Stable' | null
  breachSince: string | null
  breachDays: number
  escalationDue: boolean
  reportable: boolean
  stale: boolean
}

export function status(k: Indicator, today: Date, staleDays = 100): IndicatorStatus {
  const rs = [...k.readings].sort((a, b) => a.date.localeCompare(b.date)), last = rs[rs.length - 1]
  if (!last) return { level: null, latest: null, trend: null, breachSince: null, breachDays: 0, escalationDue: false, reportable: false, stale: true }
  const level = classify(k, last.value), rank = (l: Level) => levels.indexOf(l)
  let i = rs.length - 1
  while (i >= 0 && rank(classify(k, rs[i].value)) >= 2) i--
  const breachSince = i < rs.length - 1 ? rs[i + 1].date : null
  const t = Date.parse(today.toISOString().slice(0, 10))
  const breachDays = breachSince ? Math.round((t - Date.parse(breachSince)) / 86400000) : 0
  const prev = rs[rs.length - 2]
  const delta = prev ? (last.value - prev.value) * (k.direction === 'Higher is worse' ? 1 : -1) : 0
  return {
    level, latest: last, trend: prev ? (delta > 0 ? 'Worsening' : delta < 0 ? 'Improving' : 'Stable') : null, breachSince, breachDays,
    escalationDue: rank(level) >= 3 || (rank(level) >= 2 && breachDays >= k.allowedBreachDays),
    reportable: rank(level) >= rank(k.reportFrom),
    stale: (t - Date.parse(last.date)) / 86400000 > staleDays,
  }
}

export interface IndicatorSummary { total: number; byLevel: Record<Level, number>; noReadings: number; escalationsDue: number; reportable: { name: string; level: Level; value: number; unit: string; breachDays: number; owner: string }[] }
export function summariseIndicators(x: Indicators, today: Date): IndicatorSummary {
  const byLevel = Object.fromEntries(levels.map(l => [l, 0])) as Record<Level, number>
  let noReadings = 0, escalationsDue = 0
  const reportable: IndicatorSummary['reportable'] = []
  for (const k of x.indicators) {
    const s = status(k, today)
    if (!s.level) { noReadings++; continue }
    byLevel[s.level]++
    if (s.escalationDue) escalationsDue++
    if (s.reportable) reportable.push({ name: k.name, level: s.level, value: s.latest!.value, unit: k.unit, breachDays: s.breachDays, owner: k.owner })
  }
  reportable.sort((a, b) => levels.indexOf(b.level) - levels.indexOf(a.level) || b.breachDays - a.breachDays)
  return { total: x.indicators.length, byLevel, noReadings, escalationsDue, reportable }
}
