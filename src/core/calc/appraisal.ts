/**
 * Investment appraisal for Lumina F.
 *
 * Cash flows are per period with flows[0] at time zero and every later flow at
 * the end of its period. Rates are percent per period. Amounts are in millions
 * of the reporting currency.
 *
 * IRR: every root of NPV(r) = 0 for r between -99% and 1,000% is located by
 * scanning for sign changes and refining each by bisection. A series with more
 * than one sign change can have several IRRs or none, and the result says so
 * rather than reporting one of them as the answer.
 */
import { z } from 'zod'
import { optionSchema, appraiseOption, decisionText, type OptionKind } from './realOptions'

export const projectSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1, 'Name the project').max(120),
  flows: z.array(z.number().finite()).min(2).max(31),
})

export const appraisalSchema = z.object({
  discountRate: z.number().finite().min(0).max(100),
  financeRate: z.number().finite().min(0).max(100),
  reinvestRate: z.number().finite().min(0).max(100),
  budget: z.number().finite().min(0),
  projects: z.array(projectSchema).max(15),
  options: z.array(optionSchema).max(15).default([]),
}).superRefine((a, ctx) => {
  a.options.forEach((o, i) => { if (!a.projects.some(p => p.id === o.projectId)) ctx.addIssue({ code: 'custom', path: ['options', i, 'projectId'], message: 'Option on a project that no longer exists' }) })
})

export type Project = z.infer<typeof projectSchema>
export type Appraisal = z.infer<typeof appraisalSchema>

export function emptyAppraisal(): Appraisal {
  return { discountRate: 9, financeRate: 7, reinvestRate: 9, budget: 0, projects: [], options: [] }
}

export function npv(flows: number[], ratePct: number): number {
  const r = ratePct / 100
  return flows.reduce((a, v, t) => a + v / (1 + r) ** t, 0)
}

export function signChanges(flows: number[]): number {
  let changes = 0, last = 0
  for (const v of flows) {
    if (v === 0) continue
    if (last !== 0 && Math.sign(v) !== Math.sign(last)) changes++
    last = v
  }
  return changes
}

export type IrrStatus = 'unique' | 'multiple' | 'none'
export interface IrrResult { status: IrrStatus; rates: number[]; conventional: boolean }

export function irr(flows: number[]): IrrResult {
  const conventional = signChanges(flows) === 1 && flows.find(v => v !== 0)! < 0
  const f = (r: number) => flows.reduce((a, v, t) => a + v / (1 + r) ** t, 0)
  const rates: number[] = []
  // Denser grid at ordinary rates, coarser above 100%
  const grid: number[] = []
  for (let r = -0.99; r < 1; r += 0.0025) grid.push(r)
  for (let r = 1; r <= 10; r += 0.01) grid.push(r)
  for (let j = 0; j < grid.length - 1; j++) {
    let lo = grid[j], hi = grid[j + 1]
    let flo = f(lo)
    const fhi = f(hi)
    if (flo === 0) { rates.push(lo * 100); continue }
    if (flo * fhi > 0) continue
    for (let k = 0; k < 200 && hi - lo > 1e-12; k++) {
      const mid = (lo + hi) / 2, fm = f(mid)
      if (fm === 0) { lo = hi = mid; break }
      if (flo * fm < 0) hi = mid; else { lo = mid; flo = fm }
    }
    rates.push((lo + hi) / 2 * 100)
  }
  const unique = rates.filter((r, j) => j === 0 || Math.abs(r - rates[j - 1]) > 1e-6)
  return { status: unique.length === 0 ? 'none' : unique.length === 1 ? 'unique' : 'multiple', rates: unique, conventional }
}

/**
 * Modified IRR: outflows discounted to time zero at the finance rate, inflows
 * compounded to the final period at the reinvestment rate. Null when there are
 * no outflows or no inflows.
 */
export function mirr(flows: number[], financePct: number, reinvestPct: number): number | null {
  const n = flows.length - 1
  const pvOut = flows.reduce((a, v, t) => (v < 0 ? a + v / (1 + financePct / 100) ** t : a), 0)
  const fvIn = flows.reduce((a, v, t) => (v > 0 ? a + v * (1 + reinvestPct / 100) ** (n - t) : a), 0)
  if (pvOut >= 0 || fvIn <= 0 || n < 1) return null
  return ((fvIn / -pvOut) ** (1 / n) - 1) * 100
}

export interface Payback {
  /** Periods until the cumulative position first returns to zero, interpolated within the period. */
  period: number | null
  /** True when the cumulative position later turns negative again. */
  relapses: boolean
}

function paybackOf(series: number[]): Payback {
  let cum = series[0]
  if (cum >= 0) return { period: 0, relapses: series.slice(1).reduce((a, v) => { a.c += v; a.neg ||= a.c < 0; return a }, { c: cum, neg: false }).neg }
  let period: number | null = null
  let relapses = false
  for (let t = 1; t < series.length; t++) {
    const before = cum
    cum += series[t]
    if (period === null && cum >= 0) period = t - 1 + (series[t] === 0 ? 1 : -before / series[t])
    else if (period !== null && cum < 0) relapses = true
  }
  return { period, relapses }
}

export const payback = (flows: number[]) => paybackOf(flows)
export const discountedPayback = (flows: number[], ratePct: number) => paybackOf(flows.map((v, t) => v / (1 + ratePct / 100) ** t))

/** Present value of later flows divided by the initial outlay. Null unless flows[0] is an outlay. */
export function profitabilityIndex(flows: number[], ratePct: number): number | null {
  if (!(flows[0] < 0)) return null
  return (npv(flows, ratePct) - flows[0]) / -flows[0]
}

/** NPV spread as a level amount per period over the project life (equivalent annual annuity, or equivalent annual cost when negative). */
export function equivalentAnnual(flows: number[], ratePct: number): number | null {
  const n = flows.length - 1
  if (n < 1) return null
  const r = ratePct / 100
  const value = npv(flows, ratePct)
  return r === 0 ? value / n : value * r / (1 - (1 + r) ** -n)
}

/** Undiscounted net gain over total outlays, in percent. Null when there are no outlays. */
export function simpleReturn(flows: number[]): number | null {
  const out = -flows.filter(v => v < 0).reduce((a, v) => a + v, 0)
  if (out === 0) return null
  return (flows.reduce((a, v) => a + v, 0)) / out * 100
}

export interface ProjectResult {
  id: string
  name: string
  outlay: number
  npv: number
  irr: IrrResult
  mirr: number | null
  payback: Payback
  discountedPayback: Payback
  profitabilityIndex: number | null
  equivalentAnnual: number | null
  simpleReturn: number | null
  warnings: string[]
}

export function appraise(project: Project, a: Pick<Appraisal, 'discountRate' | 'financeRate' | 'reinvestRate'>): ProjectResult {
  const f = project.flows
  const result = irr(f)
  const warnings: string[] = []
  if (!(f[0] < 0)) warnings.push('The first flow is not an outlay, so the profitability index is not defined.')
  if (result.status === 'multiple') warnings.push(`The cash flows change sign ${signChanges(f)} times and NPV is zero at ${result.rates.length} rates, so IRR is not a reliable decision rule here. Use NPV or MIRR.`)
  if (result.status === 'none') warnings.push('NPV is not zero at any rate between −99% and 1,000%, so IRR does not exist for these cash flows.')
  if (result.status === 'unique' && !result.conventional) warnings.push('The cash flows are not conventional. One IRR was found in the searched range, but others may exist outside it.')
  return {
    id: project.id, name: project.name, outlay: Math.max(0, -f[0]),
    npv: npv(f, a.discountRate), irr: result, mirr: mirr(f, a.financeRate, a.reinvestRate),
    payback: payback(f), discountedPayback: discountedPayback(f, a.discountRate),
    profitabilityIndex: profitabilityIndex(f, a.discountRate), equivalentAnnual: equivalentAnnual(f, a.discountRate),
    simpleReturn: simpleReturn(f), warnings,
  }
}

export interface Rationing {
  /** Best combination by total NPV within the budget, treating projects as indivisible. */
  chosen: string[]
  spend: number
  totalNpv: number
  /** Combination from ranking by profitability index and taking projects while the budget allows. */
  byIndex: { chosen: string[]; spend: number; totalNpv: number }
}

/**
 * Single-period capital rationing over time-zero outlays. Exhaustive search,
 * so the project count is capped by the schema. Projects with zero or negative
 * NPV are never chosen.
 */
export function rationCapital(results: ProjectResult[], budget: number): Rationing {
  const candidates = results.filter(r => r.npv > 0)
  let best = { mask: 0, spend: 0, npv: 0 }
  for (let mask = 1; mask < 1 << candidates.length; mask++) {
    let spend = 0, value = 0
    for (let j = 0; j < candidates.length; j++) if (mask & (1 << j)) { spend += candidates[j].outlay; value += candidates[j].npv }
    if (spend <= budget + 1e-9 && (value > best.npv + 1e-9 || (Math.abs(value - best.npv) <= 1e-9 && spend < best.spend))) best = { mask, spend, npv: value }
  }
  const chosen = candidates.filter((_, j) => best.mask & (1 << j)).map(r => r.id)
  const ranked = [...candidates].sort((x, y) => (y.profitabilityIndex ?? Infinity) - (x.profitabilityIndex ?? Infinity))
  const byIndex = { chosen: [] as string[], spend: 0, totalNpv: 0 }
  for (const r of ranked) if (byIndex.spend + r.outlay <= budget + 1e-9) { byIndex.chosen.push(r.id); byIndex.spend += r.outlay; byIndex.totalNpv += r.npv }
  return { chosen, spend: best.spend, totalNpv: best.npv, byIndex }
}

export interface AppraisalSummary {
  projects: { name: string; outlay: number; npv: number; irr: string; payback: number | null; paybackRelapses: boolean; profitabilityIndex: number | null }[]
  discountRate: number
  budget: number
  chosen: string[]
  spend: number
  totalNpv: number
  /** Real options valued on their projects. Absent in versions saved before real options. */
  options?: { project: string; kind: OptionKind; staticNpv: number; option: number | null; expandedNpv: number | null; decision: string; reason: string | null; volatility: number; life: number }[]
}

export const irrLabel = (r: IrrResult) => r.status === 'unique' ? r.rates[0].toFixed(2) + '%' : r.status === 'multiple' ? 'Multiple: ' + r.rates.map(x => x.toFixed(1) + '%').join(', ') : 'None'

export function summariseAppraisal(a: Appraisal): AppraisalSummary {
  const results = a.projects.map(p => appraise(p, a))
  const ration = rationCapital(results, a.budget)
  return {
    projects: results.map(r => ({ name: r.name, outlay: r.outlay, npv: r.npv, irr: irrLabel(r.irr), payback: r.payback.period, paybackRelapses: r.payback.relapses, profitabilityIndex: r.profitabilityIndex })),
    discountRate: a.discountRate,
    budget: a.budget,
    chosen: ration.chosen.map(id => results.find(r => r.id === id)!.name),
    spend: ration.spend,
    totalNpv: ration.totalNpv,
    options: (a.options ?? []).flatMap(o => {
      const p = a.projects.find(x => x.id === o.projectId)
      if (!p) return []
      const r = appraiseOption(o, p, a.discountRate)
      return [{ project: p.name, kind: o.kind, staticNpv: r.staticNpv, option: r.option, expandedNpv: r.expandedNpv, decision: decisionText(r), reason: r.reason, volatility: o.volatility, life: o.life }]
    }),
  }
}
