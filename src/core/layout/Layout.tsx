import { ReactNode, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import Footer from './Footer'

export default function Layout({ children }: { children: ReactNode }) {
  const [mobileNav, setMobileNav] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => { setMobileNav(false); window.scrollTo({top:0,behavior:"instant"}); }, [pathname])
  useEffect(() => {
    if (!mobileNav) return
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setMobileNav(false) }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [mobileNav])

  return <div className="lumina-workspace"><a className="skip-link" href="#main-content">Skip to content</a>
    {mobileNav && <button className="nav-scrim" aria-label="Close navigation" onClick={() => setMobileNav(false)}/>}
    <Sidebar mobileOpen={mobileNav} onClose={() => setMobileNav(false)}/>
    <div className="workspace-body">
      <Topbar onOpenNav={() => setMobileNav(true)}/>
      <main id="main-content" className="workspace-main" tabIndex={-1}>{children}</main>
      <Footer/>
    </div>
  </div>
}
