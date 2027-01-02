import {z} from 'zod'
import type {WorkspaceAdapter} from '../auth/useWorkspaceRecords'
export type Evidence = { id: string; title: string; url: string; notes: string; added: string; filePath?: string; filename?: string }
export type Project = {
  reviewState?: 'Pending'|'Returned'|'Verified'|null
  reporter?: string|null
  verifier?: string|null
  reviewedAt?: string|null
  verificationNote?: string|null
  decision?: {state:'Verified'|'Returned';note:string}
  id: string; name: string; organization: string; scenarioId: string | null; status: 'Draft'|'Active'|'Closed'; evidence: Evidence[]; history: { date: string; event: string }[]; revision?: number }
export const statuses: Project['status'][] = ['Draft','Active','Closed']
export const dossierAdapter: WorkspaceAdapter<Project> = {
  table: 'lumina_dossiers', localKey: 'lumina-project-dossiers-v1',
  validate: (raw): raw is Project => {
    if (!raw || typeof raw !== 'object') return false
    const p = raw as Partial<Project>
    return typeof p.id === 'string' && typeof p.name === 'string' && typeof p.organization === 'string' && statuses.includes(p.status as Project['status']) && Array.isArray(p.evidence) && p.evidence.every(e=>e&&typeof e.id==='string'&&typeof e.title==='string'&&typeof e.url==='string'&&typeof e.notes==='string') && Array.isArray(p.history) && p.history.every(h=>h&&typeof h.event==='string'&&typeof h.date==='string')
  },
  decode: r => ({ reviewState:z.enum(['Pending','Returned','Verified']).nullish().parse(r.review_state),reporter:z.string().nullish().parse(r.reported_by),verifier:z.string().nullish().parse(r.verified_by),reviewedAt:z.string().nullish().parse(r.verified_at),verificationNote:z.string().nullish().parse(r.verification_note), id: z.string().parse(r.id), name: z.string().parse(r.name), organization: z.string().parse(r.organization), scenarioId: r.scenario_id ? z.string().parse(r.scenario_id) : null, status: r.status as Project['status'], evidence: z.array(z.object({id:z.string(),title:z.string(),url:z.string(),notes:z.string(),added:z.string(),filePath:z.string().optional()}).passthrough()).parse(r.evidence??[]), history: z.array(z.object({date:z.string(),event:z.string()})).parse(r.history??[]), revision: Number(r.revision) }),
  encode: p => ({ ...(p.decision?{review_state:p.decision.state,verification_note:p.decision.note}:{}), name: p.name, organization: p.organization, scenario_id: p.scenarioId, status: p.status, evidence: p.evidence, history: p.history }),
}
