import { describe, expect, it } from 'vitest'
import {
  emptyDiagnosis, diagnosisSchema, vrio, priority, gap, findings, coherence, balance, readiness, optionFromTows, summariseDiagnosis,
  type Diagnosis,
} from './diagnosis'
import { emptyPortfolio, optionSchema, type Portfolio } from './options'
import { emptyExecution, type Execution } from './execution'
import { currentVersion, pillarVersions, versionLabel, type StrategyOutput } from '../pillarOutputs'

function sample(): Diagnosis {
  const d = emptyDiagnosis()
  d.profile.name = 'Example Ltd'
  d.profile.competitors = ['Rival A']
  d.factors = [
    { id: 'f1', category: 'Technological', description: 'Buyers move to online ordering', effect: 'Opportunity', impact: 'High', timing: 'Now', evidence: '' },
    { id: 'f2', category: 'Legal', description: 'New packaging levy', effect: 'Threat', impact: 'Medium', timing: 'Within 3 years', evidence: '' },
  ]
  d.forces['Bargaining power of buyers'] = { level: 'High', drivers: 'Three retailers take 70% of sales', evidence: '' }
  d.forces['Threat of new entrants'] = { level: 'Low', drivers: 'Licensing', evidence: '' }
  d.forces['Threat of substitutes'] = { level: 'Medium', drivers: '', evidence: '' }
  d.resources = [
    { id: 'r1', name: 'Brand', kind: 'Intangible', valuable: true, rare: true, inimitable: true, organised: true, evidence: '' },
    { id: 'r2', name: 'Fleet', kind: 'Tangible', valuable: true, rare: false, inimitable: false, organised: true, evidence: '' },
    { id: 'r3', name: 'Legacy ERP', kind: 'Tangible', valuable: false, rare: false, inimitable: false, organised: false, evidence: '' },
  ]
  d.capabilities = [
    { id: 'c1', name: 'E-commerce', area: 'Digital', current: 2, required: 4, criticality: 'High', evidence: '' },
    { id: 'c2', name: 'Category management', area: 'Commercial', current: 4, required: 4, criticality: 'High', evidence: '' },
    { id: 'c3', name: 'Lab automation', area: 'Innovation', current: 1, required: 3, criticality: 'Low', evidence: '' },
  ]
  d.stakeholders = [{ id: 's1', name: 'Largest retailer', group: 'Customer', power: 'High', interest: 'High', stance: 'Opposed', needs: '' }]
  return d
}

describe('framework rules', () => {
  it('applies the VRIO table and the power and interest grid', () => {
    const r = { valuable: true, rare: true, inimitable: true, organised: true }
    expect(vrio({ ...r, valuable: false })).toBe('Competitive disadvantage')
    expect(vrio({ ...r, rare: false })).toBe('Competitive parity')
    expect(vrio({ ...r, inimitable: false })).toBe('Temporary competitive advantage')
    expect(vrio({ ...r, organised: false })).toBe('Unused competitive advantage')
    expect(vrio(r)).toBe('Sustained competitive advantage')
    expect([priority({ power: 'High', interest: 'High' }), priority({ power: 'High', interest: 'Low' }), priority({ power: 'Low', interest: 'High' }), priority({ power: 'Low', interest: 'Low' })])
      .toEqual(['Manage closely', 'Keep satisfied', 'Keep informed', 'Monitor'])
    expect(gap({ current: 2, required: 4 })).toBe(2)
  })

  it('derives findings from each framework by its stated rule', () => {
    const f = findings(sample())
    expect(f.map(x => [x.id, x.kind])).toEqual([
      ['env:f1', 'Opportunity'], ['env:f2', 'Threat'],
      ['force:Threat of new entrants', 'Opportunity'], ['force:Bargaining power of buyers', 'Threat'],
      ['res:r1', 'Strength'], ['res:r3', 'Weakness'],
      ['cap:c1', 'Weakness'], ['cap:c2', 'Strength'],
      ['stk:s1', 'Threat'],
    ])
    expect(f.find(x => x.id === 'cap:c1')?.text).toBe('E-commerce is 2 levels below what the strategy requires')
  })
})

describe('coherence', () => {
  it('reports unanswered choices, weak capabilities, unaddressed key findings and mismatched strategies', () => {
    const d = sample()
    d.choices = { aspiration: 'Lead online grocery in the region', whereToPlay: '', howToWin: 'Fastest delivery', capabilityIds: ['c1', 'c2'], systems: '' }
    d.key = ['env:f1', 'force:Bargaining power of buyers']
    d.tows = [
      { id: 't1', quadrant: 'SO', text: 'Use the brand to lead online ordering', findingIds: ['res:r1', 'env:f1'], optionId: null },
      { id: 't2', quadrant: 'WO', text: 'Mismatched', findingIds: ['res:r1', 'gone:x'], optionId: null },
    ]
    const c = coherence(d)
    expect(c.missing).toEqual(['Where to play', 'Management systems'])
    expect(c.weakCapabilities).toEqual(['E-commerce (2 of 4 required)'])
    expect(c.unaddressed.map(f => f.id)).toEqual(['force:Bargaining power of buyers'])
    expect(c.staleLinks).toBe(1)
    expect(c.unrelated).toEqual(['Mismatched'])
  })
})

describe('ambidexterity and readiness', () => {
  it('reports options and approved funding by horizon from linked options, keeping unlinked funding apart', () => {
    const p: Portfolio = { ...emptyPortfolio(), options: [
      { ...optionFromTows({ id: 't', quadrant: 'SO', text: 'Core play', findingIds: [], optionId: null }, emptyDiagnosis(), 'o1', emptyPortfolio().criteria) },
      { ...optionFromTows({ id: 't', quadrant: 'SO', text: 'New market', findingIds: [], optionId: null }, emptyDiagnosis(), 'o2', emptyPortfolio().criteria), horizon: 'Transformational' },
    ] }
    const base = { objectiveIds: [], owner: 'A', fundingRequired: 10, fte: 0, start: '', end: '', reviewCycle: 'Quarterly' as const, lastReview: '', milestones: [], benefits: [], risks: [], triggers: [] }
    const e: Execution = { ...emptyExecution(), initiatives: [
      { ...base, id: 'i1', ref: 'I-001', title: 'A', optionId: 'o1', status: 'Approved', fundingApproved: 30 },
      { ...base, id: 'i2', ref: 'I-002', title: 'B', optionId: 'o2', status: 'In delivery', fundingApproved: 10 },
      { ...base, id: 'i3', ref: 'I-003', title: 'C', optionId: null, status: 'Approved', fundingApproved: 5 },
      { ...base, id: 'i4', ref: 'I-004', title: 'D', optionId: 'o2', status: 'Proposed', fundingApproved: 50 },
    ] }
    expect(balance(p, e)).toEqual({ rows: [{ horizon: 'Core', options: 1, funding: 30 }, { horizon: 'Adjacent', options: 0, funding: 0 }, { horizon: 'Transformational', options: 1, funding: 10 }], unlinkedFunding: 5, totalFunding: 45 })
    const r = readiness(e)
    expect(r.find(x => x.item === 'Open initiatives funded in full')).toEqual({ item: 'Open initiatives funded in full', met: 3, of: 4 })
    expect(r.find(x => x.item === 'Open initiatives linked to an objective')).toEqual({ item: 'Open initiatives linked to an objective', met: 0, of: 4 })
    expect(readiness(null)).toEqual([])
  })
})

describe('options from the diagnosis', () => {
  it('builds a valid option citing its findings, with neutral ratings to assess', () => {
    const d = sample()
    const t = { id: 't1', quadrant: 'SO' as const, text: 'Use the brand to lead online ordering', findingIds: ['res:r1', 'env:f1'], optionId: null }
    const o = optionFromTows(t, d, 'o9', emptyPortfolio().criteria)
    expect(optionSchema.safeParse(o).success).toBe(true)
    expect(o.evidence).toBe('Strength: Brand: sustained competitive advantage (VRIO)\nOpportunity: Buyers move to online ordering (PESTLE · Technological · High impact · now)')
    expect(Object.values(o.scores).every(s => s.value === 3)).toBe(true)
  })
})

describe('schema and versions', () => {
  const record = (values: Record<string, unknown>) => ({
    id: 'd1', name: 'STRATEGY · v1', organization: 'Org', scenarioId: 'sc', status: 'Active' as const, history: [],
    evidence: [{ id: 'e1', title: versionLabel('strategy'), url: '', notes: JSON.stringify({ version: 1, pillar: 'strategy', scenario: 'sc', values: { ...values, memo: '', sources: [] } }), added: '2026-12-20T10:00:00Z' }],
  })

  it('rejects links to missing capabilities or canvas players', () => {
    const d = sample()
    expect(diagnosisSchema.safeParse(d).success).toBe(true)
    expect(diagnosisSchema.safeParse({ ...d, choices: { ...d.choices, capabilityIds: ['nope'] } }).success).toBe(false)
    expect(diagnosisSchema.safeParse({ ...d, canvas: { factors: [], players: [], levels: { p: {} } } }).success).toBe(false)
    expect(pillarVersions([record({ diagnosis: { ...d, choices: { ...d.choices, capabilityIds: ['nope'] } } })], 'strategy', 'sc').invalid).toBe(1)
  })

  it('carries a diagnosis summary into ONE and reads older versions without one', () => {
    const d = sample()
    d.key = ['env:f1']
    const p = { ...emptyPortfolio(), options: [optionFromTows({ id: 't1', quadrant: 'SO', text: 'Lead online', findingIds: ['env:f1'], optionId: null }, d, 'o1', emptyPortfolio().criteria)] }
    d.tows = [{ id: 't1', quadrant: 'SO', text: 'Lead online', findingIds: ['env:f1'], optionId: 'o1' }]
    const s = (currentVersion([record({ diagnosis: d, portfolio: p })], 'strategy', 'sc')?.output as StrategyOutput).diagnosis
    expect(s).toMatchObject({ organisation: 'Example Ltd', counts: { Strength: 2, Weakness: 2, Opportunity: 2, Threat: 3 }, tows: [{ quadrant: 'SO', text: 'Lead online', option: 'Lead online' }] })
    expect(s?.advantages.map(a => a.name)).toEqual(['Brand', 'Legacy ERP'])
    expect(s?.capabilityGaps.map(c => c.name)).toEqual(['E-commerce', 'Lab automation'])
    expect(s).toEqual(summariseDiagnosis(d, p))
    expect((currentVersion([record({})], 'strategy', 'sc')?.output as StrategyOutput).diagnosis).toBeNull()
    expect((currentVersion([record({ diagnosis: emptyDiagnosis() })], 'strategy', 'sc')?.output as StrategyOutput).diagnosis).toBeNull()
  })
})
