import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarClock, CheckCircle2, Cloud, ListChecks, RefreshCw, AlertTriangle } from 'lucide-react'
import { useStrategyStore } from '../store/strategyStore'
import { useWorkspaceRecords, type WorkspaceAdapter } from '../auth/useWorkspaceRecords'

type Task = { id: string; title: string; owner: string; due: string; scenarioId: string | null; status: 'Open' | 'In progress' | 'Completed'; revision?: number }
const statuses: Task['status'][] = ['Open', 'In progress', 'Completed']
const adapter: WorkspaceAdapter<Task> = {
  table: 'lumina_actions', localKey: 'lumina-workflow-v1',
  validate: (value): value is Task => {
    if (!value || typeof value !== 'object') return false
    const x = value as Partial<Task>
    return typeof x.id === 'string' && typeof x.title === 'string' && typeof x.owner === 'string' &&
      typeof x.due === 'string' && statuses.includes(x.status as Task['status'])
  },
  decode: r => ({ id: String(r.id), title: String(r.title), owner: String(r.assignee), due: String(r.due), scenarioId: r.scenario_id ? String(r.scenario_id) : null, status: r.status as Task['status'], revision: Number(r.revision) }),
  encode: t => ({ title: t.title, assignee: t.owner, due: t.due, scenario_id: t.scenarioId, status: t.status }),
}

export default function WorkflowStudio() {
  const scenario = useStrategyStore(s => s.scenario)
  const { records: tasks, cloud, ready, loading, busy, error, save, refresh } = useWorkspaceRecords(adapter)
  const [title, setTitle] = useState('')
  const [owner, setOwner] = useState('')
  const [due, setDue] = useState('')
  const [filter, setFilter] = useState<'All' | Task['status']>('All')
  const today = new Date()
  const date = [today.getFullYear(), String(today.getMonth()+1).padStart(2,'0'), String(today.getDate()).padStart(2,'0')].join('-')
  const overdue = tasks.filter(t => t.status !== 'Completed' && t.due < date)
  const completed = tasks.filter(t => t.status === 'Completed').length
  const metrics = [
    { title: 'Open actions', amount: tasks.length-completed, Icon: ListChecks, color: 'text-sky-300' },
    { title: 'Overdue', amount: overdue.length, Icon: AlertTriangle, color: 'text-amber-300' },
    { title: 'Completed', amount: completed, Icon: CheckCircle2, color: 'text-emerald-300' },
  ]
  const add = async () => {
    if (!title.trim() || !owner.trim() || !due) return
    if (await save({ id: crypto.randomUUID(), title: title.trim(), owner: owner.trim(), due, scenarioId: cloud ? null : scenario?.id || null, status: 'Open' })) {
      setTitle(''); setOwner(''); setDue('')
    }
  }
  return <section className="min-h-full bg-[#10171b] text-[#eeeae2] p-6 md:p-10">
    <header className="rounded-2xl border border-[#3a565a] bg-gradient-to-br from-[#213c3b] to-[#19272b] p-8">
      <div className="flex flex-wrap justify-between gap-4 items-start">
        <div><p className="text-xs tracking-widest text-emerald-200">LUMINA ONE / EXECUTION</p><h1 className="text-4xl mt-3">Decision workflow</h1><p className="mt-3 text-slate-300">Track commitments, responsibility, due dates and delivery.</p></div>
        <div className="rounded-lg border border-[#59756d] bg-[#122322] px-4 py-3 text-sm flex items-center gap-2"><Cloud size={18}/>{cloud ? 'Private cloud workspace' : 'Local demo workspace'}</div>
      </div>
      {!cloud && <p className="mt-4 text-sm text-amber-200">Demo records stay on this device. Do not enter confidential data. <Link className="underline" to="/login">Sign in for cloud storage.</Link></p>}
      {cloud && <p className="mt-4 text-xs text-slate-300">Your records are private to your account. Assignee names do not grant account access. Scenario linking and notifications are not yet synced.</p>}
    </header>
    {error && <div role="alert" className="mt-4 bg-rose-950/50 border border-rose-700 rounded-lg p-4 text-rose-200">{error}</div>}
    <div className="grid md:grid-cols-3 gap-4 mt-6">{metrics.map(({ title, amount, Icon, color }) => <div key={title} className="border border-[#33494b] bg-[#19272b] rounded-xl p-5"><div className="flex justify-between"><p>{title}</p><Icon className={color} size={22}/></div><p className="text-3xl mt-2 tabular-nums">{loading ? '—' : amount}</p></div>)}</div>
    <div className="grid xl:grid-cols-[340px_1fr] gap-5 mt-6">
      <form className="border border-[#33494b] bg-[#19272b] rounded-xl p-5 self-start" onSubmit={e => { e.preventDefault(); void add() }}>
        <h2 className="text-xl">Assign decision action</h2>
        <label className="block mt-3">Action<input maxLength={300} required value={title} onChange={e=>setTitle(e.target.value)} className="block w-full bg-[#10171b] border border-[#53686a] rounded p-2"/></label>
        <label className="block mt-3">Owner<input maxLength={200} required value={owner} onChange={e=>setOwner(e.target.value)} className="block w-full bg-[#10171b] border border-[#53686a] rounded p-2"/></label>
        <label className="block mt-3">Due date<input required type="date" value={due} onChange={e=>setDue(e.target.value)} className="block w-full bg-[#10171b] border border-[#53686a] rounded p-2"/></label>
        <button disabled={!ready || busy || !title.trim() || !owner.trim() || !due} className="bg-[#c9ded7] text-[#10171b] rounded px-4 py-2 mt-4 disabled:opacity-40">{busy ? 'Saving…' : 'Add action'}</button>
      </form>
      <div className="border border-[#33494b] bg-[#19272b] rounded-xl p-5">
        <div className="flex flex-wrap justify-between items-center gap-3"><h2 className="text-xl">Action register</h2><div className="flex gap-2"><select aria-label="Filter action status" value={filter} onChange={e=>setFilter(e.target.value as typeof filter)} className="bg-[#10171b] border rounded p-2">{['All', ...statuses].map(s=><option key={s}>{s}</option>)}</select><button type="button" disabled={busy || loading} onClick={()=>void refresh()} className="border rounded p-2 disabled:opacity-40" aria-label="Refresh records"><RefreshCw size={18}/></button></div></div>
        {loading && <p role="status" className="mt-5 text-slate-300">Loading actions…</p>}
        {ready && !tasks.length && <div className="text-center py-12 text-slate-300"><CalendarClock className="mx-auto mb-3" size={30}/><p>No actions yet.</p></div>}
        {[...tasks].filter(t => filter === 'All' || t.status === filter).sort((a,b)=>a.due.localeCompare(b.due)).map(t=><article key={t.id} className="border-b border-[#35484b] py-4 flex flex-wrap gap-3 items-center justify-between">
          <div className="min-w-0"><p className="break-words">{t.title}</p><p className="text-sm text-slate-300">{t.owner} · Due {t.due}</p>{t.status!=='Completed' && t.due<date && <p className="text-xs mt-1 text-amber-300">Overdue</p>}</div>
          <select aria-label={'Status for '+t.title} disabled={!ready || busy} value={t.status} onChange={e=>void save({...t,status:e.target.value as Task['status']})} className="bg-[#10171b] border rounded p-2 disabled:opacity-40">{statuses.map(s=><option key={s}>{s}</option>)}</select>
        </article>)}
      </div>
    </div>
  </section>
}
