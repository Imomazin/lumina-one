import {ReactNode,useEffect,useRef} from 'react'
import {NavLink,useLocation} from 'react-router-dom'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import Footer from './Footer'
import {useOrganisation} from '../../auth/OrganisationContext'
import '../../pages/pillars.css'
import {AssistantLauncher} from '../../assistant/AssistantLauncher'
export default function Layout({children}:{children:ReactNode}){
 const {accountId,organisation,organisations,selectOrganisation,ready}=useOrganisation()
 const {pathname}=useLocation()
 const main=useRef<HTMLElement>(null)
 useEffect(()=>{if(main.current)main.current.scrollTop=0},[pathname])
 return <div className="lumina-shell flex h-dvh bg-[#000000]"><a href="#main" className="skip-link">Skip to content</a><Sidebar/><div className="flex flex-col flex-1 min-w-0 overflow-hidden"><Topbar/>
 <nav aria-label="Pillars" className="l-dock">
 {[['overview','ONE'],['strategic-studio','S · Strategy'],['risk-studio','R · Risk'],['financial-studio','F · Finance']].map(([path,label])=><NavLink key={path} to={'/app/'+path}>{label}</NavLink>)}
 {accountId&&<label className="flex items-center gap-2 text-xs">Workspace <select aria-label="Workspace scope" className="bg-[#000000] border border-slate-500 rounded-full px-3 py-2 text-sm" value={organisation?.id||''} disabled={!ready} onChange={e=>{selectOrganisation(e.target.value||null)}}><option value="">Private account</option>{organisations.map(o=><option key={o.id} value={o.id}>{o.name} · {o.role}</option>)}</select></label>}
 </nav><main ref={main} id="main" tabIndex={-1} className="l1-workspace-main flex-1 min-w-0 overflow-y-auto">{children}</main><Footer/></div><AssistantLauncher/></div>
}