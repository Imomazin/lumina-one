import {z} from 'zod'
import type {WorkspaceAdapter} from '../auth/useWorkspaceRecords'
export type Task = { correctionId?:string|null; id: string; title: string; owner: string; due: string; scenarioId: string | null; status: 'Open' | 'In progress' | 'Completed'; revision?: number; assignedUserId?: string|null }
export const statuses: Task['status'][] = ['Open', 'In progress', 'Completed']
export const actionAdapter: WorkspaceAdapter<Task> = {
  table: 'lumina_actions', localKey: 'lumina-workflow-v1',
  validate: (value): value is Task => {
    if (!value || typeof value !== 'object') return false
    const x = value as Partial<Task>
    return typeof x.id === 'string' && typeof x.title === 'string' && typeof x.owner === 'string' &&
      typeof x.due === 'string' && statuses.includes(x.status as Task['status'])
  },
  decode: r => ({ correctionId:z.string().nullish().parse(r.correction_id), id: z.string().parse(r.id), title: z.string().parse(r.title), owner: z.string().parse(r.assignee), due: z.string().parse(r.due), scenarioId: r.scenario_id ? z.string().parse(r.scenario_id) : null, status: r.status as Task['status'], revision: Number(r.revision), assignedUserId:r.assigned_user_id?z.string().parse(r.assigned_user_id):null }),
  encode: t => ({ title: t.title, assignee: t.owner, due: t.due, scenario_id: t.scenarioId, status: t.status, assigned_user_id:t.assignedUserId||null }),
}

