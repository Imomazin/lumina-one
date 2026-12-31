import type {Finding} from './agents'
export type SourceRecord={id:string;title:string;summary:string;url:string;date:string;status:string}
export type Evidence=SourceRecord & {key:string;source:string;connector:string;retrievedAt:string;review:'pending'|'accepted'|'rejected';scenarioId?:string;reviewedAt?:string;linkedAt?:string}
export type WorkItem={id:string;title:string;detail:string;owner:string;due:string;priority:'routine'|'high';status:'open'|'in-progress'|'done';decisionId?:string;sourceKey?:string;createdAt:string}
export type DecisionEvent={id:string;at:string;type:string;detail:string}
export type Workspace={schema:1;evidence:Evidence[];tasks:WorkItem[];events:DecisionEvent[];auto:boolean}
export const emptyWorkspace=():Workspace=>({schema:1,evidence:[],tasks:[],events:[],auto:false})
export const makeEvent=(type:string,detail:string):DecisionEvent=>({id:crypto.randomUUID(),at:new Date().toISOString(),type,detail})
export const log=(w:Workspace,type:string,detail:string):Workspace=>({...w,events:[makeEvent(type,detail),...w.events].slice(0,300)})
const text=(x:unknown,max:number)=>typeof x==='string'?x.slice(0,max):''
export const secureLink=(x:unknown)=>{try{const u=new URL(text(x,2000));return u.protocol==='https:'&&!u.username&&!u.password?u.toString():''}catch{return ''}}
export function validSourceRecord(v:unknown):SourceRecord|null{
 if(!v||typeof v!=='object')return null
 const x=v as Record<string,unknown>,id=text(x.id,200),title=text(x.title,240).trim();if(!id||!title)return null
 return {id,title,summary:text(x.summary,1800),url:secureLink(x.url),date:text(x.date,50),status:text(x.status,80)}
}
export function importEvidence(w:Workspace,records:unknown[],connector:string,source:string,retrievedAt:string){
 const keys=new Set(w.evidence.map(e=>e.key)),fresh:Evidence[]=[]
 for(const raw of records.slice(0,100)){const record=validSourceRecord(raw);if(!record)continue;const key=connector+':'+source+':'+record.id
 if(keys.has(key)||fresh.length+w.evidence.length>=500)continue
 keys.add(key);fresh.push({...record,key,connector,source,retrievedAt,review:'pending'})}
 return {workspace:fresh.length?log({...w,evidence:[...fresh,...w.evidence]},'Evidence imported',fresh.length+' record(s) from '+source):w,added:fresh.length}
}
export function reviewEvidence(w:Workspace,key:string,review:Evidence['review']){
 const e=w.evidence.find(e=>e.key===key)
 if(!e||e.review===review||e.linkedAt)return w
 return log({...w,evidence:w.evidence.map(e=>e.key===key?{...e,review,reviewedAt:new Date().toISOString()}:e)},'Evidence '+review,e.title)
}
export function linkEvidence(w:Workspace,keys:string[],scenarioId:string){
 const chosen=w.evidence.filter(e=>keys.includes(e.key)&&e.review==='accepted'&&!e.linkedAt)
 if(!chosen.length)return w
 return log({...w,evidence:w.evidence.map(e=>chosen.includes(e)?{...e,scenarioId,linkedAt:new Date().toISOString()}:e)},'Evidence linked',chosen.length+' approved evidence record(s) linked to scenario.')
}
export function createTask(w:Workspace,task:Omit<WorkItem,'id'|'createdAt'|'status'>){
 if(w.tasks.length>=500||!task.title.trim())return w
 if(task.sourceKey&&w.tasks.some(t=>t.sourceKey===task.sourceKey))return w
 const item:WorkItem={...task,id:crypto.randomUUID(),createdAt:new Date().toISOString(),status:'open'}
 return log({...w,tasks:[item,...w.tasks]},'Action created',item.title)
}
export function updateTask(w:Workspace,id:string,change:Partial<Pick<WorkItem,'status'|'owner'|'due'|'priority'>>){
 const task=w.tasks.find(t=>t.id===id);if(!task)return w
 return log({...w,tasks:w.tasks.map(t=>t.id===id?{...t,...change}:t)},'Action updated',task.title+' · '+(change.status||'assignment updated'))
}
/** A rule engine creates proposed internal work only. It never sends or approves external actions. */
export function runPlaybook(w:Workspace,scenarioId:string,findings:Finding[],rules:{evidence:boolean;agents:boolean}){
 const initial=w.tasks.length;let next=w
 if(rules.evidence){for(const e of w.evidence.filter(e=>e.review==='pending').slice(0,30))next=createTask(next,{title:'Validate: '+e.title,detail:'Review source '+e.source+'; assess relevance, credibility and whether it should inform a decision.',owner:'',due:'',priority:'routine',sourceKey:'evidence:'+e.key,decisionId:scenarioId||undefined})}
 if(rules.agents&&scenarioId)for(const f of findings.filter(f=>f.status==='review'))for(const [i,action] of f.next.slice(0,3).entries())next=createTask(next,{title:f.agent+': '+action,detail:f.headline,owner:'',due:'',priority:f.agent==='Risk'||f.agent==='Finance'?'high':'routine',sourceKey:'agent:'+scenarioId+':'+f.agent+':'+i+':'+action,decisionId:scenarioId})
 return {workspace:log(next,'Playbook run',(next.tasks.length-initial)+' new actions created; duplicate proposals suppressed.'),added:next.tasks.length-initial}
}
export function workspaceBrief(w:Workspace,scenario:string){
 return ['# Lumina decision operations brief','Scenario: '+scenario,'Generated: '+new Date().toISOString(),'','## Approved evidence',...w.evidence.filter(e=>e.review==='accepted').map(e=>'- '+e.title+' | '+e.source+' | '+(e.url||'No URL')+' | '+e.date),'','## Action register',...w.tasks.map(t=>'- ['+(t.status==='done'?'x':' ')+'] '+t.title+' — '+t.status+' · '+(t.owner||'Unassigned')+' · '+(t.due||'No due date')),'','Evidence is human-reviewed, not independently validated.'].join('\n')
}
export function validateWorkspace(value:unknown):Workspace{
 if(!value||typeof value!=='object')throw Error('Invalid workspace')
 const x=value as Workspace
 if(x.schema!==1||!Array.isArray(x.evidence)||!Array.isArray(x.tasks)||!Array.isArray(x.events)||x.evidence.length>500||x.tasks.length>500||x.events.length>300)throw Error('Invalid workspace schema or record limits')
 const evidence=x.evidence.map(e=>{const r=validSourceRecord(e);if(!r||typeof e.key!=='string'||!['pending','accepted','rejected'].includes(e.review))throw Error('Invalid evidence')
 return {...r,key:text(e.key,550),source:text(e.source,180),connector:text(e.connector,60),retrievedAt:text(e.retrievedAt,50),review:e.review,scenarioId:text(e.scenarioId,100)||undefined,reviewedAt:text(e.reviewedAt,50)||undefined,linkedAt:text(e.linkedAt,50)||undefined}})
 const tasks=x.tasks.map(t=>{if(!t||typeof t.id!=='string'||typeof t.title!=='string'||!['open','in-progress','done'].includes(t.status)||!['routine','high'].includes(t.priority))throw Error('Invalid action')
 return {id:text(t.id,100),title:text(t.title,300),detail:text(t.detail,1800),owner:text(t.owner,120),due:text(t.due,10),status:t.status,priority:t.priority,createdAt:text(t.createdAt,50),sourceKey:text(t.sourceKey,1000)||undefined,decisionId:text(t.decisionId,100)||undefined}})
 const events=x.events.map(e=>({id:text(e.id,100),at:text(e.at,50),type:text(e.type,100),detail:text(e.detail,400)}))
 if(new Set(evidence.map(e=>e.key)).size!==evidence.length||new Set(tasks.map(t=>t.id)).size!==tasks.length)throw Error('Duplicate workspace identifiers')
 return {schema:1,evidence,tasks,events,auto:!!x.auto}
}
