import { describe, it, expect } from 'vitest'
import { attention, approvals, dependencyMap, freshness, summary, type Versions } from './commandCentre'
import { versionLabel, type PillarVersion } from './pillarOutputs'
import type { Project } from '../pages/EnterpriseWorkspaceData'

const prov = (state: 'Approved' | 'Awaiting approval', savedAt = '2027-01-01T10:00:00Z') => ({ dossierId: 'd', evidenceId: 'e', name: 'Model', savedAt, state, approvedAt: state === 'Approved' ? savedAt : null })
const version = (output: unknown, state: 'Approved' | 'Awaiting approval' = 'Approved', savedAt?: string) => ({ provenance: prov(state, savedAt), output, memo: '', sources: ['Board pack'] }) as unknown as PillarVersion

const register = { open: 2, total: 2, aboveAppetite: 1, overdueReviews: 1, controls: 4, assuredControls: 3, highestResidual: null, asOf: '2027-01-02', aboveAppetiteRisks: [{ ref: 'R1', title: 'Supplier failure', residual: 16, limit: 9, owner: 'COO' }] }
const risk = version({ pillar: 'risk', event: '', bowtieUsed: false, inherent: 0, residual: 0, limit: 9, withinAppetite: true, controls: { total: 0, verified: 0, failed: 0, unowned: 0 }, register })
const strategy = version({
  pillar: 'strategy', marketWeight: 50, ranked: [], leader: null, reversals: [], diagnosis: null,
  portfolio: { policy: 'Balanced', chosen: ['Expand north', 'Digital channel'], ranked: [{ name: 'Expand north', score: 4, low: 3, high: 5, horizon: 'Core', resources: 5 }, { name: 'Digital channel', score: 3, low: 2, high: 4, horizon: 'Adjacent', resources: 3 }, { name: 'Acquire', score: 2, low: 1, high: 3, horizon: 'Transformational', resources: 20 }], dominated: [], chosenScore: 7, resources: 8, resourceLimit: 10, resourceUnit: 'FTE', reversals: [], policyLeaders: [], concentration: null },
  execution: { objectives: 1, initiatives: {}, liveInitiatives: 1, fundingRequired: 5, fundingApproved: 3, fundingUnit: '£m', benefitsExpected: 0, benefitsRealised: 0, milestones: 4, milestonesDone: 1, overdueMilestones: 2, reviewsOverdue: [], triggersFired: [], highDeliveryRisks: 0, measures: { total: 3, met: 1, missed: 1, noData: 1 }, objectiveProgress: [] },
}, 'Awaiting approval')
const finance = version({
  pillar: 'finance', dcfUsed: false, inputs: { discountRate: 9 }, result: { npv: null, rows: [] }, actuals: null, variance: null,
  appraisal: { projects: [{ name: 'expand north ', outlay: 4, npv: 1.2, irr: '14%', payback: 3, paybackRelapses: false, profitabilityIndex: 1.3 }], discountRate: 9, budget: 10, chosen: ['expand north '], spend: 4, totalNpv: 1.2 },
  statements: { currency: 'GBP', scenario: 'Base', shortfallYears: [2028], breaches: [{ test: 'Leverage', years: [2028, 2029] }], balances: true, reconciles: true, enterpriseValue: 42, freeCashFlow: [{ year: 2027, value: -2 }, { year: 2028, value: 3 }] },
})
const all: Versions = { strategy, risk, finance }

describe('command centre', () => {
  it('lists breaches before watch items, each traced to a saved figure', () => {
    const items = attention(all, [], 'sc', '2027-01-02')
    const titles = items.map(x => x.title)
    expect(titles).toContain('R1 Supplier failure is above appetite')
    expect(titles).toContain('Cash shortfall forecast in 2028')
    expect(titles).toContain('Leverage covenant breached in 2028 and 2029')
    expect(titles).toContain('2 milestones overdue')
    expect(titles).toContain('Initiative funding shortfall')
    const firstWatch = items.findIndex(x => x.level === 'watch')
    expect(items.slice(firstWatch).every(x => x.level === 'watch')).toBe(true)
    expect(items.find(x => x.title.startsWith('R1'))!.detail).toBe('Residual score 16 against a limit of 9 · owner COO')
  })
  it('marks a finding actionable only when the engine suggests a corrective action for it', () => {
    const items = attention(all, [], 'sc', '2027-01-02')
    expect(items.find(x => x.title.startsWith('R1'))!.actionable).toBe(true)
    expect(items.find(x => x.title.startsWith('Cash shortfall'))!.actionable).toBe(false)
  })
  it('reports nothing for an engine with no saved version', () => {
    expect(attention({ strategy: null, risk: null, finance: null }, [], 'sc', '2027-01-02')).toEqual([])
    expect(summary([], [], { strategy: null, risk: null, finance: null })).toMatch(/No engine has a saved version/)
  })
  it('summarises only what was counted and names engines without data', () => {
    const items = attention({ strategy: null, risk, finance: null }, [], 'sc', '2027-01-02')
    expect(summary(items, [], { strategy: null, risk, finance: null })).toBe('1 matter exceeds a recorded limit, deadline or budget; 1 further item to watch. Lumina S and Lumina F have no saved version, so their findings are not included.')
  })
  it('without recorded links, matches investments by name only and says risks are unlinked', () => {
    const m = dependencyMap(all)
    expect(m.options.map(o => o.name)).toEqual(['Expand north', 'Digital channel'])
    expect(m.options[0]).toMatchObject({ project: { name: 'expand north', npv: 1.2, outlay: 4, chosen: true }, projectBasis: 'name', risks: [] })
    expect(m.options[1].project).toBeNull()
    expect(m.value).toEqual({ label: 'Enterprise value', amount: 42 })
    expect(m.unlinkedRisks.map(r => r.ref)).toEqual(['R1'])
    expect(m.gaps).toContain('No risks are linked to the chosen options. Record links to show which exposures each option carries.')
    const empty = dependencyMap({ strategy: null, risk: null, finance: null })
    expect(empty.options).toEqual([])
    expect(empty.cash).toBeNull()
    expect(empty.gaps).toEqual(expect.arrayContaining(['No strategic option portfolio saved in Lumina S.', 'No risk version saved in Lumina R.', 'No financial version saved in Lumina F.']))
  })
  it('uses recorded links over name matches and reports links that no longer match the saved versions', () => {
    const at = '2027-01-02T10:00:00.000Z'
    const links = [
      { option: 'Digital channel', risks: ['R1', 'R9'], project: 'expand north ', note: 'Shares the northern depot', by: 'cfo@example.test', at },
      { option: 'Expand north', risks: [], project: 'Old project', note: '', by: 'cfo@example.test', at },
      { option: 'Dropped option', risks: ['R1'], project: null, note: '', by: 'cfo@example.test', at },
    ]
    const m = dependencyMap(all, links)
    const digital = m.options.find(o => o.name === 'Digital channel')!
    expect(digital.risks.map(r => r.ref)).toEqual(['R1'])
    expect(digital).toMatchObject({ projectBasis: 'recorded', project: { name: 'expand north' } })
    expect(m.options[0]).toMatchObject({ project: null, projectBasis: null })
    expect(m.unlinkedRisks).toEqual([])
    expect(m.gaps).toEqual(expect.arrayContaining([
      'The link for Digital channel names risk R9, which is not open in the saved Lumina R register.',
      'The link for Expand north names investment “Old project”, which is not in the saved Lumina F appraisal.',
      'A link was recorded for Dropped option, which is not a chosen option in the saved Lumina S version.',
      '1 chosen option has no linked risks.',
    ]))
  })
  it('gives the age, state and evidence checks of each version', () => {
    const f = freshness({ strategy, risk, finance: null }, '2027-01-11T00:00:00Z')
    expect(f[0]).toMatchObject({ pillar: 'strategy', state: 'Awaiting approval', ageDays: 9, sources: 1 })
    expect(f[0].checks).toContain('1 measure without data')
    expect(f[1].checks).toContain('3 of 4 register controls assured')
    expect(f[2]).toMatchObject({ pillar: 'finance', state: 'Missing', ageDays: null })
  })
  it('lists versions awaiting approval from saved records', () => {
    const notes = JSON.stringify({ version: 1, pillar: 'risk', scenario: 'sc', values: { 1: 'Supplier failure', 2: [], 3: 'Threat', 4: '', 5: '', 6: '', 7: 'Planned', 8: 4, 9: 4, 10: 2, 11: 3, 12: '', limit: 9, memo: 'Memo', sources: ['Source'] } })
    const record: Project = { id: 'd1', name: 'RISK', organization: 'Org', scenarioId: 'sc', status: 'Draft', history: [], evidence: [{ id: 'e1', title: versionLabel('risk'), url: '', notes, added: '2027-01-01T09:00:00Z' }] }
    const out = approvals([record], 'sc')
    expect(out).toEqual([expect.objectContaining({ pillar: 'risk', kind: 'version', title: 'Lumina R version awaiting approval', route: '/app/risk-studio' })])
    expect(approvals([record], 'other')).toEqual([])
  })
})
