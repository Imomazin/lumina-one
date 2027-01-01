import {useState} from 'react'
import {NavLink} from 'react-router-dom'
import {LayoutGrid, Activity, FlaskConical, Landmark, Shield, Compass, ChartNoAxesCombined, Network, FolderKanban, FileText, Boxes, Route, Menu, X, Sparkles} from 'lucide-react'
import {getAllModules} from '../../modules'
import {frameworkCounts} from '../../frameworks/summary'
export default function Sidebar({onNavigate}:{onNavigate?:()=>void}){
 const [open,setOpen]=useState(false)
 const groups=[
 {title:'Workspace',items:[{label:'Command centre',path:'/app/overview',icon:LayoutGrid},{label:'Lumina Assistant',path:'/app/assistant',icon:Sparkles},{label:'Decision to execution',path:'/app/decision-execution',icon:Route},{label:'Control plane',path:'/app/control-plane',icon:Activity},{label:'Cloud workspace',path:'/app/collaboration',icon:FolderKanban},{label:'Decision workflow',path:'/app/workflow',icon:Route},{label:'Enterprise workspace',path:'/app/enterprise-workspace',icon:Boxes}]},
 {title:'Evidence',items:[{label:'Evidence exchange',path:'/app/exchange',icon:Network},{label:'Business register',path:'/app/business',icon:Landmark}]},
 {title:'Pillars',items:[{label:'Strategy',path:'/app/strategic-studio',icon:Compass},{label:'Risk',path:'/app/risk-studio',icon:Shield},{label:'Finance',path:'/app/financial-studio',icon:ChartNoAxesCombined},{label:'Simulation lab',path:'/app/simulation-lab',icon:FlaskConical},{label:'Recommendations',path:'/app/recommendations',icon:Activity},{label:'Reporting',path:'/app/reporting-studio',icon:FileText}]},
 {title:'Framework libraries',items:[{label:'Strategy · '+frameworkCounts.strategy,path:'/app/frameworks/strategy',icon:Compass},{label:'Risk · '+frameworkCounts.risk,path:'/app/frameworks/risk',icon:Shield},{label:'Finance · '+frameworkCounts.finance,path:'/app/frameworks/finance',icon:ChartNoAxesCombined}]},
 {title:'Scenarios',items:getAllModules().filter(m=>m.id==='scenario').map(m=>({label:m.label,path:'/app'+m.baseRoute,icon:m.icon}))},
 {title:'Research',items:[{label:'Decision workbench',path:'/research/workbench',icon:Network},{label:'Research workspace',path:'/research',icon:FlaskConical}]}
 ]
 return <><button className="lo-mobile-menu" aria-label={open?'Close navigation':'Open navigation'} onClick={()=>setOpen(v=>!v)}>{open?<X size={21}/>:<Menu size={21}/>}</button><aside className={'lo-sidebar '+(open?'open':'')}><NavLink to="/app/overview" onClick={()=>{setOpen(false);onNavigate?.()}} className="lo-sidebar-brand"><span className="lo-mark">◈</span><span>LUMINA ONE<small>DECISION INTELLIGENCE</small></span></NavLink><nav aria-label="Workspace navigation">{groups.map(g=><section key={g.title}><h2>{g.title}</h2>{g.items.map(item=><NavLink key={item.path} to={item.path} end={item.path==='/research'||item.path==='/app/overview'} title={item.label} onClick={()=>{setOpen(false);onNavigate?.()}} className={({isActive})=>'lo-side-link '+(isActive?'active':'')}><item.icon size={17} strokeWidth={1.65}/><span>{item.label}</span></NavLink>)}</section>)}</nav><div className="lo-sidebar-bottom">AMBIDEXTERS</div></aside></>
}
