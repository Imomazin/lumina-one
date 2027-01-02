import { Suspense, lazy, useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { Sparkles } from 'lucide-react'
import { useAssistant } from './store'
const AssistantPanel = lazy(() => import('./AssistantPanel').then(m => ({ default: m.AssistantPanel })))

/** Persistent launcher and side drawer. Hidden on the full assistant page. Ctrl or Cmd with J toggles it. */
export function AssistantLauncher() {
  const { open, setOpen } = useAssistant()
  const { pathname } = useLocation()
  const button = useRef<HTMLButtonElement>(null)
  const onPage = pathname.startsWith('/app/assistant')
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'j') { e.preventDefault(); setOpen(!useAssistant.getState().open) }
      if (e.key === 'Escape' && useAssistant.getState().open) setOpen(false)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [setOpen])
  // The launcher is unmounted while the drawer is open, so return focus once it is back.
  const drawer = useRef<HTMLElement>(null)
  const wasOpen = useRef(open)
  useEffect(() => { if (open && !wasOpen.current) drawer.current?.focus(); if (wasOpen.current && !open) button.current?.focus(); wasOpen.current = open }, [open])
  if (onPage) return null
  return <>
    {!open && <button ref={button} type="button" onClick={() => setOpen(true)} className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-slate-100 px-4 py-3 text-sm font-medium text-slate-950 shadow-lg shadow-black/40 hover:bg-white" aria-keyshortcuts="Control+J">
      <Sparkles size={16} aria-hidden />Ask Lumina
    </button>}
    {open && <aside ref={drawer} tabIndex={-1} aria-label="Lumina Assistant" className="outline-none fixed inset-y-0 right-0 z-50 w-full sm:w-[440px] border-l border-slate-800 bg-[#000000] text-slate-100 shadow-2xl">
      <Suspense fallback={<p className="p-4 text-sm text-slate-400">Loading the assistant…</p>}><AssistantPanel variant="drawer" /></Suspense>
    </aside>}
  </>
}
