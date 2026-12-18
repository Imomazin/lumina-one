import { ReactNode, useState } from 'react'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import Footer from './Footer'

interface LayoutProps {
  children: ReactNode
}

export default function Layout({ children }: LayoutProps) {
  const [strategyOpen,setStrategyOpen]=useState(false)
  const [riskOpen,setRiskOpen]=useState(false)
  const [financeOpen,setFinanceOpen]=useState(false)
  return (
    <div className="lumina-shell flex h-dvh bg-[#eeeae2] dark:bg-[#10171b]">
      <Sidebar />
      <div className="flex flex-col flex-1 overflow-hidden">
        <Topbar />
        <nav aria-label="Full intelligence engines" className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-[#eeeae2] px-4 py-3 text-sm dark:border-slate-700 dark:bg-[#19272b]">
          <span className="font-semibold text-slate-600 dark:text-slate-300">Full engines</span>
          {[
            { name: 'Lumina S · Strategy', url: 'https://ambi-sight-reloaded.vercel.app/' },
            { name: 'Lumina R · Risk', url: 'https://lumina-r.vercel.app/' },
            { name: 'Lumina F · Finance', url: 'https://lumina-f-ivory.vercel.app/' },
          ].map(engine => (
            <a key={engine.name} href={engine.url} target="_blank" rel="noopener noreferrer"
              className="rounded-full border border-slate-300 px-3 py-1.5 font-medium text-slate-800 hover:bg-slate-200 focus-visible:outline focus-visible:outline-2 dark:border-slate-600 dark:text-slate-100 dark:hover:bg-slate-800">
              {engine.name} <span aria-label="opens in a new tab">↗</span>
            </a>
          ))}
        </nav>
        <div className="border-b border-slate-300 bg-[#19272b] text-[#eeeae2] px-4 py-2"><button aria-expanded={strategyOpen} onClick={()=>setStrategyOpen(v=>!v)} className="text-sm">Lumina S · Full strategic toolkit {strategyOpen?'−':'+'}</button>{strategyOpen&&<div className="flex flex-wrap gap-2 mt-3">{[{label:'Strategy workspace',path:'/workspace'},{label:'Tools',path:'/tools'},{label:'Diagnosis',path:'/diagnosis'},{label:'Advisor',path:'/advisor'},{label:'Dashboard',path:'/dashboard'}].map(t=><a key={t.path} href={'https://ambi-sight-reloaded.vercel.app'+t.path} target="_blank" rel="noopener noreferrer" className="border border-[#526363] rounded-full px-4 py-2 text-sm">{t.label} ↗</a>)}</div>}</div>
        <div className="border-b border-slate-300 bg-[#19272b] text-[#eeeae2] px-4 py-2"><button aria-expanded={riskOpen} onClick={()=>setRiskOpen(v=>!v)} className="text-sm">Lumina R · Full risk toolkit {riskOpen?'−':'+'}</button>{riskOpen&&<div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-3 max-h-48 overflow-auto">{[{label:'Risk dashboard',path:'/'},{label:'Risk register',path:'/risk-register'},{label:'Risk indicators',path:'/risk-indicators'},{label:'Risk tools',path:'/risk-tools'},{label:'Risk appetite',path:'/risk-appetite'},{label:'Risk matrix',path:'/risk-matrix'},{label:'Case studies',path:'/case-studies'},{label:'Analytics',path:'/analytics'},{label:'Alerts',path:'/alerts'},{label:'Reports',path:'/reports'},{label:'AI advisor',path:'/ai-advisor'},{label:'Integrations',path:'/integrations'}].map(t=><a key={t.path} href={'https://lumina-r.vercel.app'+t.path} target="_blank" rel="noopener noreferrer" className="border border-[#526363] rounded-lg px-3 py-2 text-sm hover:bg-[#344448]">{t.label} ↗</a>)}</div>}</div>
        <div className="border-b border-slate-300 bg-[#19272b] text-[#eeeae2] px-4 py-2"><button aria-expanded={financeOpen} onClick={()=>setFinanceOpen(v=>!v)} className="text-sm">Lumina F · Full financial toolkit {financeOpen?'−':'+'}</button>{financeOpen&&<div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-3">{[{label:'Financial dashboard',path:'/dashboard',detail:'Key metrics and overview'},{label:'Model inputs',path:'/inputs',detail:'Revenue, costs and financing'},{label:'Financial analysis',path:'/analysis',detail:'Projections and performance'},{label:'Executive reports',path:'/reports',detail:'Financial reporting and exports'}].map(t=><a key={t.path} href={'https://lumina-f-ivory.vercel.app'+t.path} target="_blank" rel="noopener noreferrer" className="border border-[#526363] rounded-lg px-3 py-3 hover:bg-[#344448]"><span className="block text-sm">{t.label} ↗</span><span className="block text-xs mt-1 text-[#c9ded7]">{t.detail}</span></a>)}</div>}</div>
        <main className="flex-1 min-w-0 overflow-y-auto">
          {children}
        </main>
        <Footer />
      </div>
    </div>
  )
}
