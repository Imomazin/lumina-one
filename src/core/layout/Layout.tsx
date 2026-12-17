import { ReactNode } from 'react'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import Footer from './Footer'

interface LayoutProps {
  children: ReactNode
}

export default function Layout({ children }: LayoutProps) {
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
        <main className="flex-1 min-w-0 overflow-y-auto">
          {children}
        </main>
        <Footer />
      </div>
    </div>
  )
}
