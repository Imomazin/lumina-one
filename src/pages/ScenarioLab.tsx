import { useMemo, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, SlidersHorizontal, RotateCcw, Download, Save } from 'lucide-react'
import { useStrategyStore } from '../store'
import { useDecisionState, Severity } from '../components/DecisionFlow'
import { PageContainer } from '../core/layout'
import { ProjectionGraph } from '../components/ProjectionGraph'
import { simulateDecision, illustrativeInputs, money, downloadFile, csvCell } from '../core/intelligence/workbench'
import { ROUTES } from '../routes'
export default function ScenarioLab(){
  const {scenario}=useDecisionState()
  const create=useStrategyStore(s=>s.createScenario)
  const [horizon,setHorizon]=useState(scenario?.timeHorizon || 5)
  const [excluded,setExcluded]=useState<number[]>([])
  const [inputs,setInputs]=useState(illustrativeInputs)
  const [saved,setSaved]=useState('')
  useEffect(()=>{setHorizon(scenario?.timeHorizon || 5);setExcluded([]);setInputs(illustrativeInputs)},[scenario?.id,scenario?.updatedAt])
  const baseline=useMemo(()=>scenario?simulateDecision(scenario,illustrativeInputs):null,[scenario])
  const alternative=useMemo(()=>scenario?simulateDecision({...scenario,timeHorizon:horizon,assumptions:scenario.assumptions.filter((_,i)=>!excluded.includes(i))},inputs):null,[scenario,horizon,excluded,inputs])
  function reset(){setHorizon(scenario?.timeHorizon||5);setExcluded([]);setInputs(illustrativeInputs);setSaved('')}
  const slider=(name:string,key:keyof typeof inputs,min:number,max:number,step:number,suffix:string)=><label className="lab-slider"><span>{name}<strong>{inputs[key]} {suffix}</strong></span><input aria-label={name} type="range" min={min} max={max} step={step} value={inputs[key]} onChange={e=>{setSaved('');setInputs({...inputs,[key]:Number(e.target.value)})}}/><small>{min} {suffix}<span>{max} {suffix}</span></small></label>
  const exportComparison=()=>{if(!baseline||!alternative)return;const rows=['Case,Year,Revenue USD m,Costs USD m,Profit USD m',...(['Baseline','Alternative'] as const).flatMap(c=>(c==='Baseline'?baseline:alternative).rows.map(r=>[c,r.year,r.revenue.toFixed(2),r.costs.toFixed(2),r.profit.toFixed(2)].map(csvCell).join(',')))];downloadFile('lumina-scenario-comparison.csv',rows.join('\n'),'text/csv;charset=utf-8')}
  return <PageContainer maxWidth="wide"><div className="page-heading"><div><p className="section-label">Decision intelligence</p><h1>Scenario lab</h1><p>Change the assumptions and observe the consequences before committing.</p></div><Link className="outline-button" to={ROUTES.app.simulation}>Uncertainty lab <ArrowUpRight size={17}/></Link></div>
    {!scenario||!baseline||!alternative?<section className="work-panel no-scenario"><SlidersHorizontal size={38}/><h2>Start with a scenario.</h2><p>Set an objective and assumptions to run a live comparison.</p><Link className="gold-button" to={ROUTES.app.strategy}>Create scenario</Link></section>:<>
    <div className="lab-head"><div><span className="section-label">Current decision</span><h2>{scenario.name}</h2><p>Illustrative model. Edits remain in this sandbox until you save an alternative strategy.</p></div><button className="outline-button" onClick={reset}><RotateCcw size={16}/> Reset experiment</button></div>
    <div className="lab-grid">
      <section className="work-panel lab-controls"><div className="panel-heading"><div><h2>Experiment controls</h2><p>Live recalculation</p></div><SlidersHorizontal size={19}/></div>
      <label className="lab-slider"><span>Strategic horizon<strong>{horizon} years</strong></span><input aria-label="Strategic horizon" type="range" min="1" max="10" value={horizon} onChange={e=>setHorizon(+e.target.value)}/><small>1 year<span>10 years</span></small></label>
      {slider('Baseline revenue','revenue',10,500,5,'$m')}{slider('Annual growth','growth',-20,40,1,'%')}{slider('Costs / revenue','costRatio',20,120,1,'%')}
      <div className="lab-assumptions"><h3>Assumptions under test</h3><p>Exclude an assumption to see how the rule-based model responds.</p>{scenario.assumptions.map((a,i)=><label key={i}><input type="checkbox" checked={!excluded.includes(i)} onChange={()=>setExcluded(old=>old.includes(i)?old.filter(n=>n!==i):[...old,i])}/><span>{a}</span></label>)}</div>
      <small className="muted-note">The model is illustrative and uses rule-based risk classification. First-year OpEx is estimated as 2/7 of total costs, consistent with the underlying illustrative baseline. Financial controls are experimental, not saved to the core scenario.</small></section>
      <div className="lab-results"><div className="lab-output-strip"><div><span>Model exposure</span><Severity value={alternative.risk.overallExposure}/><small>Baseline: {baseline.risk.overallExposure}</small></div><div><span>Illustrative buffer</span><strong>{money(alternative.buffer)}</strong><small>Baseline: {money(baseline.buffer)}</small></div><div><span>Cumulative profit</span><strong>{money(alternative.cumulative)}</strong><small>Baseline: {money(baseline.cumulative)}</small></div></div>
      <section className="work-panel"><div className="panel-heading"><div><h2>Financial trajectory</h2><p>Model outputs · USD millions</p></div><button className="text-link" onClick={exportComparison}><Download size={16}/> CSV</button></div><div className="graph-legend"><span><i className="legend-base"/> Baseline (revenue & profit)</span><span><i className="legend-gold"/> Alternative revenue</span><span><i className="legend-green"/> Alternative profit</span></div><ProjectionGraph base={baseline.rows} alternative={alternative.rows}/></section>
      <section className="work-panel"><div className="panel-heading"><div><h2>Compare the model</h2><p>Exact alternative values</p></div><Severity value={alternative.model.pressureLevel}/></div><div className="table-scroll"><table className="data-table"><thead><tr><th>Year</th><th>Revenue ($m)</th><th>Costs ($m)</th><th>Profit ($m)</th></tr></thead><tbody>{alternative.rows.map(r=><tr key={r.year}><td>{r.year}</td><td>{r.revenue.toFixed(1)}</td><td>{r.costs.toFixed(1)}</td><td>{r.profit.toFixed(1)}</td></tr>)}</tbody></table></div></section>
      <div className="lab-save"><button className="gold-button" disabled={scenario.assumptions.length===excluded.length} onClick={()=>{create({name:scenario.name+' — Alternative',objective:scenario.objective,timeHorizon:horizon,assumptions:scenario.assumptions.filter((_,i)=>!excluded.includes(i))});setSaved('Alternative created; financial experimentation controls reset to model defaults.')}}><Save size={16}/> Save alternative strategy</button><p role="status">{saved || 'Creates a separate scenario using the selected horizon and assumptions; experimental revenue/cost inputs are exported via CSV.'}</p></div></div>
    </div></>}
  </PageContainer>
}
