import { ArrowUpRight, ArrowRight, Plus, Target, Shield, Landmark, Clock, Network, Workflow, SlidersHorizontal, Plug, Activity, Globe2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getAllModules } from '../modules'
import { PageContainer } from '../core/layout'
import { useStrategyStore } from '../store'
import { DecisionFlow, Severity, useDecisionState } from '../components/DecisionFlow'
import { DecisionObservatory } from '../components/DecisionObservatory'
import { useAgentStore } from '../store/agentStore'
import { ROUTES } from '../routes'

const moduleImages = ['/images/team-collaboration.jpg', '/images/data-analysis.jpg', '/images/stock-trading.jpg']
export default function Overview() {
  const { scenario, risk, finance } = useDecisionState()
  const scenarios = useStrategyStore(s => s.scenarios)
  const review = useAgentStore(s=>s.runs.find(r=>r.scenarioId===scenario?.id&&r.revision===scenario?.updatedAt))
  const activity = useStrategyStore(s => s.activityLog).slice(0, 4)
  return <PageContainer maxWidth="wide">
    <div className="page-heading"><div><p className="section-label">Intelligence workspace</p><h1>Overview</h1><p>One view of your strategic, risk and financial intelligence.</p></div><Link className="gold-button" to={ROUTES.app.strategy}>{scenario ? 'Manage strategy' : 'Define strategy'} <Plus size={18}/></Link></div>
    <section className="scenario-intro-v2"><div className="scenario-intro-copy"><span className="section-label"><span className={`status-dot ${scenario ? 'ready' : ''}`}/> {scenario ? 'Active scenario' : 'Your first scenario'}</span><h2>{scenario?.name || 'Bring a decision into focus.'}</h2><p>{scenario?.objective || 'Define a strategic objective and Lumina will connect its assumptions to risk exposure and financial pressure.'}</p><Link className="text-link" to={scenario ? ROUTES.app.controlPlane : ROUTES.app.strategy}>{scenario ? 'Inspect decision flow' : 'Set up a scenario'} <ArrowUpRight size={18}/></Link></div><div className="scenario-intro-actions"><Link className="outline-button" to={ROUTES.app.scenarioLab}><SlidersHorizontal size={17}/> Test assumptions</Link><Link className="gold-button" to={ROUTES.app.agents}><Workflow size={17}/> Review with agents</Link></div></section>
    <section className="metric-strip" aria-label="Workspace metrics">
      <div><Target size={18}/><span>Scenarios</span><strong>{scenarios.length}</strong><small>{scenario ? '1 active' : 'None active'}</small></div>
      <div><Shield size={18}/><span>Risk exposure</span><strong>{risk?.overallExposure || '—'}</strong><small>{risk ? `${risk.exposureCategories.length} categories` : 'Awaiting scenario'}</small></div>
      <div><Landmark size={18}/><span>Financial pressure</span><strong>{finance?.pressureLevel || '—'}</strong><small>{finance?.capitalBufferRequirement || 'Awaiting risk analysis'}</small></div>
      <div><Network size={18}/><span>Intelligence flow</span><strong>{Number(Boolean(scenario)) + Number(Boolean(risk)) + Number(Boolean(finance))}<small> / 3</small></strong><small>Modules with data</small></div>
    </section>
    <DecisionObservatory/>
    <div className="workspace-tools"><Link to={ROUTES.app.scenarioLab}><SlidersHorizontal size={24}/><div><strong>Scenario lab</strong><small>Compare alternatives, live</small></div><ArrowUpRight size={17}/></Link><Link to={ROUTES.app.agents}><Workflow size={24}/><div><strong>Agent studio</strong><small>{review?review.findings.length+" specialist reviews ready":"Review your decision"}</small></div><ArrowUpRight size={17}/></Link><Link to={ROUTES.app.integrations}><Plug size={24}/><div><strong>Integration studio</strong><small>Import evidence, export models</small></div><ArrowUpRight size={17}/></Link></div>
    <div className="workspace-tools ops-overview-links"><Link to={ROUTES.app.operations}><Globe2 size={24}/><div><strong>Intelligence exchange</strong><small>Connected evidence, actions and playbooks</small></div><ArrowUpRight size={17}/></Link><Link to={ROUTES.app.simulation}><Activity size={24}/><div><strong>Uncertainty lab</strong><small>Monte Carlo decision modelling</small></div><ArrowUpRight size={17}/></Link></div>
    <section className="work-panel flow-panel"><div className="panel-heading"><div><h2>Decision flow</h2><p>Follow the dependencies from strategic intent to capital implications.</p></div><Link className="text-link" to={ROUTES.app.controlPlane}>Control plane <ArrowRight size={17}/></Link></div><DecisionFlow/></section>
    <div className="overview-lower">
      <section className="work-panel modules-panel"><div className="panel-heading"><div><h2>Module workspace</h2><p>Open the discipline you need.</p></div></div>
        {getAllModules().map((module,i) => <Link className="module-row" to={`/app${module.baseRoute}`} key={module.id}><img src={moduleImages[i]} alt="" loading="lazy"/><div><h3>{module.label}</h3><p>{module.description}</p></div><ArrowUpRight size={20}/></Link>)}
      </section>
      <section className="work-panel"><div className="panel-heading"><div><h2>Decision signals</h2><p>Current scenario outputs</p></div></div><div className="signal-row"><span>Risk exposure</span><Severity value={risk?.overallExposure}/></div><div className="signal-row"><span>Financial pressure</span><Severity value={finance?.pressureLevel}/></div><div className="panel-heading activity-heading"><div><h2>Recent activity</h2></div><Clock size={18}/></div>{activity.length ? activity.map(item => <div className="activity-row" key={item.id}><span className="activity-dot"/><div><p>{item.description}</p><small>{new Date(item.timestamp).toLocaleString()}</small></div></div>) : <p className="empty-copy">Your scenario activity will appear here once you make a change.</p>}</section>
    </div>
  </PageContainer>
}
