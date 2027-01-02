import SeriesReview from './SeriesReview'
import Opportunities from './Opportunities'
import {useState,useEffect,useRef,useMemo,useCallback} from 'react'
import {Link} from 'react-router-dom'
import {Activity,ArrowUpRight,Database,Globe,Landmark,Shield,RefreshCw,CheckCircle2,AlertTriangle,Plug,Download} from 'lucide-react'
import {z} from 'zod'
import {request,download,markets,marketName} from '../intelligence/data'
import {useWorkspaceRecords} from '../auth/useWorkspaceRecords'
import {useOrganisation} from '../auth/OrganisationContext'
import {useStrategyStore} from '../store/strategyStore'
import {dossierAdapter,type Project} from './EnterpriseWorkspace'
import './operations.css'

const catalogue=[
 {id:'tenders',name:'Find a Tender',area:'Strategy · UK procurement',description:'UK notices updated in the past seven days. Review deadlines before bidding.',icon:Landmark,colour:'#64cdbb',source:'https://www.find-tender.service.gov.uk/',param:''},
 {id:'contracts',name:'Contracts Finder',area:'Strategy · UK procurement',description:'Recent public tender notices and buyer details.',icon:Landmark,colour:'#64cdbb',source:'https://www.contractsfinder.service.gov.uk/',param:''},
 {id:'worldbank',name:'World Bank',area:'Strategy · macroeconomics',description:'GDP, inflation, trade, FDI and governance data.',icon:Globe,colour:'var(--l1-strategy-accent)',route:'/app/external-intelligence',source:'https://data.worldbank.org',param:'country'},
 {id:'imf',name:'IMF DataMapper',area:'Strategy · macroeconomic outlook',description:'Historical series and published projections.',icon:Landmark,colour:'var(--l1-strategy-accent)',route:'/app/external-intelligence',source:'https://www.imf.org/external/datamapper/',param:'country'},
 {id:'eurostat',name:'Eurostat',area:'Strategy · European labour markets',description:'Seasonally adjusted monthly unemployment data.',icon:Globe,colour:'var(--l1-strategy-accent)',source:'https://ec.europa.eu/eurostat',param:'geo'},
 {id:'fx',name:'Frankfurter',area:'Finance · exchange rates',description:'Reference currency rates, not tradable prices.',icon:Activity,colour:'var(--l1-finance-accent)',route:'/app/external-intelligence',source:'https://frankfurter.dev',param:'base'},
 {id:'entities',name:'GLEIF',area:'Risk · corporate identity',description:'Legal entity identifiers and registration status.',icon:Database,colour:'var(--l1-risk-accent)',route:'/app/corporate-intelligence',source:'https://www.gleif.org',param:'name'},
 {id:'hazards',name:'USGS',area:'Risk · physical hazards',description:'Recent recorded seismic events.',icon:Globe,colour:'var(--l1-risk-accent)',route:'/app/global-risk',source:'https://earthquake.usgs.gov',param:''},
 {id:'cisa',name:'CISA KEV',area:'Risk · cyber resilience',description:'Known exploited vulnerabilities and remediation guidance.',icon:Shield,colour:'var(--l1-risk-accent)',source:'https://www.cisa.gov/known-exploited-vulnerabilities-catalog',param:''},
 {id:'edgar',name:'SEC EDGAR',area:'Risk · corporate disclosures',description:'Recent filings by US registrant identifier.',icon:Landmark,colour:'var(--l1-risk-accent)',source:'https://www.sec.gov/edgar/search/',param:'name'},
 {id:'crossref',name:'Crossref',area:'Strategy · research',description:'Search titles and publication metadata by topic.',icon:Database,colour:'var(--l1-strategy-accent)',source:'https://www.crossref.org/',param:'name'},
 {id:'epmc',name:'Europe PMC',area:'Risk · research',description:'Published research on health and operational risks.',icon:Globe,colour:'#5cd4be',source:'https://europepmc.org/',param:'name'},
{"id":"fred","name":"FRED","area":"Finance · US labour market","description":"US unemployment rate, monthly. Access is intermittent. Use the BLS feed if unavailable.","source":"https://fred.stlouisfed.org/series/UNRATE","param":"",icon:Globe,colour:'#64cdbb'},
{"id":"ons","name":"ONS","area":"Finance · UK inflation","description":"UK consumer price inflation, annual rate by month.","source":"https://www.ons.gov.uk/economy/inflationandpriceindices/timeseries/d7g7/mm23","param":"",icon:Globe,colour:'#64cdbb'},
{"id":"oecd","name":"OECD","area":"Strategy · UK labour market","description":"Monthly unemployment, age 15 and over.","source":"https://data-explorer.oecd.org","param":"",icon:Globe,colour:'#64cdbb'},
{"id":"openalex","name":"OpenAlex","area":"Strategy · research","description":"Scholarly works and DOI references.","source":"https://openalex.org","param":"name",icon:Globe,colour:'#64cdbb'},
{"id":"semantic","name":"Semantic Scholar","area":"Strategy · research","description":"Find published work by topic.","source":"https://www.semanticscholar.org","param":"name",icon:Globe,colour:'#64cdbb'},
{"id":"gdelt","name":"GDELT","area":"Risk · media coverage","description":"News articles from the past seven days. Verify reports independently.","source":"https://www.gdeltproject.org","param":"name",icon:Globe,colour:'#64cdbb'},
{"id":"bls","name":"US Bureau of Labor Statistics","area":"Finance · US labour market","description":"Unemployment rate by month.","source":"https://www.bls.gov","param":"",icon:Globe,colour:'#64cdbb'},
{"id":"ecb","name":"European Central Bank","area":"Finance · reference rates","description":"Daily euro reference exchange rates.","source":"https://data.ecb.europa.eu","param":"",icon:Globe,colour:'#64cdbb'},
{"id":"datacite","name":"DataCite","area":"Strategy · research","description":"Research datasets and citable resources.","source":"https://datacite.org","param":"name",icon:Globe,colour:'#64cdbb'},
 {id:'events',name:'GDELT Events',area:'Risk · global event monitoring',description:'Media-coded events by location in the latest available release within 45 minutes of the publisher index. Counts reflect reporting volume, not verified incidents.',icon:Globe,colour:'#64cdbb',source:'https://www.gdeltproject.org/',param:''}
] as const
const limited=new Set(['semantic','gdelt','oecd','fred'])
type Connector=typeof catalogue[number]
const snapshot=z.object({provider:z.string(),url:z.string().url(),retrievedAt:z.string().datetime()}).passthrough()
type Snapshot=z.infer<typeof snapshot>
type Outcome={state:'checking'}|{state:'error';message:string;at:string}|{state:'ready';data:Snapshot;rows:Record<string,unknown>[];at:string}
const payloadRows=(data:Snapshot):Record<string,unknown>[]=>{
 const value=data.points??data.rates??data.entities??data.events??data.entries
 if(!Array.isArray(value)||!value.length)throw Error('The provider returned no usable records.')
 return z.array(z.record(z.string(), z.unknown())).parse(value)
}
function value(row:Record<string,unknown>,key:string){const x=row[key];return typeof x==='number'||typeof x==='string'?String(x):''}
function describe(id:string,r:Record<string,unknown>){
 if(id==='worldbank'||id==='imf'||id==='eurostat')return [value(r,'period')||value(r,'year'),value(r,'value')+(value(r,'status')?' ('+value(r,'status')+')':'')]
 if(['events','bls','ecb','datacite','fred','ons','oecd','semantic','openalex','gdelt','crossref','edgar','epmc'].includes(id))return [value(r,'title'),value(r,'date')+' · '+value(r,'ref')]
 if(id==='fx')return [value(r,'currency'),value(r,'rate')+' · '+value(r,'date')]
 if(id==='entities') return [value(r,'name'),value(r,'lei')+' · '+value(r,'country')+' · '+value(r,'status')]
 if(id==='hazards')return [value(r,'place'),'Magnitude '+value(r,'magnitude')]
 return [value(r,'cve')+' · '+value(r,'vendor')+' '+value(r,'product'), 'Added '+value(r,'dateAdded')+' · '+value(r,'requiredAction')]
}
type Props={pillar:string;pin:(note:string)=>void}
function sourcesFor(pillar:string){return catalogue.filter(c=>c.area.startsWith(pillar+' ·'))}
export default function IntegrationCentre(props:Props){
 const {scope}=useOrganisation()
 return <Connections key={scope+props.pillar} {...props}/>
}
function Connections({pillar,pin}:Props){
 const connectors=useMemo(()=>sourcesFor(pillar),[pillar])
 const automatic=useMemo(()=>connectors.filter(c=>!limited.has(c.id)),[connectors])
 const [filter,setFilter]=useState('')
 const [watch,setWatch]=useState(false)
 const [changes,setChanges]=useState<string[]>([])
 const previous=useRef(new Map<string,string>())
 const [values,setValues]=useState<Record<string,string>>({worldbank:'GBR',imf:'GBR',eurostat:'DE',fx:'GBP',entities:'Barclays',edgar:'0000320193',crossref:'organisational ambidexterity',epmc:'supply chain resilience',semantic:'strategic intelligence',openalex:'strategic intelligence',gdelt:'supply chain',datacite:'supply chain resilience'})
 const [outcomes,setOutcomes]=useState<Record<string,Outcome>>({})
 const [selected,setSelected]=useState<string>(automatic[0].id),[dossier,setDossier]=useState(''),[newName,setNewName]=useState(''),[message,setMessage]=useState('')
 const scenario=useStrategyStore(s=>s.scenario)
 const {organisation,activeCloud}=useOrganisation()
 const {records,ready,busy,save,error,cloud,canWrite,refresh}=useWorkspaceRecords(dossierAdapter)
 const active=connectors.find(x=>x.id===selected)!
 const outcome=outcomes[selected]
 const checking=Object.values(outcomes).some(x=>x.state==='checking')
 const tested=Object.values(outcomes).filter(x=>x.state==='ready').length
 const failed=Object.values(outcomes).filter(x=>x.state==='error').length
 const check=useCallback(async(c:Connector)=>{
   setOutcomes(p=>({...p,[c.id]:{state:'checking'}}));setMessage('')
   try{
    const params:Record<string,string>={provider:c.id}
    if(c.param)params[c.param]=values[c.id]
    if(c.id==='worldbank')params.indicator='NY.GDP.MKTP.KD.ZG'
    if(c.id==='imf')params.indicator='NGDP_RPCH'
    const data=snapshot.parse(await request<unknown>(params,AbortSignal.timeout(35000)))
    if(data.provider!==c.id)throw Error('Provider response mismatch.')
    const rows=payloadRows(data)
    const key=JSON.stringify(params),content=JSON.stringify(rows)
    const earlier=previous.current.get(key)
    if(earlier&&earlier!==content)setChanges(old=>[c.name+' · '+(values[c.id]||'Catalogue')+' · '+new Date().toLocaleString('en-GB'),...old].slice(0,12))
    if(previous.current.size>100)previous.current.clear()
    previous.current.set(key,content)
    setOutcomes(p=>({...p,[c.id]:{state:'ready',data,rows,at:new Date().toISOString()}}))
   }catch(e){setOutcomes(p=>({...p,[c.id]:{state:'error',message:e instanceof Error?e.message:'Connection failed.',at:new Date().toISOString()}}))}
 },[values])
 useEffect(()=>{
  if(!watch||checking)return
  const timer=window.setTimeout(()=>{if(document.visibilityState==='visible')void Promise.allSettled(automatic.map(check));else setWatch(false)},3600000)
  return ()=>window.clearTimeout(timer)
 },[watch,checking,automatic,check])
 async function saveSnapshot(){
   if(outcome?.state!=='ready'||!ready||!canWrite)return
   const current=records.find(x=>x.id===dossier)
   if(dossier&&!current||current?.status==='Closed'||!current&&!newName.trim()){setMessage('Select an open dossier or give the new dossier a name.');return}
   const time=new Date().toISOString()
   const scenarioId=cloud?(scenario?.id===activeCloud?.id?activeCloud?.id||null:null):scenario?.id||null
   const project:Project=current||{id:crypto.randomUUID(),name:newName.trim(),organization:organisation?.name||scenario?.organization?.name||'Private workspace',status:'Draft',scenarioId,evidence:[],history:[]}
   const item={id:crypto.randomUUID(),title:active.name+' | source snapshot '+outcome.data.retrievedAt.slice(0,10),url:outcome.data.url,notes:JSON.stringify({schemaVersion:1,kind:'external-source-snapshot',provider:active.name,retrievedAt:outcome.data.retrievedAt,payload:outcome.data},null,2),added:time}
   if(new TextEncoder().encode(JSON.stringify([...project.evidence,item])).length>240000){setMessage('This snapshot would exceed the dossier evidence limit. Export the JSON or save it in a new dossier.');return}
   if(await save({...project,evidence:[...project.evidence,item],history:[{date:time,event:'Source snapshot captured: '+active.name},...project.history]})){setDossier(project.id);setNewName('');setMessage('Source snapshot saved in '+project.name+'.')}
 }
 return <div className="op-root" data-pillar={pillar.toLowerCase()}><header className="op-hero"><div><div className="op-kicker"><Plug size={17}/> LUMINA {pillar[0]} / {pillar}</div><h1>{pillar} integrations</h1><p>Retrieve source data, inspect its provenance and capture evidence for decisions. Status is based on actual requests made during this session.</p><div className="op-actions"><button className="op-primary" disabled={checking} onClick={()=>void Promise.allSettled(automatic.map(check))}><RefreshCw size={17}/> {checking?'Checking connections…':'Check standard sources'}</button><Link to="/app/business" className="op-secondary">Business register</Link><Link to="/app/decision-execution" className="op-secondary">Decision workspace <ArrowUpRight size={16}/></Link></div></div><div className="op-metrics"><div><b>{connectors.length}</b><small>Listed sources</small></div><div><b>{tested}</b><small>Responded</small></div><div><b>{failed}</b><small>Errors</small></div></div></header>
 <section className="op-panel"><label className="op-check"><input type="checkbox" checked={watch} disabled={checking} onChange={e=>{setWatch(e.target.checked);if(e.target.checked)void Promise.allSettled(automatic.map(check))}}/> Check standard public sources hourly while this page is open and visible</label><p className="op-muted">Changes compare returned records for identical searches in this session. Publisher caching may delay updates. Background tabs pause monitoring at the next check.</p>
 {changes.length>0&&<div role="status"><h3>Changed sources</h3>{changes.map((x,i)=><p key={i}>{x}</p>)}<button className="op-text" onClick={()=>setChanges([])}>Acknowledge changes</button></div>}</section>
 <section className="op-panel"><div className="op-section-header"><h2>Business connections</h2><span>Available without provider accounts</span></div>
 <div className="op-result-grid">{[['/app/business','Sales and purchases','Track opportunities, orders and payments. Export CSV for reporting.'],['/app/decision-execution','Cash flow modelling','Use historical cash or import signed amounts from CSV.'],['/app/enterprise-workspace','Evidence and documents','Save links to Google Drive, OneDrive or SharePoint. Permissions stay with the document owner.'],['/app/workflow','Task exchange','Export Jira or Asana CSV and calendar files. Copy an action or draft an email.']].map(([to,label,detail])=><Link to={to} className="op-result" key={to}><h3>{label} ↗</h3><p>{detail}</p></Link>)}</div></section>
 <div className="op-section-header"><h2>Source catalogue</h2><span>{automatic.length} standard · {connectors.length-automatic.length} manual</span></div>
 <label>Find a source<input value={filter} onChange={e=>setFilter(e.target.value)} placeholder="Publisher, topic or pillar"/></label><p className="op-muted">Manual sources returned publisher or archive errors during testing. They are excluded from batch checks. Use Retrieve for a fresh request.</p>
 <div className="op-connect-grid">{[...automatic,...connectors.filter(c=>limited.has(c.id))].filter(c=>(c.name+' '+c.description+' '+c.area).toLowerCase().includes(filter.toLowerCase().trim())).map(c=>{
 const Icon=c.icon,status=outcomes[c.id];return <article className={'op-connect '+(selected===c.id?'op-selected':'')} key={c.id} style={{borderTopColor:c.colour}}><div className="op-connect-head"><span style={{color:c.colour}}><Icon size={24}/></span><span className={'op-status '+(status?.state==='ready'?'ok':status?.state==='error'?'bad':'')}>{status?.state==='ready'?<><CheckCircle2 size={13}/> Responded</>:status?.state==='error'?<><AlertTriangle size={13}/> Error</>:status?.state==='checking'?'Testing…':'Not tested'}</span></div><h3>{c.name}{limited.has(c.id)?' · manual':''}</h3>{status?.state==='error'&&<p className="op-error">{status.message}</p>}<small>{c.area}</small><p>{c.description}</p>
 {c.param==='country'?<label>Market<select value={values[c.id]} onChange={e=>{setValues(p=>({...p,[c.id]:e.target.value}));setOutcomes(p=>{const n={...p};delete n[c.id];return n})}} disabled={checking}>{markets.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>:c.param==='geo'?<label>European market<select value={values[c.id]} disabled={checking} onChange={e=>{setValues(p=>({...p,[c.id]:e.target.value}));setOutcomes(p=>{const n={...p};delete n[c.id];return n})}}>{[['DE','Germany'],['FR','France'],['IT','Italy'],['ES','Spain'],['NL','Netherlands'],['IE','Ireland'],['PL','Poland'],['EU27_2020','European Union']].map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>:c.param==='base'?<label>Base currency<select value={values[c.id]} disabled={checking} onChange={e=>{setValues(p=>({...p,[c.id]:e.target.value}));setOutcomes(p=>{const n={...p};delete n[c.id];return n})}}>{['GBP','EUR','USD','JPY','CAD','NGN','AED','CHF','ZAR','INR','SGD','CNY'].map(id=><option key={id}>{id}</option>)}</select></label>:c.param==='name'?<label>{c.id==='gdelt'?'Public news topic':c.id==='edgar'?'SEC CIK':c.id==='entities'?'Legal entity search':'Public research topic'}<input value={values[c.id]} maxLength={80} disabled={checking} onChange={e=>{setValues(p=>({...p,[c.id]:e.target.value}));setOutcomes(p=>{const n={...p};delete n[c.id];return n})}}/></label>:<div className="op-source-note">Recent published records</div>}
 <div className="op-actions"><button className="op-secondary" disabled={checking} onClick={()=>{setSelected(c.id);void check(c);document.getElementById('source-inspector')?.scrollIntoView({block:'start'})}}><RefreshCw size={15}/> Retrieve</button><button className="op-text" onClick={()=>{setSelected(c.id);setMessage('');document.getElementById('source-inspector')?.scrollIntoView({block:'start'})}}>Inspect <ArrowUpRight size={13}/></button></div></article>})}</div>
 <section id="source-inspector" className="op-panel"><div className="op-section-header"><div><div className="op-kicker">SOURCE INSPECTOR</div><h2>{active.name}</h2></div><a href={active.source} target="_blank" rel="noreferrer" className="op-text">Publisher <ArrowUpRight size={14}/></a></div>
 {outcome?.state==='checking'?<p role="status">Retrieving published data…</p>:outcome?.state==='error'?<p role="alert" className="op-error">{outcome.message}</p>:outcome?.state==='ready'?<><div className="op-provenance"><div><b>{outcome.rows.length}</b> returned records</div><div>Retrieved {new Date(outcome.data.retrievedAt).toLocaleString('en-GB')}</div>{(selected==='worldbank'||selected==='imf')&&<div>{marketName(values[selected])} · GDP growth (%)</div>}<a href={outcome.data.url} target="_blank" rel="noreferrer">Exact source request <ArrowUpRight size={13}/></a></div><SeriesReview key={selected+outcome.at} rows={outcome.rows} id={selected}/>{['contracts','tenders'].includes(selected)?<Opportunities key={outcome.at} rows={outcome.rows} source={outcome.data.url} at={outcome.data.retrievedAt} projects={records} save={save} locked={!ready||busy||!canWrite} organisation={organisation?.name||'Private workspace'}/>:<div className="op-records">{(selected==='worldbank'||selected==='imf'||selected==='eurostat'?outcome.rows.slice(-12).reverse():outcome.rows.slice(0,12)).map((r,i)=>{const [a,b]=describe(selected,r);return <div key={i}><strong>{a}</strong><span>{/^https:\/\//.test(value(r,'ref'))?<a href={value(r,'ref')} target="_blank" rel="noreferrer">{value(r,'date')} · Open record ↗</a>:b}</span><button className="op-text" onClick={()=>{pin([active.name,a,b,outcome.data.retrievedAt,outcome.data.url].join(' · '));setMessage('Evidence attached to this pillar.')}}>Attach to {pillar}</button></div>})}</div>}<div className="op-actions"><button className="op-secondary" onClick={()=>download('lumina-'+selected+'-snapshot.json',JSON.stringify(outcome.data,null,2))}><Download size={15}/> Export source JSON</button>{'route' in active&&<Link className="op-text" to={active.route}>Open intelligence workspace <ArrowUpRight size={15}/></Link>}</div><div className="op-form2"><label>Evidence dossier<select value={dossier} onChange={e=>setDossier(e.target.value)} disabled={!ready||busy||!canWrite}><option value="">New dossier</option>{records.filter(x=>x.status!=='Closed').map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>{!dossier&&<label>Dossier name<input value={newName} maxLength={140} onChange={e=>setNewName(e.target.value)}/></label>}</div><button className="op-primary" disabled={!ready||busy||!canWrite||(!dossier&&!newName.trim())} onClick={()=>void saveSnapshot()}>Save exact source snapshot</button>{message&&<p role="status" className="op-notice">{message}</p>}{error&&<p className="op-error">{error}<button className="op-text" onClick={()=>void refresh()}>Retry</button></p>}<p className="op-muted">{cloud?'Saved records use your authenticated workspace.':'Guest evidence is stored on this device only.'} Source data must be reviewed before use in a model.</p></>:<p className="op-muted">Use only public search terms. Select Retrieve to verify this connection and inspect its returned data.</p>}</section>
 </div>
}
