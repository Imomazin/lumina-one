/**
 * Finance engine (canonical). Version FIN@1.0.0.
 * Reconciles Lumina-F nav-shell lib/analysis/financial-engine.ts:746-854,1113-1128 and
 * strategic-evolution lib/finance/valuation.ts:94-190. Differences from those sources:
 * rates are fractions everywhere; IRR uses bracketing so non-existent and multiple roots are reported;
 * the Gordon terminal value refuses rate <= growth; nothing is rounded internally.
 */
import { EngineResult, invalid, isFiniteArray, ok, undef } from './result'

export const FINANCE_ENGINE_VERSION = 'FIN@1.0.0'

/** NPV of cash flows where cashflows[t] occurs at the end of year t (t = 0 is today). */
export function npv(rate: number, cashflows: readonly number[]): EngineResult<number> {
  if (!Number.isFinite(rate) || rate <= -1) return invalid('rate must be finite and greater than -1')
  if (cashflows.length === 0) return invalid('cashflows must not be empty')
  if (!isFiniteArray(cashflows)) return invalid('cashflows must be finite numbers')
  let total = 0
  for (let t = 0; t < cashflows.length; t++) total += cashflows[t] / (1 + rate) ** t
  return ok(total)
}

export interface IrrValue {
  irr: number | null
  roots: number[]
  kind: 'unique' | 'multiple' | 'none'
}

/**
 * IRR by scanning [-0.99, 10] for sign changes of NPV and bisecting each bracket to 1e-10.
 * kind 'multiple' returns all roots and irr null, because a single IRR is not well defined.
 */
export function irr(cashflows: readonly number[]): EngineResult<IrrValue> {
  if (cashflows.length < 2) return invalid('at least two cash flows are needed')
  if (!isFiniteArray(cashflows)) return invalid('cashflows must be finite numbers')
  const hasPos = cashflows.some((c) => c > 0)
  const hasNeg = cashflows.some((c) => c < 0)
  if (!hasPos || !hasNeg) return ok({ irr: null, roots: [], kind: 'none' }, ['IRR needs both positive and negative cash flows'])
  const f = (r: number) => cashflows.reduce((s, c, t) => s + c / (1 + r) ** t, 0)
  const roots: number[] = []
  const lo = -0.99
  const hi = 10
  const steps = 20000
  let prevR = lo
  let prevV = f(lo)
  for (let i = 1; i <= steps; i++) {
    const r = lo + ((hi - lo) * i) / steps
    const v = f(r)
    if (prevV === 0) {
      if (!roots.some((x) => Math.abs(x - prevR) < 1e-8)) roots.push(prevR)
    } else if (prevV * v < 0) {
      let a = prevR
      let b = r
      let fa = prevV
      for (let k = 0; k < 200 && b - a > 1e-12; k++) {
        const m = (a + b) / 2
        const fm = f(m)
        if (fa * fm <= 0) b = m
        else {
          a = m
          fa = fm
        }
      }
      roots.push((a + b) / 2)
    }
    prevR = r
    prevV = v
  }
  if (roots.length === 0) return ok({ irr: null, roots, kind: 'none' }, ['No IRR in [-99%, 1000%]'])
  if (roots.length > 1) return ok({ irr: null, roots, kind: 'multiple' }, ['Cash flows change sign more than once and have several IRRs'])
  return ok({ irr: roots[0], roots, kind: 'unique' })
}

/** Simple payback in years with linear interpolation inside the year; undefined if never repaid. */
export function paybackYears(cashflows: readonly number[]): EngineResult<number> {
  if (!isFiniteArray(cashflows) || cashflows.length < 2) return invalid('need finite cash flows for t = 0..n')
  let cum = cashflows[0]
  if (cum >= 0) return ok(0)
  for (let t = 1; t < cashflows.length; t++) {
    const next = cum + cashflows[t]
    if (next >= 0) return ok(t - 1 + -cum / cashflows[t])
    cum = next
  }
  return undef('cumulative cash flow never turns non-negative within the horizon')
}

/** Gordon growth terminal value at year n of a cash flow growing at g. Undefined unless rate > g. */
export function gordonTerminalValue(lastCashflow: number, rate: number, growth: number): EngineResult<number> {
  if (![lastCashflow, rate, growth].every(Number.isFinite)) return invalid('inputs must be finite')
  if (rate <= growth) return undef('terminal value is undefined when the discount rate does not exceed growth')
  return ok((lastCashflow * (1 + growth)) / (rate - growth))
}

/** Present value of a single amount at year t. */
export function presentValue(amount: number, rate: number, t: number): number {
  return amount / (1 + rate) ** t
}
