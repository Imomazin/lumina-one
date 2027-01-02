import { describe, expect, it } from 'vitest'
import { compareMarkets, classes, project, ringsToPath, geo } from './compare'
import { markets, type Series } from './data'

const s = (country: string, points: [string, number][], p: Partial<Series> = {}): Series => ({ provider: 'worldbank', country, indicator: 'NY.GDP.MKTP.KD.ZG', points: points.map(([year, value]) => ({ year, value })), url: 'u', retrievedAt: 't', ...p })
const now = new Date('2025-06-01T00:00:00Z')

describe('market comparison', () => {
  it('reports coverage, change and the map-year value without filling gaps', () => {
    const [a, b] = compareMarkets([s('GBR', [['2019', 1.6], ['2020', -10.3], ['2022', 4.8], ['2023', 0.4]]), s('NGA', [['2015', 2.7]])], 2020, 2023, 2021, now)
    expect(a).toMatchObject({ coverage: 3, expected: 4, change: 0.4 - -10.3, atYear: null, periodLabel: '2020–2023' })
    expect(a.quality).toEqual(['1 of 4 years missing'])
    expect(b).toMatchObject({ coverage: 0, first: null, change: null, periodLabel: 'none' })
    expect(b.quality).toEqual(['No observations in the period', 'Latest observation 2015'])
  })

  it('flags projections and governance estimates', () => {
    const [imf] = compareMarkets([s('USA', [['2025', 2], ['2026', 1.9], ['2027', 2.1]], { provider: 'imf', indicator: 'NGDP_RPCH' })], 2025, 2027, 2026, now)
    expect(imf.quality).toContain('Includes IMF projections for the current year or later')
    const [gov] = compareMarkets([s('USA', [['2023', 0.2]], { indicator: 'RL.EST' })], 2023, 2023, 2023, now)
    expect(gov.quality[0]).toMatch(/margin of error/)
  })

  it('classes values and projects coordinates', () => {
    const c = classes([0, 10], 5)
    expect([0, 1.9, 2, 9.99, 10].map(c.classOf)).toEqual([0, 0, 1, 4, 4])
    expect(project(0, 0, 360, 180)).toEqual([180, 90])
    expect(ringsToPath([[[170, 0], [-170, 0]]], 360, 180)).toBe('M350.0 90.0L370.0 90.0Z')
  })

  it('has coordinates for every observatory market', () => {
    expect(markets.map(([id]) => id).filter(id => !geo[id])).toEqual([])
  })
})
