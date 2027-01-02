import {useState} from 'react'
import {Link} from 'react-router-dom'
import {z} from 'zod'
import {Cloud,GitBranch,RefreshCw,UploadCloud,Layers3,ShieldCheck,BarChart3} from 'lucide-react'
import {sharedScenarioSchema} from '../core/sharedScenario'
import {useWorkspaceRecords,type WorkspaceAdapter} from '../auth/useWorkspaceRecords'
import {useOrganisation} from '../auth/OrganisationContext'
import {useStrategyStore,type StrategyScenario} from '../store/strategyStore'
import {useRiskStore} from '../store/riskStore'
import {useFinanceStore} from '../store/financeStore'
const step=z.enum(['discover','diagnose','design','decide','deliver'])
const schema=sharedScenarioSchema.omit({version:true,exportedAt:true}).extend({createdAt:z.string().datetime(),status:z.enum(['draft','active','archived']),currentStep:step.optional(),completedSteps:z.array(step).optional(),confidenceIndex:z.number().min(0).max(100).optional(),riskGauge:z.number().min(0).max(100).optional()})
type Record={id:string;revision?:number;snapshot:StrategyScenario}
const adapter:WorkspaceAdapter<Record>={
 table:'lumina_scenarios',localKey:'lumina-demo-scenarios-v1',
 validate:(v):v is Record=>!!v&&typeof v==='object'&&'id' in v&&'snapshot' in v&&schema.safeParse(v.snapshot).success,
 decode:r=>({id:String(r.id),revision:Number(r.revision),snapshot:schema.parse(r.snapshot)}),
 encode:r=>({snapshot:schema.parse(r.snapshot)})
}
const field='w-full rounded-lg border border-[#53686a] bg-[#10171b] px-3 py-2 mt-1'
const button='rounded-lg border border-[#53686a] px-4 py-2 disabled:opacity-40'
const primary='rounded-lg bg-[#c9ded7] text-[#10171b] px-4 py-2 disabled:opacity-40'
export default function CloudScenarioHub(){
 const {cloud,ready,busy,loading,error,records,save,refresh,canWrite,setError}=useWorkspaceRecords(adapter)
 const {organisation,activeCloud,activateScenario}=useOrganisation()
 const scenario=useStrategyStore(s=>s.scenario)
 const risk=useRiskStore(s=>s.profile);const finance=useFinanceStore(s=>s.model)
 const [name,setName]=useState('');const [objective,setObjective]=useState('');const [years,setYears]=useState(3);const [assumptions,setAssumptions]=useState('')
 const [status,setStatus]=useState('')
 const activeRecord=records.find(r=>r.id===activeCloud?.id)
 const activeLoaded=!!activeRecord&&scenario?.id===activeRecord.id
 const stale=activeLoaded&&activeRecord?.revision!==activeCloud?.revision
 async function create(){
  if(!cloud||!name.trim()||!objective.trim())return
  const now=new Date().toISOString(),id=crypto.randomUUID()
  const snapshot:StrategyScenario={id,name:name.trim(),objective:objective.trim(),timeHorizon:years,assumptions:assumptions.split('\n').map(t=>t.trim()).filter(Boolean),createdAt:now,updatedAt:now,status:'active'}
  try{schema.parse(snapshot);if(await save({id,snapshot})){activateScenario(snapshot,1);setName('');setObjective('');setAssumptions('');setStatus('Scenario saved and activated across ONE engines.')}}catch{setError('Check the scenario fields and length limits.')}
 }
 async function checkpoint(){
  if(!scenario||!cloud||!canWrite||stale)return
  const existing=activeLoaded&&activeRecord
  const id=existing?existing.id:crypto.randomUUID()
  const snapshot={...scenario,id,updatedAt:new Date().toISOString()}
  try{schema.parse(snapshot);if(await save({id,snapshot,revision:existing?existing.revision:undefined})){activateScenario(snapshot,existing?(existing.revision||0)+1:1);setStatus('Cloud checkpoint saved.')}}catch{setError('This scenario could not be saved. Review the fields.')}
 }
 if(!cloud)return <section className="rounded-2xl border border-[#33494b] bg-[#19272b] p-6"><Cloud className="text-emerald-200 mb-4"/><h2 className="text-xl">Cloud scenario library</h2><p className="mt-2 text-slate-300">Sign in to save scenario revisions and activate them across the ONE strategy, risk and finance models.</p><Link className={primary+' inline-block mt-4'} to="/login">Sign in</Link></section>
 return <div className="space-y-5">
 {(error)&&<p role="alert" className="rounded-lg bg-rose-950/50 border border-rose-800 p-3 text-rose-200">{error}</p>}{status&&<p role="status" className="text-emerald-200">{status}</p>}
 <div className="grid lg:grid-cols-3 gap-4">{[{Icon:Layers3,label:'Strategy',value:scenario?.name||'No active scenario',desc:scenario?scenario.timeHorizon+'-year horizon':'Select a cloud scenario',path:'/app/strategic-studio'},{Icon:ShieldCheck,label:'Risk',value:risk?.overallExposure||'Not computed',desc:risk?risk.exposureCategories.length+' indicative exposures':'Derived from the active scenario',path:'/app/risk-studio'},{Icon:BarChart3,label:'Finance',value:finance?.pressureLevel||'Not computed',desc:finance?.capitalBufferRequirement||'Illustrative model',path:'/app/financial-studio'}].map(({Icon,label,value,desc,path})=><Link key={label} to={path} className="rounded-2xl bg-[#19272b] border border-[#33494b] p-5 hover:border-emerald-200"><div className="flex justify-between text-emerald-200"><span>{label}</span><Icon size={22}/></div><p className="text-2xl break-words mt-4">{value}</p><p className="text-xs text-slate-300 mt-2">{desc}</p></Link>)}</div>
 <div className="rounded-2xl border border-[#33494b] bg-[#19272b] p-5"><div className="flex flex-wrap justify-between gap-3"><div><h2 className="text-xl flex items-center gap-2"><GitBranch size={20}/>Scenario library</h2><p className="text-sm text-slate-300 mt-1">{organisation?.name||'Private account'} · {records.length} cloud scenarios</p></div><button className={button+' flex items-center gap-2'} disabled={busy||loading} onClick={()=>void refresh()}><RefreshCw size={16}/>Refresh revisions</button></div>
 {loading&&<p role="status" className="mt-4">Loading scenarios…</p>}{ready&&!records.length&&<p className="mt-4 text-slate-300">No saved scenarios. Create one below.</p>}
 <div className="grid md:grid-cols-2 gap-3 mt-4">{records.map(r=><article key={r.id} className={'border rounded-xl p-4 '+(activeLoaded&&r.id===scenario?.id?'border-emerald-300 bg-[#213c3b]':'border-[#53686a]')}><div className="flex justify-between gap-2"><h3 className="text-lg break-words">{r.snapshot.name}</h3><span className="text-xs text-emerald-200 whitespace-nowrap">Rev {r.revision}</span></div><p className="text-slate-300 text-sm mt-2 line-clamp-2">{r.snapshot.objective}</p><p className="text-xs text-slate-300 mt-3">{r.snapshot.timeHorizon} years · {r.snapshot.assumptions.length} assumptions</p><button disabled={loading||busy||!ready} className={button+' mt-3'} onClick={()=>{activateScenario(r.snapshot,r.revision||1);setStatus('Revision '+r.revision+' activated in ONE.')}}>Load revision into ONE</button></article>)}</div>
 {stale&&<p role="alert" className="mt-4 text-amber-200">A newer cloud revision exists. Load it before saving changes.</p>}
 {scenario&&canWrite&&<div className="mt-4 border-t border-[#53686a] pt-4 flex flex-wrap gap-3 items-center"><p className="text-sm">{activeLoaded?'Save the active scenario changes as a new revision.':'Save your current working scenario as a new cloud record.'}</p><button disabled={!ready||busy||stale} className={primary+' flex gap-2 items-center'} onClick={()=>void checkpoint()}><UploadCloud size={18}/>{activeLoaded?'Save checkpoint':'Publish working scenario'}</button></div>}
 </div>
 {canWrite&&<form className="rounded-2xl border border-[#33494b] bg-[#19272b] p-5" onSubmit={e=>{e.preventDefault();void create()}}><h2 className="text-xl">Create cloud scenario</h2><div className="grid lg:grid-cols-2 gap-4 mt-4"><label>Scenario name<input required maxLength={200} value={name} onChange={e=>setName(e.target.value)} className={field}/></label><label>Horizon (years)<input required type="number" min={1} max={100} value={years} onChange={e=>setYears(Number(e.target.value))} className={field}/></label><label className="lg:col-span-2">Strategic objective<textarea required maxLength={10000} value={objective} onChange={e=>setObjective(e.target.value)} className={field}/></label><label className="lg:col-span-2">Assumptions, one per line<textarea maxLength={20000} value={assumptions} onChange={e=>setAssumptions(e.target.value)} className={field}/></label></div><button className={primary+' mt-4'} disabled={!ready||busy||!name.trim()||!objective.trim()||years<1||years>100}>Create and activate</button></form>}
 {!canWrite&&<p className="text-sm text-slate-300">Viewer access: load and inspect saved scenarios. Editing cloud records requires editor access.</p>}
 <p className="text-xs text-slate-300">Cloud checkpoints are explicit. ONE's internal models share the activated scenario. Embedded standalone engines retain separate sessions. Risk and finance outputs are indicative, not verified forecasts.</p>
 </div>
}
