import { useState } from 'react'
import { ArrowUpRight, Target, Shield, Landmark, Orbit, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useDecisionState, Severity } from './DecisionFlow'
import { ROUTES } from '../routes'

export function DecisionObservatory() {
  const {scenario,risk,finance} = useDecisionState()
  const [active,setActive] = useState(0)
  const disciplines=[
    {name:'Strategy', Icon:Target, value:scenario ? scenario.timeHorizon+' years':'Not defined', descriptor:'Decision horizon', detail:scenario ? scenario.assumptions.length+' recorded assumptions': 'Create your first scenario.', link:ROUTES.app.strategy, ready:!!scenario},
    {name:'Risk',Icon:Shield,value:risk?.overallExposure || 'Pending',descriptor:'Overall exposure',detail:risk ? risk.exposureCategories.length+' exposures identified by the model':'Waiting for strategic inputs.',link:ROUTES.app.risk,ready:!!risk},
    {name:'Finance',Icon:Landmark,value:finance?.pressureLevel || 'Pending',descriptor:'Financial pressure',detail:finance?.capitalBufferRequirement || 'Waiting for risk profile.',link:ROUTES.app.finance,ready:!!finance},
  ]
  const item=disciplines[active]
  const {Icon}=item
  const connected=disciplines.filter(d=>d.ready).length
  return <section className="observatory">
    <div className="observatory-visual">
      <div className="instrument-title"><Orbit size={17}/> Decision observatory <span><i className={'status-dot '+(connected===3?'ready':'')}/>{connected} / 3 modules ready</span></div>
      <div className="observatory-dial" aria-hidden="true">
        <div className="dial-cross dial-cross-x"/><div className="dial-cross dial-cross-y"/>
        <div className="dial-ticks"/><div className={'dial-ring dial-outer '+(connected>0?'engaged':'')}/><div className={'dial-ring dial-middle '+(connected>1?'engaged':'')}/><div className={'dial-ring dial-inner '+(connected>2?'engaged':'')}/>
        <div className="dial-hub"><Icon size={26}/><strong>{item.value}</strong><small>{item.descriptor}</small></div>
        <span className="orbit-marker marker-strategy"><Target size={16}/></span><span className="orbit-marker marker-risk"><Shield size={16}/></span><span className="orbit-marker marker-finance"><Landmark size={16}/></span>
      </div>
      <div className="observatory-caption"><span>{scenario?.name || 'No active scenario'}</span><span>Model-linked</span></div>
    </div>
    <div className="observatory-info">
      <div className="observatory-tabs" role="tablist" aria-label="Explore decision modules">{disciplines.map((d,i)=><button type="button" role="tab" aria-selected={i===active} key={d.name} onClick={()=>setActive(i)}>{d.name}</button>)}</div>
      <div className="observatory-detail"><span className="observatory-icon"><Icon size={28}/></span><h2>{item.name}</h2><p>{item.detail}</p>{active>0 && <Severity value={item.ready ? item.value : undefined}/>}<Link className="text-link" to={item.link}>Explore {item.name.toLowerCase()} <ArrowUpRight size={17}/></Link></div>
      <div className="observatory-rail">{disciplines.map((d,i)=><button key={d.name} onClick={()=>setActive(i)} className={active===i?'selected':''}><d.Icon size={17}/><span>{d.name}<small>{d.ready?'Model ready':'Awaiting input'}</small></span><i className={'status-dot '+(d.ready?'ready':'')}/><ChevronRight size={14}/></button>)}</div>
    </div>
  </section>
}
