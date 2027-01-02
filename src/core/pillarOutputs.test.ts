import { describe, it, expect } from 'vitest'
import { runFinanceModel, projectIrr, financeInputsFromArray } from './calc/finance'
import { opportunityScore, rankReversals, leadersByWeight } from './calc/strategy'
import { approvalChanges, currentVersion, pillarVersions, versionLabel } from './pillarOutputs'
import type { Project } from '../pages/EnterpriseWorkspaceData'

const base = financeInputsFromArray([100, 8, 22, 25, 4, 6, 10, 50, 10, 2, 0])

describe('finance model', () => {
  it('matches an independent hand calculation of year-one free cash flow', () => {
    const r = runFinanceModel(base)
    const sales = 108, ebit = 23.76, fcf = ebit - ebit * 0.25 + sales * (4 - 6) / 100 - (sales - 100) * 0.10
    expect(r.rows[0].sales).toBeCloseTo(sales, 10)
    expect(r.rows[0].fcf).toBeCloseTo(fcf, 10)
    expect(r.rows[0].pv).toBeCloseTo(fcf / 1.1, 10)
  })
  it('reconciles NPV with its components', () => {
    const r = runFinanceModel(base)
    expect(r.npv).not.toBeNull()
    expect(r.npv!).toBeCloseTo(r.explicitNpv + r.terminalPresentValue!, 10)
    expect(r.explicitNpv).toBeCloseTo(r.rows.reduce((a, x) => a + x.pv, 0) - 50, 10)
  })
  it('leaves terminal value undefined when the discount rate does not exceed terminal growth', () => {
    const r = runFinanceModel({ ...base, discountRate: 2, terminalGrowth: 2 })
    expect(r.terminalValue).toBeNull()
    expect(r.npv).toBeNull()
  })
  it('does not credit tax on losses', () => {
    const r = runFinanceModel({ ...base, margin: 0, growth: 0, depreciation: 0, capex: 0, workingCapital: 0 })
    expect(r.rows.every(x => x.fcf === 0)).toBe(true)
  })
  it('finds the IRR of a conventional project and refuses non-conventional flows', () => {
    expect(projectIrr([-100, 110])).toBeCloseTo(10, 6)
    expect(projectIrr([-100, 230, -132])).toBeNull()
    expect(projectIrr([100, 10])).toBeNull()
    expect(projectIrr([-100, 0, 0])).toBeNull()
  })
})

describe('strategy scoring', () => {
  const a = { id: 'a', name: 'Direct', attractiveness: 5, capability: 2, feasibility: 2, evidence: 'x' }
  const b = { id: 'b', name: 'Partner', attractiveness: 3, capability: 5, feasibility: 4, evidence: 'y' }
  it('weights attractiveness against the mean of capability and feasibility', () => {
    expect(opportunityScore(a, 100)).toBe(5)
    expect(opportunityScore(a, 0)).toBe(2)
    expect(opportunityScore(b, 40)).toBeCloseTo(3 * 0.4 + 4.5 * 0.6, 10)
  })
  it('detects the weight at which the leading option changes', () => {
    expect(leadersByWeight([a, b])[0].leaders).toEqual(['Partner'])
    expect(rankReversals([a, b])).toEqual([60])
    expect(rankReversals([b])).toEqual([])
  })
})

function packet(pillar: string, scenario: string | null, values: Record<string, unknown>) {
  return JSON.stringify({ version: 1, pillar, scenario, values: { ...values, memo: 'Memo', sources: ['Source'] } })
}
const risk = (residualL: number, scenario = 'sc') => packet('risk', scenario, { 1: 'Supplier failure', 2: [{ id: '1', side: 'Threat', description: 'd', control: 'c', owner: '', status: 'Verified' }], 3: 'Threat', 4: '', 5: '', 6: '', 7: 'Planned', 8: 4, 9: 4, 10: residualL, 11: 3, 12: '', limit: 9 })
const dossier = (id: string, status: Project['status'], notes: string, added: string, pillar = 'risk', scenarioId: string | null = 'sc'): Project =>
  ({ id, name: 'RISK · ' + id, organization: 'Org', scenarioId, status, history: [], evidence: [{ id: 'e' + id, title: versionLabel(pillar), url: '', notes, added }] })

describe('pillar versions', () => {
  const records = [
    dossier('old', 'Active', risk(2), '2026-01-01T00:00:00Z'),
    dossier('new', 'Draft', risk(4), '2026-02-01T00:00:00Z'),
    dossier('bad', 'Draft', '{"version":1,"pillar":"risk","scenario":"sc","values":{}}', '2026-03-01T00:00:00Z'),
    dossier('other', 'Active', risk(1, 'another'), '2026-04-01T00:00:00Z', 'risk', 'another'),
  ]
  it('prefers the approved version over a newer draft and skips malformed packets', () => {
    const { versions, invalid } = pillarVersions(records, 'risk', 'sc')
    expect(versions.map(v => v.provenance.dossierId)).toEqual(['new', 'old'])
    expect(invalid).toBe(1)
    const current = currentVersion(records, 'risk', 'sc')!
    expect(current.provenance.dossierId).toBe('old')
    expect(current.output).toMatchObject({ pillar: 'risk', inherent: 16, residual: 6, withinAppetite: true, controls: { total: 1, verified: 1, unowned: 1 } })
  })
  it('falls back to the newest saved version when none is approved', () => {
    const drafts = records.map(r => r.id === 'old' ? { ...r, status: 'Draft' as const } : r)
    expect(currentVersion(drafts, 'risk', 'sc')!.provenance).toMatchObject({ dossierId: 'new', state: 'Awaiting approval' })
  })
  it('approves one version and supersedes the previous approval in the same scenario only', () => {
    const changes = approvalChanges(records, 'risk', 'sc', 'new', '2026-05-01T00:00:00Z', 'analyst@example.test')
    expect(changes.map(c => [c.id, c.status])).toEqual([['old', 'Closed'], ['new', 'Active']])
    expect(changes[1].history[changes[1].history.length - 1].event).toBe('Version approved by analyst@example.test')
    expect(records.find(r => r.id === 'new')!.status).toBe('Draft')
    const after = records.map(r => changes.find(c => c.id === r.id) ?? r)
    expect(currentVersion(after, 'risk', 'sc')!.provenance).toMatchObject({ dossierId: 'new', state: 'Approved', approvedAt: '2026-05-01T00:00:00Z' })
    expect(currentVersion(after, 'risk', 'another')!.provenance.dossierId).toBe('other')
  })
  it('refuses to approve a version from another scenario', () => {
    expect(() => approvalChanges(records, 'risk', 'sc', 'other', 'now', 'x')).toThrow()
  })
})
