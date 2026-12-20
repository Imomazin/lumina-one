import {useState,useEffect} from 'react'
import {Link} from 'react-router-dom'
import {useWorkspaceRecords} from '../auth/useWorkspaceRecords'
import {actionAdapter} from './WorkflowStudio'
import {dossierAdapter} from './EnterpriseWorkspace'
import {z} from 'zod'

const observation=z.object({kind:z.literal('outcome'),revision:z.string(),year:z.number(),alert:z.boolean(),gap:z.number(),currency:z.enum(['GBP','EUR','USD'])})
export default function Portfolio(){
 const tasks=useWorkspaceRecords(actionAdapter),projects=useWorkspaceRecords(dossierAdapter)
 const [now,setNow]=useState(()=>new Date())
 useEffect(()=>{const timer=setInterval(()=>setNow(new Date()),60000);return()=>clearInterval(timer)},[])
 const day=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-')
 const open=tasks.records.filter(t=>t.status!=='Completed').sort((a,b)=>a.due.localeCompare(b.due))
 const overdue=open.filter(t=>t.due<day)
 const reviews=projects.records.flatMap(p=>{
 const latest=new Map<string,z.infer<typeof observation>>()
 for(const e of p.evidence){
 if(!e.title.startsWith('Outcome · '))continue
 try{const x=observation.parse(JSON.parse(e.notes));latest.set(x.revision+'|'+x.year,x)}catch{continue}
 }
 return [...latest.values()].filter(x=>x.alert).map(x=>({...x,name:p.name}))
 })
 const data=[['Evidence snapshots',projects.records.flatMap(p=>p.evidence.filter(e=>e.title.includes(' | source snapshot '))).length,'/app/integrations'],['Evaluations',projects.records.flatMap(p=>p.evidence.filter(e=>e.title.startsWith('Decision evaluation '))).length,'/app/decision-execution'],['Open actions',open.length,'/app/workflow'],['Overdue',overdue.length,'/app/workflow'],['Variance alerts',reviews.length,'/app/decision-execution']] as const
 return <section className="rounded-2xl border border-[#344659] p-5 bg-[#101923]"><div className="flex flex-wrap justify-between gap-3 items-center"><h2 className="text-xl">Delivery and exceptions</h2><button className="text-sm text-teal-200 underline" disabled={tasks.loading||projects.loading} onClick={()=>void Promise.all([tasks.refresh(),projects.refresh()])}>Refresh records</button></div>
 <p className="text-slate-300 text-sm my-3">{tasks.cloud?'Cloud workspace':'Local guest workspace'} · All scenarios · Latest observation per revision and year</p>
 {tasks.error||projects.error?<p role="alert">Workspace unavailable. Refresh records to retry.</p>:!tasks.ready||!projects.ready?<p>Loading records…</p>:<>
 <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">{data.map(([label,value,to],i)=><Link className="bg-[#1a2634] p-4 rounded-xl hover:bg-[#25354a]" key={label} to={to}><span className="block text-sm text-slate-300">{label}</span><strong className={'text-3xl '+(i>=3&&value?'text-amber-300':'text-teal-200')}>{value}</strong></Link>)}</div>
 {reviews.map(r=><Link key={r.revision+'|'+r.year} to="/app/decision-execution" className="block mt-3 text-amber-200">{r.name} · Year {r.year} · {r.currency} {r.gap.toLocaleString('en-GB',{maximumFractionDigits:2})} variance · Review forecast</Link>)}
 {open.slice(0,3).map(t=><Link key={t.id} to="/app/workflow" className="flex flex-wrap justify-between gap-3 border-t border-slate-700 mt-3 pt-3 text-sm"><span>{t.title} · {t.owner}</span><span className={t.due<day?'text-amber-300':'text-teal-200'}>{t.due<day?'Overdue':'Due'} {t.due}</span></Link>)}
 </>}</section>
}