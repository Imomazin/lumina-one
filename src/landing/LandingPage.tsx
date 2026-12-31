import { ArrowUpRight, ArrowRight, Target, Shield, Landmark, ChevronDown } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useStrategyStore } from '../store'
import { ROUTES } from '../routes'
import { BuildStamp } from '../components/BuildStamp'
import { Brand } from '../components/Brand'
import { DecisionShowcase } from '../components/DecisionShowcase'
import { ThemeToggle, OpticImage } from '../components/ThemeToggle'

const disciplines = [
  { title: 'Strategy', description: 'Establish objectives, test assumptions and define a scenario before decisions are committed.', image: '/images/team-collaboration.jpg', icon: Target, route: ROUTES.app.strategy },
  { title: 'Risk', description: 'See how assumptions affect exposure. Evaluate likelihood, impact and mitigation in context.', image: '/images/data-analysis.jpg', icon: Shield, route: ROUTES.app.risk },
  { title: 'Finance', description: 'Understand financial pressure and capital requirements alongside the decisions that drive them.', image: '/images/stock-trading.jpg', icon: Landmark, route: ROUTES.app.finance },
]

export function LandingPage() {
  const navigate = useNavigate()
  const createScenario = useStrategyStore(state => state.createScenario)
  const handleTryDemo = () => {
    const existing=useStrategyStore.getState().scenarios.find(s=>s.name==="Demo: Asia-Pacific Expansion");
    if(existing){useStrategyStore.getState().setActiveScenario(existing.id);navigate(ROUTES.app.overview);return;}
    createScenario({ name: 'Demo: Asia-Pacific Expansion', objective: 'Establish market leadership in APAC region through strategic partnerships and localized product offerings', timeHorizon: 5, assumptions: ['APAC market will grow 12% annually over next 5 years', 'Strategic partnerships reduce market entry costs by 40%', 'Localized products increase customer acquisition by 60%', 'Competitive landscape remains stable with 3 major players', 'Regulatory environment favorable for foreign investment'] })
    navigate(ROUTES.app.overview)
  }
  return <div className="lumina-marketing">
    <header className="marketing-header"><div className="marketing-width marketing-nav"><Brand/><nav aria-label="Main navigation"><a href="#platform">Platform</a><a href="#workflow">How it works</a><a href="#experience">Try it</a></nav><div className="marketing-actions"><ThemeToggle/><Link className="quiet-link" to={ROUTES.login}>Sign in</Link><Link className="gold-button header-cta" to={ROUTES.app.overview}>Open workspace <ArrowUpRight size={17}/></Link></div></div></header>
    <main>
      <section className="hero marketing-width">
        <div className="hero-copy">
          <p className="overline"><span/> Decision intelligence</p>
          <h1>See the whole<br/>decision.<br/><em>Before you make it.</em></h1>
          <p className="hero-summary">Bring strategy, risk and finance into one connected view. Understand how a change in one decision reshapes the rest.</p>
          <div className="hero-actions"><button className="gold-button" onClick={handleTryDemo}>Explore a sample scenario <ArrowUpRight size={19}/></button><Link className="outline-button" to={ROUTES.app.overview}>Open workspace <ArrowRight size={18}/></Link></div>
        </div>
        <div className="hero-visual">
          <OpticImage alt="Precision brass and glass optical instrument" priority/>
          <div className="hero-caption"><span className="caption-line"/><span>Strategy / Risk / Finance</span></div>
        </div>
      </section>
      <div className="marketing-width"><a href="#platform" className="hero-next"><ChevronDown size={16}/> Explore the platform</a></div>
      <section id="platform" className="platform-section marketing-width">
        <div className="section-intro"><div><p className="overline"><span/> The platform</p><h2>Three disciplines.<br/><em>One decision.</em></h2></div><p>Move between specialist workspaces without losing the context of your original strategy.</p></div>
        <div className="discipline-grid">{disciplines.map(({title,description,image,icon:Icon,route}) => <Link className="discipline-card" to={route} key={title}><div className="discipline-photo"><img src={image} alt="" loading="lazy"/><span><Icon size={26}/></span></div><div className="discipline-content"><h3>{title}</h3><ArrowUpRight size={22}/><p>{description}</p></div></Link>)}</div>
      </section>
      <DecisionShowcase onExplore={handleTryDemo}/>
      <section id="workflow" className="workflow-section">
        <div className="marketing-width workflow-grid">
          <div><p className="overline"><span/> The decision flow</p><h2>Connected by<br/><em>design.</em></h2><p>Start with a strategic scenario. Lumina derives its risk exposure, then calculates its financial implications. Review the entire chain in the control plane.</p><button className="gold-button" onClick={handleTryDemo}>Walk through an example <ArrowRight size={19}/></button></div>
          <div className="workflow-board">{disciplines.map(({ title, icon: Icon },i) => <Link to={disciplines[i].route} className="workflow-step" key={title}><span className="workflow-icon"><Icon size={23}/></span><div><small>{['Define the scenario','Assess exposure','Model implications'][i]}</small><strong>{title}</strong></div><ArrowRight size={20}/></Link>)}<p className="workflow-note">Scenario → exposure → financial pressure</p></div>
        </div>
      </section>
    </main>
    <footer className="marketing-width marketing-footer"><Brand/><span>© 2026 Lumina One</span><BuildStamp/></footer>
  </div>
}
