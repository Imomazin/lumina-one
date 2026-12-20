import {z} from 'zod'
import type {Project} from './EnterpriseWorkspace'

export const recordSchema=z.object({
 kind:z.literal('business-record-v1'),type:z.enum(['Opportunity','Sale','Purchase','Receipt','Payment']),
 party:z.string().trim().min(1).max(100),reference:z.string().trim().min(1).max(80),
 date:z.string().regex(/^\d{4}-\d\d-\d\d$/),currency:z.enum(['GBP','USD','EUR']),
 amount:z.number().int().positive().max(1e12),probability:z.number().int().min(0).max(100),
 owner:z.string().trim().min(1).max(80),state:z.enum(['Active','Lost','Void'])
})
export type Entry=z.infer<typeof recordSchema>
export function readEntry(p:Project){
 for(const e of p.evidence.slice().reverse()){
 if(!e.title.startsWith('Business record · '))continue
 try{return recordSchema.parse(JSON.parse(e.notes))}catch{return null}
 }
 return null
}
export function totals(rows:Entry[],currency:string){
 const active=rows.filter(r=>r.currency===currency&&r.state==='Active')
 const sum=(type:Entry['type'])=>active.filter(r=>r.type===type).reduce((n,r)=>n+r.amount,0)
 return {pipeline:active.filter(r=>r.type==='Opportunity').reduce((n,r)=>n+Math.round(r.amount*r.probability/100),0),receivable:sum('Sale'),payable:sum('Purchase'),net:sum('Receipt')-sum('Payment')}
}
export function table(rows:Entry[]){
 const quote=(s:string)=>'"'+(/^[\s]*[=+@\-]/.test(s)?"'":'')+s.replaceAll('"','""')+'"'
 return ['Type,Counterparty,Reference,Date,Currency,Amount,Probability,Owner,State',...rows.map(r=>[r.type,quote(r.party),quote(r.reference),r.date,r.currency,(r.amount/100).toFixed(2),r.type==='Opportunity'?r.probability:'',quote(r.owner),r.state].join(','))].join('\r\n')
}
export function yearly(rows:Entry[],currency:string,start:number,years:number){
 const amounts=Array<number>(years).fill(0)
 const counts=Array<number>(years).fill(0)
 for(const r of rows){
 const i=Number(r.date.slice(0,4))-start
 if(r.currency!==currency||r.state!=='Active'||i<0||i>=years||!['Receipt','Payment'].includes(r.type))continue
 amounts[i]+=(r.type==='Payment'?-1:1)*r.amount
 counts[i]++
 }
 return amounts.map((v,i)=>counts[i]?(v/100).toFixed(2):'')
}