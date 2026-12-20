/**
 * Financial data environment for Lumina F: imported trial balances, a chart of
 * accounts mapped to standard lines, and historical statements built from them.
 *
 * Conventions
 * - Each row of an import is one account balance in a period-end trial
 *   balance: amount = debit − credit, in the file's currency and scale.
 * - Balance sheet accounts hold cumulative balances. Profit and loss accounts
 *   hold either the period's own amounts or year-to-date amounts, as stated
 *   by the user. Year-to-date figures are turned into period figures by
 *   deducting the previous period of the same financial year.
 * - Periods are written 2025 (financial year), 2025-Q1 (quarter of financial
 *   year 2025) or 2025-03 (calendar month). A financial year is named by the
 *   calendar year in which it ends. One dataset uses one period type.
 * - Closing retained earnings = retained earnings account + dividends account
 *   + profit and loss accounts in the same trial balance, so a balanced trial
 *   balance with every account mapped gives a balanced balance sheet.
 * - Currency translation uses one rate per currency and period for every
 *   balance and flow (closing rate method). A separate translation reserve is
 *   not calculated, and intercompany balances are not eliminated.
 *
 * Nothing is inferred silently: unmapped accounts, trial balances that do not
 * balance, missing rates, missing periods and year-to-date figures that cannot
 * be converted are reported by the checks and keep a period out of annual
 * totals.
 */
import { z } from 'zod'
import { currencies, type Drivers, type Opening, type StatementsModel } from './statements'
import type { ReadCell } from './xlsx'

// ---------------------------------------------------------------- lines

export const lineDefs = {
  'Revenue': 'pl', 'Other operating income': 'pl', 'Cost of sales': 'pl', 'Operating costs': 'pl',
  'Depreciation and amortisation': 'pl', 'Interest expense': 'pl', 'Interest income': 'pl', 'Tax': 'pl',
  'Cash': 'asset', 'Receivables': 'asset', 'Inventory': 'asset', 'Property, plant and equipment': 'asset', 'Other assets': 'asset',
  'Payables': 'liability', 'Debt': 'liability', 'Other liabilities': 'liability',
  'Share capital': 'equity', 'Retained earnings': 'equity', 'Dividends': 'equity',
} as const
export type LineName = keyof typeof lineDefs
export const lineNames = Object.keys(lineDefs) as LineName[]

export const scales = { units: 1, thousands: 1e3, millions: 1e6 } as const
export type Scale = keyof typeof scales
export const bases = ['Period only', 'Year to date'] as const

// ---------------------------------------------------------------- schema

const periodPattern = /^(\d{4})(?:-Q([1-4])|-(0[1-9]|1[0-2]))?$/
const code = z.string().trim().min(1).max(40)
const currencyCode = z.string().regex(/^[A-Z]{3}$/, 'Use a three-letter currency code')
const period = z.string().regex(periodPattern, 'Use 2025, 2025-Q1 or 2025-03')

export const accountSchema = z.object({ code, name: z.string().max(120), line: z.enum(lineNames as [LineName, ...LineName[]]).nullable() })
export const entrySchema = z.object({ period, unit: z.string().trim().min(1).max(60), account: code, currency: currencyCode, amount: z.number().finite() })
export const rateSchema = z.object({ currency: currencyCode, period, rate: z.number().finite().positive() })
/** Stored form: one trial balance per period, unit and currency, keyed by account code. Compact enough to fit a saved version. */
export const balanceGroupSchema = z.object({ period, unit: z.string().trim().min(1).max(60), currency: currencyCode, amounts: z.record(code, z.number().finite()) })
export const auditSchema = z.object({ at: z.string(), action: z.string().max(40), detail: z.string().max(400) })

export const ledgerSchema = z.object({
  currency: z.enum(currencies),
  scale: z.enum(['units', 'thousands', 'millions']),
  yearStart: z.number().int().min(1).max(12),
  basis: z.enum(bases),
  accounts: z.array(accountSchema).max(2000),
  balances: z.array(balanceGroupSchema).max(2000),
  rates: z.array(rateSchema).max(600),
  audit: z.array(auditSchema).max(500),
}).superRefine((l, ctx) => {
  const codes = new Set<string>()
  l.accounts.forEach((a, i) => { if (codes.has(a.code)) ctx.addIssue({ code: 'custom', path: ['accounts', i, 'code'], message: 'Duplicate account ' + a.code }); codes.add(a.code) })
  const keys = new Set<string>()
  const kinds = new Set<Frequency>()
  let count = 0
  l.balances.forEach((g, i) => {
    for (const a of Object.keys(g.amounts)) if (!codes.has(a)) ctx.addIssue({ code: 'custom', path: ['balances', i, 'amounts', a], message: 'Account ' + a + ' is not in the chart of accounts' })
    count += Object.keys(g.amounts).length
    const k = [g.period, g.unit, g.currency].join(' · ')
    if (keys.has(k)) ctx.addIssue({ code: 'custom', path: ['balances', i], message: 'Duplicate trial balance ' + k })
    keys.add(k)
    kinds.add(frequencyOf(g.period))
  })
  if (count > maxBalances) ctx.addIssue({ code: 'custom', path: ['balances'], message: 'More than ' + maxBalances + ' balances' })
  if (kinds.size > 1) ctx.addIssue({ code: 'custom', path: ['balances'], message: 'Trial balances mix period types' })
  const rateKeys = new Set<string>()
  l.rates.forEach((r, i) => { const k = r.currency + '|' + r.period; if (rateKeys.has(k)) ctx.addIssue({ code: 'custom', path: ['rates', i], message: 'Duplicate rate' }); rateKeys.add(k) })
})

export type Account = z.infer<typeof accountSchema>
export type Entry = z.infer<typeof entrySchema>
export type Rate = z.infer<typeof rateSchema>
export type Ledger = z.infer<typeof ledgerSchema>
export type BalanceGroup = z.infer<typeof balanceGroupSchema>

export const maxBalances = 10000

const flat = new WeakMap<BalanceGroup[], Entry[]>()
/** Every balance as a flat entry. */
export function entriesOf(l: Pick<Ledger, 'balances'>): Entry[] {
  let out = flat.get(l.balances)
  if (!out) { out = l.balances.flatMap(g => Object.entries(g.amounts).map(([account, amount]) => ({ period: g.period, unit: g.unit, currency: g.currency, account, amount }))); flat.set(l.balances, out) }
  return out
}
export function groupEntries(entries: Entry[]): BalanceGroup[] {
  const groups = new Map<string, BalanceGroup>()
  for (const e of entries) {
    const k = e.period + '|' + e.unit + '|' + e.currency
    const g = groups.get(k) ?? { period: e.period, unit: e.unit, currency: e.currency, amounts: {} }
    g.amounts[e.account] = e.amount
    groups.set(k, g)
  }
  return [...groups.values()]
}

export function emptyLedger(currency: Ledger['currency'] = 'GBP'): Ledger {
  return { currency, scale: 'thousands', yearStart: 1, basis: 'Period only', accounts: [], balances: [], rates: [], audit: [] }
}

const entryKey = (e: Pick<Entry, 'period' | 'unit' | 'account' | 'currency'>) => [e.period, e.unit, e.account, e.currency].join(' · ')

// ---------------------------------------------------------------- periods

export type Frequency = 'Annual' | 'Quarterly' | 'Monthly'
export function frequencyOf(p: string): Frequency { return p.includes('-Q') ? 'Quarterly' : p.length === 7 ? 'Monthly' : 'Annual' }
export const periodsPerYear: Record<Frequency, number> = { Annual: 1, Quarterly: 4, Monthly: 12 }

/** Financial year and position within it (1-based). */
export function fiscal(p: string, yearStart: number): { year: number; index: number } {
  const m = periodPattern.exec(p)
  if (!m) throw new Error('Invalid period ' + p)
  const y = Number(m[1])
  if (m[2]) return { year: y, index: Number(m[2]) }
  if (m[3]) { const month = Number(m[3]); return { year: yearStart === 1 || month < yearStart ? y : y + 1, index: (month - yearStart + 12) % 12 + 1 } }
  return { year: y, index: 1 }
}
const order = (p: string, yearStart: number) => { const f = fiscal(p, yearStart); return f.year * 12 + f.index }

/** Every period from first to last inclusive, in order. */
export function periodRange(first: string, last: string, yearStart: number): string[] {
  const kind = frequencyOf(first), out: string[] = []
  const a = fiscal(first, yearStart), b = fiscal(last, yearStart)
  const per = periodsPerYear[kind]
  for (let y = a.year; y <= b.year; y++) for (let i = 1; i <= per; i++) {
    if (y === a.year && i < a.index || y === b.year && i > b.index) continue
    if (kind === 'Annual') out.push(String(y))
    else if (kind === 'Quarterly') out.push(y + '-Q' + i)
    else { const month = (yearStart - 1 + i - 1) % 12 + 1; const cal = yearStart === 1 || month < yearStart ? y : y - 1; out.push(cal + '-' + String(month).padStart(2, '0')) }
  }
  return out
}

export function sortPeriods(ps: Iterable<string>, yearStart: number): string[] {
  return [...new Set(ps)].sort((a, b) => order(a, yearStart) - order(b, yearStart))
}

// ---------------------------------------------------------------- import

export interface ImportResult {
  entries: Entry[]
  accounts: { code: string; name: string }[]
  periods: string[]
  units: string[]
  notes: string[]
  errors: string[]
}

const norm = (h: string) => h.trim().toLowerCase().replace(/[\s-]+/g, '_')
const required = ['period', 'account_code'] as const
const optional = ['business_unit', 'account_name', 'currency', 'debit', 'credit', 'amount'] as const
export const importColumns = ['period', 'business_unit', 'account_code', 'account_name', 'debit', 'credit', 'currency'] as const

type Raw = string | ReadCell
const asText = (c: Raw | undefined) => { const v = typeof c === 'object' && c !== null ? c.value : c; return v === null || v === undefined ? '' : String(v).trim() }

/** Parses a number written plainly, with comma thousands separators, or negative in parentheses. Blank is null. */
export function parseAmount(c: Raw | undefined): number | null | 'invalid' {
  const v = typeof c === 'object' && c !== null ? c.value : c
  if (typeof v === 'number') return Number.isFinite(v) ? v : 'invalid'
  const s = (v ?? '').toString().trim()
  if (s === '') return null
  const neg = /^\(.*\)$/.test(s)
  const body = (neg ? s.slice(1, -1) : s).trim()
  if (!/^-?(\d+|\d{1,3}(,\d{3})+)(\.\d+)?$/.test(body)) return 'invalid'
  const n = Number(body.replace(/,/g, ''))
  return neg ? -n : n
}

/**
 * Reads a trial balance from rows (CSV text cells or workbook cells). Every
 * row is validated before anything is accepted; a file with any error yields
 * no entries.
 */
export function readTrialBalance(rows: Raw[][], reporting: string, firstRow = 1): ImportResult {
  const result: ImportResult = { entries: [], accounts: [], periods: [], units: [], notes: [], errors: [] }
  const nonEmpty = rows.map((r, i) => ({ r, line: i + firstRow })).filter(x => x.r.some(c => asText(c) !== ''))
  if (!nonEmpty.length) { result.errors.push('The file has no rows.'); return result }
  const header = nonEmpty[0].r.map(c => norm(asText(c)))
  const col = (name: string) => header.indexOf(name)
  const missing: string[] = required.filter(c => col(c) < 0)
  const hasDC = col('debit') >= 0 || col('credit') >= 0, hasAmount = col('amount') >= 0
  if (!hasDC && !hasAmount) missing.push('debit and credit, or amount')
  if (missing.length) { result.errors.push('Missing columns: ' + missing.join(', ') + '. Download the template to see the expected layout.'); return result }
  if (hasDC && hasAmount) { result.errors.push('Use either debit and credit columns or one amount column, not both.'); return result }
  const dupHeads = header.filter((h, i) => h && header.indexOf(h) !== i)
  if (dupHeads.length) { result.errors.push('Repeated columns: ' + [...new Set(dupHeads)].join(', ')); return result }
  const ignored = header.filter(h => h && !(required as readonly string[]).includes(h) && !(optional as readonly string[]).includes(h))
  if (ignored.length) result.notes.push('Columns not used: ' + ignored.join(', ') + '.')
  if (col('business_unit') < 0) result.notes.push('No business_unit column: every row is assigned to "Whole business".')

  const seen = new Map<string, number>()
  const names = new Map<string, string>()
  let dates = 0
  for (const { r, line } of nonEmpty.slice(1)) {
    const at = (name: string) => { const i = col(name); return i < 0 ? undefined : r[i] }
    const errs: string[] = []
    let p = asText(at('period'))
    const pc = at('period')
    if (typeof pc === 'object' && pc?.date && typeof pc.value === 'number') {
      const d = new Date(Math.round((pc.value - 25569) * 86400000)).toISOString()
      p = d.slice(0, 7); dates++
    } else if (typeof pc === 'object' && typeof pc?.value === 'number' && Number.isInteger(pc.value)) p = String(pc.value)
    if (!periodPattern.test(p)) errs.push(`period "${p}" is not 2025, 2025-Q1 or 2025-03`)
    const account = asText(at('account_code'))
    if (!account) errs.push('account_code is blank')
    else if (account.length > 40) errs.push('account_code is longer than 40 characters')
    const unit = asText(at('business_unit')) || 'Whole business'
    if (unit.length > 60) errs.push('business_unit is longer than 60 characters')
    const cur = (asText(at('currency')) || reporting).toUpperCase()
    if (!/^[A-Z]{3}$/.test(cur)) errs.push(`currency "${cur}" is not a three-letter code`)
    let amount = 0
    if (hasAmount) {
      const a = parseAmount(at('amount'))
      if (a === 'invalid') errs.push(`amount "${asText(at('amount'))}" is not a number`)
      else if (a === null) errs.push('amount is blank')
      else amount = a
    } else {
      const d = parseAmount(at('debit')), c = parseAmount(at('credit'))
      if (d === 'invalid') errs.push(`debit "${asText(at('debit'))}" is not a number`)
      if (c === 'invalid') errs.push(`credit "${asText(at('credit'))}" is not a number`)
      if (typeof d === 'number' && d < 0) errs.push('debit is negative; enter credits in the credit column')
      if (typeof c === 'number' && c < 0) errs.push('credit is negative; enter debits in the debit column')
      if (d === null && c === null) errs.push('debit and credit are both blank')
      amount = (typeof d === 'number' ? d : 0) - (typeof c === 'number' ? c : 0)
    }
    if (errs.length) { result.errors.push(`Row ${line}: ` + errs.join('; ') + '.'); continue }
    const name = asText(at('account_name'))
    if (names.has(account) && name && names.get(account) !== name) result.notes.push(`Row ${line}: account ${account} is named "${name}" here and "${names.get(account) ?? ''}" earlier; the first name is kept.`)
    else if (!names.has(account) || !names.get(account)) names.set(account, name)
    const entry: Entry = { period: p, unit, account, currency: cur, amount: Math.round(amount * 1e6) / 1e6 }
    const key = entryKey(entry)
    if (seen.has(key)) { result.errors.push(`Row ${line} repeats row ${seen.get(key) ?? ''} (${key}).`); continue }
    seen.set(key, line)
    result.entries.push(entry)
  }
  if (result.entries.length > maxBalances) result.errors.push('The file has more than 10,000 balances.')
  const kinds = new Set(result.entries.map(e => frequencyOf(e.period)))
  if (kinds.size > 1) result.errors.push('The file mixes period types (' + [...kinds].join(', ') + '). Use one type per dataset.')
  if (dates) result.notes.push(`${dates} period cell${dates > 1 ? 's were' : ' was'} stored as an Excel date and read as the month of that date (for example 31/03/2025 as 2025-03).`)
  if (result.errors.length) { result.entries = []; return result }
  if (!result.entries.length) { result.errors.push('The file has a header but no balances.'); return result }
  result.accounts = [...names].map(([c, n]) => ({ code: c, name: n }))
  result.periods = [...new Set(result.entries.map(e => e.period))]
  result.units = [...new Set(result.entries.map(e => e.unit))]
  return result
}

/**
 * Adds an import to the ledger. Periods already held for the same business
 * unit are refused unless `replace` is set, in which case those periods are
 * removed first. Returns the new ledger or an error.
 */
export function applyImport(l: Ledger, r: ImportResult, source: string, at: string, replace: boolean): { ledger: Ledger; error?: string } {
  const held = entriesOf(l)
  const kinds = new Set([...held, ...r.entries].map(e => frequencyOf(e.period)))
  if (kinds.size > 1) return { ledger: l, error: 'The file uses ' + frequencyOf(r.entries[0].period).toLowerCase() + ' periods but the dataset holds ' + frequencyOf(held[0].period).toLowerCase() + ' periods.' }
  const incoming = new Set(r.entries.map(e => e.period + '|' + e.unit))
  const overlap = sortPeriods(held.filter(e => incoming.has(e.period + '|' + e.unit)).map(e => e.period), l.yearStart)
  if (overlap.length && !replace) return { ledger: l, error: 'The dataset already holds ' + overlap.join(', ') + ' for the same business units. Choose to replace those periods or remove them first.' }
  if (held.length - held.filter(e => incoming.has(e.period + '|' + e.unit)).length + r.entries.length > maxBalances) return { ledger: l, error: 'The dataset would hold more than 10,000 balances.' }
  const known = new Map(l.accounts.map(a => [a.code, a]))
  const added = r.accounts.filter(a => !known.has(a.code))
  if (known.size + added.length > 2000) return { ledger: l, error: 'The chart of accounts would hold more than 2,000 accounts.' }
  const entries = [...held.filter(e => !incoming.has(e.period + '|' + e.unit)), ...r.entries]
  const periods = sortPeriods(r.periods, l.yearStart)
  const detail = `${source}: ${r.entries.length} balances, ${periods[0]} to ${periods[periods.length - 1]}, ${r.units.length} business unit${r.units.length > 1 ? 's' : ''}` +
    (added.length ? `, ${added.length} new account${added.length > 1 ? 's' : ''}` : '') + (overlap.length ? `; replaced ${overlap.join(', ')}` : '')
  return { ledger: {
    ...l,
    accounts: [...l.accounts, ...added.map(a => ({ code: a.code, name: a.name, line: null }))],
    balances: groupEntries(entries),
    audit: log(l.audit, at, overlap.length ? 'Replaced periods' : 'Imported', detail),
  } }
}

export function log(audit: Ledger['audit'], at: string, action: string, detail: string): Ledger['audit'] {
  return [...audit, { at, action, detail: detail.slice(0, 400) }].slice(-500)
}

// ---------------------------------------------------------------- mapping file

export const mappingColumns = ['account_code', 'account_name', 'line'] as const

/** Reads account_code, account_name, line. Lines must match the standard names exactly (case ignored). */
export function readMapping(rows: Raw[][]): { mapping: { code: string; name: string; line: LineName | null }[]; errors: string[] } {
  const body = rows.filter(r => r.some(c => asText(c) !== ''))
  if (!body.length) return { mapping: [], errors: ['The file has no rows.'] }
  const header = body[0].map(c => norm(asText(c)))
  const missing = mappingColumns.filter(c => !header.includes(c))
  if (missing.length) return { mapping: [], errors: ['Missing columns: ' + missing.join(', ')] }
  const errors: string[] = [], mapping: { code: string; name: string; line: LineName | null }[] = [], seen = new Set<string>()
  body.slice(1).forEach((r, i) => {
    const get = (c: string) => asText(r[header.indexOf(c)])
    const c = get('account_code'), lineText = get('line')
    const line = lineText ? lineNames.find(n => n.toLowerCase() === lineText.toLowerCase()) : null
    if (!c) errors.push(`Row ${i + 2}: account_code is blank.`)
    else if (seen.has(c)) errors.push(`Row ${i + 2}: account ${c} appears twice.`)
    else if (line === undefined) errors.push(`Row ${i + 2}: "${lineText}" is not a standard line.`)
    else { seen.add(c); mapping.push({ code: c, name: get('account_name'), line }) }
  })
  return errors.length ? { mapping: [], errors } : { mapping, errors }
}

// ---------------------------------------------------------------- statements

export interface PeriodFigures {
  period: string
  year: number
  index: number
  units: number
  revenue: number; otherIncome: number; costOfSales: number; grossProfit: number; opex: number; ebitda: number
  depreciation: number; ebit: number; interestExpense: number; interestIncome: number; profitBeforeTax: number; tax: number; netIncome: number
  dividends: number
  cash: number; receivables: number; inventory: number; ppe: number; otherAssets: number; totalAssets: number
  payables: number; debt: number; otherLiabilities: number; shareCapital: number; retainedEarnings: number; totalLiabilitiesAndEquity: number
  unmapped: number
  /** Accounts with a non-zero balance in the period that are not mapped to a line. */
  unmappedAccounts: number
  balanceCheck: number
  /** False when profit and loss for the period cannot be stated (year to date without the previous period, or a missing rate). */
  plComplete: boolean
  issues: string[]
}

type Sums = Record<LineName, number> & { unmapped: number }
const zero = (): Sums => ({ ...Object.fromEntries(lineNames.map(n => [n, 0])), unmapped: 0 } as Sums)

/** Sums translated balances by line for each period over the selected units. */
function sumByPeriod(l: Ledger, units: string[] | null) {
  const lines = new Map(l.accounts.map(a => [a.code, a.line]))
  const rate = new Map(l.rates.map(r => [r.currency + '|' + r.period, r.rate]))
  const out = new Map<string, { sums: Sums; units: Set<string>; missing: Set<string>; unmapped: Set<string> }>()
  for (const e of entriesOf(l)) {
    if (units && !units.includes(e.unit)) continue
    const slot = out.get(e.period) ?? { sums: zero(), units: new Set<string>(), missing: new Set<string>(), unmapped: new Set<string>() }
    out.set(e.period, slot)
    slot.units.add(e.unit)
    const fx = e.currency === l.currency ? 1 : rate.get(e.currency + '|' + e.period)
    if (fx === undefined) { slot.missing.add(e.currency); continue }
    const line = lines.get(e.account) ?? null
    if (line) slot.sums[line] += e.amount * fx
    else { slot.sums.unmapped += e.amount * fx; if (e.amount !== 0) slot.unmapped.add(e.account) }
  }
  return out
}

const plOf = (s: Sums) => ({
  revenue: -s['Revenue'], otherIncome: -s['Other operating income'], costOfSales: s['Cost of sales'], opex: s['Operating costs'],
  depreciation: s['Depreciation and amortisation'], interestExpense: s['Interest expense'], interestIncome: -s['Interest income'], tax: s['Tax'],
})

export function periodStatements(l: Ledger, units: string[] | null = null): PeriodFigures[] {
  const byPeriod = sumByPeriod(l, units)
  const periods = sortPeriods(byPeriod.keys(), l.yearStart)
  const r6 = (n: number) => Math.round(n * 1e6) / 1e6
  return periods.map((p, j) => {
    const { sums, units: present, missing, unmapped } = byPeriod.get(p) as NonNullable<ReturnType<typeof byPeriod.get>>
    const f = fiscal(p, l.yearStart)
    const issues: string[] = []
    if (missing.size) issues.push('No rate for ' + [...missing].join(', ') + ' in ' + p)
    let pl = plOf(sums)
    let plComplete = !missing.size
    if (l.basis === 'Year to date' && f.index > 1 && frequencyOf(p) !== 'Annual') {
      const prev = periods[j - 1]
      const pf = prev ? fiscal(prev, l.yearStart) : null
      if (!prev || !pf || pf.year !== f.year || pf.index !== f.index - 1) { plComplete = false; issues.push('Year-to-date figures need the previous period of the same financial year') }
      else {
        const before = plOf(byPeriod.get(prev)?.sums ?? zero())
        if (byPeriod.get(prev)?.missing.size) { plComplete = false; issues.push('Previous period has a missing rate') }
        pl = Object.fromEntries(Object.entries(pl).map(([k, v]) => [k, v - before[k as keyof typeof before]])) as typeof pl
      }
    }
    const grossProfit = pl.revenue - pl.costOfSales
    const ebitda = grossProfit + pl.otherIncome - pl.opex
    const ebit = ebitda - pl.depreciation
    const profitBeforeTax = ebit - pl.interestExpense + pl.interestIncome
    const netIncome = profitBeforeTax - pl.tax
    const tbProfit = -(['Revenue', 'Other operating income', 'Cost of sales', 'Operating costs', 'Depreciation and amortisation', 'Interest expense', 'Interest income', 'Tax'] as LineName[]).reduce((s, n) => s + sums[n], 0)
    const cash = sums['Cash'], receivables = sums['Receivables'], inventory = sums['Inventory'], ppe = sums['Property, plant and equipment'], otherAssets = sums['Other assets']
    const payables = -sums['Payables'], debt = -sums['Debt'], otherLiabilities = -sums['Other liabilities'], shareCapital = -sums['Share capital']
    const retainedEarnings = -sums['Retained earnings'] - sums['Dividends'] + tbProfit
    const totalAssets = cash + receivables + inventory + ppe + otherAssets
    const totalLiabilitiesAndEquity = payables + debt + otherLiabilities + shareCapital + retainedEarnings
    const balanceCheck = totalAssets - totalLiabilitiesAndEquity
    if (unmapped.size) issues.push(unmapped.size + ' unmapped account' + (unmapped.size === 1 ? '' : 's') + ', net ' + r6(sums.unmapped).toFixed(2))
    return {
      period: p, year: f.year, index: f.index, units: present.size,
      revenue: r6(pl.revenue), otherIncome: r6(pl.otherIncome), costOfSales: r6(pl.costOfSales), grossProfit: r6(grossProfit), opex: r6(pl.opex), ebitda: r6(ebitda),
      depreciation: r6(pl.depreciation), ebit: r6(ebit), interestExpense: r6(pl.interestExpense), interestIncome: r6(pl.interestIncome), profitBeforeTax: r6(profitBeforeTax),
      tax: r6(pl.tax), netIncome: r6(netIncome), dividends: r6(sums['Dividends']),
      cash: r6(cash), receivables: r6(receivables), inventory: r6(inventory), ppe: r6(ppe), otherAssets: r6(otherAssets), totalAssets: r6(totalAssets),
      payables: r6(payables), debt: r6(debt), otherLiabilities: r6(otherLiabilities), shareCapital: r6(shareCapital), retainedEarnings: r6(retainedEarnings),
      totalLiabilitiesAndEquity: r6(totalLiabilitiesAndEquity), unmapped: r6(sums.unmapped), unmappedAccounts: unmapped.size, balanceCheck: r6(balanceCheck), plComplete, issues,
    }
  })
}

export interface YearFigures extends Omit<PeriodFigures, 'period' | 'index' | 'issues' | 'plComplete' | 'unmappedAccounts'> {
  /** True when no period of the year holds an unmapped account. */
  mapped: boolean
  /** Periods held out of the periods in the financial year. */
  periods: number
  complete: boolean
  lastPeriod: string
}

/**
 * Financial-year totals: flows summed over the year's periods, balances taken
 * from its last period. A year is complete only when every period is present
 * with complete profit and loss.
 */
export function annualStatements(l: Ledger, units: string[] | null = null): YearFigures[] {
  const ps = periodStatements(l, units)
  const years = [...new Set(ps.map(p => p.year))]
  const flows = ['revenue', 'otherIncome', 'costOfSales', 'grossProfit', 'opex', 'ebitda', 'depreciation', 'ebit', 'interestExpense', 'interestIncome', 'profitBeforeTax', 'tax', 'netIncome'] as const
  return years.map(y => {
    const inYear = ps.filter(p => p.year === y)
    const last = inYear[inYear.length - 1]
    const per = periodsPerYear[frequencyOf(last.period)]
    const complete = inYear.length === per && inYear.every(p => p.plComplete)
    const sum = Object.fromEntries(flows.map(k => [k, Math.round(inYear.reduce((s, p) => s + p[k], 0) * 1e6) / 1e6])) as Record<typeof flows[number], number>
    const { period: _p, index: _i, issues: _is, plComplete: _pc, unmappedAccounts: _u, ...balances } = last
    return { ...balances, ...sum, year: y, periods: inYear.length, complete, mapped: inYear.every(p => p.unmappedAccounts === 0), lastPeriod: last.period }
  })
}

// ---------------------------------------------------------------- checks

export interface LedgerChecks {
  frequency: Frequency | null
  periods: string[]
  units: string[]
  /** Trial balances whose debits and credits differ, by period, unit and currency (file units). */
  unbalanced: { period: string; unit: string; currency: string; difference: number }[]
  unmapped: { code: string; name: string; balance: number }[]
  missingRates: { currency: string; period: string }[]
  /** Periods missing between a unit's first and last period. */
  gaps: { unit: string; periods: string[] }[]
  /** Periods whose profit and loss cannot be stated. */
  incompletePl: string[]
  issues: number
}

export function checkLedger(l: Ledger): LedgerChecks {
  const periods = sortPeriods(entriesOf(l).map(e => e.period), l.yearStart)
  const units = [...new Set(entriesOf(l).map(e => e.unit))].sort()
  const tb = new Map<string, number>()
  for (const e of entriesOf(l)) { const k = e.period + '|' + e.unit + '|' + e.currency; tb.set(k, (tb.get(k) ?? 0) + e.amount) }
  const unbalanced = [...tb].filter(([, d]) => Math.abs(d) > 0.005).map(([k, d]) => { const [period, unit, currency] = k.split('|'); return { period, unit, currency, difference: Math.round(d * 100) / 100 } })
  const mapped = new Map(l.accounts.map(a => [a.code, a]))
  const balances = new Map<string, number>()
  for (const e of entriesOf(l)) if (!mapped.get(e.account)?.line) balances.set(e.account, (balances.get(e.account) ?? 0) + Math.abs(e.amount))
  const unmapped = [...balances].map(([c, b]) => ({ code: c, name: mapped.get(c)?.name ?? '', balance: Math.round(b * 100) / 100 }))
  const rates = new Set(l.rates.map(r => r.currency + '|' + r.period))
  const need = new Set(entriesOf(l).filter(e => e.currency !== l.currency).map(e => e.currency + '|' + e.period))
  const missingRates = [...need].filter(k => !rates.has(k)).map(k => { const [currency, period] = k.split('|'); return { currency, period } })
  const gaps = units.map(u => {
    const held = sortPeriods(entriesOf(l).filter(e => e.unit === u).map(e => e.period), l.yearStart)
    const range = held.length ? periodRange(held[0], held[held.length - 1], l.yearStart) : []
    return { unit: u, periods: range.filter(p => !held.includes(p)) }
  }).filter(g => g.periods.length)
  const incompletePl = periodStatements(l).filter(p => !p.plComplete).map(p => p.period)
  return {
    frequency: periods.length ? frequencyOf(periods[0]) : null, periods, units, unbalanced, unmapped, missingRates, gaps, incompletePl,
    issues: unbalanced.length + unmapped.length + missingRates.length + gaps.length + incompletePl.length,
  }
}

// ---------------------------------------------------------------- forecast seed

export interface SeedField { key: keyof Drivers; label: string; value: number | null; derivation: string; reason?: string; preselect: boolean }
export interface ForecastSeed {
  year: number
  firstYear: number
  opening: Partial<Opening>
  openingProblems: string[]
  /** Other assets less other liabilities, which the forecast has no line for (millions). */
  otherNet: number
  drivers: SeedField[]
}

/** Starting point for the forecast from the latest complete financial year with every account mapped, in millions. */
export function forecastSeed(l: Ledger, units: string[] | null = null): ForecastSeed | null {
  const years = annualStatements(l, units).filter(y => y.complete && y.mapped)
  if (!years.length) return null
  const y = years[years.length - 1]
  const prior = years.find(p => p.year === y.year - 1) ?? null
  const k = scales[l.scale] / 1e6
  const m = (n: number) => Math.round(n * k * 1e4) / 1e4
  const round = (n: number) => Math.round(n * 100) / 100
  const openingProblems: string[] = []
  const opening: Partial<Opening> = {}
  const set = (key: keyof Opening, v: number, nonNegative = true) => {
    if (nonNegative && v < 0) openingProblems.push(key + ' is negative (' + m(v).toFixed(2) + ') and cannot be used')
    else opening[key] = m(v)
  }
  set('cash', y.cash, false); set('receivables', y.receivables); set('inventory', y.inventory); set('ppe', y.ppe)
  set('payables', y.payables); set('debt', y.debt); set('shareCapital', y.shareCapital, false); set('retainedEarnings', y.retainedEarnings, false)
  const field = (key: keyof Drivers, label: string, value: number | null, derivation: string, ok: [number, number], reason: string, preselect = true): SeedField =>
    value === null || !Number.isFinite(value) ? { key, label, value: null, derivation, reason, preselect: false }
      : value < ok[0] || value > ok[1] ? { key, label, value: round(value), derivation, reason: `Outside the forecast's range of ${ok[0]} to ${ok[1]}`, preselect: false }
        : { key, label, value: round(value), derivation, preselect }
  const fy = 'FY' + y.year
  const drivers: SeedField[] = [
    field('revenue', 'Last actual revenue', m(y.revenue), fy + ' revenue', [0, Infinity], ''),
    field('grossMargin', 'Gross margin', y.revenue > 0 ? y.grossProfit / y.revenue * 100 : null, fy + ' gross profit ÷ revenue', [-100, 100], 'Revenue is zero'),
    field('receivableDays', 'Receivable days', y.revenue > 0 ? y.receivables / y.revenue * 365 : null, 'Closing receivables ÷ ' + fy + ' revenue × 365', [0, 365], 'Revenue is zero'),
    field('inventoryDays', 'Inventory days', y.costOfSales > 0 ? y.inventory / y.costOfSales * 365 : null, 'Closing inventory ÷ ' + fy + ' cost of sales × 365', [0, 365], 'Cost of sales is zero'),
    field('payableDays', 'Payable days', y.costOfSales > 0 ? y.payables / y.costOfSales * 365 : null, 'Closing payables ÷ ' + fy + ' cost of sales × 365', [0, 365], 'Cost of sales is zero'),
    field('taxRate', 'Tax rate', y.profitBeforeTax > 0 ? y.tax / y.profitBeforeTax * 100 : null, fy + ' tax ÷ profit before tax', [0, 60], 'No profit before tax'),
    field('depreciationPct', 'Depreciation', prior && prior.ppe > 0 ? y.depreciation / prior.ppe * 100 : null, fy + ' depreciation ÷ FY' + (y.year - 1) + ' closing PP&E', [0, 100], prior ? 'Opening PP&E is zero' : 'Needs the previous complete year'),
    field('capexPct', 'Capital expenditure', prior && y.revenue > 0 ? (y.ppe - prior.ppe + y.depreciation) / y.revenue * 100 : null, '(Closing PP&E − opening PP&E + depreciation) ÷ revenue', [0, 100], prior ? 'Revenue is zero' : 'Needs the previous complete year'),
    field('interestRate', 'Interest on debt', prior && prior.debt > 0 ? y.interestExpense / prior.debt * 100 : null, fy + ' interest expense ÷ FY' + (y.year - 1) + ' closing debt', [0, 50], prior ? 'No opening debt' : 'Needs the previous complete year'),
    field('opexPct', 'Variable operating costs', y.revenue > 0 ? (y.opex - y.otherIncome) / y.revenue * 100 : null, '(Operating costs − other operating income) ÷ revenue, treating every operating cost as variable', [0, 200], 'Revenue is zero', false),
  ]
  return { year: y.year, firstYear: y.year + 1, opening, openingProblems, otherNet: m(y.otherAssets - y.otherLiabilities), drivers }
}

/** Applies the chosen parts of a seed to a forecast model. */
export function applySeed(model: StatementsModel, seed: ForecastSeed, chosen: (keyof Drivers)[], currency: StatementsModel['currency']): StatementsModel {
  const drivers = { ...model.drivers }
  for (const f of seed.drivers) if (f.value !== null && !f.reason && chosen.includes(f.key)) drivers[f.key] = f.value
  if (chosen.includes('opexPct')) drivers.fixedOpex = 0
  return { ...model, currency, firstYear: seed.firstYear, opening: { ...model.opening, ...seed.opening }, drivers }
}

// ---------------------------------------------------------------- summary for ONE

export interface LedgerSummary {
  currency: string
  scale: Scale
  frequency: Frequency | null
  periods: number
  firstPeriod: string | null
  lastPeriod: string | null
  units: number
  latestYear: { year: number; revenue: number; ebitda: number; netIncome: number; cash: number } | null
  issues: number
  unbalanced: number
  unmapped: number
  missingRates: number
  gaps: number
  incomplete: number
}

export function summariseLedger(l: Ledger): LedgerSummary {
  const c = checkLedger(l)
  const years = annualStatements(l).filter(y => y.complete && y.mapped)
  const y = years[years.length - 1]
  return {
    currency: l.currency, scale: l.scale, frequency: c.frequency, periods: c.periods.length,
    firstPeriod: c.periods[0] ?? null, lastPeriod: c.periods[c.periods.length - 1] ?? null, units: c.units.length,
    latestYear: y ? { year: y.year, revenue: y.revenue, ebitda: y.ebitda, netIncome: y.netIncome, cash: y.cash } : null,
    issues: c.issues, unbalanced: c.unbalanced.length, unmapped: c.unmapped.length, missingRates: c.missingRates.length, gaps: c.gaps.length, incomplete: c.incompletePl.length,
  }
}

export const scaleLabel = (l: { currency: string; scale: Scale }) => l.currency + (l.scale === 'units' ? '' : ' ' + l.scale)

// ---------------------------------------------------------------- templates and export

/** Illustrative template: two business units, one balanced trial balance each. */
export const templateRows: (string | number)[][] = [
  [...importColumns],
  ['2025', 'Example unit A', '4000', 'Sales', '', 1200, 'GBP'],
  ['2025', 'Example unit A', '5000', 'Cost of sales', 700, '', 'GBP'],
  ['2025', 'Example unit A', '6000', 'Operating costs', 300, '', 'GBP'],
  ['2025', 'Example unit A', '6500', 'Depreciation', 50, '', 'GBP'],
  ['2025', 'Example unit A', '1000', 'Bank', 180, '', 'GBP'],
  ['2025', 'Example unit A', '1100', 'Trade receivables', 200, '', 'GBP'],
  ['2025', 'Example unit A', '1500', 'Plant and equipment', 400, '', 'GBP'],
  ['2025', 'Example unit A', '2000', 'Trade payables', '', 130, 'GBP'],
  ['2025', 'Example unit A', '3000', 'Share capital', '', 100, 'GBP'],
  ['2025', 'Example unit A', '3100', 'Retained earnings', '', 400, 'GBP'],
  ['2025', 'Example unit B', '4000', 'Sales', '', 300, 'EUR'],
  ['2025', 'Example unit B', '5000', 'Cost of sales', 200, '', 'EUR'],
  ['2025', 'Example unit B', '1000', 'Bank', 150, '', 'EUR'],
  ['2025', 'Example unit B', '3000', 'Share capital', '', 50, 'EUR'],
]

const csvCell = (v: string | number) => {
  let s = String(v)
  if (typeof v === 'string' && /^\s*[=+@-]/.test(s) && !/^-?\d/.test(s)) s = "'" + s
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s
}
export const toCsvText = (rows: (string | number)[][]) => '\uFEFF' + rows.map(r => r.map(csvCell).join(',')).join('\r\n') + '\r\n'

export function exportEntries(l: Ledger): (string | number)[][] {
  const names = new Map(l.accounts.map(a => [a.code, a.name]))
  return [[...importColumns], ...entriesOf(l).map(e => [e.period, e.unit, e.account, names.get(e.account) ?? '', e.amount > 0 ? e.amount : '', e.amount < 0 ? -e.amount : '', e.currency])]
}

export function exportMapping(l: Ledger): (string | number)[][] {
  return [[...mappingColumns], ...l.accounts.map(a => [a.code, a.name, a.line ?? ''])]
}

// ---------------------------------------------------------------- edits with audit

export function mapAccount(l: Ledger, codeValue: string, line: LineName | null, at: string): Ledger {
  const a = l.accounts.find(x => x.code === codeValue)
  if (!a || a.line === line) return l
  return { ...l, accounts: l.accounts.map(x => x.code === codeValue ? { ...x, line } : x), audit: log(l.audit, at, 'Mapping', `${codeValue} ${a.name}: ${a.line ?? 'unmapped'} → ${line ?? 'unmapped'}`) }
}

/** Applies a mapping file to accounts already in the chart; codes not in the chart are reported, not added. */
export function applyMapping(l: Ledger, mapping: { code: string; line: LineName | null }[], source: string, at: string): { ledger: Ledger; changed: number; unknown: string[] } {
  const byCode = new Map(mapping.map(m => [m.code, m.line]))
  const known = new Set(l.accounts.map(a => a.code))
  const unknown = mapping.filter(m => !known.has(m.code)).map(m => m.code)
  let changed = 0
  const accounts = l.accounts.map(a => { const line = byCode.get(a.code); if (line === undefined || line === a.line) return a; changed++; return { ...a, line } })
  return { ledger: changed ? { ...l, accounts, audit: log(l.audit, at, 'Mapping imported', `${source}: ${changed} account${changed === 1 ? '' : 's'} changed`) } : l, changed, unknown }
}

export function setRate(l: Ledger, currency: string, periodValue: string, rate: number | null, at: string): Ledger {
  const prior = l.rates.find(r => r.currency === currency && r.period === periodValue)
  if ((prior?.rate ?? null) === rate) return l
  const rates = l.rates.filter(r => !(r.currency === currency && r.period === periodValue))
  if (rate !== null) rates.push({ currency, period: periodValue, rate })
  return { ...l, rates, audit: log(l.audit, at, 'Rate', `${currency} ${periodValue}: ${prior?.rate ?? 'none'} → ${rate ?? 'none'} ${l.currency} per ${currency}`) }
}

export function setSettings(l: Ledger, patch: Partial<Pick<Ledger, 'currency' | 'scale' | 'yearStart' | 'basis'>>, at: string): Ledger {
  const changes = (Object.keys(patch) as (keyof typeof patch)[]).filter(k => patch[k] !== undefined && patch[k] !== l[k])
  if (!changes.length) return l
  return { ...l, ...patch, audit: log(l.audit, at, 'Settings', changes.map(k => `${k}: ${String(l[k])} → ${String(patch[k])}`).join('; ')) }
}

/** Removes the trial balances of one period, for one business unit or all of them. Accounts left without balances stay in the chart. */
export function removePeriod(l: Ledger, periodValue: string, unit: string | null, at: string): Ledger {
  const keep = l.balances.filter(g => !(g.period === periodValue && (unit === null || g.unit === unit)))
  const removed = l.balances.length - keep.length
  if (!removed) return l
  const count = l.balances.filter(g => !keep.includes(g)).reduce((s, g) => s + Object.keys(g.amounts).length, 0)
  return { ...l, balances: keep, audit: log(l.audit, at, 'Removed period', `${periodValue}${unit ? ' for ' + unit : ''}: ${count} balances`) }
}
