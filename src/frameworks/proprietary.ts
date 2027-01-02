/**
 * Registry for authorised proprietary frameworks (brief §7.9).
 *
 * Lumina supplies the structure only. Every definition, construct, prompt and
 * citation is entered by the rights holder and shown as theirs. Nothing is
 * pre-filled or generated. A framework appears in the library only once it
 * records who authorised it, when and on what terms. Established concepts
 * from published research stay in the main catalogue under their original
 * sources and are not entered here as proprietary.
 */
import { z } from 'zod'
import type { Project } from '../pages/EnterpriseWorkspaceData'

export const registryPrefix = 'FRAMEWORK · '
export const packetTitle = 'Proprietary framework v1'
const isoDate = z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/, 'Use YYYY-MM-DD')
const line = (max: number) => z.string().trim().max(max)

export const proprietarySchema = z.object({
  version: z.literal(1),
  name: line(120).min(1, 'Name the framework'),
  pillar: z.enum(['strategy', 'risk', 'finance']),
  rightsHolder: line(160).min(1, 'Name the rights holder'),
  authors: line(300),
  summary: line(2000),
  constructs: z.array(z.object({ name: line(120).min(1, 'Name the construct'), definition: line(1000).min(1, 'Enter the definition as the rights holder states it'), source: line(400).min(1, 'Cite where the definition is published or recorded') })).max(20),
  prompts: z.array(line(300).min(1)).max(20),
  citations: z.array(line(400).min(1)).max(20),
  status: z.enum(['Draft', 'Authorised', 'Withdrawn']),
  authorisation: z.object({ by: line(160), role: line(160), date: isoDate, terms: line(1000) }),
}).superRefine((f, ctx) => {
  if (f.status !== 'Authorised') return
  const a = f.authorisation
  if (!a.by || !a.date || !a.terms) ctx.addIssue({ code: 'custom', path: ['authorisation'], message: 'Authorisation needs who authorised it, the date and the terms of use' })
  if (!f.summary) ctx.addIssue({ code: 'custom', path: ['summary'], message: 'Enter the rights holder’s description before authorising' })
  if (!f.prompts.length) ctx.addIssue({ code: 'custom', path: ['prompts'], message: 'Add at least one worksheet prompt before authorising' })
})
export type Proprietary = z.infer<typeof proprietarySchema>
export const emptyProprietary = (): Proprietary => ({ version: 1, name: '', pillar: 'strategy', rightsHolder: '', authors: '', summary: '', constructs: [], prompts: [], citations: [], status: 'Draft', authorisation: { by: '', role: '', date: '', terms: '' } })

export interface RegistryEntry { dossierId: string; savedAt: string; versions: number; framework: Proprietary }
/** The latest valid packet of each registry dossier. Records that fail validation are counted, not shown. */
export function readRegistry(records: Project[]): { entries: RegistryEntry[]; invalid: number } {
  const entries: RegistryEntry[] = []
  let invalid = 0
  for (const r of records) {
    if (!r.name.startsWith(registryPrefix)) continue
    const items = r.evidence.filter(e => e.title === packetTitle)
    const last = items[items.length - 1]
    if (!last) continue
    try {
      const p = proprietarySchema.safeParse(JSON.parse(last.notes))
      if (p.success) entries.push({ dossierId: r.id, savedAt: (last as { added?: string }).added ?? '', versions: items.length, framework: p.data })
      else invalid++
    } catch { invalid++ }
  }
  return { entries: entries.sort((a, b) => a.framework.name.localeCompare(b.framework.name)), invalid }
}

export const authorisedFor = (entries: RegistryEntry[], pillar: string) => entries.filter(e => e.framework.status === 'Authorised' && e.framework.pillar === pillar)

export function frameworkText(f: Proprietary): string {
  return [
    `${f.name} (${f.status})`, `Rights holder: ${f.rightsHolder}${f.authors ? '. Authors: ' + f.authors : ''}`,
    f.status === 'Authorised' ? `Authorised by ${f.authorisation.by}${f.authorisation.role ? ', ' + f.authorisation.role : ''}, on ${f.authorisation.date}. Terms: ${f.authorisation.terms}` : 'Not authorised for use.',
    'Content below is supplied by the rights holder and is not verified by Lumina.', '', f.summary, '',
    ...f.constructs.map(c => `${c.name}: ${c.definition} [${c.source}]`), '',
    ...f.prompts.map((p, i) => `${i + 1}. ${p}`), '', ...f.citations.map(c => '- ' + c),
  ].join('\n')
}
