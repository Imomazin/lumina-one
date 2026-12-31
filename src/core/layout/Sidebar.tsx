import { NavLink, useLocation } from 'react-router-dom'
import { LayoutGrid, Network, X, ChevronRight, FileText, Bell, ChartNoAxesCombined, Database, Bot, BookOpen, Users, Settings2, ShieldCheck, Plug, ListChecks, SlidersHorizontal, Workflow, Globe2, Activity } from 'lucide-react'
import { getAllModules } from '../../modules'
import { ROUTES } from '../../routes'
import { BuildStamp } from '../../components/BuildStamp'
import { Brand } from '../../components/Brand'

const riskLinks = [
  ['register', 'Risk register', ListChecks],
  ['alerts', 'Alerts', Bell],
  ['analytics', 'Analytics', ChartNoAxesCombined],
  ['reports', 'Reports', FileText],
  ['ai-coach', 'Risk coach', Bot],
  ['frameworks', 'Frameworks', BookOpen],
  ['data-analysis', 'Data analysis', Database],

  ['team', 'Team', Users],
  ['settings', 'Settings', Settings2],
  ['admin', 'Administration', ShieldCheck],
] as const

export default function Sidebar({ mobileOpen = false, onClose }: { mobileOpen?: boolean; onClose?: () => void }) {
  const { pathname } = useLocation()
  const riskActive = pathname === ROUTES.app.risk || pathname.startsWith(ROUTES.app.risk + '/')
  return <aside className={`workspace-sidebar ${mobileOpen ? 'is-open' : ''}`}>
    <div className="sidebar-brand"><Brand/><button className="icon-button mobile-close" aria-label="Close navigation" onClick={onClose}><X size={20}/></button></div>
    <div className="sidebar-context"><span className="workspace-symbol">L</span><span><strong>Intelligence workspace</strong><small>Lumina One</small></span></div>
    <nav aria-label="Workspace navigation" className="sidebar-nav" onClick={event => { if ((event.target as HTMLElement).closest("a")) onClose?.() }}>
      <span className="nav-section-label">Workspace</span>
      <NavLink to={ROUTES.app.overview} end className="nav-link"><LayoutGrid size={19}/><span>Overview</span></NavLink>
      <NavLink to={ROUTES.app.controlPlane} className="nav-link"><Network size={19}/><span>Control plane</span></NavLink>
      <NavLink to={ROUTES.app.scenarioLab} className="nav-link"><SlidersHorizontal size={19}/><span>Scenario lab</span></NavLink>
      <NavLink to={ROUTES.app.agents} className="nav-link"><Workflow size={19}/><span>Agent studio</span></NavLink>
      <NavLink to={ROUTES.app.integrations} className="nav-link"><Plug size={19}/><span>Integration studio</span></NavLink>
      <NavLink to={ROUTES.app.operations} className="nav-link"><Globe2 size={19}/><span>Intelligence exchange</span></NavLink>
      <NavLink to={ROUTES.app.simulation} className="nav-link"><Activity size={19}/><span>Uncertainty lab</span></NavLink>
      <span className="nav-section-label nav-spaced">Decision modules</span>
      {getAllModules().map(module => {
        const Icon = module.icon
        return <div key={module.id}>
          <NavLink end={module.id !== 'risk'} to={`/app${module.baseRoute}`} className="nav-link"><Icon size={19}/><span>{module.label}</span><ChevronRight size={15} className="nav-chevron"/></NavLink>
          {module.id === 'risk' && riskActive && <div className="subnav">
            {riskLinks.map(([route, label, SubIcon]) => <NavLink key={route} to={`${ROUTES.app.risk}/${route}`} className="nav-link subnav-link"><SubIcon size={15}/><span>{label}</span></NavLink>)}
          </div>}
        </div>
      })}
    </nav>
    <div className="sidebar-footer"><BuildStamp/></div>
  </aside>
}
