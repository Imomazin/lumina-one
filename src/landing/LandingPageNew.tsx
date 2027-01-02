import {useEffect,useRef,useState,type CSSProperties,type PointerEvent} from 'react'
import {Link} from 'react-router-dom'
import {ArrowUpRight,ArrowRight,Compass,Shield,ChartNoAxesCombined,Pause,Play,Globe,Network,Database,Layers,BookOpen} from 'lucide-react'
import {LuminaOneWordmark} from '../components/LuminaOneLogo'
import {ThemeToggle} from '../components/ThemeToggle'
import {ModuleCube} from '../components/ModuleCube'
import {RevolvingDiamond} from '../components/RevolvingDiamond'

import {frameworkCounts} from '../frameworks/summary'

const EUROPE='https://assets.science.nasa.gov/content/dam/science/esd/eo/images/imagerecords/152000/152693/iss070e075895_lrg.jpg'
const MARBLE='https://assets.science.nasa.gov/content/dam/science/cds/svs/a030000/a030800/a030876/BlackMarble_2016_global_7km_print.jpg'
const PORT='https://upload.wikimedia.org/wikipedia/commons/4/4a/Vincent_Thomas_Bridge_aerial_view.jpg'
const engines=[
 {letter:'S',name:'Strategy',line:'Where to compete. How to win.',detail:'Assess opportunities, business capabilities, scenario trade-offs and execution priorities.',icon:Compass,route:'/app/strategic-studio',url:'https://ambi-sight-reloaded.vercel.app/',color:'#a78bfa',cube:'strategy' as const},
 {letter:'R',name:'Risk',line:'Understand what can change.',detail:'Evaluate exposures, controls, emerging threats, stress conditions and resilience.',icon:Shield,route:'/app/risk-studio',url:'https://lumina-r.vercel.app/',color:'#f17183',cube:'risk' as const},
 {letter:'F',name:'Finance',line:'Allocate capital with discipline.',detail:'Examine investment value, cash flow, financial sensitivities and capital requirements.',icon:ChartNoAxesCombined,route:'/app/financial-studio',url:'https://lumina-f-ivory.vercel.app/',color:'#e4be62',cube:'finance' as const}]
const sources=[{name:'World Bank & IMF',detail:'Economic and governance series across 20 markets',route:'/app/strategic-studio/integrations',icon:Globe},{name:'Frankfurter',detail:'Official-source FX reference rates',route:'/app/financial-studio/integrations',icon:ChartNoAxesCombined},{name:'GLEIF',detail:'Global legal entity discovery',route:'/app/risk-studio/integrations',icon:Database},{name:'USGS',detail:'Recorded seismic events and geographic exposure context',route:'/app/risk-studio/integrations',icon:Shield}]
export function LandingPageNew(){
 const [focus,setFocus]=useState('ONE')
 const [motion,setMotion]=useState(()=>typeof window==='undefined'||!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
 const stage=useRef<HTMLDivElement>(null)
 const engine=engines.find(e=>e.letter===focus)
 const color=engine?.color||'#b8a8ff'
 useEffect(()=>{const media=window.matchMedia('(prefers-reduced-motion: reduce)');const change=()=>setMotion(!media.matches);media.addEventListener('change',change);return()=>media.removeEventListener('change',change)},[])
 function move(e:PointerEvent<HTMLDivElement>){if(!motion||e.pointerType==='touch')return;const r=e.currentTarget.getBoundingClientRect();const x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;stage.current?.style.setProperty('--tilt-x',(-y*10)+'deg');stage.current?.style.setProperty('--tilt-y',(x*10)+'deg')}
 function reset(){stage.current?.style.setProperty('--tilt-x','0deg');stage.current?.style.setProperty('--tilt-y','0deg')}
 return <div className={'lumina-prism '+(!motion?'motion-paused':'')}>
  <header className="prism-header"><Link to="/" aria-label="Lumina ONE home" className="prism-logo"><LuminaOneWordmark/></Link><nav aria-label="Main navigation"><a href="#engines">Engines</a><a href="#atlas">Intelligence</a><Link to="/research">Research</Link></nav><div className="prism-header-actions"><Link to="/login">Sign in</Link><ThemeToggle/><Link to="/app/overview" className="prism-button">Open workspace <ArrowUpRight size={16}/></Link></div></header>
  <main>
   <section className="prism-hero">
    <div className="prism-hero-content"><div className="prism-overline"><span className="prism-signal"/> STRATEGIC INTELLIGENCE BY AMBIDEXTERS</div><h1>Strategy.<br/>Risk. Finance.<br/><span>One intelligence.</span></h1><p>Explore strategic choices, evaluate exposure and understand the financial consequences of a decision. Three independent engines, connected through Lumina ONE.</p><div className="prism-actions"><Link className="prism-button" to="/app/overview">Enter command centre <ArrowRight size={18}/></Link><a className="prism-secondary" href="#engines">Explore engines</a></div><div className="prism-hero-foot"><span><Network size={17}/> Decision scenarios</span><span><Database size={17}/> Connected evidence</span></div></div>
    <div className="prism-stage" ref={stage} onPointerMove={move} onPointerLeave={reset} style={{'--focus-color':color} as CSSProperties}>
      <div className="prism-stage-floor"/><div className="prism-nebula"/><div className="prism-perspective">
       <div className="prism-ring prism-ring-a"/><div className="prism-ring prism-ring-b"/><div className="prism-ring prism-ring-c"/>
       <div className="prism-diamond-wrap" aria-hidden="true"><RevolvingDiamond size={305}/></div>
       <div className="prism-core-label">LUMINA <span>ONE</span></div>
      </div>
      <div className="prism-stage-controls"><div className="prism-tabs" role="group" aria-label="Choose an intelligence engine">{[{letter:'ONE',name:'ONE',color:'#d8cdff'},...engines].map(e=><button key={e.letter} type="button" onClick={()=>setFocus(e.letter)} aria-pressed={focus===e.letter} style={{'--tab-color':e.color} as CSSProperties}><span/>{e.name}</button>)}</div><button className="prism-motion" type="button" aria-label={motion?'Pause visual motion':'Resume visual motion'} title={motion?'Pause motion':'Resume motion'} onClick={()=>{setMotion(x=>!x);reset()}}>{motion?<Pause size={17}/>:<Play size={17}/>}</button></div>
      <section className="prism-stage-detail" aria-live="polite"><div><div className="prism-stage-label">{engine?'LUMINA '+engine.letter:'LUMINA ONE'}</div><h2>{engine?.name||'Connected decision intelligence'}</h2><p>{engine?.detail||'Connect strategic scenarios, risk assessments and financial models to the evidence supporting your decision.'}</p></div><Link to={engine?.route||'/app/overview'} aria-label={engine?'Open '+engine.name+' workspace':'Open ONE command centre'} className="prism-stage-link"><ArrowUpRight size={21}/></Link></section>
    </div>
   </section>
   <section id="engines" className="prism-engines"><div className="prism-section-title"><div><div className="prism-overline">LUMINA S / R / F</div><h2>Three specialist engines.</h2></div><p>Enter each engine independently, or work across the decision in ONE.</p></div>
    <div className="prism-engine-grid">{engines.map(e=><article className="prism-engine" key={e.letter} style={{'--engine-color':e.color} as CSSProperties}><div className="prism-engine-top"><span><e.icon size={18} strokeWidth={1.6}/> LUMINA {e.letter}</span><a href={e.route} target="_blank" rel="noopener noreferrer" aria-label={'Open Lumina '+e.letter}><ArrowUpRight size={19}/></a></div><div className="prism-cube-field"><div className="prism-cube-shadow"/><div className="prism-cube"><ModuleCube color={e.cube} size={140} href={e.route}/></div></div><h3>{e.name}</h3><p className="prism-engine-question">{e.line}</p><p>{e.detail}</p><Link to={'/app/frameworks/'+e.cube} className="prism-library-link"><BookOpen size={17}/> {frameworkCounts[e.cube]} established frameworks <ArrowRight size={14}/></Link><div className="prism-engine-actions"><Link to={e.route}>Open workspace <ArrowRight size={15}/></Link><Link to={e.route+"/integrations"}>Integrations <ArrowUpRight size={15}/></Link></div></article>)}</div>
   </section>
   <section id="atlas" className="prism-atlas"><div className="prism-atlas-photo"><img src={MARBLE} loading="lazy" alt="NASA Black Marble global satellite composite of night-time lights"/><div className="prism-atlas-photo-caption"><span>Earth at night</span><a href="https://science.nasa.gov/svs/black-marble-2016/" target="_blank" rel="noreferrer">NASA Black Marble · 2016 <ArrowUpRight size={12}/></a></div></div><div className="prism-atlas-content"><div className="prism-overline"><span className="prism-signal"/> CONNECTED INTELLIGENCE</div><h2>Signals from the real world.</h2><p>Investigate source-linked data and carry relevant evidence into active scenarios.</p><div className="prism-sources">{sources.map(s=><Link key={s.name} to={s.route}><s.icon size={22} strokeWidth={1.45}/><div><strong>{s.name}</strong><small>{s.detail}</small></div><ArrowUpRight size={17}/></Link>)}</div></div></section>
   <section className="prism-decision"><div className="prism-decision-copy"><div className="prism-overline"><Layers size={16}/> STRATEGIC DECISIONS</div><h2>From evidence to a decision.</h2><p>Compare scenarios, test uncertainty, challenge assumptions and assemble a board-level brief. Track the information supporting the choices.</p><div className="prism-actions"><Link to="/app/simulation-lab" className="prism-button">Simulation laboratory <ArrowRight size={17}/></Link><Link className="prism-secondary" to="/research/workbench">Research workbench <ArrowUpRight size={15}/></Link></div></div><div className="prism-photo-grid"><figure><img src={EUROPE} loading="lazy" alt="Northwestern Europe from the International Space Station at night"/><figcaption><a href="https://science.nasa.gov/earth/earth-observatory/europe-at-night-152693/" target="_blank" rel="noreferrer">Europe from orbit · NASA / ISS, 2024 <ArrowUpRight size={12}/></a></figcaption></figure><figure><img src={PORT} loading="lazy" alt="Port of Los Angeles from the air, showing the Vincent Thomas Bridge"/><figcaption><a href="https://commons.wikimedia.org/wiki/File:Vincent_Thomas_Bridge_aerial_view.jpg" target="_blank" rel="noreferrer">Port of Los Angeles · US Coast Guard <ArrowUpRight size={12}/></a></figcaption></figure></div></section>
  </main>
  <footer className="prism-footer"><Link to="/" aria-label="Lumina ONE home"><LuminaOneWordmark/></Link><span>Strategic intelligence by Ambidexters.</span><Link to="/app/overview">Open workspace <ArrowUpRight size={14}/></Link></footer>
 </div>
}
