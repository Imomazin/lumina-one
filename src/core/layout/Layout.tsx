import { ReactNode, useState } from 'react'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import Footer from './Footer'
import { Link } from 'react-router-dom'
import { useOrganisation } from '../../auth/OrganisationContext'

const engines = [
 {id:'S',name:'Strategy',origin:'https://ambi-sight-reloaded.vercel.app',local:'/app/strategy',tools:[['Workspace','/workspace'],['Tools','/tools'],['Diagnosis','/diagnosis'],['Advisor','/advisor'],['Dashboard','/dashboard']]},
 {id:'R',name:'Risk',origin:'https://lumina-r.vercel.app',local:'/app/risk',tools:[['Dashboard','/'],['Risk register','/risk-register'],['Indicators','/risk-indicators'],['Tools','/risk-tools'],['Appetite','/risk-appetite'],['Matrix','/risk-matrix'],['Case studies','/case-studies'],['Analytics','/analytics'],['Alerts','/alerts'],['Reports','/reports'],['Advisor','/ai-advisor'],['Integrations','/integrations']]},
 {id:'F',name:'Finance',origin:'https://lumina-f-ivory.vercel.app',local:'/app/finance',tools:[['Dashboard','/dashboard'],['Inputs','/inputs'],['Analysis','/analysis'],['Reports','/reports']]}
]
export default function Layout({children}:{children:ReactNode}) {
 const {accountId,organisation,organisations,selectOrganisation,ready}=useOrganisation()
 const [active,setActive]=useState<string|null>(null)
 const [paths,setPaths]=useState<Record<string,string>>({S:'/',R:'/',F:'/'})
 const engine=engines.find(e=>e.id===active)
 return <div className="lumina-shell flex h-dvh bg-[#eeeae2] dark:bg-[#10171b]"><Sidebar/><div className="flex flex-col flex-1 min-w-0 overflow-hidden"><Topbar/>
 <nav aria-label="Intelligence engine dock" className="flex flex-wrap items-center gap-2 border-b border-slate-400 bg-[#19272b] text-[#eeeae2] px-4 py-3">
 {accountId&&<label className="flex items-center gap-2 text-xs">Workspace <select aria-label="Workspace scope" className="bg-[#10171b] border border-slate-500 rounded-full px-3 py-2 text-sm" value={organisation?.id||''} disabled={!ready} onChange={e=>{setActive(null);selectOrganisation(e.target.value||null)}}><option value="">Private account</option>{organisations.map(o=><option key={o.id} value={o.id}>{o.name} · {o.role}</option>)}</select></label>}
 <button onClick={()=>setActive(null)} aria-pressed={!active} className={'rounded-full px-4 py-2 border '+(!active?'bg-[#c9ded7] text-[#10171b]':'border-slate-500')}>ONE workspace</button>
 {engines.map(e=><button key={e.id} onClick={()=>setActive(e.id)} aria-pressed={active===e.id} className={'rounded-full px-4 py-2 border '+(active===e.id?'bg-[#c9ded7] text-[#10171b]':'border-slate-500')}>Lumina {e.id} · {e.name}</button>)}
 <Link to="/app/exchange" onClick={()=>setActive(null)} className="rounded-full border border-slate-500 px-4 py-2">Intelligence exchange</Link>
 <Link to="/app/external-intelligence" onClick={()=>setActive(null)} className="rounded-full border border-slate-500 px-4 py-2">External intelligence</Link>
 <Link to="/app/corporate-intelligence" onClick={()=>setActive(null)} className="rounded-full border border-slate-500 px-4 py-2">Corporate intelligence</Link>
 <Link to="/app/global-risk" onClick={()=>setActive(null)} className="rounded-full border border-slate-500 px-4 py-2">Global risk</Link>
 <Link to="/app/strategic-studio" onClick={()=>setActive(null)} className="rounded-full border border-slate-500 px-4 py-2">Strategic studio</Link>
 <Link to="/app/risk-studio" onClick={()=>setActive(null)} className="rounded-full border border-slate-500 px-4 py-2">Risk studio</Link>
 <Link to="/app/financial-studio" onClick={()=>setActive(null)} className="rounded-full border border-slate-500 px-4 py-2">Financial studio</Link>
 <Link to="/app/simulation-lab" onClick={()=>setActive(null)} className="rounded-full border border-slate-500 px-4 py-2">Simulation lab</Link>
 <Link to="/app/recommendations" onClick={()=>setActive(null)} className="rounded-full border border-slate-500 px-4 py-2">Recommendations</Link>
 <Link to="/app/reporting-studio" onClick={()=>setActive(null)} className="rounded-full border border-slate-500 px-4 py-2">Reporting studio</Link>
 <Link to="/app/collaboration" onClick={()=>setActive(null)} className="rounded-full border border-emerald-300 px-4 py-2 text-emerald-200">Cloud command centre</Link>
 <Link to="/app/enterprise-workspace" onClick={()=>setActive(null)} className="rounded-full border border-slate-500 px-4 py-2">Enterprise workspace</Link>
 <Link to="/app/workflow" onClick={()=>setActive(null)} className="rounded-full border border-slate-500 px-4 py-2">Decision workflow</Link>
 </nav>
 {engine&&<div className="bg-[#19272b] text-white px-4 py-3 border-b border-slate-500"><div className="flex flex-wrap gap-2">{engine.tools.map(([label,path])=><button key={path} aria-pressed={paths[engine.id]===path} onClick={()=>setPaths(p=>({...p,[engine.id]:path}))} className={'rounded px-3 py-2 text-xs border '+(paths[engine.id]===path?'bg-[#c9ded7] text-[#10171b]':'border-slate-500')}>{label}</button>)}</div><div className="flex flex-wrap gap-4 mt-3 text-xs"><a href={engine.origin+paths[engine.id]} target="_blank" rel="noopener noreferrer">Open standalone ↗</a><Link to={engine.local} onClick={()=>setActive(null)}>Open ONE local model</Link><button onClick={()=>setActive(null)}>Return to ONE</button></div><p className="text-xs mt-2 text-slate-300">Embedded engine preview. If browser security or sign-in prevents loading, open standalone. Engine sessions and data remain separate.</p></div>}
 <main className={'flex-1 min-w-0 overflow-y-auto '+(active?'hidden':'')}>{children}</main>
 {engines.map(e=><div key={e.id} className={active===e.id?'flex-1 min-h-0':'hidden'}>{paths[e.id]&& (active===e.id||paths[e.id]!=='/')&&<iframe title={'Lumina '+e.id+' full engine'} src={e.origin+paths[e.id]} referrerPolicy="no-referrer" className="w-full h-full border-0" allow="fullscreen"/>}</div>)}
 <Footer/></div></div>
}
