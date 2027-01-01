import {Link,useSearchParams} from 'react-router-dom'
import {Building2,GitBranch,Bell,BrainCircuit,Cloud,ArrowUpRight} from 'lucide-react'
import {useOrganisation} from '../auth/OrganisationContext'
import TeamAdministration from './TeamAdministration'
import CloudScenarioHub from './CloudScenarioHub'
import NotificationInbox from './NotificationInbox'
import {lazy,Suspense} from 'react'
const AssistantPanel=lazy(()=>import('../assistant/AssistantPanel').then(m=>({default:m.AssistantPanel})))
const tabs=[{id:'teams',label:'Organisation',Icon:Building2},{id:'scenarios',label:'Scenario library',Icon:GitBranch},{id:'notifications',label:'Notifications',Icon:Bell},{id:'advisor',label:'Lumina Assistant',Icon:BrainCircuit}]
export default function CloudOperations(){
 const [params,setParams]=useSearchParams();const view=tabs.some(t=>t.id===params.get('tab'))?params.get('tab'):'teams'
 const {organisation,accountId,ready}=useOrganisation()
 return <section className="min-h-full bg-[#10171b] text-[#eeeae2] p-5 md:p-10">
 <header className="relative overflow-hidden rounded-3xl border border-[#3a565a] bg-[#19272b] p-7 md:p-10"><div className="absolute inset-y-0 right-0 w-1/2 pointer-events-none bg-[radial-gradient(ellipse_at_right,#315950,transparent_70%)]"/><div className="relative flex flex-wrap justify-between gap-6"><div><p className="text-xs text-emerald-200 tracking-[0.18em]">LUMINA ONE</p><h1 className="text-4xl md:text-5xl mt-3">Cloud command centre</h1><p className="text-slate-300 mt-3 max-w-2xl">Manage access, align the three intelligence engines and keep execution accountable.</p></div><div className="self-start rounded-xl border border-[#59756d] bg-[#122322] p-4 flex gap-3 items-center"><Cloud className="text-emerald-200" size={24}/><div><p className="text-sm">{accountId?(ready?(organisation?.name||'Private workspace'):'Loading account…'):'Guest workspace'}</p><p className="text-xs text-slate-300">{accountId?organisation?.role||'Private owner':'Local exploration'}</p></div></div></div></header>
 {!accountId&&<p className="mt-4 text-amber-200 text-sm">Cloud collaboration requires authentication. <Link className="underline" to="/login">Sign in</Link>.</p>}
 <nav className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3 mt-5 mb-6" aria-label="Cloud operations">{tabs.map(({id,label,Icon})=><button key={id} aria-pressed={view===id} onClick={()=>setParams({tab:id})} className={'flex items-center gap-3 text-left rounded-xl border p-4 '+(view===id?'bg-[#36564e] border-emerald-200':'bg-[#19272b] border-[#33494b] hover:border-[#75938d]')}><Icon size={21} className="text-emerald-200"/><span>{label}</span></button>)}</nav>
 {view==='teams'?<TeamAdministration/>:view==='scenarios'?<CloudScenarioHub/>:view==='notifications'?<NotificationInbox/>:<div className="h-[70dvh] min-h-[520px] rounded-2xl border border-[#33494b] bg-[#0d0b16]"><Suspense fallback={<p className="p-4 text-sm">Loading the assistant…</p>}><AssistantPanel variant="page"/></Suspense></div>}
 <div className="flex flex-wrap gap-4 mt-6 text-sm"><Link to="/app/enterprise-workspace" className="flex gap-1 items-center text-emerald-200">Enterprise dossiers <ArrowUpRight size={15}/></Link><Link to="/app/workflow" className="flex gap-1 items-center text-emerald-200">Decision workflow <ArrowUpRight size={15}/></Link><Link to="/app/exchange" className="flex gap-1 items-center text-emerald-200">Intelligence exchange <ArrowUpRight size={15}/></Link></div>
 </section>
}
