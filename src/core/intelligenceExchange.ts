import { z } from 'zod'
export const engineId = z.enum(['S','R','F'])
export const exchangeSchema = z.object({
 version:z.literal(1), id:z.string().min(1).max(128), scenarioId:z.string().min(1).max(128),
 source:engineId, destination:engineId, createdAt:z.string().datetime(),
 title:z.string().min(1).max(200), assumptions:z.array(z.string().max(1000)).max(100),
 metrics:z.array(z.object({name:z.string().min(1).max(120),value:z.number().finite(),unit:z.string().max(40)})).max(100),
 provenance:z.string().min(1).max(1000)
}).refine(v=>v.source!==v.destination,{message:'Source and destination must differ'})
export type ExchangePacket=z.infer<typeof exchangeSchema>
export function parsePacket(raw:string):ExchangePacket {
 if(raw.length>250000)throw new Error('Packet exceeds size limit')
 return exchangeSchema.parse(JSON.parse(raw))
}
export function downloadPacket(packet:ExchangePacket){
 const validated=exchangeSchema.parse(packet)
 const url=URL.createObjectURL(new Blob([JSON.stringify(validated,null,2)],{type:'application/json'}))
 const a=document.createElement('a');a.href=url;a.download='lumina-exchange-'+validated.id.replace(/[^a-zA-Z0-9_-]/g,'_')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
