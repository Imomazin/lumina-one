import { Menu, User, LogOut, LogIn, ChevronDown, ChevronRight } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { useStrategyStore } from '../../store'
import { useState } from 'react'
import { useLocation, Link } from 'react-router-dom'
import { ROUTES } from '../../routes'
import {WorkspaceSearch} from '../../components/WorkspaceSearch'
import { ThemeToggle } from '../../components/ThemeToggle'

export default function Topbar({ onOpenNav }: { onOpenNav?: () => void }) {
  const { user, signOut } = useAuth()
  const scenario = useStrategyStore(state => state.scenario)
  const [showMenu, setShowMenu] = useState(false)
  const { pathname } = useLocation()
  const parts = pathname.split('/').filter(Boolean).slice(1)
  const page = parts.map(p => p.replace(/-/g, ' ')).join(' / ') || 'Overview'
  return <header className="workspace-topbar">
    <div className="topbar-crumb"><button className="icon-button mobile-menu" aria-label="Open navigation" onClick={onOpenNav}><Menu size={22}/></button><Link to={ROUTES.app.overview}>Workspace</Link><ChevronRight size={14}/><strong>{page}</strong></div>
    <div className="topbar-actions">
      <Link to={ROUTES.app.strategy} className="scenario-chip" title={scenario?.name || 'No active scenario'}><span className={`status-dot ${scenario ? 'ready' : ''}`}/><span>{scenario?.name || 'No scenario'}</span></Link>
      <WorkspaceSearch/><ThemeToggle/>
      <div className="account-menu">
        <button className="account-trigger" aria-expanded={showMenu} aria-label="Account menu" onClick={() => setShowMenu(!showMenu)}><span className="account-avatar"><User size={16}/></span><span className="account-name">{user?.email || 'Guest'}</span><ChevronDown size={14}/></button>
        {showMenu && <><button className="menu-dismiss" aria-label="Close account menu" onClick={() => setShowMenu(false)}/><div className="account-popover"><p>{user?.email || 'Guest workspace'}</p><small>{user ? 'Signed in' : 'Exploring without sign-in'}</small>{user ? <button onClick={() => { setShowMenu(false); void signOut() }}><LogOut size={16}/> Sign out</button> : <Link to={ROUTES.login} onClick={() => setShowMenu(false)}><LogIn size={16}/> Sign in</Link>}</div></>}
      </div>
    </div>
  </header>
}
