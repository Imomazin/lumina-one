import { describe, expect, it } from 'vitest'
import { group, cellOf, cellBand, appetiteOverlay, positionsAt, movements, filterRisks, overlayLimit, cells } from './matrix'
import { emptyRegister, importCsv, toCsv, type Risk } from './risk'

const risk = (p: Partial<Risk>): Risk => ({ id: 'a', ref: 'R-001', title: 'Outage', category: 'Technology', businessUnit: 'Retail', objective: '', cause: '', event: '', consequence: '', owner: '',
  inherent: { l: 4, i: 5 }, residual: { l: 3, i: 4 }, target: { l: 2, i: 3 }, velocity: 'Fast', proximity: '3 to 12 months', treatment: 'Reduce', status: 'Open', reviewDate: '', controls: [], history: [], ...p })

describe('risk matrix', () => {
  it('groups 1 to 5 ratings into a 3 × 3 view without changing them', () => {
    expect([1, 2, 3, 4, 5].map(r => group(r, 3))).toEqual([1, 1, 2, 3, 3])
    expect(cellOf({ l: 4, i: 2 }, 3)).toEqual({ l: 3, i: 1 })
    expect(cellOf({ l: 4, i: 2 }, 5)).toEqual({ l: 4, i: 2 })
    expect([cellBand(1, 2, 3), cellBand(2, 2, 3), cellBand(3, 2, 3), cellBand(3, 3, 3)]).toEqual(['Low', 'Moderate', 'High', 'Severe'])
    expect(cellBand(3, 5, 5)).toBe('Severe')
  })

  it('marks cells fully or partly above the appetite limit', () => {
    expect(appetiteOverlay(3, 4, 5, 9)).toBe('Above')
    expect(appetiteOverlay(3, 3, 5, 9)).toBe('Within')
    expect(appetiteOverlay(3, 1, 3, 9)).toBe('Partly above')
    expect(appetiteOverlay(3, 3, 3, 9)).toBe('Above')
  })

  it('compares positions over time from recorded history', () => {
    const r = risk({ history: [
      { date: '2026-01-10T09:00:00Z', event: 'Risk created', at: { inherent: { l: 4, i: 5 }, residual: { l: 4, i: 5 }, target: { l: 2, i: 3 } } },
      { date: '2026-06-01T09:00:00Z', event: 'Note without positions' },
      { date: '2026-09-01T09:00:00Z', event: 'Risk updated', at: { inherent: { l: 4, i: 5 }, residual: { l: 3, i: 4 }, target: { l: 2, i: 3 } } },
    ] })
    expect(positionsAt(r, '2025-12-31')).toBeNull()
    expect(positionsAt(r, '2026-07-01')?.residual).toEqual({ l: 4, i: 5 })
    expect(movements([r, risk({ id: 'b', ref: 'R-002' })], 'residual', '2026-07-01')).toEqual([
      { ref: 'R-001', title: 'Outage', from: { l: 4, i: 5 }, to: { l: 3, i: 4 }, change: -8 },
      { ref: 'R-002', title: 'Outage', from: null, to: { l: 3, i: 4 }, change: null },
    ])
  })

  it('filters, picks the overlay limit and fills cells', () => {
    const reg = { ...emptyRegister(9), limits: { Technology: 6 }, risks: [risk({}), risk({ id: 'b', ref: 'R-002', businessUnit: 'Wholesale', residual: { l: 3, i: 4 } }), risk({ id: 'c', ref: 'R-003', status: 'Closed' })] }
    expect(filterRisks(reg, { businessUnit: 'Retail', category: '', includeClosed: false }).map(r => r.ref)).toEqual(['R-001'])
    expect(overlayLimit(reg, '')).toBe(9)
    expect(overlayLimit(reg, 'Technology')).toBe(6)
    expect(cells(filterRisks(reg, { businessUnit: '', category: '', includeClosed: false }), 'residual', 5).get('3-4')?.map(r => r.ref)).toEqual(['R-001', 'R-002'])
  })

  it('records positions on imported risks', () => {
    const out = importCsv(toCsv([risk({})]), [], '2026-01-01T00:00:00Z', () => 'x')
    expect(out.errors).toEqual([])
    expect(out.risks[0].history[0].at?.residual).toEqual({ l: 3, i: 4 })
  })
})
