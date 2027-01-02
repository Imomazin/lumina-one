import {useState} from 'react'
import {Link} from 'react-router-dom'
import {useOrganisation} from '../auth/OrganisationContext'
import {useWorkspaceRecords} from '../auth/useWorkspaceRecords'
import {dossierAdapter,type Project} from './EnterpriseWorkspace'
import {actionAdapter} from './WorkflowStudio'
import {download} from '../intelligence/data'
import {readEntry,recordSchema,totals,table,type Entry} from './business'
import './operations.css'

export default function Business(){
 const {scope}=useOrganisation()
 return <Workspace key={scope}/>
}
function Workspace(){
 const {organisation}=useOrganisation()
 const books=useWorkspaceRecords(dossierAdapter),tasks=useWorkspaceRecords(actionAdapter)
 const [currency,setCurrency]=useState<Entry['currency']>('GBP')
 const [message,setMessage]=useState(''),[search,setSearch]=useState(''),[type,setType]=useState<Entry['type']>('Opportunity')
 const [settling,setSettling]=useState(''),[settledOn,setSettledOn]=useState('')
 const all=books.records.flatMap(p=>{const r=readEntry(p);return r?[{p,r}]:[]})
 const rows=all.filter(({r})=>r.currency===currency&&[r.party,r.owner,r.reference,r.type].join(' ').toLowerCase().includes(search.trim().toLowerCase())).sort((a,b)=>a.r.date.localeCompare(b.r.date))
 const summary=totals(rows.map(x=>x.r),currency)
 const money=(amount:number)=>new Intl.NumberFormat('en-GB',{style:'currency',currency}).format(amount/100)
 const locked=!books.ready||books.busy||!books.canWrite
 async function write(r:Entry,p?:Project){
 setMessage('')
 if(locked||p?.status==='Closed')return false
 const at=new Date().toISOString()
 const project:Project=p||{id:crypto.randomUUID(),name:r.type+' · '+r.reference,organization:organisation?.name||'Private workspace',status:'Active',scenarioId:null,evidence:[],history:[]}
 const title='Business record · '+r.type+' · '+r.state
 const evidence=[...project.evidence,{id:crypto.randomUUID(),title,added:at,url:'',notes:JSON.stringify(r)}]
 if(new TextEncoder().encode(JSON.stringify(evidence)).length>240000){setMessage('Dossier limit reached.');return false}
 const ok=await books.save({...project,evidence,history:[{date:at,event:title},...project.history]})
 if(ok){setMessage('Saved '+r.reference+' · '+r.type+' · '+r.state);setSettling('');setSettledOn('');setSearch('')}
 return ok
 }
 async function add(form:HTMLFormElement){
 const data=Object.fromEntries(new FormData(form))
 const result=recordSchema.safeParse({...data,type,currency,kind:'business-record-v1',state:'Active',amount:Math.round(Number(data.amount)*100),probability:type==='Opportunity'?Number(data.probability):100})
 if(!result.success){setMessage('Check the amount, owner, date and reference.');return}
 const r=result.data
 if(all.some(x=>x.r.reference.toLowerCase()===r.reference.toLowerCase())){setMessage('Reference already used. Choose a unique reference.');return}
 if(await write(r))form.reset()
 }
 async function follow(p:Project,r:Entry){
 const ok=await tasks.save({id:p.id,scenarioId:null,status:'Open',owner:r.owner,due:r.date,title:('Follow up '+r.type+' · '+r.reference+' · '+r.party).slice(0,180)})
 if(ok)setMessage('Follow-up saved in Decision workflow.')
 }
 return <div className="op-root"><header className="op-hero"><div><h1>Business register</h1><p>Track opportunities, orders and realised cash. Each record has an evidence dossier and can generate a dated action.</p>
 <div className="op-actions"><Link className="op-secondary" to="/app/decision-execution">Model a decision</Link><Link className="op-secondary" to="/app/workflow">Workflow</Link><Link className="op-secondary" to="/app/enterprise-workspace">Documents</Link></div></div></header>
 <section className="op-panel"><div className="op-form2"><label>Currency<select value={currency} onChange={e=>setCurrency(e.target.value as Entry['currency'])}>{['GBP','EUR','USD'].map(c=><option key={c}>{c}</option>)}</select></label><label>Filter records<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Company, reference, type or owner"/></label></div>
 <p>{books.cloud?'Saved to '+(organisation?.name||'your private workspace'):'Guest records remain on this device. Use test data only.'} Totals reflect the current filter. No currency conversion.</p>
 {books.ready&&<div className="op-result-grid">{[['Weighted opportunities',summary.pipeline],['Open sales',summary.receivable],['Open purchases',summary.payable],['Net realised cash',summary.net]].map(([label,n])=><div key={label} className="op-result"><small>{label}</small><b className="op-money">{money(Number(n))}</b></div>)}</div>}
 <button className="op-secondary" disabled={!rows.length} onClick={()=>download('lumina-register-'+currency+'.csv',table(rows.map(x=>x.r)),'text/csv')}>Export filtered CSV for Excel, Power BI or Tableau</button></section>
 <section className="op-panel"><h2>New record</h2><form onSubmit={e=>{e.preventDefault();void add(e.currentTarget)}}><div className="op-form2">
 <label>Record type<select value={type} onChange={e=>setType(e.target.value as Entry['type'])}>{['Opportunity','Sale','Purchase','Receipt','Payment'].map(x=><option key={x}>{x}</option>)}</select></label>
 <label>Customer or supplier<input name="party" required maxLength={100}/></label><label>Unique reference<input name="reference" required maxLength={80}/></label><label>Amount ({currency})<input name="amount" required type="number" step="0.01" min="0.01" max="10000000000"/></label>
 {type==='Opportunity'&&<label>Win probability (%)<input name="probability" type="number" min="0" max="100" step="1" required/></label>}
 <label>{['Receipt','Payment'].includes(type)?'Transaction date':'Due date'}<input name="date" type="date" required/></label><label>Owner<input name="owner" required maxLength={80}/></label></div>
 <p className="op-muted">Use a receipt or payment for a standalone transaction. For an existing order, record settlement below to avoid counting it twice. Entries do not send invoices or move money.</p>
 <button className="op-primary" disabled={locked}>Save business record</button></form></section>
 {message&&<p className="op-notice" role="status">{message}</p>}
 {(books.error||tasks.error)&&<p role="alert">{books.error||tasks.error}<button className="op-text" onClick={()=>void Promise.all([books.refresh(),tasks.refresh()])}>Refresh</button></p>}
 <section className="op-panel"><h2>Records · {rows.length}</h2>
 {rows.map(({p,r})=><article className="op-result" key={p.id}><h3>{r.party} · {r.reference}</h3><p>{r.type} · {money(r.amount)} · {r.date} · {r.owner} · {p.status==='Closed'?'Archived':r.state}{r.type==='Opportunity'?' · '+r.probability+'%':''}</p>
 <div className="op-actions"><Link className="op-text" to={'/app/enterprise-workspace?dossier='+encodeURIComponent(p.id)}>Evidence and history</Link><a className="op-text" href={'https://find-and-update.company-information.service.gov.uk/search/companies?q='+encodeURIComponent(r.party)} target="_blank" rel="noreferrer">Search Companies House ↗</a></div>
 {p.status!=='Closed'&&r.state==='Active'&&<div className="op-actions">
 {r.type==='Opportunity'&&<><button className="op-secondary" disabled={locked} onClick={()=>void write({...r,type:'Sale',probability:100},p)}>Mark won as sale</button><button className="op-text" disabled={locked} onClick={()=>void write({...r,state:'Lost'},p)}>Mark lost</button></>}
 {['Sale','Purchase'].includes(r.type)&&(settling===p.id?<><label>Settlement date<input type="date" value={settledOn} onChange={e=>setSettledOn(e.target.value)}/></label><button className="op-primary" disabled={locked||!settledOn} onClick={()=>void write({...r,type:r.type==='Sale'?'Receipt':'Payment',date:settledOn},p)}>Record full settlement</button><button className="op-text" onClick={()=>setSettling('')}>Cancel</button></>:<button className="op-secondary" onClick={()=>{setSettling(p.id);setSettledOn('')}}>Settle order</button>)}
 {tasks.records.some(t=>t.id===p.id)?<Link to="/app/workflow">View follow-up</Link>:<button className="op-secondary" disabled={locked||!tasks.ready||!tasks.canWrite||tasks.busy} onClick={()=>void follow(p,r)}>Create follow-up</button>}
 <button className="op-text" disabled={locked} onClick={()=>{if(window.confirm('Exclude this record from totals? Its history and any existing tasks are retained.'))void write({...r,state:'Void'},p)}}>Void record</button>
 </div>}</article>)}</section></div>
}