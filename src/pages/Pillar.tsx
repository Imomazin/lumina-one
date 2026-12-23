import Versions from './Versions'
import {useEffect,useState,lazy} from 'react'
import {NavLink,Link,useLocation} from 'react-router-dom'
import {useStrategyStore} from '../store/strategyStore'
import {useOrganisation} from '../auth/OrganisationContext'
import {useDraft} from './useDraft'
import {Prism} from './Prism'
import {frameworkCounts} from '../frameworks/summary'
const Sources=lazy(()=>import('./IntegrationCentre'))
const Register=lazy(()=>import('./RiskRegister'))
const Bowtie=lazy(()=>import('./RiskBowtie'))
const Matrix=lazy(()=>import('./RiskMatrix'))
const Quant=lazy(()=>import('./RiskQuant'))
const Controls=lazy(()=>import('./RiskControls'))
const Indicators=lazy(()=>import('./RiskIndicators'))
const Incidents=lazy(()=>import('./RiskIncidents'))
const Data=lazy(()=>import('./FinanceData'))
const Statements=lazy(()=>import('./FinanceStatements'))
const Appraisal=lazy(()=>import('./FinanceAppraisal'))
const Analysis=lazy(()=>import('./FinanceAnalysis'))
const Variance=lazy(()=>import('./FinanceVariance'))
const Options=lazy(()=>import('./StrategyOptions'))
const Execution=lazy(()=>import('./StrategyExecution'))
const Diagnosis=lazy(()=>import('./StrategyDiagnosis'))
// Extra tabs per pillar: path segment, label, page
const tabs:Record<string,[string,string,React.LazyExoticComponent<()=>React.JSX.Element>][]>={strategy:[['diagnosis','Diagnosis',Diagnosis],['options','Options and portfolio',Options],['execution','Execution register',Execution]],risk:[['register','Risk register',Register],['matrix','Risk matrix',Matrix],['bowtie','Bowtie analysis',Bowtie],['quantitative','Quantitative analysis',Quant],['controls','Control assurance',Controls],['indicators','Appetite and indicators',Indicators],['incidents','Incidents and actions',Incidents]],finance:[['data','Financial data',Data],['statements','Three statements',Statements],['analysis','Sensitivity and value',Analysis],['variance','Budget and variance',Variance],['appraisal','Investment appraisal',Appraisal]]}
const pillars={
 strategy:{name:'Strategy',path:'strategic-studio',title:'Opportunity portfolio',action:'Compare opportunities',count:frameworkCounts.strategy,origin:'https://ambi-sight-reloaded.vercel.app',Studio:lazy(()=>import('./StrategicIntelligence')),links:[['Market observatory','external-intelligence'],['Business register','business']],legacy:['workspace','tools','diagnosis','advisor','dashboard']},
 risk:{name:'Risk',path:'risk-studio',title:'Exposure & controls',action:'Assess exposure',count:frameworkCounts.risk,origin:'https://lumina-r.vercel.app',Studio:lazy(()=>import('./RiskStudio')),links:[['Corporate checks','corporate-intelligence'],['Physical hazards','global-risk']],legacy:['risk-register','risk-indicators','risk-tools','risk-appetite','risk-matrix','case-studies','analytics','alerts','reports','ai-advisor']},
 finance:{name:'Finance',path:'financial-studio',title:'Capital appraisal',action:'Model cash flows',count:frameworkCounts.finance,origin:'https://lumina-f-ivory.vercel.app',Studio:lazy(()=>import('./FinancialStudio')),links:[['Simulation lab','simulation-lab'],['Scenario analysis','scenario']],legacy:['dashboard','inputs','analysis','reports']}
}
type Id=keyof typeof pillars
export default function Pillar({id}:{id:Id}){
 const scenario=useStrategyStore(s=>s.scenario)
 const {scope}=useOrganisation()
 const [version,bump]=useState(0)
 return <Desk restored={version>0} onRestore={()=>bump(v=>v+1)} scenarioId={scenario?.id??null} key={JSON.stringify([id,scope,scenario?.id,version])} id={id} scenario={scenario?.name}/>
}
function Desk({id,scenario,scenarioId,onRestore,restored}:{id:Id;scenario?:string;scenarioId:string|null;onRestore:()=>void;restored:boolean}){
 const p=pillars[id],root='/app/'+p.path
 const {pathname}=useLocation()
 const path=pathname.replace(/\/$/,''),sources=path.endsWith('/integrations'),tab=(tabs[id]??[]).find(([seg])=>path.endsWith('/'+seg))
 const [notes,setNotes]=useDraft<string[]>(id+'.sources',[])
 const [memo,setMemo]=useDraft(id+'.memo','')
 const [error,setError]=useState(false)
 useEffect(()=>{function fail(){setError(true)}window.addEventListener('lumina-storage-error',fail);return()=>window.removeEventListener('lumina-storage-error',fail)},[])
 return <div className={'lp lp-'+id}>
 <header className="lp-head"><div><small>LUMINA {p.name[0]}  /  {p.name.toUpperCase()}</small><h1>{p.title}</h1><p>{scenario||'Independent analysis'} · {error?'Tab storage unavailable. Export before leaving.':restored?'Working from a restored version':'Save a version to keep this draft'}</p></div>
 <Prism id={id}/></header>
 <nav aria-label={p.name+' workspace'} className="lp-nav"><NavLink end to={root}>{p.action}</NavLink>{(tabs[id]??[]).map(([seg,label])=><NavLink key={seg} to={root+'/'+seg}>{label}</NavLink>)}<NavLink to={root+'/integrations'}>Integrations</NavLink><Link to={'/app/frameworks/'+id}>Frameworks · {p.count}</Link><Link to={'/app/'+id}>Scenario model</Link></nav>
 <div className="lp-tools">{p.links.map(([name,path])=><Link key={path} to={'/app/'+path}>{name} ↗</Link>)}<details><summary>Standalone tools</summary><div>Separate session · {p.legacy.map(path=><a key={path} href={p.origin+'/'+path} target="_blank" rel="noreferrer">{path.replace(/-/g,' ')} ↗ </a>)}</div></details></div>
 {!sources&&<Versions pillar={id} scenario={scenarioId} onRestore={onRestore}/>}
 <details className="lp-notes" open={notes.length>0}><summary>Evidence & decision notes · {notes.length} attached</summary>
 {notes.map(n=><div key={n}>{n}<button onClick={()=>setNotes(v=>v.filter(x=>x!==n))}>Remove</button></div>)}
 <label>How does the evidence affect your {id} decision?<textarea value={memo} onChange={e=>setMemo(e.target.value)}/></label>
 <a download={'lumina-'+id+'-evidence.txt'} href={'data:text/plain;charset=utf-8,'+encodeURIComponent([p.title,scenario,memo,...notes].join('\n\n'))}>Export evidence and notes ↓</a></details>
 {sources?<Sources pillar={p.name} pin={n=>setNotes(v=>v.includes(n)?v:[n,...v])}/>:tab?(()=>{const Tab=tab[2];return <Tab/>})():<p.Studio/>}
 </div>
}