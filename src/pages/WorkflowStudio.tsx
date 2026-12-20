import {workflowFile,taskBrief} from './workflowExchange'
import { useState, useEffect } from 'react'
import {calendarEntry} from './decisionTools'
import {download} from '../intelligence/data'
import { Link } from 'react-router-dom'
import { CalendarClock, CheckCircle2, Cloud, ListChecks, RefreshCw, AlertTriangle } from 'lucide-react'
import { useStrategyStore } from '../store/strategyStore'
import { useWorkspaceRecords, type WorkspaceAdapter } from '../auth/useWorkspaceRecords'
import {useOrganisation} from '../auth/OrganisationContext'
import {supabase,useAuth} from '../auth/AuthContext'

export type Task = { id: string; title: string; owner: string; due: string; scenarioId: string | null; status: 'Open' | 'In progress' | 'Completed'; revision?: number; assignedUserId?: string|null }
const statuses: Task['status'][] = ['Open', 'In progress', 'Completed']
export const actionAdapter: WorkspaceAdapter<Task> = {
  table: 'lumina_actions', localKey: 'lumina-workflow-v1',
  validate: (value): value is Task => {
    if (!value || typeof value !== 'object') return false
    const x = value as Partial<Task>
    return typeof x.id === 'string' && typeof x.title === 'string' && typeof x.owner === 'string' &&
      typeof x.due === 'string' && statuses.includes(x.status as Task['status'])
  },
  decode: r => ({ id: String(r.id), title: String(r.title), owner: String(r.assignee), due: String(r.due), scenarioId: r.scenario_id ? String(r.scenario_id) : null, status: r.status as Task['status'], revision: Number(r.revision), assignedUserId:r.assigned_user_id?String(r.assigned_user_id):null }),
  encode: t => ({ title: t.title, assignee: t.owner, due: t.due, scenario_id: t.scenarioId, status: t.status, assigned_user_id:t.assignedUserId||null }),
}

export default function WorkflowStudio() {
  const scenario = useStrategyStore(s => s.scenario)
  const { records: tasks, cloud, ready, loading, busy, error, save, refresh, canWrite, accountId } = useWorkspaceRecords(actionAdapter)
  const {organisation,activeCloud}=useOrganisation()
  const {user}=useAuth()
  const [assigneeId,setAssigneeId]=useState('')
  const [members,setMembers]=useState<Array<{id:string;label:string}>>([])
  useEffect(()=>{let current=true;setMembers([]);if(!organisation){if(accountId)setMembers([{id:accountId,label:user?.email||'Me'}]);return}
    void supabase.from('lumina_memberships').select('user_id,email').eq('organisation_id',organisation.id).then(r=>{if(current&&!r.error)setMembers([{id:organisation.owner_id,label:organisation.owner_id===accountId?(user?.email||'Me'):'Organisation owner'},...(r.data||[]).map(m=>({id:String(m.user_id),label:String(m.email)}))])});return()=>{current=false}},[organisation,accountId,user?.email])
  const [title, setTitle] = useState('')
  const [owner, setOwner] = useState('')
  const [due, setDue] = useState('')
  const [filter, setFilter] = useState<'All' | Task['status']>('All')
  const [today,tick]=useState(()=>new Date())
  useEffect(()=>{const timer=window.setInterval(()=>tick(new Date()),60000);return ()=>window.clearInterval(timer)},[])
  const horizon=new Date(today.getFullYear(),today.getMonth(),today.getDate()+7)
  const until=[horizon.getFullYear(),String(horizon.getMonth()+1).padStart(2,'0'),String(horizon.getDate()).padStart(2,'0')].join('-')
  const date = [today.getFullYear(), String(today.getMonth()+1).padStart(2,'0'), String(today.getDate()).padStart(2,'0')].join('-')
  const [copyMessage,setCopyMessage]=useState('')
  const visible=tasks.filter(t=>filter==='All'||filter===t.status)
  const overdue = tasks.filter(t => t.status !== 'Completed' && t.due < date)
  const completed = tasks.filter(t => t.status === 'Completed').length
  const metrics = [
    { title: 'Open actions', amount: tasks.length-completed, Icon: ListChecks, color: 'text-sky-300' },
    { title: 'Overdue', amount: overdue.length, Icon: AlertTriangle, color: 'text-amber-300' },
    { title: 'Completed', amount: completed, Icon: CheckCircle2, color: 'text-emerald-300' },
  ]
  const add = async () => {
    if (!title.trim() || !owner.trim() || !due) return
    if (await save({ id: crypto.randomUUID(), title: title.trim(), owner: owner.trim(), due, scenarioId: cloud ? (scenario?.id===activeCloud?.id?activeCloud?.id||null:null) : scenario?.id || null, status: 'Open',assignedUserId:assigneeId||null })) {
      setTitle(''); setOwner(''); setDue('');setAssigneeId('')
    }
  }
  return <section className="min-h-full bg-[#10171b] text-[#eeeae2] p-6 md:p-10">
    <header className="rounded-2xl border border-[#3a565a] bg-gradient-to-br from-[#213c3b] to-[#19272b] p-8">
      <div className="flex flex-wrap justify-between gap-4 items-start">
        <div><p className="text-xs tracking-widest text-emerald-200">LUMINA ONE / EXECUTION</p><h1 className="text-4xl mt-3">Decision workflow</h1><p className="mt-3 text-slate-300">Track commitments, responsibility, due dates and delivery.</p></div>
        <div className="rounded-lg border border-[#59756d] bg-[#122322] px-4 py-3 text-sm flex items-center gap-2"><Cloud size={18}/>{cloud ? (organisation?.name||'Private cloud workspace') : 'Local demo workspace'}</div>
      </div>
      {!cloud && <p className="mt-4 text-sm text-amber-200">Demo records stay on this device. Do not enter confidential data. <Link className="underline" to="/login">Sign in for cloud storage.</Link></p>}
      {cloud && <p className="mt-4 text-xs text-slate-300">{organisation?'Team actions follow your organisation role.':'Private actions are visible only to you.'} Link an account for daily due-date reminders. <Link to="/app/collaboration?tab=notifications" className="underline text-emerald-200">Open notification inbox.</Link></p>}
    </header>
    {error && <div role="alert" className="mt-4 bg-rose-950/50 border border-rose-700 rounded-lg p-4 text-rose-200">{error}</div>}
    <div className="grid md:grid-cols-3 gap-4 mt-6">{metrics.map(({ title, amount, Icon, color }) => <div key={title} className="border border-[#33494b] bg-[#19272b] rounded-xl p-5"><div className="flex justify-between"><p>{title}</p><Icon className={color} size={22}/></div><p className="text-3xl mt-2 tabular-nums">{loading ? '—' : amount}</p></div>)}</div>
    <div className="grid xl:grid-cols-[340px_1fr] gap-5 mt-6">
      <form className="border border-[#33494b] bg-[#19272b] rounded-xl p-5 self-start" onSubmit={e => { e.preventDefault(); void add() }}>
        <h2 className="text-xl">Assign decision action</h2>
        <label className="block mt-3">Action<input maxLength={300} required value={title} onChange={e=>setTitle(e.target.value)} className="block w-full bg-[#10171b] border border-[#53686a] rounded p-2"/></label>
        {cloud&&<label className="block mt-3">Notify account (optional)<select value={assigneeId} onChange={e=>{setAssigneeId(e.target.value);const m=members.find(x=>x.id===e.target.value);if(m)setOwner(m.label)}} className="block w-full bg-[#10171b] border border-[#53686a] rounded p-2"><option value="">No linked account</option>{members.map(m=><option key={m.id} value={m.id}>{m.label}</option>)}</select></label>}
        <label className="block mt-3">Owner<input maxLength={200} required value={owner} onChange={e=>setOwner(e.target.value)} className="block w-full bg-[#10171b] border border-[#53686a] rounded p-2"/></label>
        <label className="block mt-3">Due date<input required type="date" value={due} onChange={e=>setDue(e.target.value)} className="block w-full bg-[#10171b] border border-[#53686a] rounded p-2"/></label>
        <button disabled={!canWrite || !ready || busy || !title.trim() || !owner.trim() || !due} className="bg-[#c9ded7] text-[#10171b] rounded px-4 py-2 mt-4 disabled:opacity-40">{busy ? 'Saving…' : 'Add action'}</button>
      </form>
      <div className="border border-[#33494b] bg-[#19272b] rounded-xl p-5">
        <div className="flex flex-wrap justify-between items-center gap-3"><h2 className="text-xl">Action register</h2><div className="flex gap-2"><select aria-label="Filter action status" value={filter} onChange={e=>setFilter(e.target.value as typeof filter)} className="bg-[#10171b] border rounded p-2">{['All', ...statuses].map(s=><option key={s}>{s}</option>)}</select><button type="button" disabled={busy || loading} onClick={()=>void refresh()} className="border rounded p-2 disabled:opacity-40" aria-label="Refresh records"><RefreshCw size={18}/></button></div></div>
        {ready&&visible.length>0&&<div className="my-4 text-sm flex gap-4 flex-wrap"><button className="underline" onClick={()=>download('lumina-jira.csv',workflowFile(visible,'jira'),'text/csv')}>Jira CSV · YYYY-MM-DD</button><button className="underline" onClick={()=>download('lumina-asana.csv',workflowFile(visible,'asana'),'text/csv')}>Asana CSV · MM/DD/YYYY</button><p className="text-slate-300">Exports include {visible.length} filtered actions. Check mappings before importing.</p></div>}
        {copyMessage&&<p role="status">{copyMessage}</p>}
        {loading && <p role="status" className="mt-5 text-slate-300">Loading actions…</p>}
        {ready && !tasks.length && <div className="text-center py-12 text-slate-300"><CalendarClock className="mx-auto mb-3" size={30}/><p>No actions yet.</p></div>}
        {[...tasks].filter(t => filter === 'All' || t.status === filter).sort((a,b)=>a.due.localeCompare(b.due)).map(t=><article key={t.id} className="border-b border-[#35484b] py-4 flex flex-wrap gap-3 items-center justify-between">
          <div className="min-w-0"><p className="break-words">{t.title}</p><p className="text-sm text-slate-300">{t.owner} · Due {t.due}{t.scenarioId?' · Scenario linked':''}</p>{t.status!=='Completed' && t.due<date && <p className="text-xs mt-1 text-amber-300">Overdue</p>}</div>
          {t.status!=='Completed'&&<div>{t.due>=date&&t.due<=until&&<span className="text-amber-200 mr-4">{t.due===date?'Due today':'Due within seven days'}</span>}<button className="underline text-emerald-200" onClick={()=>download('lumina-action.ics',calendarEntry(t,new Date()),'text/calendar')}>Export calendar reminder</button></div>}
          <button className="text-emerald-200 underline text-sm" onClick={async()=>{try{await navigator.clipboard.writeText(taskBrief(t));setCopyMessage('Action copied. Review before sharing.')}catch{setCopyMessage('Clipboard unavailable. Select the action text to copy manually.')}}}>Copy for Teams or Slack</button>
          <a className="text-emerald-200 underline text-sm" href={'mailto:?subject='+encodeURIComponent(t.title.replace(/[\r\n]/g,' '))+'&body='+encodeURIComponent(taskBrief(t))}>Draft email</a>
          <select aria-label={'Status for '+t.title} disabled={!canWrite || !ready || busy} value={t.status} onChange={e=>void save({...t,status:e.target.value as Task['status']})} className="bg-[#10171b] border rounded p-2 disabled:opacity-40">{statuses.map(s=><option key={s}>{s}</option>)}</select>{canWrite&&t.assignedUserId&&<button disabled={busy||!ready} className="text-xs underline text-slate-300" onClick={()=>void save({...t,assignedUserId:null})}>Unlink reminder account</button>}
        </article>)}
      </div>
    </div>
  </section>
}
