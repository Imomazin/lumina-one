import { describe, expect, it } from 'vitest'
import { bcgCell, summariseBcg, ansoffCell, summariseAnsoff, checkScorecard, progress, scorecardSchema, summariseSevenS, emptySevenS, pairs, sevenSSchema, classifyOption, scenarioSchema, emptyScenarios, workspaceText, workspaceFor } from './workspaces'
import { frameworks } from '../../frameworks/catalogue'

describe('BCG and Ansoff', () => {
  it('places units by the user cut-offs, inclusive at the line', () => {
    const cuts = { shareCut: 1, growthCut: 10 }
    expect(bcgCell({ share: 1, growth: 10 }, cuts)).toBe('Star')
    expect(bcgCell({ share: 0.5, growth: 12 }, cuts)).toBe('Question mark')
    expect(bcgCell({ share: 2, growth: 3 }, cuts)).toBe('Cash cow')
    expect(bcgCell({ share: 0.3, growth: -2 }, cuts)).toBe('Dog')
    const s = summariseBcg({ ...cuts, units: [{ id: 'a', name: 'A', revenue: 60, share: 2, growth: 3 }, { id: 'b', name: 'B', revenue: 40, share: 0.4, growth: 15 }] })
    expect(s.byCell.find(c => c.cell === 'Cash cow')?.weight).toBeCloseTo(0.6, 9)
    expect(s.notes).toEqual([])
    expect(summariseBcg({ ...cuts, units: [{ id: 'b', name: 'B', revenue: 40, share: 0.4, growth: 15 }] }).notes[0]).toMatch(/cash cow/)
  })

  it('assigns Ansoff cells and flags investment concentrated in diversification', () => {
    expect(ansoffCell({ product: 'Existing', market: 'Existing' })).toBe('Market penetration')
    expect(ansoffCell({ product: 'New', market: 'Existing' })).toBe('Product development')
    expect(ansoffCell({ product: 'Existing', market: 'New' })).toBe('Market development')
    expect(ansoffCell({ product: 'New', market: 'New' })).toBe('Diversification')
    const s = summariseAnsoff({ options: [{ id: '1', name: 'X', product: 'New', market: 'New', investment: 70, note: '' }, { id: '2', name: 'Y', product: 'Existing', market: 'Existing', investment: 30, note: '' }] })
    expect(s.byCell[3].share).toBeCloseTo(0.7, 9)
    expect(s.notes[0]).toMatch(/diversification/)
  })
})

describe('Balanced Scorecard', () => {
  const sc = {
    objectives: [{ id: 'f', perspective: 'Financial' as const, title: 'Grow margin', owner: 'CFO' }, { id: 'c', perspective: 'Customer' as const, title: 'Retain customers', owner: '' }],
    measures: [{ id: 'm', objectiveId: 'f', name: 'Margin', unit: '%', baseline: 10, target: 15, current: 12 }],
    initiatives: [{ id: 'i', objectiveId: 'f', name: 'Pricing review', owner: 'Head of sales' }],
    links: [{ from: 'f', to: 'c' }],
  }
  it('measures progress in either direction and checks the scorecard is connected', () => {
    expect(progress({ baseline: 10, target: 15, current: 12 })).toBeCloseTo(0.4, 9)
    expect(progress({ baseline: 20, target: 10, current: 15 })).toBeCloseTo(0.5, 9)
    expect(progress({ baseline: 1, target: 1, current: 1 })).toBeNull()
    const issues = checkScorecard(sc)
    expect(issues).toContain('No objective in the internal process perspective.')
    expect(issues).toContain('“Retain customers” has no owner.')
    expect(issues).toContain('“Retain customers” has no measure.')
    expect(issues).toContain('“Retain customers” does not lead to any objective above it on the strategy map.')
    expect(issues.some(i => /lower perspective/.test(i))).toBe(true)
    expect(scorecardSchema.safeParse({ ...sc, measures: [{ ...sc.measures[0], objectiveId: 'gone' }] }).success).toBe(false)
  })
})

describe('McKinsey 7S and scenarios', () => {
  it('counts the 21 pairs and ranks elements by conflict', () => {
    expect(pairs.length).toBe(21)
    const s = { ...emptySevenS(), fit: { 'Strategy|Structure': { level: 'Conflict' as const, note: 'Central control' }, 'Strategy|Systems': { level: 'Tension' as const, note: '' }, 'Style|Staff': { level: 'Consistent' as const, note: '' } } }
    expect(sevenSSchema.safeParse(s).success).toBe(true)
    expect(sevenSSchema.safeParse({ ...s, fit: { 'Strategy|Nope': { level: 'Conflict', note: '' } } }).success).toBe(false)
    const r = summariseSevenS(s)
    expect(r.assessed).toBe(3)
    expect(r.strain[0].element).toBe('Strategy')
    expect(r.strain[0]).toMatchObject({ conflicts: 1, tensions: 1 })
  })

  it('calls an option robust only when it is acceptable in all four scenarios', () => {
    expect(classifyOption({ ratings: ['Strong', 'Acceptable', 'Acceptable', 'Strong'] })).toBe('Robust')
    expect(classifyOption({ ratings: ['Strong', 'Weak', 'Acceptable', 'Strong'] })).toBe('Contingent')
    expect(classifyOption({ ratings: ['Strong', 'Fails', 'Acceptable', 'Strong'] })).toBe('Fragile')
    expect(classifyOption({ ratings: ['Strong', null, 'Acceptable', 'Strong'] })).toBe('Not fully assessed')
    expect(scenarioSchema.safeParse({ ...emptyScenarios(), scenarios: [] }).success).toBe(false)
  })

  it('names a workspace for frameworks that exist and summarises each as text', () => {
    for (const n of Object.keys(workspaceFor)) expect(frameworks.some(f => f.name === n), n).toBe(true)
    expect(workspaceText('BCG growth-share matrix', { shareCut: 1, growthCut: 10, units: [{ id: 'a', name: 'A', revenue: 5, share: 2, growth: 3 }] })[1]).toBe('A: Cash cow (share 2×, growth 3%, 100% of revenue)')
    expect(workspaceText('McKinsey 7S', { bad: true })).toEqual([])
  })
})
