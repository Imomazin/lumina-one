// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { readWorkbook, writeWorkbook, WorkbookError, crc32 } from './xlsx'
import {
  readTrialBalance, applyImport, emptyLedger, periodStatements, annualStatements, checkLedger, forecastSeed, applySeed,
  fiscal, periodRange, entriesOf, parseAmount, readMapping, ledgerSchema, templateRows, exportEntries, toCsvText, type Ledger, type LineName,
} from './ledger'
import { parseCsv } from './risk'
import { runStatements, sampleStatements, openingDifference } from './statements'
import { currentVersion, pillarVersions, versionLabel, type FinanceOutput } from '../pillarOutputs'

const fixture = (name: string) => new Uint8Array(readFileSync(join(__dirname, 'fixtures', name)))
const at = '2026-12-20T10:00:00Z'

const map: Record<string, LineName> = {
  '4000': 'Revenue', '5000': 'Cost of sales', '6000': 'Operating costs', '6500': 'Depreciation and amortisation', '7000': 'Interest expense', '8000': 'Tax',
  '1000': 'Cash', '1100': 'Receivables', '1200': 'Inventory', '1500': 'Property, plant and equipment', '1900': 'Other assets',
  '2000': 'Payables', '2500': 'Debt', '3000': 'Share capital', '3100': 'Retained earnings', '3200': 'Dividends',
}
const withMapping = (l: Ledger): Ledger => ({ ...l, accounts: l.accounts.map(a => ({ ...a, line: map[a.code] ?? null })) })

function load(csv: string, base: Ledger = emptyLedger(), replace = false): Ledger {
  const r = readTrialBalance(parseCsv(csv), base.currency)
  expect(r.errors).toEqual([])
  const out = applyImport(base, r, 'test.csv', at, replace)
  expect(out.error).toBeUndefined()
  return out.ledger
}

/** Two financial years for one unit, hand-built so that each trial balance balances. Amounts in millions. */
const twoYears = [
  'period,business_unit,account_code,account_name,debit,credit',
  '2024,Group,4000,Sales,,1000', '2024,Group,5000,Cost of sales,600,', '2024,Group,6000,Overheads,200,', '2024,Group,6500,Depreciation,50,',
  '2024,Group,7000,Interest,10,', '2024,Group,8000,Tax,35,', '2024,Group,1000,Bank,100,', '2024,Group,1100,Debtors,120,', '2024,Group,1200,Stock,60,',
  '2024,Group,1500,Plant,500,', '2024,Group,2000,Creditors,,90', '2024,Group,2500,Loan,,200', '2024,Group,3000,Share capital,,100', '2024,Group,3100,Retained earnings,,285',
  '2025,Group,4000,Sales,,1200', '2025,Group,5000,Cost of sales,700,', '2025,Group,6000,Overheads,250,', '2025,Group,6500,Depreciation,60,',
  '2025,Group,7000,Interest,12,', '2025,Group,8000,Tax,44,', '2025,Group,1000,Bank,128,', '2025,Group,1100,Debtors,146,', '2025,Group,1200,Stock,70,',
  '2025,Group,1500,Plant,540,', '2025,Group,2000,Creditors,,100', '2025,Group,2500,Loan,,180', '2025,Group,3000,Share capital,,100', '2025,Group,3100,Retained earnings,,390',
  '2025,Group,3200,Dividends paid,20,',
].join('\n')

describe('workbook reader', () => {
  it('reads a workbook written by openpyxl, choosing the trial balance sheet and reading date periods as months', async () => {
    const sheet = await readWorkbook(fixture('trial-balance.xlsx'), 'Trial balance')
    expect(sheet.name).toBe('Trial balance')
    expect(sheet.sheets).toEqual(['Notes', 'Trial balance'])
    const r = readTrialBalance(sheet.rows, 'GBP')
    expect(r.errors).toEqual([])
    expect(r.entries).toHaveLength(12)
    expect(r.periods).toEqual(['2025-01', '2025-02'])
    expect(r.notes.join(' ')).toMatch(/Columns not used: comment/)
    expect(r.notes.join(' ')).toMatch(/12 period cells were stored as an Excel date/)
    expect(r.entries.find(e => e.period === '2025-02' && e.account === '1000')?.amount).toBe(750)
  })

  it('reads the same workbook saved by LibreOffice with shared strings and compressed parts', async () => {
    const a = readTrialBalance((await readWorkbook(fixture('trial-balance.xlsx'), 'Trial balance')).rows, 'GBP')
    const b = readTrialBalance((await readWorkbook(fixture('trial-balance-libreoffice.xlsx'), 'Trial balance')).rows, 'GBP')
    expect(b.errors).toEqual([])
    expect(b.entries).toEqual(a.entries)
  })

  it('refuses formulas without a saved result, legacy files, damaged files and other content', async () => {
    await expect(readWorkbook(fixture('formula.xlsx'))).rejects.toThrow(/formula with no saved result/)
    await expect(readWorkbook(new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0, 0, 0, 0]))).rejects.toThrow(/older .xls/)
    await expect(readWorkbook(new TextEncoder().encode('period,account_code\n2025,4000'))).rejects.toThrow(WorkbookError)
    const good = writeWorkbook([{ name: 'S', rows: [['a', 1]] }])
    const bad = good.slice()
    const at = new TextDecoder('latin1').decode(bad).indexOf('<sheetData>')
    bad[at + 2] ^= 0xff
    await expect(readWorkbook(bad)).rejects.toThrow(/checksum/)
  })

  it('writes a workbook that reads back unchanged, with text periods kept as text', async () => {
    const rows = templateRows.map(r => r.map(c => c === '' ? null : c))
    const book = writeWorkbook([{ name: 'Trial balance', rows, textColumns: [0, 2], widths: [10, 20, 14, 28, 12, 12, 10] }, { name: 'Notes & <help>', rows: [['Amounts "as" entered']] }])
    const back = await readWorkbook(book, 'trial balance')
    expect(back.sheets).toEqual(['Trial balance', 'Notes & <help>'])
    expect(back.rows.map(r => r.map(c => c.value))).toEqual(rows.map(r => r.map(c => c ?? null)))
    expect((await readWorkbook(book, 'Notes & <help>')).rows[0][0].value).toBe('Amounts "as" entered')
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926)
  })
})

describe('trial balance import', () => {
  it('validates every row and imports nothing when any row is wrong', () => {
    const r = readTrialBalance(parseCsv([
      'period,account_code,debit,credit', '2025-13,4000,,10', '2025,,5,', '2025,4000,-5,', '2025,4000,abc,', '2025,5000,,', '2025,6000,1,',
    ].join('\n')), 'GBP')
    expect(r.entries).toEqual([])
    expect(r.errors).toEqual([
      'Row 2: period "2025-13" is not 2025, 2025-Q1 or 2025-03.',
      'Row 3: account_code is blank.',
      'Row 4: debit is negative; enter credits in the credit column.',
      'Row 5: debit "abc" is not a number.',
      'Row 6: debit and credit are both blank.',
    ])
  })

  it('reports missing columns, repeated balances and mixed period types', () => {
    expect(readTrialBalance(parseCsv('period,debit\n2025,1'), 'GBP').errors[0]).toMatch(/Missing columns: account_code/)
    expect(readTrialBalance(parseCsv('period,account_code,debit,credit,amount\n2025,1,1,,1'), 'GBP').errors[0]).toMatch(/not both/)
    expect(readTrialBalance(parseCsv('period,account_code,amount\n2025,1,5\n2025,1,6'), 'GBP').errors).toEqual(['Row 3 repeats row 2 (2025 · Whole business · 1 · GBP).'])
    expect(readTrialBalance(parseCsv('period,account_code,amount\n2025,1,5\n2025-Q1,1,6'), 'GBP').errors[0]).toMatch(/mixes period types/)
  })

  it('reads signed amounts, thousands separators and negatives in parentheses', () => {
    expect(parseAmount('1,234.50')).toBe(1234.5)
    expect(parseAmount('(1,000)')).toBe(-1000)
    expect(parseAmount('1.234,50')).toBe('invalid')
    expect(parseAmount('12,34')).toBe('invalid')
    expect(parseAmount('')).toBeNull()
    const r = readTrialBalance(parseCsv('period,account_code,amount,currency\n2025,4000,"(1,000)",usd'), 'GBP')
    expect(r.entries).toEqual([{ period: '2025', unit: 'Whole business', account: '4000', currency: 'USD', amount: -1000 }])
  })

  it('refuses periods already held unless replacing, and records each import in the audit trail', () => {
    const l = load(twoYears)
    const again = readTrialBalance(parseCsv(twoYears.split('\n').filter(x => !x.startsWith('2024')).join('\n').replace('1200', '1300')), 'GBP')
    expect(applyImport(l, again, 'again.csv', at, false).error).toMatch(/already holds 2025/)
    const replaced = applyImport(l, again, 'again.csv', at, true).ledger
    expect(entriesOf(replaced).filter(e => e.period === '2025')).toHaveLength(15)
    expect(entriesOf(replaced).find(e => e.period === '2025' && e.account === '4000')?.amount).toBe(-1300)
    expect(entriesOf(replaced).filter(e => e.period === '2024')).toHaveLength(14)
    expect(replaced.audit.map(a => a.action)).toEqual(['Imported', 'Replaced periods'])
    expect(replaced.audit[0].detail).toBe('test.csv: 29 balances, 2024 to 2025, 1 business unit, 15 new accounts')
    const quarterly = readTrialBalance(parseCsv('period,account_code,amount\n2026-Q1,4000,0'), 'GBP')
    expect(applyImport(l, quarterly, 'q.csv', at, false).error).toMatch(/quarterly periods but the dataset holds annual/)
  })

  it('reads a mapping file and rejects lines that are not standard', () => {
    expect(readMapping(parseCsv('account_code,account_name,line\n4000,Sales,revenue\n1000,Bank,')).mapping).toEqual([
      { code: '4000', name: 'Sales', line: 'Revenue' }, { code: '1000', name: 'Bank', line: null }])
    expect(readMapping(parseCsv('account_code,account_name,line\n4000,Sales,Turnover')).errors).toEqual(['Row 2: "Turnover" is not a standard line.'])
  })
})

describe('periods', () => {
  it('assigns months to financial years named by the year in which they end', () => {
    expect(fiscal('2025-04', 4)).toEqual({ year: 2026, index: 1 })
    expect(fiscal('2026-03', 4)).toEqual({ year: 2026, index: 12 })
    expect(fiscal('2025-03', 1)).toEqual({ year: 2025, index: 3 })
    expect(periodRange('2025-11', '2026-05', 4)).toEqual(['2025-11', '2025-12', '2026-01', '2026-02', '2026-03', '2026-04', '2026-05'])
    expect(periodRange('2025-Q3', '2026-Q2', 1)).toEqual(['2025-Q3', '2025-Q4', '2026-Q1', '2026-Q2'])
  })
})

describe('historical statements and checks', () => {
  it('builds balanced statements when every account is mapped', () => {
    const l = withMapping(load(twoYears))
    const [y24, y25] = annualStatements(l)
    expect(y24).toMatchObject({ year: 2024, complete: true, revenue: 1000, grossProfit: 400, ebitda: 200, ebit: 150, profitBeforeTax: 140, netIncome: 105, retainedEarnings: 390, balanceCheck: 0 })
    expect(y25).toMatchObject({ revenue: 1200, netIncome: 134, dividends: 20, retainedEarnings: 504, totalAssets: 884, totalLiabilitiesAndEquity: 884, balanceCheck: 0 })
    expect(checkLedger(l).issues).toBe(0)
  })

  it('reports unmapped accounts, unbalanced trial balances, gaps and missing rates', () => {
    const l = load(twoYears.replace('2025,Group,1000,Bank,128,', '2025,Group,1000,Bank,130,') + '\n2027,Group,4000,Sales,,10\n2027,Group,1000,Bank,10,\n2025,Paris,4000,Ventes,,50\n2025,Paris,1000,Banque,50,')
    const raw = readTrialBalance(parseCsv('period,business_unit,account_code,amount,currency\n2025,Paris,4000,-50,EUR\n2025,Paris,1000,50,EUR'), 'GBP')
    const fx = withMapping(applyImport(l, raw, 'paris.csv', at, true).ledger)
    const c = checkLedger(fx)
    expect(c.unbalanced).toEqual([{ period: '2025', unit: 'Group', currency: 'GBP', difference: 2 }])
    expect(c.gaps).toEqual([{ unit: 'Group', periods: ['2026'] }])
    expect(c.missingRates).toEqual([{ currency: 'EUR', period: '2025' }])
    const y = periodStatements(fx).find(p => p.period === '2025')
    expect(y?.plComplete).toBe(false)
    expect(y?.issues).toContain('No rate for EUR in 2025')
    expect(y?.balanceCheck).toBe(2)
    const unmapped = { ...fx, accounts: fx.accounts.map(a => a.code === '1200' ? { ...a, line: null } : a) }
    expect(checkLedger(unmapped).unmapped).toEqual([{ code: '1200', name: 'Stock', balance: 130 }])
    expect(periodStatements(unmapped).find(p => p.period === '2024')?.balanceCheck).toBe(-60)
  })

  it('translates foreign balances at the stated rate and keeps the trial balance balanced', () => {
    const l = withMapping(load('period,business_unit,account_code,amount,currency\n2025,Paris,4000,-100,EUR\n2025,Paris,1000,100,EUR\n2025,Leeds,4000,-40,GBP\n2025,Leeds,1000,40,GBP'))
    const fx = { ...l, rates: [{ currency: 'EUR', period: '2025', rate: 0.85 }] }
    const [p] = periodStatements(fx)
    expect(p).toMatchObject({ revenue: 125, cash: 125, retainedEarnings: 125, balanceCheck: 0, units: 2, plComplete: true })
    expect(periodStatements(fx, ['Paris'])[0].revenue).toBe(85)
    expect(checkLedger(fx).issues).toBe(0)
  })

  it('turns year-to-date figures into period figures and refuses when the previous period is missing', () => {
    const csv = (p: string, sales: number) => `${p},4000,${-sales}\n${p},1000,${sales}`
    const l = withMapping(load('period,account_code,amount\n' + [csv('2025-Q1', 100), csv('2025-Q2', 250), csv('2025-Q4', 600)].join('\n')))
    const ytd = { ...l, basis: 'Year to date' as const }
    const ps = periodStatements(ytd)
    expect(ps.map(p => [p.period, p.revenue, p.plComplete])).toEqual([['2025-Q1', 100, true], ['2025-Q2', 150, true], ['2025-Q4', 600, false]])
    expect(annualStatements(ytd)[0]).toMatchObject({ periods: 3, complete: false })
    expect(checkLedger(ytd).gaps).toEqual([{ unit: 'Whole business', periods: ['2025-Q3'] }])
  })

  it('totals complete quarters into the financial year', () => {
    const rows = ['2025-Q1', '2025-Q2', '2025-Q3', '2025-Q4'].map((p, i) => `${p},4000,-${100 + i}\n${p},1000,${100 + i}`)
    const [y] = annualStatements(withMapping(load('period,account_code,amount\n' + rows.join('\n'))))
    expect(y).toMatchObject({ year: 2025, complete: true, periods: 4, revenue: 406, cash: 103, lastPeriod: '2025-Q4' })
  })
})

describe('forecast seed', () => {
  it('derives the opening balance sheet and drivers from the latest complete year, stating each derivation', () => {
    const l = { ...withMapping(load(twoYears)), scale: 'millions' as const }
    const seed = forecastSeed(l)
    expect(seed?.year).toBe(2025)
    expect(seed?.opening).toEqual({ cash: 128, receivables: 146, inventory: 70, ppe: 540, payables: 100, debt: 180, shareCapital: 100, retainedEarnings: 504 })
    const v = Object.fromEntries(seed?.drivers.map(d => [d.key, d.value]) ?? [])
    expect(v).toEqual({ revenue: 1200, grossMargin: 41.67, receivableDays: 44.41, inventoryDays: 36.5, payableDays: 52.14, taxRate: 24.72, depreciationPct: 12, capexPct: 8.33, interestRate: 6, opexPct: 20.83 })
    expect(seed?.drivers.find(d => d.key === 'opexPct')?.preselect).toBe(false)
    const model = applySeed(sampleStatements(2026), seed!, seed!.drivers.filter(d => d.preselect).map(d => d.key), 'GBP')
    expect(model.firstYear).toBe(2026)
    expect(openingDifference(model.opening)).toBeCloseTo(0, 9)
    expect(model.drivers.revenue).toBe(1200)
    expect(model.drivers.opexPct).toBe(sampleStatements(2026).drivers.opexPct)
    expect(runStatements(model).balances).toBe(true)
  })

  it('converts the stated scale to millions and leaves out values it cannot derive', () => {
    const l = withMapping(load(twoYears.split('\n').filter(x => !x.startsWith('2024')).join('\n')))
    const seed = forecastSeed({ ...l, scale: 'thousands' })
    expect(seed?.opening.cash).toBe(0.128)
    expect(seed?.drivers.find(d => d.key === 'revenue')?.value).toBe(1.2)
    expect(seed?.drivers.find(d => d.key === 'depreciationPct')).toMatchObject({ value: null, reason: 'Needs the previous complete year', preselect: false })
    const negative = withMapping(load('period,account_code,amount\n2025,4000,-10\n2025,1000,1510\n2025,1100,-1500'))
    expect(forecastSeed(negative)?.openingProblems).toEqual(['receivables is negative (-1.50) and cannot be used'])
    expect(forecastSeed(emptyLedger())).toBeNull()
    const partly = { ...l, accounts: l.accounts.map(a => a.code === '1200' ? { ...a, line: null } : a) }
    expect(annualStatements(partly)[0]).toMatchObject({ complete: true, mapped: false })
    expect(forecastSeed(partly)).toBeNull()
  })
})

describe('finance versions with actuals', () => {
  const record = (values: Record<string, unknown>) => ({
    id: 'd1', name: 'FINANCE · v1', organization: 'Org', scenarioId: 'sc', status: 'Active' as const, history: [],
    evidence: [{ id: 'e1', title: versionLabel('finance'), url: '', notes: JSON.stringify({ version: 1, pillar: 'finance', scenario: 'sc', values: { ...values, memo: '', sources: [] } }), added: '2026-12-20T10:00:00Z' }],
  })

  it('carries a summary of imported actuals into ONE and reads older versions without them', () => {
    const l = { ...withMapping(load(twoYears)), scale: 'millions' as const }
    const f = currentVersion([record({ ledger: l })], 'finance', 'sc')?.output as FinanceOutput
    expect(f.actuals).toMatchObject({ frequency: 'Annual', periods: 2, units: 1, issues: 0, latestYear: { year: 2025, revenue: 1200, ebitda: 250, netIncome: 134, cash: 128 } })
    expect((currentVersion([record({})], 'finance', 'sc')?.output as FinanceOutput).actuals).toBeNull()
  })

  it('rejects a dataset whose entries refer to accounts outside the chart', () => {
    const l = load(twoYears)
    const bad = { ...l, accounts: l.accounts.slice(1) }
    expect(ledgerSchema.safeParse(bad).success).toBe(false)
    expect(pillarVersions([record({ ledger: bad })], 'finance', 'sc').invalid).toBe(1)
  })

  it('exports entries in the import layout so they import again unchanged', () => {
    const l = load(twoYears)
    const again = readTrialBalance(parseCsv(toCsvText(exportEntries(l))), 'GBP')
    expect(again.entries).toEqual(entriesOf(l))
  })
})
