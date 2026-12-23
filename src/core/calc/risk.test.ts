import { describe, it, expect } from 'vitest'
import { assurance, aboveAppetite, summarise, nextRef, heat, importCsv, toCsv, parseCsv, csvTemplate, assessmentWarnings, emptyRegister, reviewOverdue, type Risk, type Control, type Register } from './risk'
import { parseVersion } from '../../pages/checkpoints'
import { deriveOutput, type RiskOutput } from '../pillarOutputs'

const today = new Date('2026-12-20T12:00:00Z')
const control = (patch: Partial<Control> = {}): Control => ({ id: 'c', description: 'Dual sourcing', type: 'Preventive', owner: 'Ops', design: 'Effective', operating: 'Effective', lastTested: '2026-06-01', ...patch })
const risk = (patch: Partial<Risk> = {}): Risk => ({
  id: 'r', ref: 'R-001', title: 'Supplier failure', category: 'Supply chain', businessUnit: 'Manufacturing', objective: '', cause: '', event: '', consequence: '', owner: 'Head of procurement',
  inherent: { l: 4, i: 4 }, residual: { l: 3, i: 4 }, target: { l: 2, i: 3 }, velocity: 'Fast', proximity: '3 to 12 months', treatment: 'Reduce', status: 'Open', reviewDate: '', controls: [control()], history: [], ...patch,
})

describe('control assurance', () => {
  it('assures only effective, owned and recently tested controls', () => {
    expect(assurance(control(), today).state).toBe('Assured')
    expect(assurance(control({ operating: 'Partially effective' }), today)).toMatchObject({ state: 'Gap', reasons: ['Operation partially effective'] })
    expect(assurance(control({ lastTested: '2025-11-01' }), today).reasons).toContain('Last test older than 12 months')
    expect(assurance(control({ lastTested: '' }), today).reasons).toContain('Never tested')
    expect(assurance(control({ owner: ' ' }), today).reasons).toContain('No owner')
    expect(assurance(control({ design: 'Not assessed', operating: 'Not assessed' }), today).state).toBe('Not assessed')
  })
})

describe('appetite and summary', () => {
  const register: Register = { defaultLimit: 9, limits: { Technology: 15 }, risks: [
    risk(),
    risk({ id: 'b', ref: 'R-002', category: 'Technology', residual: { l: 3, i: 4 }, controls: [control({ design: 'Ineffective' })], reviewDate: '2026-12-01' }),
    risk({ id: 'c', ref: 'R-003', residual: { l: 5, i: 5 }, status: 'Closed' }),
  ] }
  it('applies category limits over the default and ignores closed risks', () => {
    expect(aboveAppetite(register, register.risks[0])).toBe(true)
    expect(aboveAppetite(register, register.risks[1])).toBe(false)
    expect(aboveAppetite(register, register.risks[2])).toBe(false)
  })
  it('summarises live risks only', () => {
    expect(summarise(register, today)).toEqual({ total: 3, open: 2, aboveAppetite: 1, overdueReviews: 1, controls: 2, assuredControls: 1, highestResidual: { ref: 'R-001', title: 'Supplier failure', score: 12 } })
    expect(reviewOverdue(register.risks[1], today)).toBe(true)
  })
  it('counts live risks by cell', () => {
    const grid = heat(register.risks, 'residual')
    expect(grid[2][3]).toBe(2)
    expect(grid[4][4]).toBe(0)
  })
  it('issues the next free reference', () => {
    expect(nextRef(register.risks)).toBe('R-004')
    expect(nextRef([])).toBe('R-001')
  })
  it('flags assessments that need a second look without changing them', () => {
    expect(assessmentWarnings(risk({ residual: { l: 5, i: 5 } }))).toContain('Residual exposure is above inherent exposure.')
    expect(assessmentWarnings(risk({ controls: [] }))).toContain('Residual exposure is reduced but no control is assured.')
    expect(assessmentWarnings(risk())).toEqual([])
  })
})

describe('CSV', () => {
  it('round trips the register through export and import', () => {
    const original = [risk({ title: 'Quote "and", comma', cause: '=SUM(A1)\nsecond line' })]
    const csv = toCsv(original)
    expect(csv).toContain(`"'=SUM(A1)`)
    const result = importCsv(csv, [], '2026-12-20T00:00:00Z', () => 'new')
    expect(result.errors).toEqual([])
    const { id, controls, history, ...rest } = result.risks[0]
    const { id: _i, controls: _c, history: _h, ...expected } = original[0]
    expect(rest).toEqual(expected)
    expect([id, controls, history]).toEqual(['new', [], [{ date: '2026-12-20T00:00:00Z', event: 'Imported from CSV', at: { inherent: expected.inherent, residual: expected.residual, target: expected.target } }]])
  })
  it('imports the template row', () => {
    const result = importCsv(csvTemplate(), [], 'now', () => 'id')
    expect(result.errors).toEqual([])
    expect(result.risks[0]).toMatchObject({ ref: 'R-001', title: 'Key supplier insolvency', residual: { l: 3, i: 4 }, status: 'Open', controls: [] })
  })
  it('rejects the whole file when any row is invalid', () => {
    const header = parseCsv(csvTemplate())[0].join(',')
    const bad = header + '\r\n' + ',Valid risk,Operational,,,,,,,3,3,2,2,1,1,Slow,3 to 12 months,Reduce,Open,\r\n' + ',Bad rating,Operational,,,,,,,6,3,2,2,1,1,Slow,3 to 12 months,Reduce,Open,\r\n'
    const result = importCsv(bad, [], 'now', () => 'id')
    expect(result.risks).toEqual([])
    expect(result.errors.join(' ')).toMatch(/Row 3: inherent\.l/)
  })
  it('reports missing and unknown columns and duplicate references', () => {
    expect(importCsv('title,colour\r\nA,red', [], 'now', () => 'id').errors[0]).toMatch(/Missing columns/)
    const dup = importCsv(csvTemplate().replace('\r\n""', '\r\n"R-001"'), [risk()], 'now', () => 'id')
    expect(dup.errors).toEqual(['Row 2: reference R-001 already exists.'])
  })
})

describe('versions', () => {
  it('reads versions saved before the register existed as an empty register', () => {
    const old = JSON.stringify({ version: 1, pillar: 'risk', scenario: null, values: { 1: 'Event', 2: [], 3: 'Threat', 4: '', 5: '', 6: '', 7: 'Planned', 8: 3, 9: 4, 10: 2, 11: 3, 12: '', limit: 9, memo: '', sources: [] } })
    const parsed = parseVersion(old)
    expect(parsed.values.register).toEqual(emptyRegister())
    const out = deriveOutput('risk', parsed.values, today) as RiskOutput
    expect(out.register).toMatchObject({ total: 0, open: 0, aboveAppetiteRisks: [] })
  })
  it('lists register risks above appetite in the ONE output', () => {
    const values = { ...parseVersion(JSON.stringify({ version: 1, pillar: 'risk', scenario: null, values: { memo: '', sources: [] } })).values, register: { defaultLimit: 9, limits: {}, risks: [risk()] } }
    const out = deriveOutput('risk', values, today) as RiskOutput
    expect(out.register.aboveAppetiteRisks).toEqual([{ ref: 'R-001', title: 'Supplier failure', residual: 12, limit: 9, owner: 'Head of procurement' }])
  })
})
