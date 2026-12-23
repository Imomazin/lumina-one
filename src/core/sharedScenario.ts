import {z} from 'zod'
export const sharedScenarioSchema=z.object({
 version:z.literal(1),id:z.string().min(1).max(128),name:z.string().min(1).max(200),
 objective:z.string().max(10000),timeHorizon:z.number().positive().max(100),
 assumptions:z.array(z.string().max(2000)).max(200),
 updatedAt:z.string().datetime(),exportedAt:z.string().datetime(),
 organization:z.object({name:z.string(),industry:z.string(),size:z.enum(['startup','small','medium','large','enterprise']),challenges:z.array(z.string()),goals:z.array(z.string())}).optional(),
 kpis:z.array(z.object({id:z.string(),name:z.string(),target:z.string(),current:z.string().optional(),unit:z.string().optional()})).optional()
})
export type SharedScenario=z.infer<typeof sharedScenarioSchema>
export function parseScenario(raw:string){if(raw.length>500000)throw Error('Scenario exceeds size limit');return sharedScenarioSchema.parse(JSON.parse(raw))}
export function exportScenario(input:Omit<SharedScenario,'version'|'exportedAt'>){
 const snapshot=sharedScenarioSchema.parse({...input,version:1,exportedAt:new Date().toISOString()})
 const url=URL.createObjectURL(new Blob([JSON.stringify(snapshot,null,2)],{type:'application/json'}))
 const a=document.createElement('a');a.href=url;a.download='lumina-scenario-'+snapshot.id.replace(/[^a-zA-Z0-9_-]/g,'_')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
