import { useEffect } from 'react'
import { AssistantPanel } from '../assistant/AssistantPanel'
import { useAssistant } from '../assistant/store'

export default function AssistantWorkspace() {
  const setOpen = useAssistant(s => s.setOpen)
  useEffect(() => { setOpen(false) }, [setOpen])
  return <div className="h-full p-4 lg:p-6">
    <h1 className="sr-only">Lumina Assistant</h1>
    <div className="mx-auto h-[calc(100dvh-12rem)] min-h-[520px] w-full max-w-none rounded-2xl border border-slate-800 bg-[#000000] text-slate-100">
      <AssistantPanel variant="page" />
    </div>
  </div>
}
