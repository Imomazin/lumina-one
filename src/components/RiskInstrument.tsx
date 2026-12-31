import {useState} from 'react'
import {Link} from 'react-router-dom'
import {ArrowUpRight,ShieldAlert,Target,AlertTriangle,Filter} from 'lucide-react'
import {useDecisionState,Severity} from './DecisionFlow'
import {ROUTES} from '../routes'
const colors=(score:number)=>score>=15?'critical':score>=8?'high':score>=4?'medium':'low'
export function RiskInstrument(){
  const {scenario,risk}=useDecisionState()
  const [cell,setCell]=useState<{p:number;i:number}|null>(null)
  const records=risk?.exposureCategories||[]
  const selected=cell?records.filter(r=>r.likelihood===cell.p&&r.impact===cell.i):records
  const high=records.filter(r=>r.level==='High').length
  return <section className="risk-instrument" id="risk-matrix"><div className="risk-instrument-summary"><div><span className="section-label"><ShieldAlert size={18}/> Model-derived exposure</span><h2>{risk?.overallExposure||'Pending'}</h2><p>{scenario?.name||'No active scenario'}</p></div><div><span>Exposure records</span><strong>{records.length}</strong></div><div><span>High-rated records</span><strong>{high}</strong></div><Link className="outline-button" to={ROUTES.app.agents}>Review with agents <ArrowUpRight size={16}/></Link></div>
  <div className="risk-instrument-body"><div className="risk-matrix-new"><div className="panel-heading"><div><h2>Likelihood × impact</h2><p>Select a cell to inspect its source assumptions.</p></div><Target size={19}/></div><div className="matrix-caption">Impact →</div><div className="matrix-head"><span/>{[1,2,3,4,5].map(i=><span key={i}>{i}</span>)}</div>
    {[5,4,3,2,1].map(p=><div className="matrix-line" key={p}><span>{p}</span>{[1,2,3,4,5].map(i=>{const n=records.filter(r=>r.likelihood===p&&r.impact===i).length;return <button type="button" aria-label={'Likelihood '+p+', impact '+i+', '+n+' records'} aria-pressed={cell?.p===p&&cell.i===i} key={i} onClick={()=>setCell(cell?.p===p&&cell.i===i?null:{p,i})} className={'matrix-cell '+colors(p*i)}><small>{p*i}</small>{n>0&&<strong>{n}</strong>}</button>})}</div>)}
    <div className="matrix-caption matrix-bottom">Likelihood ↑ · Cell number = score · large number = exposure count</div><div className="matrix-legend">{['low','medium','high','critical'].map(c=><span key={c}><i className={c}/>{c}</span>)}</div>
  </div><div className="risk-records-new"><div className="panel-heading"><div><h2>{cell?'Selected exposure cell':'Source trace'}</h2><p>{cell?`Likelihood ${cell.p} · impact ${cell.i}`:'Scenario assumptions linked to model findings'}</p></div>{cell&&<button className="text-link" onClick={()=>setCell(null)}><Filter size={15}/> Clear</button>}</div>{selected.length?selected.map((r,i)=><article key={i} className="risk-exposure-row"><div><strong>{r.category}</strong><Severity value={r.level}/></div><p>{r.derivedFrom}</p><small>Likelihood {r.likelihood} · Impact {r.impact} · Score {r.likelihood*r.impact}</small></article>):<div className="empty-copy"><AlertTriangle size={21}/> {risk?'No model exposures in this cell.':'Create a scenario to derive exposures.'}</div>}<Link className="text-link" to={ROUTES.app.scenarioLab}>Test scenario assumptions <ArrowUpRight size={16}/></Link></div></div>
  <div className="risk-instrument-note">Heuristic model. Matrix scores indicate likelihood × impact; exposure labels use the separate scenario classification rule. Validate against the underlying evidence.</div></section>
}
