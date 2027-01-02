import { describe, expect, it } from 'vitest'
import {
  emptyPortfolio, blankOption, weightedScore, rank, dominated, sensitivity, selectPortfolio, balance, linkWarnings,
  fromOpportunities, portfolioSchema, summarisePortfolio, normalise, type Portfolio, type StrategicOption,
} from './options'
import { opportunityScore, rankReversals } from './strategy'
import { currentVersion, pillarVersions, versionLabel, type StrategyOutput } from '../pillarOutputs'

const crit = [
  { id: 'value', name: 'Value', lowerIsBetter: false, description: '' },
  { id: 'cost', name: 'Cost', lowerIsBetter: true, description: '' },
]
const opt = (id: string, value: number, cost: number, resources = 0, extra: Partial<StrategicOption> = {}): StrategicOption =>
  ({ ...blankOption(crit, id, id.toUpperCase()), resources, scores: { value: { value, low: value, high: value }, cost: { value: cost, low: cost, high: cost } }, ...extra })
const portfolio = (options: StrategicOption[], patch: Partial<Portfolio> = {}): Portfolio =>
  ({ ...emptyPortfolio(), criteria: crit, options, policies: [{ id: 'p', name: 'Even', weights: { value: 50, cost: 50 } }], activePolicy: 'p', resourceLimit: 100, ...patch })

describe('option scoring', () => {
  it('reverses lower-is-better criteria and normalises weights', () => {
    expect(normalise(crit, { value: 3, cost: 1 })).toEqual({ value: 0.75, cost: 0.25 })
    expect(normalise(crit, { value: 0, cost: 0 })).toEqual({ value: 0.5, cost: 0.5 })
    // value 4, cost 2 -> adjusted cost 4
    expect(weightedScore(opt('a', 4, 2), crit, { value: 50, cost: 50 })).toBeCloseTo(4, 12)
    expect(weightedScore(opt('a', 4, 5), crit, { value: 75, cost: 25 })).toBeCloseTo(3.25, 12)
  })

  it('turns stated rating ranges into a pessimistic and optimistic score', () => {
    const o = opt('a', 3, 3)
    o.scores.value = { value: 3, low: 2, high: 5 }
    o.scores.cost = { value: 3, low: 2, high: 4 }
    const w = { value: 50, cost: 50 }
    expect(weightedScore(o, crit, w, 'low')).toBeCloseTo((2 + (6 - 4)) / 2, 12)
    expect(weightedScore(o, crit, w, 'high')).toBeCloseTo((5 + (6 - 2)) / 2, 12)
  })

  it('reproduces the existing opportunity score and crossover', () => {
    const items = [
      { id: 'a', name: 'Direct', attractiveness: 5, capability: 2, feasibility: 2, evidence: '' },
      { id: 'b', name: 'Partner', attractiveness: 3, capability: 5, feasibility: 4, evidence: '' },
    ]
    const p = fromOpportunities(items, 40)
    expect(portfolioSchema.safeParse(p).success).toBe(true)
    for (const o of items) expect(weightedScore(p.options.find(x => x.id === o.id)!, p.criteria, p.policies[0].weights)).toBeCloseTo(opportunityScore(o, 40), 12)
    const s = sensitivity(p.options, p.criteria, p.policies[0].weights, 10).find(x => x.criterion === 'attractiveness')!
    expect(s.reversals).toEqual(rankReversals(items))
  })

  it('ranks with shared positions for ties', () => {
    const r = rank([opt('a', 4, 2), opt('b', 4, 2), opt('c', 1, 5)], crit, { value: 1, cost: 1 })
    expect(r.map(x => x.rank)).toEqual([1, 1, 3])
  })

  it('finds dominated options independent of weights', () => {
    const d = dominated([opt('a', 4, 2), opt('b', 3, 3), opt('c', 5, 5)], crit)
    expect(d).toEqual([{ id: 'b', by: ['a'] }])
  })
})

describe('portfolio selection', () => {
  it('chooses the best set under the resource limit', () => {
    const p = portfolio([opt('a', 5, 1, 60), opt('b', 4, 2, 50), opt('c', 4, 2, 50)])
    const s = selectPortfolio(p)
    expect(s.chosen.sort()).toEqual(['b', 'c'])
    expect(s.resources).toBe(100)
    expect(s.excluded).toEqual([{ id: 'a', reason: 'Exceeds the remaining resource limit' }])
  })

  it('respects mutually exclusive and prerequisite links', () => {
    const base = [opt('a', 5, 1, 10), opt('b', 4, 2, 10), opt('c', 2, 4, 10)]
    const ex = selectPortfolio(portfolio(base, { links: [{ id: 'l', a: 'a', b: 'b', kind: 'exclusive' }] }))
    expect(ex.chosen.sort()).toEqual(['a', 'c'])
    expect(ex.excluded.find(x => x.id === 'b')?.reason).toBe('Mutually exclusive with a chosen option')
    const req = selectPortfolio(portfolio(base, { resourceLimit: 20, links: [{ id: 'l', a: 'a', b: 'c', kind: 'requires' }] }))
    expect(req.chosen.sort()).toEqual(['a', 'c'])
  })

  it('reports no feasible portfolio when nothing fits', () => {
    expect(selectPortfolio(portfolio([opt('a', 5, 1, 200)])).feasible).toBe(false)
  })

  it('measures balance across horizons', () => {
    const b = balance([opt('a', 3, 3, 30, { horizon: 'Core' }), opt('b', 3, 3, 10, { horizon: 'Transformational' })])
    expect(b.byHorizon.map(x => x.share)).toEqual([0.75, 0, 0.25])
    expect(b.concentration).toBeCloseTo(0.625, 12)
    expect(balance([]).concentration).toBeNull()
  })

  it('warns about contradictory links and rejects invalid portfolios', () => {
    const p = portfolio([opt('a', 3, 3), opt('b', 3, 3)], { links: [{ id: '1', a: 'a', b: 'b', kind: 'requires' }, { id: '2', a: 'b', b: 'a', kind: 'exclusive' }] })
    expect(linkWarnings(p)[0]).toMatch(/can never be chosen/)
    expect(portfolioSchema.safeParse(p).success).toBe(true)
    expect(portfolioSchema.safeParse({ ...p, links: [{ id: 'x', a: 'a', b: 'z', kind: 'exclusive' }] }).success).toBe(false)
    const missing = { ...p, options: [{ ...p.options[0], scores: { value: p.options[0].scores.value } }] }
    expect(portfolioSchema.safeParse(missing).success).toBe(false)
    expect(portfolioSchema.safeParse({ ...p, options: [{ ...p.options[0], scores: { ...p.options[0].scores, value: { value: 3, low: 4, high: 5 } } }] }).success).toBe(false)
  })

  it('summarises for ONE and the report', () => {
    const s = summarisePortfolio(portfolio([opt('a', 5, 1, 60), opt('b', 4, 2, 50), opt('c', 3, 3, 50)]))
    expect(s.ranked[0].name).toBe('A')
    expect(s.chosen).toEqual(['B', 'C'])
    expect(s.dominated.map(d => d.name)).toEqual(['B', 'C'])
    expect(s.policy).toBe('Even')
  })
})

describe('strategy versions', () => {
  const record = (values: Record<string, unknown>) => ({
    id: 'd1', name: 'STRATEGY · v1', organization: 'Org', scenarioId: 'sc', status: 'Active' as const, history: [],
    evidence: [{ id: 'e1', title: versionLabel('strategy'), url: '', notes: JSON.stringify({ version: 1, pillar: 'strategy', scenario: 'sc', values: { ...values, memo: '', sources: [] } }), added: '2026-12-20T10:00:00Z' }],
  })
  const old = { 1: [{ id: 'a', name: 'Direct', attractiveness: 5, capability: 2, feasibility: 2, evidence: 'x' }], 2: '', 3: 3, 4: 3, 5: 3, 6: '', 7: 40, 8: '', 9: '', edit: '' }

  it('reads versions saved before the option portfolio existed', () => {
    const s = currentVersion([record(old)], 'strategy', 'sc')?.output as StrategyOutput
    expect(s.leader).toBe('Direct')
    expect(s.portfolio).toBeNull()
  })

  it('carries the option portfolio into ONE, and rejects an invalid one', () => {
    const p = portfolio([opt('a', 5, 1, 60), opt('b', 4, 2, 50)])
    const s = currentVersion([record({ portfolio: p })], 'strategy', 'sc')?.output as StrategyOutput
    expect(s.ranked).toEqual([])
    expect(s.portfolio?.chosen).toEqual(['A'])
    expect(pillarVersions([record({ portfolio: { ...p, activePolicy: 'missing' } })], 'strategy', 'sc').invalid).toBe(1)
  })
})
