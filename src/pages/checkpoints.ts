import {z} from 'zod'
const text=z.string()
const score=z.number().int().min(1).max(5)
const num=(lo:number,hi:number)=>z.number().finite().min(lo).max(hi)
const state=z.enum(['Planned','Implemented','Verified','Failed'])
const finance=[num(1,500),num(-20,30),num(0,60),num(0,50),num(0,20),num(0,30),num(0,50),num(0,500),num(1,30),num(0,5),num(0,80)]
const schemas:Record<string,Record<string,z.ZodTypeAny>>={
 strategy:{1:z.array(z.object({id:text,name:text,attractiveness:score,capability:score,feasibility:score,evidence:text})),2:text,3:score,4:score,5:score,6:text,7:num(0,100),8:text,9:text,edit:text},
 risk:{1:text,2:z.array(z.object({id:text,side:z.enum(['Threat','Consequence']),description:text,control:text,owner:text,status:state})),3:z.enum(['Threat','Consequence']),4:text,5:text,6:text,7:state,8:score,9:score,10:score,11:score,12:text,limit:num(1,25)},
 finance:{...Object.fromEntries(finance.map((schema,i)=>[i+1,schema])),base:z.object({values:z.array(z.number()).length(11).refine(v=>finance.every((schema,i)=>schema.safeParse(v[i]).success)),npv:z.number().finite().nullable()}).nullable()}
}
const packet=z.object({version:z.literal(1),pillar:z.enum(['strategy','finance','risk']),scenario:z.string().nullable(),values:z.record(z.string(), z.unknown())})
export type Scope={pillar:string;workspace:string;scenario:string|null}
function entries(s:Scope){
 const shapes={...schemas[s.pillar],memo:text,sources:z.array(text)}
 return Object.entries(shapes).map(([field,schema])=>({field,schema,key:JSON.stringify(['lumina.pillar.1',s.workspace,s.scenario,s.pillar+'.'+field])}))
}
export function capture(s:Scope){
 const values:Record<string,unknown>={}
 for(const {key,field,schema} of entries(s)){
 const raw=sessionStorage.getItem(key)
 if(raw===null)throw Error('Open the model before saving a version.')
 values[field]=schema.parse(JSON.parse(raw)) as unknown
 }
 const encoded=JSON.stringify({version:1,pillar:s.pillar,scenario:s.scenario,values})
 if(encoded.length>180000)throw Error('This version is too large. Export the model instead.')
 return encoded
}
export function restore(s:Scope,encoded:string){
 const data=packet.parse(JSON.parse(encoded))
 if(data.pillar!==s.pillar||data.scenario!==s.scenario)throw Error('This version belongs to another model.')
 const writes=entries(s).map(({key,schema,field})=>({key,prior:sessionStorage.getItem(key),value:JSON.stringify(schema.parse(data.values[field]))}))
 try{for(const w of writes)sessionStorage.setItem(w.key,w.value)}
 catch{for(const w of writes){if(w.prior===null)sessionStorage.removeItem(w.key);else sessionStorage.setItem(w.key,w.prior)}throw Error('Insufficient tab storage.')}
}
/** Validates a stored version packet against its pillar schema without touching browser storage. */
export function parseVersion(encoded:string):{pillar:'strategy'|'risk'|'finance';scenario:string|null;values:Record<string,unknown>}{
 const data=packet.parse(JSON.parse(encoded))
 const shapes:Record<string,z.ZodTypeAny>={...schemas[data.pillar],memo:text,sources:z.array(text)}
 const values:Record<string,unknown>={}
 for(const [field,schema] of Object.entries(shapes))values[field]=schema.parse(data.values[field])
 return {pillar:data.pillar,scenario:data.scenario,values}
}
