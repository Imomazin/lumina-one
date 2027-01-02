import { User, LogOut, LogIn, Search, Sun, Moon } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { useStrategyStore } from '../../store'
import { useState, useEffect, useRef } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import { ROUTES } from '../../routes'
import { getAllModules } from '../../modules'

export default function Topbar() {
  const { user, signOut } = useAuth()
  const strategyScenario = useStrategyStore(state => state.scenario)
  const [showMenu, setShowMenu] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const dialog = useRef<HTMLDialogElement>(null)
  const [query,setQuery]=useState('')
  const [dark,setDark]=useState(()=>localStorage.getItem('lumina-appearance')==='dark'||(!localStorage.getItem('lumina-appearance')&&window.matchMedia('(prefers-color-scheme: dark)').matches))
  useEffect(()=>{document.documentElement.classList.toggle('dark',dark);localStorage.setItem('lumina-appearance',dark?'dark':'light')},[dark])
  const entries=[{label:'Lumina Assistant',path:'/app/assistant'},{label:'Decision to execution',path:'/app/decision-execution'},{label:'Command centre',path:ROUTES.app.overview},{label:'Control plane',path:ROUTES.app.controlPlane},{label:'Decision workbench',path:'/research/workbench'},{label:'Research workspace',path:'/research'},{label:'Simulation laboratory',path:'/app/simulation-lab'},{label:'Cloud workspace',path:'/app/collaboration'},{label:'Reporting studio',path:'/app/reporting-studio'},{label:'Decision workflow',path:'/app/workflow'},{label:'Visual atlas',path:'/#atlas'},{label:'Strategy framework library',path:'/app/frameworks/strategy'},{label:'Risk framework library',path:'/app/frameworks/risk'},{label:'Finance framework library',path:'/app/frameworks/finance'},...getAllModules().map(m=>({label:m.label,path:({strategy:'/app/strategic-studio',risk:'/app/risk-studio',finance:'/app/financial-studio'} as Record<string,string>)[m.id]||'/app'+m.baseRoute}))]
  const results=entries.filter(e=>e.label.toLowerCase().includes(query.toLowerCase()))
  const openSearch=()=>{setQuery('');if(!dialog.current?.open){dialog.current?.showModal();dialog.current?.querySelector('input')?.focus()}}
  useEffect(()=>{const listener=(e:KeyboardEvent)=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openSearch()}};window.addEventListener('keydown',listener);return()=>window.removeEventListener('keydown',listener)},[])
  useEffect(()=>{if(!showMenu)return;const close=(e:KeyboardEvent)=>{if(e.key==='Escape')setShowMenu(false)};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close)},[showMenu])
  const current=entries.filter(e=>location.pathname===e.path||location.pathname.startsWith(e.path+'/')).sort((a,b)=>b.path.length-a.path.length)[0]

  return (
    <header className="h-16 border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900">
      <div className="flex items-center justify-between h-full px-3 md:px-6 gap-2">
        <div className="min-w-0 flex flex-col gap-1">
          <nav aria-label="Breadcrumb" className="text-xs text-slate-600 dark:text-slate-400 truncate"><Link to={ROUTES.app.overview}>Workspace</Link> / {current?.label||"Overview"}</nav>
          <div className="text-sm truncate text-gray-600 dark:text-gray-400">
            <span className="font-medium text-gray-900 dark:text-white">Active Scenario:</span>{' '}
            {strategyScenario ? (
              <span className="text-blue-600 dark:text-blue-400 font-medium">{strategyScenario.name}</span>
            ) : (
              <span className="text-gray-600 dark:text-gray-400">None configured</span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button onClick={openSearch} className="flex items-center gap-2 rounded-full border border-slate-400 px-3 py-2 text-slate-700 dark:text-slate-100"><Search size={17} aria-hidden="true"/><span className="sr-only lg:not-sr-only">Search</span><kbd className="hidden lg:inline text-xs">Ctrl K</kbd></button>
          <button aria-label={dark?'Switch to light appearance':'Switch to dark appearance'} onClick={()=>setDark(v=>!v)} className="p-2 text-slate-700 dark:text-slate-100">{dark?<Sun size={20}/>:<Moon size={20}/>}</button>
          <dialog ref={dialog} className="m-auto w-[min(92vw,560px)] rounded-xl border border-slate-400 bg-white text-slate-900 dark:bg-[#19272b] dark:text-white p-5 backdrop:bg-black/60"><div className="flex justify-between items-center mb-4"><h2 className="text-lg">Navigate Lumina ONE</h2><button onClick={()=>dialog.current?.close()}>Close</button></div><input autoFocus aria-label="Search destinations" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Find a workspace or engine" className="w-full border rounded-lg p-3"/><div className="mt-3 max-h-[50vh] overflow-auto">{results.map(e=><button key={e.path} className="block w-full text-left p-3 rounded hover:bg-slate-100 dark:hover:bg-slate-700" onClick={()=>{dialog.current?.close();void navigate(e.path)}}>{e.label}</button>)}{!results.length&&<p className="p-3">No matching destinations.</p>}</div></dialog>
          {/* User Menu */}
          <div className="relative">
            <button
              onClick={() => setShowMenu(!showMenu)}
              aria-expanded={showMenu}
              aria-haspopup="true"
              className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            >
              <span className="sr-only">Account: </span>
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                <User className="w-5 h-5 text-white" />
              </div>
              <span className="sr-only lg:not-sr-only text-sm font-medium text-gray-900 dark:text-white">
                {user?.email || 'Guest'}
              </span>
            </button>

            {showMenu && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  aria-hidden="true"
                  onClick={() => setShowMenu(false)}
                />
                <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl z-20 py-2">
                  <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                      {user?.email || 'Guest User'}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      {user ? 'Authenticated' : 'Not signed in'}
                    </p>
                  </div>
                  {user ? (
                    <button
                      onClick={() => {
                        setShowMenu(false)
                        void signOut()
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        setShowMenu(false)
                        void navigate(ROUTES.login)
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2 text-sm text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>Sign In</span>
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
