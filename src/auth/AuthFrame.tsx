import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { LuminaOneLogo } from '../components/LuminaOneLogo'
import './auth.css'

export function AuthFrame({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return <div className="auth">
    <header className="auth-top">
      <Link to="/" className="auth-brand"><LuminaOneLogo size={28} /><span>Lumina ONE</span></Link>
      <nav aria-label="Account">{aside ?? <Link to="/demo">See the demo</Link>}</nav>
    </header>
    <main id="main" className="auth-body">{children}</main>
  </div>
}
