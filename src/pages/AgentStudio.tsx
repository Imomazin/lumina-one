import {useState,useEffect} from 'react'
import {Link} from 'react-router-dom'
import {Target,Shield,Landmark,Scale,ArrowUpRight,Play,Download,CheckCircle2,Clock,Workflow,AlertCircle,BrainCircuit} from 'lucide-react'
import {useDecisionState} from '../components/DecisionFlow'
import {useAgentStore} from '../store/agentStore'
import {executeAgents} from '../components/AgentRuntime'
import {PageContainer} from '../core/layout'
import {downloadFile} from '../core/intelligence/workbench'
import {useAuth} from '../auth/AuthContext'
import {ROUTES} from '../routes'
const agents=[{name:'Strategy',icon:Target,role:'Tests objective and assumption quality'},{name:'Risk',icon:Shield,role:'Surfaces model exposure and mitigation needs'},{name:'Finance',icon:Landmark,role:'Reviews capital pressure and model limitations'},{name:'Governance',icon:Scale,role:'Checks lineage and requests human review'}] as const
export default function AgentStudio(){
  const {scenario,risk,finance}=useDecisionState()
  const {session}=useAuth()
  const runs=useAgentStore(s=>s.runs),auto=useAgentStore(s=>s.auto),setAuto=useAgentStore(s=>s.setAuto),review=useAgentStore(s=>s.review)
  const current=runs.find(r=>r.scenarioId===scenario?.id && r.revision===scenario.updatedAt)
  const [selected,setSelected]=useState(0)
  const [message,setMessage]=useState('')
  const [provider,setProvider]=useState<'checking'|'ready'|'unavailable'>('checking')
  const [consent,setConsent]=useState(false)
  const [externalResult,setExternalResult]=useState('')
  const [loading,setLoading]=useState(false)
  useEffect(()=>{
    if(!session?.access_token||session.access_token==='demo-token'){setProvider('unavailable');return}
    const abort=new AbortController()
    fetch('/api/agent-review',{headers:{Authorization:'Bearer '+session.access_token},signal:abort.signal}).then(async res=>setProvider(res.ok&&(await res.json()).available?'ready':'unavailable')).catch(()=>{if(!abort.signal.aborted)setProvider('unavailable')})
    return()=>abort.abort()
  },[session?.access_token])
  useEffect(()=>{setExternalResult('');setConsent(false);setMessage('')},[scenario?.id,scenario?.updatedAt])
  const finding=current?.findings[selected]
  const exportBrief=()=>{
    if(!current)return
    const md=['# Lumina decision review',current.scenarioName,'Run: '+current.at,'Local deterministic review — illustrative model, not approval.',...current.findings.flatMap(f=>['## '+f.agent+' — '+f.headline,'Evidence:',...f.evidence.map(e=>'- '+e),'Recommended review:',...f.next.map(n=>'- '+n)]),'Human review: '+(current.reviewed?'Acknowledged locally':'Pending')].join('\n')
    downloadFile('lumina-decision-review.md',md,'text/markdown;charset=utf-8')
  }
  const requestAI=async()=>{
    if(!consent||!current||!session?.access_token||provider!=='ready')return
    setLoading(true);setExternalResult('')
    try{
      const res=await fetch('/api/agent-review',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},body:JSON.stringify({consent:true,review:{scenario:current.scenarioName,findings:current.findings}})})
      const data=await res.json()
      if(!res.ok)throw Error(data.error||'Provider request failed')
      setExternalResult(data.text)
    }catch(e){setExternalResult(e instanceof Error?e.message:'Provider unavailable')}finally{setLoading(false)}
  }
  return <PageContainer maxWidth="wide"><div className="page-heading"><div><p className="section-label">Automated decision review</p><h1>Agent studio</h1><p>Four specialist review agents, shared scenario evidence, human oversight. <Link className="text-link" to="/app/operations?tab=automation">Turn findings into actions <ArrowUpRight size={14}/></Link></p></div><button disabled={!scenario||!risk||!finance} className="gold-button" onClick={()=>setMessage(executeAgents()?'New review completed.':'Waiting for scenario models.')}><Play size={17}/> Run review</button></div>
    <section className="agent-orchestration"><div className="agent-hero-copy"><span className="section-label"><Workflow size={18}/> Local orchestration</span><h2>One decision.<br/><em>Four perspectives.</em></h2><p>{scenario?.name || 'Choose a scenario to activate the review workflow.'}</p><div className="agent-auto"><label><input type="checkbox" checked={auto} onChange={e=>setAuto(e.target.checked)}/><span>Automatically review scenario changes</span></label><small>While the workspace is open · no external data sent</small></div></div>
    <div className="orchestration-map"><div className="orchestration-core"><BrainCircuit size={29}/><strong>Scenario</strong><small>{scenario?'Active input':'Awaiting input'}</small></div><div className="orchestration-rail"/><div className="orchestration-nodes">{agents.map((a,i)=><button className={selected===i?'selected':''} key={a.name} onClick={()=>setSelected(i)}><a.icon size={20}/><span>{a.name}<small>{current?'Review completed':'Awaiting model'}</small></span><span className={'status-dot '+(current?'ready':'')}/></button>)}</div></div></section>
    <div className="agent-status-line"><div>{current?<><CheckCircle2 size={16}/> Latest review: {new Date(current.at).toLocaleString()}</>:<><Clock size={16}/> {scenario?'Awaiting current scenario review':'Create or select a strategy scenario'}</>}</div>{message&&<span role="status">{message}</span>}{current&&<button className="text-link" onClick={exportBrief}><Download size={16}/> Download review brief</button>}</div>
    <div className="agent-workspace"><section className="work-panel agent-palette"><div className="panel-heading"><div><h2>Specialists</h2><p>Rule-based analytical agents</p></div></div>{agents.map((a,i)=><button className={'agent-selector '+(selected===i?'active':'')} onClick={()=>setSelected(i)} key={a.name}><span className="agent-symbol"><a.icon size={23}/></span><span><strong>{a.name} agent</strong><small>{a.role}</small></span><ArrowUpRight size={16}/></button>)}</section>
      <section className="work-panel agent-finding"><div className="panel-heading"><div><h2>{agents[selected].name} agent</h2><p>{finding ? 'Findings derived from the current scenario' : 'No current review yet'}</p></div>{finding&&<span className={'severity '+(finding.status==='review'?'medium':'low')}><i/>{finding.status==='review'?'Review needed':'Model ready'}</span>}</div>{finding?<><h3>{finding.headline}</h3><div className="agent-evidence"><h4>Evidence inspected</h4><ul>{finding.evidence.map((e,i)=><li key={i}>{e}</li>)}</ul></div><div className="agent-evidence"><h4>Recommended next actions</h4><ol>{finding.next.map((e,i)=><li key={i}>{e}</li>)}</ol></div></>:<p className="empty-copy">Run the four agents once Strategy, Risk and Finance are ready. Results will appear here.</p>}{current&&<div className="agent-ack"><button className="outline-button" disabled={current.reviewed} onClick={()=>review(current.id)}><CheckCircle2 size={16}/>{current.reviewed?'Review acknowledged':'Acknowledge review'}</button><small>Acknowledgment is stored on this device. It does not approve the strategy or execute actions.</small></div>}</section></div>
    <div className="agent-workspace"><section className="work-panel"><div className="panel-heading"><div><h2>Review history</h2><p>Local records · most recent 30 runs</p></div></div>{runs.length?runs.slice(0,8).map(r=><div className="agent-history-row" key={r.id}><div><strong>{r.scenarioName}</strong><small>{new Date(r.at).toLocaleString()}</small></div><span>{r.reviewed?'Acknowledged':'Reviewed by agents'}</span></div>):<p className="empty-copy">No review records yet.</p>}</section>
      <section className="work-panel"><div className="panel-heading"><div><h2>AI-assisted synthesis</h2><p>Optional OpenAI provider · separate from local agents</p></div><BrainCircuit size={21}/></div><p className="empty-copy">{provider==='ready'?'Provider available to your authorised account.':'Requires a configured server-side model and an authorised Supabase session. No live provider has been assumed.'}</p>{provider==='ready'&&<><label className="agent-consent"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> I authorise sending the current review findings to the configured OpenAI model.</label><button className="gold-button" onClick={requestAI} disabled={!consent||!current||loading}>{loading?'Synthesising…':'Request AI synthesis'}</button></>}{provider!=='ready'&&<Link className="text-link" to={ROUTES.app.integrations}>Integration settings <ArrowUpRight size={16}/></Link>}{externalResult&&<pre className="agent-synthesis" role="status">{externalResult}</pre>}<div className="agent-caution"><AlertCircle size={15}/> Outputs are advisory. No autonomous financial commitments or external actions.</div></section>
    </div>
  </PageContainer>
}
