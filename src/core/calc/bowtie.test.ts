import { describe, expect, it } from 'vitest'
import { barrierState, summariseBowtie, bowtieSchema, bowtiesSchema, emptyBowties, type Barrier, type Bowtie } from './bowtie'

const today = new Date('2026-12-01T00:00:00Z')
const bar = (p: Partial<Barrier>): Barrier => ({ id: 'b', pathId: 't1', side: 'Preventive', name: 'Control', owner: 'Ops', result: 'Effective', verified: '2026-06-01', evidence: 'Test report', dependsOn: [], escalation: [], ...p })
const tie = (barriers: Barrier[]): Bowtie => ({ id: 'x', riskId: null, hazard: 'Stored fuel', event: 'Loss of containment', threats: [{ id: 't1', name: 'Corrosion' }, { id: 't2', name: 'Overfill' }], consequences: [{ id: 'c1', name: 'Fire' }], barriers })

describe('bowtie', () => {
  it('counts a control as verified only with an effective result, a date in the window and evidence', () => {
    expect(barrierState(bar({}), today, 12)).toBe('Verified')
    expect(barrierState(bar({ evidence: '' }), today, 12)).toBe('Not verified')
    expect(barrierState(bar({ verified: '2025-06-01' }), today, 12)).toBe('Out of date')
    expect(barrierState(bar({ result: 'Not verified' }), today, 12)).toBe('Not verified')
    expect(barrierState(bar({ result: 'Partially effective' }), today, 12)).toBe('Partially effective')
    expect(barrierState(bar({ result: 'Failed', verified: '' }), today, 12)).toBe('Failed')
  })

  it('finds unprotected paths, single controls, failures, missing owners and failed dependencies', () => {
    const b = tie([
      bar({ id: 'a', name: 'Inspection', owner: '' }),
      bar({ id: 'f', pathId: 't2', name: 'Level alarm', result: 'Failed' }),
      bar({ id: 'd', pathId: 't2', name: 'Operator response', dependsOn: ['f'], escalation: [{ id: 'e', factor: 'Night shift fatigue', safeguard: '' }] }),
    ])
    const s = summariseBowtie(b, today, 12)
    expect(s).toMatchObject({ threats: 2, consequences: 1, controls: 3, verified: 2, failed: 1 })
    expect(s.findings).toEqual(expect.arrayContaining([
      'Consequence “Fire” has no mitigating control.',
      'Threat “Corrosion” relies on a single control.',
      '“Level alarm” is recorded as failed.',
      '“Inspection” has no owner.',
      'Escalation factor “Night shift fatigue” on “Operator response” has no safeguard.',
      '“Operator response” depends on a failed control: Level alarm.',
    ]))
  })

  it('refuses controls on missing paths and dependencies on missing or self controls', () => {
    expect(bowtieSchema.safeParse(tie([bar({})])).success).toBe(true)
    expect(bowtieSchema.safeParse(tie([bar({ pathId: 'c1' })])).success).toBe(false)
    expect(bowtieSchema.safeParse(tie([bar({ dependsOn: ['b'] })])).success).toBe(false)
    expect(bowtieSchema.safeParse(tie([bar({ dependsOn: ['nope'] })])).success).toBe(false)
    expect(bowtiesSchema.parse(emptyBowties()).windowMonths).toBe(12)
  })
})
