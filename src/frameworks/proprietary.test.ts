import { describe, expect, it } from 'vitest'
import { proprietarySchema, emptyProprietary, readRegistry, authorisedFor, frameworkText, registryPrefix, packetTitle, type Proprietary } from './proprietary'
import type { Project } from '../pages/EnterpriseWorkspaceData'

// Placeholder wording only: the registry never ships with real proprietary content.
const fw = (p: Partial<Proprietary>): Proprietary => ({ ...emptyProprietary(), name: 'Test framework', rightsHolder: 'Example Ltd', summary: 'Rights holder text', prompts: ['Prompt one'], ...p })
const rec = (id: string, packets: unknown[], name = registryPrefix + id): Project => ({ id, name, organization: 'Org', scenarioId: null, status: 'Draft', history: [],
  evidence: packets.map((p, i) => ({ id: id + i, title: packetTitle, url: '', notes: typeof p === 'string' ? p : JSON.stringify(p), added: '2026-12-0' + (i + 1) })) })

describe('proprietary framework registry', () => {
  it('ships empty and refuses authorisation without who, when and terms', () => {
    expect(emptyProprietary()).toMatchObject({ summary: '', constructs: [], prompts: [], citations: [], status: 'Draft' })
    expect(proprietarySchema.safeParse(fw({})).success).toBe(true)
    expect(proprietarySchema.safeParse(fw({ status: 'Authorised' })).success).toBe(false)
    expect(proprietarySchema.safeParse(fw({ status: 'Authorised', authorisation: { by: 'Owner', role: 'Founder', date: '2026-12-01', terms: 'Internal use under licence' } })).success).toBe(true)
    expect(proprietarySchema.safeParse(fw({ status: 'Authorised', prompts: [], authorisation: { by: 'Owner', role: '', date: '2026-12-01', terms: 'x' } })).success).toBe(false)
    expect(proprietarySchema.safeParse(fw({ constructs: [{ name: 'Construct', definition: 'Text', source: '' }] })).success).toBe(false)
  })

  it('reads the latest valid packet per dossier and lists only authorised frameworks in the library', () => {
    const ok = fw({ status: 'Authorised', authorisation: { by: 'Owner', role: '', date: '2026-12-01', terms: 'Licence' } })
    const { entries, invalid } = readRegistry([rec('a', [fw({}), ok]), rec('b', ['not json']), rec('c', [fw({ name: 'Other', status: 'Withdrawn' })]), rec('d', [ok], 'Some other dossier')])
    expect(invalid).toBe(1)
    expect(entries.map(e => [e.framework.name, e.versions])).toEqual([['Other', 1], ['Test framework', 2]])
    expect(authorisedFor(entries, 'strategy').map(e => e.dossierId)).toEqual(['a'])
    expect(authorisedFor(entries, 'risk')).toEqual([])
  })

  it('labels exported text as supplied by the rights holder', () => {
    expect(frameworkText(fw({}))).toMatch(/supplied by the rights holder and is not verified/)
    expect(frameworkText(fw({}))).toMatch(/Not authorised for use/)
  })
})
