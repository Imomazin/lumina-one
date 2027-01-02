/**
 * Links recorded by a person between a strategic option, the risks it depends on and the investment that funds it.
 * They are kept per scenario in one workspace record, separate from the engine versions, so recording a link never
 * changes an approved model. Options are identified by name, risks by register reference and investments by
 * appraisal project name, because those are the identifiers the saved versions carry.
 */
import { z } from 'zod'
import type { Project } from '../pages/EnterpriseWorkspaceData'

export const LINKS_MARKER = 'Decision links v1'
const text = (max: number) => z.string().trim().min(1).max(max)
export const linkSchema = z.object({
  option: text(120),
  risks: z.array(text(40)).max(25).refine(r => new Set(r).size === r.length, 'Each risk once'),
  project: text(120).nullable(),
  note: z.string().trim().max(500),
  by: text(200),
  at: z.string().datetime(),
}).refine(l => l.risks.length > 0 || l.project !== null, 'Link at least one risk or an investment')
export type DecisionLink = z.infer<typeof linkSchema>
const fileSchema = z.object({ links: z.array(linkSchema).max(60) })

/** The scenario's links record, newest first if several exist, and the links it holds. Unreadable content is reported, not dropped silently. */
export function readLinks(records: Project[], scenario: string | null): { record: Project | null; links: DecisionLink[]; invalid: boolean } {
  const found = records.filter(r => r.scenarioId === scenario && r.evidence.some(e => e.title === LINKS_MARKER))
    .sort((a, b) => (b.evidence.find(e => e.title === LINKS_MARKER)!.added).localeCompare(a.evidence.find(e => e.title === LINKS_MARKER)!.added))
  const record = found[0] ?? null
  if (!record) return { record: null, links: [], invalid: false }
  try { return { record, links: fileSchema.parse(JSON.parse(record.evidence.find(e => e.title === LINKS_MARKER)!.notes)).links, invalid: false } }
  catch { return { record, links: [], invalid: true } }
}

function write(record: Project | null, links: DecisionLink[], scenario: string | null, organisation: string, now: string, event: string): Project {
  const notes = JSON.stringify(fileSchema.parse({ links }))
  const item = { id: crypto.randomUUID(), title: LINKS_MARKER, added: now, url: '', notes }
  if (!record) return { id: crypto.randomUUID(), name: 'Decision links', organization: organisation, scenarioId: scenario, status: 'Active', history: [{ date: now, event }], evidence: [item] }
  return { ...record, history: [...record.history, { date: now, event }].slice(-200), evidence: [...record.evidence.filter(e => e.title !== LINKS_MARKER), { ...item, id: record.evidence.find(e => e.title === LINKS_MARKER)?.id ?? item.id }] }
}

/** Records or replaces the link for one option. */
export function saveLink(record: Project | null, links: DecisionLink[], input: DecisionLink, scenario: string | null, organisation: string): Project {
  const link = linkSchema.parse(input)
  const next = [...links.filter(l => l.option !== link.option), link]
  const parts = [link.risks.length ? 'risks ' + link.risks.join(', ') : '', link.project ? 'investment ' + link.project : ''].filter(Boolean).join(' and ')
  return write(record, next, scenario, organisation, link.at, 'Linked ' + link.option + ' to ' + parts + ' (' + link.by + ')')
}

export function removeLink(record: Project, links: DecisionLink[], option: string, by: string, now: string): Project {
  return write(record, links.filter(l => l.option !== option), record.scenarioId, record.organization, now, 'Removed the links of ' + option + ' (' + by + ')')
}
