import { Link } from 'react-router-dom'
import { Landmark, ArrowUpRight, Shield, Target, ArrowDownRight } from 'lucide-react'
import { useFinanceStore } from '../../../store'
import { PageShell, ActivityFeed } from '../../../components/ui'
import { Severity, useDecisionState } from '../../../components/DecisionFlow'
import { ROUTES } from '../../../routes'

export function FinanceDashboard() {
  const { scenario, risk, finance } = useDecisionState()
  const activity = useFinanceStore(s => s.activityLog)
  const projections = finance?.projections || []
  const peakRevenue = Math.max(1, ...projections.map(p => p.revenue))
  return <PageShell>
    <div className="page-heading"><div><p className="section-label">Financial intelligence</p><h1>Finance</h1><p>Understand the financial implications of strategic intent and risk exposure.</p></div><Link className="outline-button" to={ROUTES.app.controlPlane}>Control plane <ArrowUpRight size={18}/></Link></div>
    {!scenario || !risk || !finance ? <section className="work-panel no-scenario"><Landmark size={42}/><h2>{!scenario ? 'Define your strategy first.' : !risk ? 'Risk analysis required.' : 'Awaiting financial model.'}</h2><p>Finance uses the strategic horizon and risk exposure to estimate financial pressure and capital requirements.</p><Link className="gold-button" to={!scenario ? ROUTES.app.strategy : ROUTES.app.risk}>{!scenario ? 'Configure strategy' : 'Review risk'} <ArrowUpRight size={18}/></Link></section> : <>
      <section className="finance-feature work-panel"><div><span className="section-label"><Landmark size={18}/> Capital planning</span><h2>{finance.capitalBufferRequirement}</h2><p>Recommended capital buffer for the current scenario.</p></div><div className="finance-pressure"><span>Financial pressure</span><Severity value={finance.pressureLevel}/><p>Based on {risk.overallExposure.toLowerCase()} risk exposure and a {scenario.timeHorizon}-year strategic horizon.</p></div></section>
      <div className="finance-grid">
        <section className="work-panel"><div className="panel-heading"><div><h2>Financial implications</h2><p>Derived from your scenario and its risk profile.</p></div></div><ul className="implications-list">{finance.implications.map((implication,index) => <li key={index}><ArrowDownRight size={19}/>{implication}</li>)}</ul></section>
        <section className="work-panel"><div className="panel-heading"><div><h2>Input context</h2><p>Review the evidence behind the model.</p></div></div><Link className="aside-link" to={ROUTES.app.strategy}><Target size={21}/><div><strong>{scenario.name}</strong><small>{scenario.objective}</small></div><ArrowUpRight size={17}/></Link><Link className="aside-link" to={ROUTES.app.risk}><Shield size={21}/><div><strong>{risk.overallExposure} exposure</strong><small>{risk.exposureCategories.length} risk categories</small></div><ArrowUpRight size={17}/></Link><div className="detail-metrics"><div><span>Strategy horizon</span><strong>{scenario.timeHorizon} yr</strong></div><div><span>Assumptions</span><strong>{scenario.assumptions.length}</strong></div></div></section>
      </div>
      {finance.projections && finance.projections.length > 0 && <section className="work-panel"><div className="panel-heading"><div><h2>Illustrative financial projections</h2><p>Model assumptions: $100m baseline revenue, 15% annual growth and costs of 70% of revenue, adjusted for risk. Not actual company financials.</p></div></div><div className="projection-legend"><span><i className="projection-cost"/> Costs</span><span><i className="projection-profit"/> Profit</span><span>Combined bars = revenue ($m)</span></div><div className="projection-chart" aria-label="Illustrative projected revenue split into costs and profit">{projections.map(p => <div className="projection-column" key={p.year}><div className="projection-track"><div className="projection-stack" title={`Year ${p.year}: revenue $${p.revenue}m; costs $${p.costs}m; profit $${p.profit}m`} style={{height:`${p.revenue / peakRevenue * 100}%`}}><span className="projection-total">{p.revenue.toFixed(1)}</span><i className="projection-profit" style={{flex:p.profit}}/><i className="projection-cost" style={{flex:p.costs}}/></div></div><span>Year {p.year}</span></div>)}</div><div className="table-scroll"><table className="data-table"><thead><tr>{['Year','Revenue ($m)','Costs ($m)','Profit ($m)','Margin','Risk adjustment'].map(label => <th key={label}>{label}</th>)}</tr></thead><tbody>{finance.projections.map(p => <tr key={p.year}><td>{p.year}</td><td>{p.revenue.toLocaleString()}</td><td>{p.costs.toLocaleString()}</td><td>{p.profit.toLocaleString()}</td><td>{p.margin.toFixed(1)}%</td><td>{p.riskAdjustmentFactor.toFixed(2)}</td></tr>)}</tbody></table></div></section>}
      <ActivityFeed title="Model activity" activities={activity.slice(0,10)} emptyMessage="No computations logged."/>
    </>}
  </PageShell>
}
