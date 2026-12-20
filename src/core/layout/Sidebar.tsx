import {useState} from 'react'
import {NavLink} from 'react-router-dom'
import {LayoutGrid, Activity, FlaskConical, Globe, Landmark, Shield, Compass, ChartNoAxesCombined, Network, FolderKanban, FileText, Boxes, Route, Menu, X, Radio} from 'lucide-react'
import {getAllModules} from '../../modules'
export default function Sidebar({onNavigate}:{onNavigate?:()=>void}){
 const [open,setOpen]=useState(false)
 const groups=[
 {title:'Workspace',items:[{label:'Command centre',path:'/app/overview',icon:LayoutGrid},{label:'Decision to execution',path:'/app/decision-execution',icon:Route},{label:'Control plane',path:'/app/control-plane',icon:Activity},{label:'Cloud workspace',path:'/app/collaboration',icon:FolderKanban},{label:'Decision workflow',path:'/app/workflow',icon:Route},{label:'Enterprise workspace',path:'/app/enterprise-workspace',icon:Boxes}]},
 {title:'Intelligence',items:[{label:'Integration centre',path:'/app/integrations',icon:Network},{label:'Market observatory',path:'/app/external-intelligence',icon:Globe},{label:'Corporate intelligence',path:'/app/corporate-intelligence',icon:Landmark},{label:'Global risk',path:'/app/global-risk',icon:Radio},{label:'Evidence exchange',path:'/app/exchange',icon:Network}]},
 {title:'Decision studios',items:[{label:'Strategy',path:'/app/strategic-studio',icon:Compass},{label:'Risk',path:'/app/risk-studio',icon:Shield},{label:'Finance',path:'/app/financial-studio',icon:ChartNoAxesCombined},{label:'Simulation lab',path:'/app/simulation-lab',icon:FlaskConical},{label:'Recommendations',path:'/app/recommendations',icon:Activity},{label:'Reporting',path:'/app/reporting-studio',icon:FileText}]},
 {title:'Framework libraries',items:[{label:'Strategy · 71',path:'/app/frameworks/strategy',icon:Compass},{label:'Risk · 66',path:'/app/frameworks/risk',icon:Shield},{label:'Finance · 79',path:'/app/frameworks/finance',icon:ChartNoAxesCombined}]},
 {title:'ONE models',items:getAllModules().map(m=>({label:m.label,path:'/app'+m.baseRoute,icon:m.icon}))},
 {title:'Research',items:[{label:'Decision workbench',path:'/research/workbench',icon:Network},{label:'Research workspace',path:'/research',icon:FlaskConical}]}
 ]
 return <><button className="lo-mobile-menu" aria-label={open?'Close navigation':'Open navigation'} onClick={()=>setOpen(v=>!v)}>{open?<X size={21}/>:<Menu size={21}/>}</button><aside className={'lo-sidebar '+(open?'open':'')}><NavLink to="/app/overview" onClick={()=>{setOpen(false);onNavigate?.()}} className="lo-sidebar-brand"><span className="lo-mark">◈</span><span>LUMINA ONE<small>DECISION INTELLIGENCE</small></span></NavLink><nav aria-label="Workspace navigation">{groups.map(g=><section key={g.title}><h2>{g.title}</h2>{g.items.map(item=><NavLink key={item.path} to={item.path} end={item.path==='/research'||item.path==='/app/overview'} title={item.label} onClick={()=>{setOpen(false);onNavigate?.()}} className={({isActive})=>'lo-side-link '+(isActive?'active':'')}><item.icon size={17} strokeWidth={1.65}/><span>{item.label}</span></NavLink>)}</section>)}</nav><div className="lo-sidebar-bottom">AMBIDEXTERS</div></aside></>
}
