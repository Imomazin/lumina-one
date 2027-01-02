/**
 * Real options on an appraised project, valued on a Cox–Ross–Rubinstein
 * binomial lattice.
 *
 * The underlying is the present value V of the project's cash flows after
 * period 0, at the appraisal discount rate (the project without flexibility
 * stands in for a traded asset). Volatility, the risk-free rate and the yield
 * are the user's assumptions per period; nothing here is estimated from data.
 *
 * Kinds, all exercisable at any step up to the option's life:
 * - Defer: invest the cost at any time up to the life and receive the project.
 *   Cash flows paid out while waiting are lost (the yield). Value is the option
 *   itself; expanded NPV is that value.
 * - Expand: pay a cost to scale the remaining project up by a percentage.
 * - Contract: scale the remaining project down by a percentage and save an amount.
 * - Abandon: give up the remaining project for a salvage amount.
 * For expand, contract and abandon the holder receives the project's payouts
 * (the yield) while holding, and expanded NPV is static NPV plus the option.
 */
import { z } from 'zod'

export const optionKinds = ['Defer', 'Expand', 'Contract', 'Abandon'] as const
export type OptionKind = typeof optionKinds[number]

export const optionSchema = z.object({
  id: z.string().min(1),
  projectId: z.string().min(1),
  kind: z.enum(optionKinds),
  /** Life of the option in periods. */
  life: z.number().finite().min(0.25).max(30),
  /** Volatility of project value, percent per period. */
  volatility: z.number().finite().min(1).max(150),
  /** Risk-free rate, percent per period, compounded once a period. */
  riskFree: z.number().finite().min(0).max(50),
  /** Value paid out or lost each period, percent of project value. */
  yield: z.number().finite().min(0).max(50),
  /** Defer: investment cost. Expand: cost of expanding. Contract: amount saved. Abandon: salvage value. Millions. */
  amount: z.number().finite().min(0).max(1e9),
  /** Expand or contract: percentage change in the remaining project. */
  scale: z.number().finite().min(0).max(500),
})
export type RealOption = z.infer<typeof optionSchema>

export const amountLabel: Record<OptionKind, string> = { Defer: 'Investment cost', Expand: 'Cost of expanding', Contract: 'Amount saved', Abandon: 'Salvage value' }

export interface LatticeInput { value: number; life: number; volatility: number; riskFree: number; yield: number; amount: number; scale: number; kind: OptionKind }

export interface LatticeResult {
  /** Value of the project with the option (defer: the option alone). */
  withOption: number
  option: number
  /** True when exercising at the start is worth at least as much as holding. */
  exerciseNow: boolean
  steps: number
  /** Value with twice the steps, for a convergence check. */
  refined: number
  up: number
  probability: number
}

const r6 = (x: number) => Math.round(x * 1e9) / 1e9

function lattice(x: LatticeInput, steps: number): { w: number; exerciseNow: boolean; up: number; p: number } | { reason: string } {
  const dt = x.life / steps
  const sigma = x.volatility / 100, r = Math.log(1 + x.riskFree / 100), q = Math.log(1 + x.yield / 100)
  const u = Math.exp(sigma * Math.sqrt(dt)), d = 1 / u
  const p = (Math.exp((r - q) * dt) - d) / (u - d)
  if (!(p > 0 && p < 1)) return { reason: 'The lattice has no valid probabilities with this volatility, rate and yield. Raise the volatility or lengthen the life.' }
  const disc = Math.exp(-r * dt)
  const keep = 1 - Math.exp(-q * dt) // share of value paid out over a step
  const defer = x.kind === 'Defer'
  const exercise = (s: number) => x.kind === 'Defer' ? s - x.amount
    : x.kind === 'Expand' ? s * (1 + x.scale / 100) - x.amount
      : x.kind === 'Contract' ? s * (1 - x.scale / 100) + x.amount
        : x.amount
  const hold = (s: number) => defer ? 0 : s
  let w = Array.from({ length: steps + 1 }, (_, j) => { const s = x.value * u ** (steps - 2 * j); return Math.max(hold(s), exercise(s)) })
  let now = false
  for (let i = steps - 1; i >= 0; i--) {
    const next: number[] = []
    for (let j = 0; j <= i; j++) {
      const s = x.value * u ** (i - 2 * j)
      const cont = disc * (p * w[j] + (1 - p) * w[j + 1]) + (defer ? 0 : s * keep)
      const ex = exercise(s)
      next.push(Math.max(cont, ex))
      if (i === 0) now = ex >= cont - 1e-12
    }
    w = next
  }
  return { w: w[0], exerciseNow: now, up: u, p }
}

export function valueOption(x: LatticeInput, steps = 200): LatticeResult | { reason: string } {
  if (!(x.value > 0)) return { reason: 'The project needs a positive present value of its cash flows after period 0 to carry a real option.' }
  if ((x.kind === 'Expand' || x.kind === 'Contract') && x.scale === 0) return { reason: 'Set the percentage by which the project would ' + (x.kind === 'Expand' ? 'expand' : 'contract') + '.' }
  if (x.kind === 'Contract' && x.scale > 100) return { reason: 'A project cannot contract by more than 100%.' }
  const a = lattice(x, steps)
  if ('reason' in a) return a
  const b = lattice(x, steps * 2)
  if ('reason' in b) return b
  const base = x.kind === 'Defer' ? 0 : x.value
  return { withOption: r6(a.w), option: r6(a.w - base), exerciseNow: a.exerciseNow, steps, refined: r6(b.w - base), up: a.up, probability: a.p }
}

/** Standard normal cumulative distribution (Abramowitz and Stegun 26.2.17, error below 7.5e-8). */
export function normCdf(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z))
  const poly = t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))))
  const tail = Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI) * poly
  return z >= 0 ? 1 - tail : tail
}

/** European call with a continuous yield (Black–Scholes–Merton), a lower bound for the defer option exercisable only at the end. */
export function europeanCall(value: number, strike: number, life: number, volatility: number, riskFree: number, yieldPct: number): number {
  const s = volatility / 100, r = Math.log(1 + riskFree / 100), q = Math.log(1 + yieldPct / 100)
  if (strike <= 0) return value * Math.exp(-q * life)
  const d1 = (Math.log(value / strike) + (r - q + s * s / 2) * life) / (s * Math.sqrt(life)), d2 = d1 - s * Math.sqrt(life)
  return value * Math.exp(-q * life) * normCdf(d1) - strike * Math.exp(-r * life) * normCdf(d2)
}

export interface OptionResult {
  id: string
  projectId: string
  project: string
  kind: OptionKind
  /** Present value of the project's flows after period 0 at the discount rate. */
  value: number
  staticNpv: number
  option: number | null
  expandedNpv: number | null
  exerciseNow: boolean | null
  /** Difference between the lattice and one with twice the steps. */
  convergence: number | null
  european: number | null
  sensitivity: { volatility: number; option: number | null }[]
  reason: string | null
}

/** Values one option against its project's flows at the discount rate. */
export function appraiseOption(o: RealOption, project: { id: string; name: string; flows: number[] }, discountRate: number): OptionResult {
  const k = 1 + discountRate / 100
  const value = project.flows.slice(1).reduce((a, f, t) => a + f / k ** (t + 1), 0)
  const staticNpv = project.flows[0] + value
  const input = { value, life: o.life, volatility: o.volatility, riskFree: o.riskFree, yield: o.yield, amount: o.amount, scale: o.scale, kind: o.kind }
  const v = valueOption(input)
  const base = { id: o.id, projectId: o.projectId, project: project.name, kind: o.kind, value, staticNpv }
  if ('reason' in v) return { ...base, option: null, expandedNpv: null, exerciseNow: null, convergence: null, european: null, sensitivity: [], reason: v.reason }
  const sensitivity = [-10, 0, 10].map(dv => ({ volatility: Math.max(1, o.volatility + dv), option: (s => 'reason' in s ? null : s.option)(valueOption({ ...input, volatility: Math.max(1, o.volatility + dv) }, 100)) }))
  return {
    ...base, option: v.option, expandedNpv: o.kind === 'Defer' ? v.withOption : staticNpv + v.option, exerciseNow: v.exerciseNow,
    convergence: Math.abs(v.refined - v.option), european: o.kind === 'Defer' ? europeanCall(value, o.amount, o.life, o.volatility, o.riskFree, o.yield) : null,
    sensitivity, reason: null,
  }
}

export const decisionText = (r: OptionResult) => r.exerciseNow === null ? '' : r.kind === 'Defer'
  ? (r.exerciseNow ? 'Invest now: waiting is worth no more than investing today.' : 'Wait: keeping the right to invest is worth more than investing today.')
  : r.exerciseNow ? `${r.kind} now: exercising today is worth at least as much as keeping the option.` : `Keep the option to ${r.kind.toLowerCase()}: it is worth more held than exercised today.`
