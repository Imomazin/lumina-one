import {useState,useMemo} from 'react'
import {ArrowUpRight,SlidersHorizontal,Shield,Landmark,Workflow} from 'lucide-react'
import {Link} from 'react-router-dom'
import {simulateDecision,illustrativeInputs,money} from '../core/intelligence/workbench'
import type {StrategyScenario} from '../store/strategyStore'
import {ProjectionGraph} from './ProjectionGraph'
import {Severity} from './DecisionFlow'
import {ROUTES} from '../routes'
const example:StrategyScenario={id:'public-preview',name:'Illustrative market expansion',objective:'Enter a new market',timeHorizon:5,assumptions:['New market expansion over five years','Competitive pressure increases','Revenue grows with localized offerings'],createdAt:'',updatedAt:'',status:'draft'}
export function DecisionShowcase({onExplore}:{onExplore:()=>void}){
  const [growth,setGrowth]=useState(15)
  const [horizon,setHorizon]=useState(5)
  const base=useMemo(()=>simulateDecision(example,illustrativeInputs),[])
  const model=useMemo(()=>simulateDecision({...example,timeHorizon:horizon},{...illustrativeInputs,growth}),[growth,horizon])
  return <section className="marketing-width showcase-section" id="experience"><div className="section-intro"><div><p className="overline"><span/> Try the intelligence</p><h2>Change the input.<br/><em>Watch the decision.</em></h2></div><p>Use the live controls to see how one illustrative market-expansion scenario changes its risk and financial model.</p></div>
  <div className="showcase-board"><div className="showcase-controls"><div className="panel-heading"><div><h3><SlidersHorizontal size={18}/> Model inputs</h3><p>Illustrative market expansion</p></div></div><label className="lab-slider"><span>Annual growth<strong>{growth}%</strong></span><input aria-label="Example annual growth" type="range" min="-10" max="30" value={growth} onChange={e=>setGrowth(+e.target.value)}/><small>-10%<span>30%</span></small></label><label className="lab-slider"><span>Horizon<strong>{horizon} years</strong></span><input aria-label="Example horizon" type="range" min="1" max="10" value={horizon} onChange={e=>setHorizon(+e.target.value)}/><small>1 year<span>10 years</span></small></label><button className="gold-button" onClick={onExplore}>Open sample workspace <ArrowUpRight size={17}/></button><p className="muted-note">Illustrative forecast; first-year OpEx estimated at 2/7 of total costs.</p></div><div className="showcase-output"><div className="showcase-metrics"><div><Shield size={18}/><span>Exposure</span><Severity value={model.risk.overallExposure}/></div><div><Landmark size={18}/><span>Illustrative buffer</span><strong>{money(model.buffer)}</strong></div><div><Workflow size={18}/><span>Cumulative profit</span><strong>{money(model.cumulative)}</strong></div></div><div className="graph-legend"><span><i className="legend-base"/> Baseline</span><span><i className="legend-gold"/> Revenue</span><span><i className="legend-green"/> Profit</span><span>USD m</span></div><ProjectionGraph base={base.rows} alternative={model.rows}/></div></div>
  <div className="showcase-links"><Link to={ROUTES.app.scenarioLab}>Scenario lab <ArrowUpRight size={16}/></Link><Link to={ROUTES.app.agents}>Agent studio <ArrowUpRight size={16}/></Link><Link to={ROUTES.app.integrations}>Integration studio <ArrowUpRight size={16}/></Link></div></section>
}
