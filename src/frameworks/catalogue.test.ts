import { describe, expect, it } from 'vitest'
import { frameworks } from './catalogue'
import { calculators } from './calculators'
import { frameworkCounts } from './summary'

const finance = frameworks.filter(f => f.pillar === 'finance')
const run = (name: string, v: Record<string, string>) => calculators[name].run(v)
const num = (s: string) => Number(s.replace(/[^0-9.−-]/g, '').replace('−', '-'))

describe('framework catalogue', () => {
  it('has unique ids and counts that match the summary shown in navigation', () => {
    expect(new Set(frameworks.map(f => f.id)).size).toBe(frameworks.length)
    for (const p of ['strategy', 'risk', 'finance'] as const) expect(frameworks.filter(f => f.pillar === p).length).toBe(frameworkCounts[p])
  })

  it('gives every calculator a catalogue entry', () => {
    const names = new Set(frameworks.map(f => f.name))
    expect(Object.keys(calculators).filter(k => !names.has(k))).toEqual([])
  })

  it('covers the finance areas and methods named in the brief', () => {
    const areas = ['Financial statements', 'Ratio analysis', 'Capital budgeting', 'Investment appraisal', 'Valuation', 'Corporate finance', 'Cost management', 'Working capital', 'Forecasting', 'Portfolio analysis', 'Risk-adjusted returns', 'Financial distress', 'Capital structure', 'Performance measurement', 'Management accounting', 'Financial strategy']
    const cats = new Set(finance.map(f => f.category))
    expect(areas.filter(a => !cats.has(a))).toEqual([])
    const required = [/DuPont/, /Enterprise DCF/, /WACC/, /CAPM/, /\(NPV\)/, /\(IRR\)/, /MIRR/, /ROIC/, /EVA/, /Altman Z-score/, /Altman Z′/, /Altman Z″/, /Gordon/, /Comparable company/, /Precedent transaction/, /Activity-based costing/, /Cost-volume-profit/, /Cash conversion cycle/, /Zero-based budgeting/, /Rolling forecast/, /Economic order quantity/, /scenario analysis/i, /sensitivity analysis/i, /stress testing/i, /Mean-variance/, /Capital rationing/]
    expect(required.filter(r => !finance.some(f => r.test(f.name))).map(String)).toEqual([])
  })

  it('links finance methods built into Lumina F to a real tab', () => {
    const tabs = ['/app/financial-studio', '/app/financial-studio/statements', '/app/financial-studio/analysis', '/app/financial-studio/variance', '/app/financial-studio/appraisal']
    const linked = finance.filter(f => f.studio)
    expect(linked.length).toBeGreaterThan(15)
    for (const f of linked) { expect(tabs).toContain(f.studio); expect(f.studioLabel).toBeTruthy() }
  })
})

describe('strategy library', () => {
  const strategy = frameworks.filter(f => f.pillar === 'strategy')
  it('covers the methods named in the brief without renamed duplicates', () => {
    const required = ['SWOT analysis', 'TOWS matrix', 'PESTLE analysis', "Porter's Five Forces", "Porter's generic strategies", 'Value chain analysis', 'Ansoff matrix', 'BCG growth-share matrix', 'GE-McKinsey nine-box matrix', 'McKinsey 7S', 'VRIO', 'VRIN', 'Resource-based view', 'Dynamic capabilities', 'Blue Ocean strategy', 'Strategy canvas', 'Four actions framework', 'Business Model Canvas', 'Value Proposition Canvas', 'Balanced Scorecard', 'Strategy map', 'Scenario planning', 'Strategic group mapping', 'Core competence', 'Three horizons', "Bowman's strategy clock", 'Game theory payoff matrix', 'Real options reasoning', 'Stakeholder power-interest mapping', 'Jobs to be Done', 'Product life cycle', 'Industry life cycle', 'Diamond model', 'CAGE distance framework', 'Integration-responsiveness framework', 'OLI eclectic paradigm', 'Organisational ambidexterity', 'Exploration and exploitation', 'Lean Canvas', 'Objectives and key results (OKR)', 'Hoshin Kanri', 'Theory of constraints']
    expect(required.filter(n => !strategy.some(f => f.name === n))).toEqual([])
    const norm = (n: string) => n.toLowerCase().replace(/[^a-z]/g, '')
    expect(new Set(strategy.map(f => norm(f.name))).size).toBe(strategy.length)
  })
  it('gives every strategy method its conditions for use, limitations and related methods that exist', () => {
    for (const f of strategy) {
      expect(f.use, f.name).toBeTruthy(); expect(f.limits, f.name).toBeTruthy()
      expect(f.related?.length, f.name).toBeGreaterThan(0)
      for (const r of f.related ?? []) { expect(frameworks.some(x => x.id === r), f.name + ' → ' + r).toBe(true); expect(r).not.toBe(f.id) }
    }
  })
  it('links methods built into Lumina S to a real tab', () => {
    const tabs = ['/app/strategic-studio/diagnosis', '/app/strategic-studio/options', '/app/strategic-studio/execution']
    for (const f of strategy.filter(x => x.studio)) expect(tabs).toContain(f.studio)
  })
})

describe('risk library', () => {
  const risk = frameworks.filter(f => f.pillar === 'risk')
  it('covers the methods named in the brief', () => {
    const required = [/ISO 31000/, /COSO enterprise/, /IEC 31010/, /Bow-tie/, /\(FMEA\)$/, /Fault tree/, /Event tree/, /HAZOP/, /HAZID/, /Root cause/, /Business impact/, /scenario analysis/i, /^Stress testing/, /Delphi/, /breakdown structure/, /RCSA/, /Three Lines/, /Business continuity/, /NIST Cybersecurity/, /FAIR/, /Operational resilience/, /Supply-chain/, /Project risk/, /Strategic risk/, /Risk appetite framework/, /Monte Carlo/, /Expected shortfall/, /Risk-adjusted performance/, /Emerging risk/]
    expect(required.filter(r => !risk.some(f => r.test(f.name))).map(String)).toEqual([])
  })
  it('gives every risk method its conditions for use, limitations and related methods that exist', () => {
    for (const f of risk) {
      expect(f.use, f.name).toBeTruthy(); expect(f.limits, f.name).toBeTruthy()
      for (const r of f.related ?? []) expect(frameworks.some(x => x.id === r), f.name + ' → ' + r).toBe(true)
    }
  })
})

describe('new finance calculators', () => {
  it('computes Altman scores with the published weights and labels zones without a probability', () => {
    const z = run('Altman Z-score assessment', { x1: '0.2', x2: '0.3', x3: '0.1', x4: '1.5', x5: '1.2' })
    expect(num(z.value)).toBeCloseTo(1.2 * 0.2 + 1.4 * 0.3 + 3.3 * 0.1 + 0.6 * 1.5 + 1.2, 4)
    expect(z.detail).toMatch(/Safe zone/)
    expect(z.detail).toMatch(/not a probability/)
    const zp = run('Altman Z′-score (private companies)', { x1: '0', x2: '0', x3: '0.05', x4: '0.5', x5: '0.5' })
    expect(num(zp.value)).toBeCloseTo(3.107 * 0.05 + 0.42 * 0.5 + 0.998 * 0.5, 4)
    expect(zp.detail).toMatch(/Distress zone/)
    const zpp = run('Altman Z″-score (non-manufacturers)', { x1: '0.1', x2: '0.1', x3: '0.05', x4: '0.5' })
    expect(num(zpp.value)).toBeCloseTo(0.656 + 0.326 + 0.336 + 0.525, 4)
    expect(zpp.detail).toMatch(/Grey zone/)
  })

  it('computes EOQ, CVP, ABC, growth, common size and a two-asset portfolio', () => {
    expect(num(run('Economic order quantity (EOQ)', { demand: '1000', order: '50', hold: '4' }).value)).toBeCloseTo(Math.sqrt(25000), 3)
    const cvp = run('Cost-volume-profit analysis', { price: '20', var: '12', fixed: '4000', target: '2000', expected: '800' })
    expect(cvp.value).toMatch(/^750/)
    expect(cvp.detail).toMatch(/Break-even 500 units.*37\.5%/)
    expect(() => run('Cost-volume-profit analysis', { price: '10', var: '12', fixed: '1', target: '0', expected: '1' })).toThrow(/Positive unit contribution/)
    expect(num(run('Activity-based costing (ABC)', { pool: '50000', volume: '2000', used: '150' }).value)).toBeCloseTo(3750, 6)
    expect(num(run('Trend analysis', { start: '100', end: '121', periods: '2' }).value)).toBeCloseTo(10, 6)
    expect(num(run('Common-size analysis', { line: '30', base: '120' }).value)).toBeCloseTo(25, 6)
    expect(num(run('Sustainable growth rate', { roe: '15', retention: '60' }).value)).toBeCloseTo(9, 6)
    const pf = run('Mean-variance portfolio analysis', { w: '50', ra: '8', rb: '4', sa: '20', sb: '10', rho: '0' })
    expect(num(pf.value)).toBeCloseTo(6, 6)
    expect(pf.detail).toMatch(/11\.18%/)
    expect(() => run('Mean-variance portfolio analysis', { w: '50', ra: '8', rb: '4', sa: '20', sb: '10', rho: '2' })).toThrow(/between -1 and 1/)
  })
})
