import {useState,useRef} from 'react'
import {Link} from 'react-router-dom'
import {ArrowUpRight,Upload,Download,FileSpreadsheet,FileJson,Github,ChartNoAxesCombined,Database,MessageSquare,BrainCircuit,CheckCircle2,ShieldCheck,FileText,Link2} from 'lucide-react'
import {useDecisionState} from '../components/DecisionFlow'
import {useStrategyStore} from '../store'
import {PageContainer} from '../core/layout'
import {parseCsv,parseScenario,githubRepo} from '../core/intelligence/interoperability'
import {csvCell,downloadFile} from '../core/intelligence/workbench'
import type {StrategyInput} from '../store/strategyStore'
import {ROUTES} from '../routes'
const platforms=[
  {name:'Microsoft Excel',icon:FileSpreadsheet,tag:'CSV import / export',mode:'File exchange',desc:'Bring assumptions from a spreadsheet; open the scenario and model data in Excel.'},
  {name:'Google Sheets',icon:FileSpreadsheet,tag:'CSV import / export',mode:'File exchange',desc:'Download your sheet as CSV; import into Lumina, or import Lumina exports into Sheets.'},
  {name:'Power BI',icon:ChartNoAxesCombined,tag:'CSV model export',mode:'File exchange',desc:'Load the exported projections and exposure records as data tables for reporting.'},
  {name:'Tableau',icon:Database,tag:'CSV model export',mode:'File exchange',desc:'Use Lumina model exports as a local text-file data source.'},
  {name:'GitHub',icon:Github,tag:'Public issue import',mode:'Read-only API',desc:'Fetch public open issues as evidence for a strategic review. No credentials are sent.'},
  {name:'Notion / Teams / Slack',icon:MessageSquare,tag:'Decision brief export',mode:'Manual exchange',desc:'Share an exported Markdown review after human review; no automatic messages are sent.'},
  {name:'OpenAI',icon:BrainCircuit,tag:'Optional server provider',mode:'Requires configuration',desc:'Optional authenticated synthesis using a server-held key and explicit consent in Agent studio.'},
] as const
type Dataset={header:string[];rows:string[][];name:string}
export default function IntegrationStudio(){
  const {scenario,risk,finance}=useDecisionState()
  const create=useStrategyStore(s=>s.createScenario),update=useStrategyStore(s=>s.updateScenario)
  const [dataset,setDataset]=useState<Dataset|null>(null)
  const [candidate,setCandidate]=useState<StrategyInput|null>(null)
  const [column,setColumn]=useState(0),[selected,setSelected]=useState<number[]>([])
  const [repo,setRepo]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('')
  const file=useRef<HTMLInputElement>(null)
  const handleFile=async(f?:File)=>{
    if(!f)return;setMessage('');setError('');setCandidate(null);setDataset(null);setSelected([])
    try{if(f.size>500_000)throw Error('Maximum file size: 500 KB.');const raw=await f.text()
      if(f.name.toLowerCase().endsWith('.json')){setCandidate(parseScenario(raw));setMessage('Scenario validated. Review before importing.')}
      else if(f.name.toLowerCase().endsWith('.csv')){const d=parseCsv(raw);setDataset({...d,name:f.name});setColumn(0);setMessage(d.rows.length+' records parsed. Choose a column and the rows to import.')}
      else throw Error('Choose a .csv or .json file.')
    }catch(e){setError(e instanceof Error?e.message:'Import failed')}
    if(file.current)file.current.value=''
  }
  const importGithub=async()=>{
    setBusy(true);setError('');setMessage('');setCandidate(null);setDataset(null);setSelected([])
    try{
      const name=githubRepo(repo)
      const r=await fetch('https://api.github.com/repos/'+name.split('/').map(encodeURIComponent).join('/')+'/issues?state=open&per_page=30',{headers:{Accept:'application/vnd.github+json'},credentials:'omit',signal:AbortSignal.timeout(12000)})
      if(!r.ok)throw Error('GitHub returned '+r.status+'. Check public repository access or rate limits.')
      const data=await r.json()
      if(!Array.isArray(data))throw Error('Unexpected GitHub response.')
      const rows=data.filter((i:Record<string,unknown>)=>!i.pull_request&&typeof i.title==='string'&&typeof i.html_url==='string').map((i:Record<string,unknown>)=>[String(i.title),String(i.html_url),String(i.updated_at)])
      setDataset({name:'GitHub: '+name,header:['Issue title','Source URL','Updated'],rows});setColumn(0);setMessage(rows.length+' public open issues retrieved. Review before adding them as assumptions.')
    }catch(e){setError(e instanceof Error?e.message:'GitHub request failed')}finally{setBusy(false)}
  }
  const addEvidence=()=>{
    if(!scenario||!dataset||!selected.length)return
    const values=selected.map(i=>dataset.rows[i]?.[column]?.trim()).filter(Boolean).slice(0,100)
    const assumptions=[...new Set([...scenario.assumptions,...values.map(v=>v.slice(0,1200)+' [Source: '+dataset.name.slice(0,100)+']')])].slice(0,100)
    const added=assumptions.length-scenario.assumptions.length
    update({assumptions});setMessage(added+' unique evidence-derived assumptions appended to '+scenario.name+'. Review them in Strategy.');setSelected([])
  }
  function exportModel(kind:'scenario'|'risk'|'finance'){
    if(!scenario)return
    if(kind==='scenario'){downloadFile('lumina-scenario.json',JSON.stringify({schema:'lumina.scenario.v1',scenario:{name:scenario.name,objective:scenario.objective,timeHorizon:scenario.timeHorizon,assumptions:scenario.assumptions}},null,2),'application/json');return}
    const rows=kind==='risk'&&risk?[['Category','Level','Likelihood','Impact','Source assumption'],...risk.exposureCategories.map(r=>[r.category,r.level,r.likelihood,r.impact,r.derivedFrom])]:kind==='finance'&&finance?[['Year','Revenue USD m','Costs USD m','Profit USD m','Margin percent','Risk adjustment'],...(finance.projections||[]).map(p=>[p.year,p.revenue,p.costs,p.profit,p.margin,p.riskAdjustmentFactor])]:[]
    if(rows.length)downloadFile('lumina-'+kind+'-model.csv',rows.map(r=>r.map(csvCell).join(',')).join('\n'),'text/csv;charset=utf-8')
  }
  return <PageContainer maxWidth="wide"><div className="page-heading"><div><p className="section-label">Connected intelligence</p><h1>Integration studio</h1><p>Move evidence into decisions and model outputs into the tools your organisation uses.</p></div><Link className="outline-button" to={ROUTES.app.operations}>Open live connectors <ArrowUpRight size={16}/></Link></div>
    <section className="integration-hero"><div><span className="section-label"><ShieldCheck size={18}/> Controlled data exchange</span><h2>Connected, with<br/><em>accountability.</em></h2><p>Local files remain on this device. Public GitHub requests read public data only. External AI review requires server configuration and consent.</p></div><div className="integration-topology"><span><FileSpreadsheet size={27}/><small>Evidence</small></span><i/><span className="integration-hub"><Link2 size={31}/><small>Lumina</small></span><i/><span><ChartNoAxesCombined size={27}/><small>Analysis</small></span></div></section>
    <div className="integration-grid">
      <section className="work-panel"><div className="panel-heading"><div><h2>Import evidence</h2><p>CSV and validated scenario JSON</p></div><Upload size={21}/></div><label className="upload-zone" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();void handleFile(e.dataTransfer.files[0])}}><Upload size={29}/><strong>Drop a file or browse</strong><span>CSV or JSON · maximum 500 KB</span><input aria-label="Import evidence file" ref={file} type="file" accept=".csv,.json" onChange={e=>void handleFile(e.target.files?.[0])}/></label><button className="text-link mt-3" onClick={()=>downloadFile('lumina-assumptions-template.csv','Assumption,Source\n"Demand grows 10% annually","Planning document"\n"Operating costs decline 5%","Finance forecast"','text/csv;charset=utf-8')}><Download size={16}/> CSV template</button></section>
      <section className="work-panel"><div className="panel-heading"><div><h2>GitHub evidence</h2><p>Public repository issues · read only</p></div><Github size={23}/></div><form className="integration-connect-form" onSubmit={e=>{e.preventDefault();void importGithub()}}><label htmlFor="repo">Public GitHub repository</label><input id="repo" required placeholder="owner/repository" value={repo} onChange={e=>setRepo(e.target.value)}/><button type="submit" className="gold-button" disabled={busy}>{busy?'Fetching…':'Fetch public issues'} <ArrowUpRight size={16}/></button></form><p className="muted-note">Fetches up to 30 open issues from GitHub. Private repository and other enterprise adapters are available in Intelligence exchange after secure configuration.</p></section>
    </div>
    {message&&<div className="integration-feedback" role="status"><CheckCircle2 size={17}/>{message}</div>}{error&&<div className="form-errors" role="alert">{error}</div>}
    {candidate&&<section className="work-panel"><div className="panel-heading"><div><h2>Review imported scenario</h2><p>{candidate.timeHorizon}-year horizon · {candidate.assumptions.length} assumptions</p></div><FileJson size={21}/></div><h3 className="detail-objective">{candidate.name}</h3><p className="empty-copy">{candidate.objective}</p><button className="gold-button" onClick={()=>{create(candidate);setMessage('Created '+candidate.name+' as a new scenario.');setCandidate(null)}}>Create as new scenario</button></section>}
    {dataset&&<section className="work-panel evidence-preview"><div className="panel-heading"><div><h2>{dataset.name}</h2><p>{dataset.rows.length} rows · records are not treated as validated facts</p></div><button className="text-link" onClick={()=>{setDataset(null);setSelected([])}}>Clear preview</button></div><div className="evidence-toolbar"><label>Assumption column <select aria-label="Assumption column" value={column} onChange={e=>setColumn(+e.target.value)}>{dataset.header.map((c,i)=><option key={i} value={i}>{c}</option>)}</select></label><button className="outline-button" onClick={()=>setSelected(selected.length?[]:dataset.rows.slice(0,30).map((_,i)=>i))}>{selected.length?'Clear selected':'Select first 30'}</button></div><div className="table-scroll evidence-table"><table className="data-table"><thead><tr><th>Select</th>{dataset.header.map((h,i)=><th key={i}>{h}</th>)}</tr></thead><tbody>{dataset.rows.slice(0,100).map((row,i)=><tr key={i}><td><input type="checkbox" aria-label={'Select evidence row '+(i+1)} checked={selected.includes(i)} onChange={()=>setSelected(old=>old.includes(i)?old.filter(n=>n!==i):[...old,i])}/></td>{row.map((v,j)=><td key={j}>{v}</td>)}</tr>)}</tbody></table></div><div className="evidence-toolbar"><span className="muted-note">{selected.length} selected · first 100 rows previewed</span><button className="gold-button" disabled={!scenario||!selected.length} onClick={addEvidence}>Append to active scenario</button>{!scenario&&<Link className="text-link" to={ROUTES.app.strategy}>Create scenario first <ArrowUpRight size={16}/></Link>}</div></section>}
    <section className="work-panel"><div className="panel-heading"><div><h2>Export workspace intelligence</h2><p>Portable files for external analysis and reporting; figures are illustrative.</p></div><Download size={20}/></div><div className="export-list">{[{name:'Strategic scenario',desc:'Round-trip JSON',kind:'scenario' as const,enabled:!!scenario,Icon:FileJson},{name:'Risk exposure',desc:'CSV with source assumptions',kind:'risk' as const,enabled:!!risk,Icon:FileSpreadsheet},{name:'Financial projections',desc:'CSV for Excel / Power BI / Tableau',kind:'finance' as const,enabled:!!finance,Icon:ChartNoAxesCombined}].map(e=><button key={e.kind} disabled={!e.enabled} onClick={()=>exportModel(e.kind)}><e.Icon size={22}/><span><strong>{e.name}</strong><small>{e.desc}</small></span><Download size={18}/></button>)}<Link to={ROUTES.app.agents}><FileText size={22}/><span><strong>Decision review brief</strong><small>Markdown for human-reviewed sharing</small></span><ArrowUpRight size={18}/></Link></div></section>
    <section className="work-panel"><div className="panel-heading"><div><h2>Tool compatibility</h2><p>Explicitly distinguished from installed or authenticated integrations</p></div></div><div className="connector-catalog">{platforms.map(p=><article key={p.name}><div><p.icon size={23}/><span className="section-label">{p.mode}</span></div><h3>{p.name}</h3><span className="connector-mode">{p.tag}</span><p>{p.desc}</p></article>)}</div></section>
  </PageContainer>
}
