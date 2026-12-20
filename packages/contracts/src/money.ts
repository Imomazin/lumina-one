/**
 * Monetary policy.
 * Stored and exported amounts are integers in minor units (pence for GBP) with an explicit currency.
 * Engines compute in major units as IEEE doubles and round once, at the output boundary,
 * with round-half-to-even (banker's rounding) to the minor unit. Intermediate values are never rounded.
 */
import { z } from 'zod'

export const CurrencyCode = z.enum(['GBP', 'USD', 'EUR'])
export type CurrencyCode = z.infer<typeof CurrencyCode>

export const MonetaryAmount = z.object({
  minor: z.number().int(),
  currency: CurrencyCode,
})
export type MonetaryAmount = z.infer<typeof MonetaryAmount>

/** Round half to even at the given number of decimal places. */
export function roundHalfEven(value: number, decimals = 2): number {
  if (!Number.isFinite(value)) return value
  const f = 10 ** decimals
  const x = value * f
  const r = Math.round(x)
  const diff = Math.abs(x - Math.trunc(x))
  // exact .5 ties (within floating tolerance) go to the even neighbour
  if (Math.abs(diff - 0.5) < 1e-9) {
    const down = Math.floor(x)
    return (down % 2 === 0 ? down : down + 1) / f
  }
  return r / f
}

export function toMinor(major: number, currency: CurrencyCode): MonetaryAmount {
  if (!Number.isFinite(major)) throw new Error('toMinor: non-finite amount')
  return { minor: Math.round(roundHalfEven(major, 2) * 100), currency }
}

export function fromMinor(amount: MonetaryAmount): number {
  return amount.minor / 100
}

export function formatMoney(major: number, currency: CurrencyCode): string {
  const symbol = currency === 'GBP' ? '£' : currency === 'USD' ? '$' : '€'
  const sign = major < 0 ? '-' : ''
  return `${sign}${symbol}${Math.abs(roundHalfEven(major, 0)).toLocaleString('en-GB')}`
}
