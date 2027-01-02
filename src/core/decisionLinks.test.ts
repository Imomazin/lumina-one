import { describe, it, expect } from 'vitest'
import { readLinks, saveLink, removeLink, LINKS_MARKER, type DecisionLink } from './decisionLinks'
import type { Project } from '../pages/EnterpriseWorkspaceData'

const at = '2027-01-02T10:00:00.000Z'
const link = (option: string, over: Partial<DecisionLink> = {}): DecisionLink => ({ option, risks: ['R1'], project: null, note: '', by: 'analyst@example.test', at, ...over })

describe('decision links', () => {
  it('creates one record per scenario and replaces the link for the same option', () => {
    const first = saveLink(null, [], link('Expand north'), 'sc', 'Org')
    expect(first).toMatchObject({ name: 'Decision links', scenarioId: 'sc', status: 'Active' })
    expect(first.history[0].event).toBe('Linked Expand north to risks R1 (analyst@example.test)')
    const read = readLinks([first], 'sc')
    const second = saveLink(read.record, read.links, link('Expand north', { risks: [], project: 'Depot' }), 'sc', 'Org')
    expect(second.id).toBe(first.id)
    expect(second.evidence.filter(e => e.title === LINKS_MARKER)).toHaveLength(1)
    expect(readLinks([second], 'sc').links).toEqual([link('Expand north', { risks: [], project: 'Depot' })])
    expect(readLinks([second], 'other')).toEqual({ record: null, links: [], invalid: false })
  })
  it('refuses a link with nothing linked, a repeated risk or a missing author', () => {
    expect(() => saveLink(null, [], link('A', { risks: [] }), 'sc', 'Org')).toThrow(/at least one risk or an investment/)
    expect(() => saveLink(null, [], link('A', { risks: ['R1', 'R1'] }), 'sc', 'Org')).toThrow()
    expect(() => saveLink(null, [], link('A', { by: ' ' }), 'sc', 'Org')).toThrow()
  })
  it('removes one option and keeps the history', () => {
    let r = saveLink(null, [], link('A'), 'sc', 'Org')
    r = saveLink(r, readLinks([r], 'sc').links, link('B'), 'sc', 'Org')
    const after = removeLink(r, readLinks([r], 'sc').links, 'A', 'reviewer@example.test', at)
    expect(readLinks([after], 'sc').links.map(l => l.option)).toEqual(['B'])
    expect(after.history.map(h => h.event)).toHaveLength(3)
  })
  it('reports unreadable content instead of treating it as no links', () => {
    const bad: Project = { id: 'x', name: 'Decision links', organization: 'Org', scenarioId: 'sc', status: 'Active', history: [], evidence: [{ id: 'e', title: LINKS_MARKER, url: '', notes: '{"links":[{"option":""}]}', added: at }] }
    expect(readLinks([bad], 'sc')).toMatchObject({ links: [], invalid: true })
  })
})
