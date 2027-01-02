import {useState} from 'react'
import {Link} from 'react-router-dom'
import type {Project} from './EnterpriseWorkspace'
import {recordSchema,readEntry} from './business'
import {z} from 'zod'

const notice=z.object({title:z.string(),ref:z.string(),buyer:z.string(),deadline:z.string().nullish(),status:z.string().optional(),date:z.string().optional(),ocid:z.string().optional(),notice:z.string(),amount:z.number().nullable(),currency:z.string()})
type Notice=z.infer<typeof notice>
export default function Opportunities({rows,source,at,projects,save,locked,organisation}:{rows:Record<string,unknown>[];source:string;at:string;projects:Project[];save:(p:Project)=>Promise<boolean>;locked:boolean;organisation:string}){
 const [filter,F]=useState(''),[message,M]=useState(''),[chosen,C]=useState(''),[only,O]=useState(false)
 const notices=rows.flatMap(row=>{const result=notice.safeParse(row);return result.success?[result.data]:[]})
 const visible=notices.filter(n=>(n.title+' '+n.buyer+' '+n.ref).toLowerCase().includes(filter.toLowerCase().trim())&&(!only||eligible(n)))
 function eligible(n:Notice){return n.status==='active'&&Date.parse(n.deadline||'')>Date.now()}
 async function capture(n:Notice,form:HTMLFormElement){
 const data=Object.fromEntries(new FormData(form))
 if(locked||!eligible(n)){M('Refresh the source and verify that the deadline is still open.');return}
 const ref=(n.ocid||n.ref).slice(0,80)
 if(projects.some(p=>readEntry(p)?.reference===ref)){M('This opportunity is already in the register.');return}
 const entry=recordSchema.safeParse({kind:'business-record-v1',type:'Opportunity',state:'Active',reference:ref,party:data.party,amount:Math.round(Number(data.amount)*100),probability:Number(data.probability),owner:data.owner,currency:data.currency,date:data.date})
 if(!entry.success||entry.data.date>String(n.deadline).slice(0,10)||entry.data.date<new Date().toISOString().slice(0,10)){M('Check the figures and choose a review date from today through the closing date.');return}
 const now=new Date().toISOString()
 const ok=await save({id:crypto.randomUUID(),name:('Tender · '+n.title).slice(0,140),organization:organisation,status:'Active',scenarioId:null,evidence:[{id:crypto.randomUUID(),title:'UK procurement | source snapshot '+at.slice(0,10),url:n.notice||source,notes:JSON.stringify({source,retrievedAt:at,record:n}),added:now},{id:crypto.randomUUID(),title:'Business record · Opportunity · Active',url:'',notes:JSON.stringify(entry.data),added:now}],history:[{date:now,event:'Opportunity recorded from '+ref}]})
 M(ok?'Saved to the business register with the original notice.':'Unable to save. Check workspace access.')
 if(ok)C('')
 }
 return <div className="op-panel"><h3>Review published notices</h3><p>One page of results from the past seven days. Confirm deadlines and eligibility with the buyer. The advertised contract value may cover multiple suppliers.</p>
 <label>Filter this page by title or buyer<input value={filter} onChange={e=>F(e.target.value)}/></label>
 <label className="op-check"><input type="checkbox" checked={only} onChange={e=>O(e.target.checked)}/>Active with a future deadline</label>
 <p>{visible.length} notices · <Link className="op-text" to="/app/business">Business register ↗</Link></p>
 {message&&<p role="status">{message}</p>}
 {visible.map(n=><article key={n.ref} className="op-result"><h3>{n.title}</h3><p>{n.buyer} · {n.ref}</p><p>{n.amount===null?'Value undisclosed':n.currency+' '+n.amount.toLocaleString('en-GB')} · {n.status||'Check status'} · {n.deadline?'Closing '+n.deadline:'No deadline supplied'}</p>
 {n.notice&&<a className="op-text" href={n.notice} target="_blank" rel="noreferrer">Read notice ↗</a>}
 {eligible(n)&&<button className="op-secondary" disabled={locked} onClick={()=>{C(chosen===n.ref?'':n.ref);M('')}}>{chosen===n.ref?'Cancel':'Review as opportunity'}</button>}
 {chosen===n.ref&&<form onSubmit={e=>{e.preventDefault();void capture(n,e.currentTarget)}}><div className="op-form2">
 <label>Buyer<input name="party" required defaultValue={n.buyer.slice(0,100)} maxLength={100}/></label><label>Owner<input name="owner" maxLength={80} required/></label>
 <label>Currency<select name="currency" defaultValue={n.currency||'GBP'}>{['GBP','EUR','USD'].map(c=><option key={c}>{c}</option>)}</select></label><label>Estimated bid value<input name="amount" type="number" min="0.01" step="0.01" required/></label><label>Win probability (%)<input name="probability" type="number" min="0" max="100" required/></label><label>Review date<input name="date" required type="date" max={n.deadline?.slice(0,10)}/></label></div>
 <button disabled={locked} className="op-primary">Save opportunity and evidence</button></form>}</article>)}</div>
}