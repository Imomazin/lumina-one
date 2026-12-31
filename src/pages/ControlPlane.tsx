import { Link } from 'react-router-dom'
import { ArrowUpRight, AlertCircle, Shield, Landmark, Target, ArrowDownRight } from 'lucide-react'
import { useStrategyStore } from '../store'
import { PageContainer } from '../core/layout'
import { DecisionFlow, Severity, useDecisionState } from '../components/DecisionFlow'
import { DecisionObservatory } from '../components/DecisionObservatory'
import { ROUTES } from '../routes'

export default function ControlPlane() {
  const { scenario, risk, finance } = useDecisionState()
  const scenarios = useStrategyStore(s => s.scenarios)
  const setActiveScenario = useStrategyStore(s => s.setActiveScenario)
  const highRisk = risk?.exposureCategories.filter(e => e.level === 'High').length || 0
  const alerts = [
    ...(risk?.overallExposure === 'High' ? [{title:'High risk exposure', description:`${highRisk} high-risk categories require review.`, severity:'High'}] : []),
    ...(finance?.pressureLevel === 'High' ? [{title:'High financial pressure', description:`Capital buffer: ${finance.capitalBufferRequirement}.`, severity:'High'}] : []),
    ...(scenario && scenario.timeHorizon > 5 ? [{title:'Long-term strategy', description:`${scenario.timeHorizon}-year horizon requires extended financial planning.`, severity:'Medium'}] : []),
  ]
  return <PageContainer maxWidth="wide">
    <div className="page-heading"><div><p className="section-label">Cross-module intelligence</p><h1>Control plane</h1><p>Trace what drives a decision and inspect its downstream effects.</p></div>{scenarios.length > 0 && <label className="scenario-select"><span>Switch scenario</span><select value={scenario?.id || ''} onChange={e => setActiveScenario(e.target.value)}><option value="" disabled>Select scenario</option>{scenarios.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>}</div>
    <DecisionObservatory/>
    <section className="work-panel flow-panel"><div className="panel-heading"><div><h2>Intelligence lineage</h2><p>{scenario?.name || 'No scenario configured'}</p></div><span className="node-state"><i className={`status-dot ${scenario ? 'ready' : ''}`}/>{scenario ? 'Active scenario' : 'Awaiting strategy'}</span></div><DecisionFlow/></section>
    {!scenario ? <section className="work-panel no-scenario"><Target size={40}/><h2>Start with strategic intent.</h2><p>Define a scenario to derive risk exposure and financial implications.</p><Link className="gold-button" to={ROUTES.app.strategy}>Define strategy <ArrowUpRight size={18}/></Link></section> : <>
      <div className="control-detail-grid">
        <section className="work-panel source-panel"><div className="panel-heading"><div><span className="section-label"><Target size={16}/> Source</span><h2>Strategy</h2></div><Link className="text-link" to={ROUTES.app.strategy}>Edit <ArrowUpRight size={16}/></Link></div><h3 className="detail-objective">{scenario.objective}</h3><div className="detail-metrics"><div><span>Horizon</span><strong>{scenario.timeHorizon} years</strong></div><div><span>Assumptions</span><strong>{scenario.assumptions.length}</strong></div></div><h3 className="detail-subheading">Key assumptions</h3><ol className="assumption-list">{scenario.assumptions.map((assumption,i) => <li key={i}><span>{String(i+1).padStart(2,'0')}</span>{assumption}</li>)}</ol></section>
        <section className="work-panel"><div className="panel-heading"><div><span className="section-label"><Shield size={16}/> Derived exposure</span><h2>Risk</h2></div><Severity value={risk?.overallExposure}/></div>{risk ? <><div className="exposure-bars">{['High','Medium','Low'].map(level => { const count = risk.exposureCategories.filter(r => r.level === level).length; return <div className="exposure-bar" key={level}><span>{level}</span><div><i className={level.toLowerCase()} style={{width:`${risk.exposureCategories.length ? 100*count/risk.exposureCategories.length : 0}%`}}/></div><strong>{count}</strong></div>})}</div><div className="exposure-list">{risk.exposureCategories.map((e,i) => <div key={i}><span>{e.category}<small>{e.derivedFrom}</small></span><Severity value={e.level}/></div>)}</div></> : <p className="empty-copy">Risk profile is being derived from the active scenario.</p>}<Link to={ROUTES.app.risk} className="text-link">Open risk analysis <ArrowUpRight size={16}/></Link></section>
        <section className="work-panel"><div className="panel-heading"><div><span className="section-label"><Landmark size={16}/> Derived implications</span><h2>Finance</h2></div><Severity value={finance?.pressureLevel}/></div>{finance ? <><div className="capital-feature"><span>Capital buffer requirement</span><strong>{finance.capitalBufferRequirement}</strong></div><ul className="implications-list">{finance.implications.map((i,index) => <li key={index}><ArrowDownRight size={17}/>{i}</li>)}</ul></> : <p className="empty-copy">Awaiting financial model.</p>}<Link to={ROUTES.app.finance} className="text-link">Open finance analysis <ArrowUpRight size={16}/></Link></section>
        <section className="work-panel"><div className="panel-heading"><div><span className="section-label"><AlertCircle size={16}/> Review</span><h2>Decision alerts</h2></div><span>{alerts.length}</span></div>{alerts.length ? alerts.map(a => <div className="alert-row" key={a.title}><Severity value={a.severity}/><div><h3>{a.title}</h3><p>{a.description}</p></div></div>) : <p className="empty-copy">{risk && finance ? 'No high-exposure, high-pressure or long-horizon alerts triggered by this scenario.' : 'Alerts will appear when the risk and finance models are ready.'}</p>}</section>
      </div>
    </>}
  </PageContainer>
}
