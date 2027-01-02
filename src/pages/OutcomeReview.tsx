import {useState} from 'react'
import type {Project} from './EnterpriseWorkspace'
import type {Analysis} from '@lumina/orchestrator'
import {z} from 'zod'

const instruction=z.object({kind:z.literal('execution-authorisation'),choice:z.string(),revisionId:z.string(),outputHash:z.string(),owner:z.string()})
export function OutcomeReview({project,revision,hash,analysis,currency,save,disabled}:{project:Project;revision:string;hash:string;analysis:Analysis;currency:string;save:(p:Project)=>Promise<boolean>;disabled:boolean}){
 const [year,Y]=useState(1),[value,V]=useState(''),[limit,L]=useState('10'),[source,S]=useState(''),[status,T]=useState('')
 const auth=project.evidence.flatMap(x=>{if(!x.title.startsWith('Execution authorisation '))return []
 try{const d=instruction.parse(JSON.parse(x.notes));return d.revisionId===revision&&d.outputHash===hash?[d]:[]}catch{return []}})[0]
 const selected=analysis.alternatives.find(a=>a.alternativeId===auth?.choice)
 if(!auth||!selected)return null
 const forecast=selected.riskAdjustedCashflows[year],actual=Number(value),tolerance=Number(limit)
 const valid=!!value.trim()&&!!limit.trim()&&Number.isFinite(actual)&&Math.abs(actual)<=1e12&&tolerance>=0&&tolerance<=100
 const gap=actual-forecast,alert=gap< -Math.abs(forecast)*tolerance/100
 const label='Outcome · '+revision+' · '
 const money=new Intl.NumberFormat('en-GB',{style:'currency',currency})
 const summary='Year '+year+' · '+money.format(actual)+' actual · '+money.format(gap)+' variance · '+(alert?'Review required':'Within downside tolerance')
 async function record(){
 if(!valid||!source.trim()||disabled)return
 const now=new Date().toISOString()
 const evidence=[...project.evidence,{id:crypto.randomUUID(),added:now,title:label+summary,notes:JSON.stringify({kind:'outcome',revision,hash,year,forecast,actual,currency,tolerance,gap,alert,source:source.trim()}),url:''}]
 if(new TextEncoder().encode(JSON.stringify(evidence)).length>240000){T('Dossier size limit reached.');return}
 if(await save({...project,evidence,history:[{date:now,event:summary},...project.history]})){T('Observation saved.');V('');S('')}else T('Save failed. Refresh before retrying.')
 }
 return <section className="op-panel"><h2>Delivery review · {selected.optionName}</h2><p>Owner · {auth.owner}. Compare realised net cash flow after losses with the authorised risk-adjusted forecast. A shortfall beyond tolerance flags a review.</p>
 <div className="op-form2"><label>Forecast period<select value={year} onChange={e=>{Y(Number(e.target.value));V('');T('')}}>{selected.riskAdjustedCashflows.slice(1).map((n,i)=><option key={i} value={i+1}>Year {i+1} · {money.format(n)}</option>)}</select></label><label>Actual net cash flow ({currency})<input type="number" value={value} onChange={e=>{V(e.target.value);T('')}}/></label><label>Downside tolerance (%)<input type="number" min="0" max="100" value={limit} onChange={e=>L(e.target.value)}/></label><label>Actuals source<input value={source} maxLength={300} onChange={e=>S(e.target.value)}/></label></div>
 {valid&&<p role="status" className={alert?'op-error':'op-muted'}>{summary}</p>}
 <button className="op-secondary" disabled={disabled||!valid||!source.trim()} onClick={()=>void record()}>Record observation</button>
 <p role="status">{status}</p>{project.evidence.filter(x=>x.title.startsWith(label)).slice().reverse().map(x=><p key={x.id}>{x.added.slice(0,10)} · {x.title.slice(label.length)}</p>)}</section>
}