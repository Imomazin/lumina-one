import { roundHalfEven, type CurrencyCode } from '@lumina/contracts'

export function money(v: number, currency: CurrencyCode = 'GBP'): string {
  const symbol = currency === 'GBP' ? '£' : currency === 'USD' ? '$' : '€'
  const sign = v < 0 ? '−' : ''
  const a = Math.abs(v)
  if (a >= 1_000_000) return `${sign}${symbol}${roundHalfEven(a / 1_000_000, 2).toFixed(2)}m`
  if (a >= 1_000) return `${sign}${symbol}${roundHalfEven(a / 1_000, 0).toFixed(0)}k`
  return `${sign}${symbol}${roundHalfEven(a, 0).toFixed(0)}`
}

export const pct = (v: number, dp = 1) => `${roundHalfEven(v * 100, dp).toFixed(dp)}%`

export const VIOLATION_LABELS: Record<string, string> = {
  capital_budget: 'Exceeds capital budget',
  risk_appetite_p95: 'Exceeds risk appetite (P95 loss)',
}

export function violationLabel(v: string): string {
  if (VIOLATION_LABELS[v]) return VIOLATION_LABELS[v]
  if (v.startsWith('requires:')) return `Requires ${v.split('->')[1]}`
  if (v.startsWith('excludes:')) return `Cannot be combined (${v.slice(9).replace('<->', ' and ')})`
  return v
}
