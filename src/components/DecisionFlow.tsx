import { ArrowRight, ArrowUpRight, Target, Shield, Landmark } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useStrategyStore, useRiskStore, useFinanceStore } from '../store'
import { ROUTES } from '../routes'

export function useDecisionState() {
  const scenario = useStrategyStore(s => s.scenario)
  const rawRisk = useRiskStore(s => s.profile)
  const rawFinance = useFinanceStore(s => s.model)
  const risk = scenario && rawRisk?.sourceScenarioId === scenario.id ? rawRisk : null
  const finance = scenario && risk && rawFinance?.sourceScenarioId === scenario.id && rawFinance.sourceRiskProfileId === risk.lastComputed ? rawFinance : null
  return { scenario, risk, finance }
}

export function Severity({ value }: { value?: string | null }) {
  return <span className={`severity ${value?.toLowerCase() || 'pending'}`}><i/>{value || 'Pending'}</span>
}

export function DecisionFlow() {
  const { scenario, risk, finance } = useDecisionState()
  const nodes = [
    {label:'Strategy', icon:Target, route:ROUTES.app.strategy, stat:scenario ? `${scenario.timeHorizon} years` : 'Not set', detail:scenario ? `${scenario.assumptions.length} assumptions` : 'Define strategic intent', status:scenario ? 'Configured' : 'Pending'},
    {label:'Risk', icon:Shield, route:ROUTES.app.risk, stat:risk?.overallExposure || 'Awaiting input', detail:risk ? `${risk.exposureCategories.length} exposure categories` : 'Derived from strategy', status:risk ? 'Derived' : 'Pending'},
    {label:'Finance', icon:Landmark, route:ROUTES.app.finance, stat:finance ? `${finance.pressureLevel} pressure` : 'Awaiting input', detail:finance?.capitalBufferRequirement || 'Derived from strategy and risk', status:finance ? 'Derived' : 'Pending'},
  ]
  return <div className="decision-flow">{nodes.map(({label,icon:Icon,route,stat,detail,status},i) => <div className="flow-unit" key={label}><Link className="flow-node" to={route}><div className="flow-node-top"><div className="flow-icon"><Icon size={21}/></div><ArrowUpRight size={17}/></div><h3>{label}</h3><strong>{stat}</strong><span className="node-detail">{detail}</span><span className="node-state"><i className={`status-dot ${status !== 'Pending' ? 'ready' : ''}`}/>{status}</span></Link>{i < nodes.length-1 && <span className="flow-connector" aria-hidden="true"><ArrowRight size={20}/></span>}</div>)}</div>
}
