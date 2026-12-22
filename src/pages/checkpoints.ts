import {z} from 'zod'
import {registerSchema,emptyRegister} from '../core/calc/risk'
import {bowtiesSchema,emptyBowties} from '../core/calc/bowtie'
import {quantSchema,emptyQuant} from '../core/calc/quantRisk'
import {controlRegisterSchema,emptyControls} from '../core/calc/controls'
import {indicatorsSchema,emptyIndicators} from '../core/calc/indicators'
import {incidentLogSchema,emptyIncidentLog} from '../core/calc/incidents'
import {statementsSchema} from '../core/calc/statements'
import {appraisalSchema,emptyAppraisal} from '../core/calc/appraisal'
import {portfolioSchema} from '../core/calc/options'
import {executionSchema} from '../core/calc/execution'
import {ledgerSchema} from '../core/calc/ledger'
import {budgetSchema} from '../core/calc/budget'
import {diagnosisSchema} from '../core/calc/diagnosis'
import {financeDefaults} from '../core/calc/finance'
const text=z.string()
const score=z.number().int().min(1).max(5)
const num=(lo:number,hi:number)=>z.number().finite().min(lo).max(hi)
const state=z.enum(['Planned','Implemented','Verified','Failed'])
const finance=[num(1,500),num(-20,30),num(0,60),num(0,50),num(0,20),num(0,30),num(0,50),num(0,500),num(1,30),num(0,5),num(0,80)]
const schemas:Record<string,Record<string,z.ZodTypeAny>>={
 // Strategy defaults match StrategicIntelligence's initial values so a version can be saved from any Strategy tab
 strategy:{1:z.array(z.object({id:text,name:text,attractiveness:score,capability:score,feasibility:score,evidence:text})).default([]),2:text.default(''),3:score.default(3),4:score.default(3),5:score.default(3),6:text.default(''),7:num(0,100).default(40),8:text.default(''),9:text.default(''),edit:text.default(''),portfolio:portfolioSchema.nullable().default(null),execution:executionSchema.nullable().default(null),diagnosis:diagnosisSchema.nullable().default(null)},
 // Risk defaults match RiskStudio's initial draft values so a version can be saved from the register tab alone
 risk:{1:text.default(''),2:z.array(z.object({id:text,side:z.enum(['Threat','Consequence']),description:text,control:text,owner:text,status:state})).default([]),3:z.enum(['Threat','Consequence']).default('Threat'),4:text.default(''),5:text.default(''),6:text.default(''),7:state.default('Planned'),8:score.default(3),9:score.default(4),10:score.default(3),11:score.default(4),12:text.default(''),limit:num(1,25).default(9),register:registerSchema.default(emptyRegister()),bowties:bowtiesSchema.default(emptyBowties()),quant:quantSchema.default(emptyQuant()),controls:controlRegisterSchema.default(emptyControls()),indicators:indicatorsSchema.default(emptyIndicators()),incidents:incidentLogSchema.default(emptyIncidentLog())},
 // Finance defaults match FinancialStudio's initial values so a version can be saved from any Finance tab
 finance:{...Object.fromEntries(finance.map((schema,i)=>[i+1,schema.default(financeDefaults[i])])),statements:statementsSchema.nullable().default(null),appraisal:appraisalSchema.default(emptyAppraisal()),ledger:ledgerSchema.nullable().default(null),budget:budgetSchema.nullable().default(null),base:z.object({values:z.array(z.number()).length(11).refine(v=>finance.every((schema,i)=>schema.safeParse(v[i]).success)),npv:z.number().finite().nullable()}).nullable().default(null)}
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
 const optional=schema.safeParse(undefined)
 if(raw===null&&!optional.success)throw Error('Open the model before saving a version.')
 values[field]=raw===null?optional.data:schema.parse(JSON.parse(raw)) as unknown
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
