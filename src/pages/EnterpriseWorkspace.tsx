import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Cloud, FileText, FolderOpen, Download, RefreshCw, Upload } from 'lucide-react'
import { useStrategyStore } from '../store/strategyStore'
import { supabase } from '../auth/AuthContext'
import { useOrganisation } from '../auth/OrganisationContext'
import { useWorkspaceRecords, type WorkspaceAdapter } from '../auth/useWorkspaceRecords'

type Evidence = { id: string; title: string; url: string; notes: string; added: string; filePath?: string; filename?: string }
export type Project = { id: string; name: string; organization: string; scenarioId: string | null; status: 'Draft'|'Active'|'Closed'; evidence: Evidence[]; history: { date: string; event: string }[]; revision?: number }
const statuses: Project['status'][] = ['Draft','Active','Closed']
export const dossierAdapter: WorkspaceAdapter<Project> = {
  table: 'lumina_dossiers', localKey: 'lumina-project-dossiers-v1',
  validate: (raw): raw is Project => {
    if (!raw || typeof raw !== 'object') return false
    const p = raw as Partial<Project>
    return typeof p.id === 'string' && typeof p.name === 'string' && typeof p.organization === 'string' && statuses.includes(p.status as Project['status']) && Array.isArray(p.evidence) && p.evidence.every(e=>e&&typeof e.id==='string'&&typeof e.title==='string'&&typeof e.url==='string'&&typeof e.notes==='string') && Array.isArray(p.history) && p.history.every(h=>h&&typeof h.event==='string'&&typeof h.date==='string')
  },
  decode: r => ({ id: String(r.id), name: String(r.name), organization: String(r.organization), scenarioId: r.scenario_id ? String(r.scenario_id) : null, status: r.status as Project['status'], evidence: (Array.isArray(r.evidence)?r.evidence:[]).filter(e=>e&&typeof e.id==='string'&&typeof e.title==='string'&&typeof e.url==='string'&&typeof e.notes==='string'&&typeof e.added==='string'&&(!e.filePath||typeof e.filePath==='string')) as Evidence[], history: (Array.isArray(r.history)?r.history:[]).filter(h=>h&&typeof h.date==='string'&&typeof h.event==='string') as Project['history'], revision: Number(r.revision) }),
  encode: p => ({ name: p.name, organization: p.organization, scenario_id: p.scenarioId, status: p.status, evidence: p.evidence, history: p.history }),
}
const bucket = 'lumina-evidence'
const field = 'w-full bg-[#10171b] border border-[#53686a] rounded-lg p-2.5 mt-2'
const button = 'border border-[#53686a] rounded-lg px-4 py-2 disabled:opacity-40'
const primary = 'bg-[#c9ded7] text-[#10171b] rounded-lg px-4 py-2 disabled:opacity-40'
function safeURL(value: string) { try { const u = new URL(value); return u.protocol === 'https:' ? u.href : '' } catch { return '' } }
function download(blob: Blob, name: string) {
  const u = URL.createObjectURL(blob)
  const a = document.createElement('a'); a.href = u; a.download = name; a.click()
  setTimeout(()=>URL.revokeObjectURL(u),1000)
}

export default function EnterpriseWorkspace() {
  const scenario = useStrategyStore(s=>s.scenario)
  const {records:projects, cloud, accountId, ready, loading, busy, error, setError, save, refresh, canWrite} = useWorkspaceRecords(dossierAdapter)
  const {organisation,organisationId,activeCloud}=useOrganisation()
  const [selected,setSelected] = useState(()=>new URLSearchParams(window.location.search).get('dossier')||'')
  const [name,setName] = useState('')
  const [org,setOrg] = useState('')
  const [title,setTitle] = useState('')
  const [url,setUrl] = useState('')
  const [notes,setNotes] = useState('')
  const [query,setQuery] = useState('')
  const [file,setFile] = useState<File|null>(null)
  const [fileBusy,setFileBusy] = useState(false)
  const project = projects.find(p=>p.id===selected)
  const disabled = !canWrite || !ready || busy || fileBusy
  const filePrefix=project&&accountId?(organisationId?'org/'+organisationId+'/'+project.id+'/':accountId+'/'+project.id+'/'):''
  const linkedId=cloud?(scenario?.id===activeCloud?.id?activeCloud?.id||null:null):scenario?.id||null

  async function change(update: Partial<Project>, event: string) {
    if (!project) return false
    return save({...project,...update,history:[{date:new Date().toISOString(),event},...project.history]})
  }

  async function create() {
    if (!name.trim() || !org.trim()) return
    const p: Project = {id:crypto.randomUUID(),name:name.trim(),organization:org.trim(),scenarioId:linkedId,status:'Draft',evidence:[],history:[{date:new Date().toISOString(),event:'Project created'}]}
    if (await save(p)) { setSelected(p.id); setName(''); setOrg('') }
  }

  async function add() {
    if (!project || !title.trim()) return
    if (url && !safeURL(url)) { setError('Evidence URL must be a valid HTTPS address.'); return }
    const item: Evidence = {id:crypto.randomUUID(),title:title.trim(),url:safeURL(url),notes,added:new Date().toISOString()}
    if (await change({evidence:[...project.evidence,item]},'Evidence added: '+item.title)) {
      setTitle(''); setUrl(''); setNotes('')
    }
  }

  async function upload() {
    if (!file || !accountId || !project || disabled) return
    const allowed = ['application/pdf','text/plain','text/csv','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','image/jpeg','image/png']
    if (file.size > 10*1024*1024 || !allowed.includes(file.type)) { setError('Choose a PDF, Word, Excel, CSV, text, JPEG or PNG file, up to 10 MB.'); return }
    const id = crypto.randomUUID()
    const path = filePrefix + id
    setFileBusy(true); setError('')
    try {
      const result = await supabase.storage.from(bucket).upload(path,file,{contentType:file.type,upsert:false})
      if (result.error) throw result.error
      const item: Evidence = {id,title:file.name,url:'',notes:'',added:new Date().toISOString(),filePath:path,filename:file.name}
      if (!(await change({evidence:[...project.evidence,item]},'Document uploaded: '+file.name))) {
        const cleanup = await supabase.storage.from(bucket).remove([path])
        if(cleanup.error) setError('Document metadata could not be saved and cleanup failed. Refresh your workspace.')
      } else setFile(null)
    } catch { setError('Upload failed. Check the file type, size and connection.'); }
    finally { setFileBusy(false) }
  }

  async function getFile(e: Evidence) {
    if (!accountId || !project || !filePrefix || !e.filePath?.startsWith(filePrefix)) return
    setFileBusy(true); setError('')
    try {
      const result = await supabase.storage.from(bucket).download(e.filePath)
      if(result.error || !result.data) throw result.error || new Error('No file')
      download(result.data,e.filename || 'evidence')
    } catch { setError('Document download failed. Refresh and try again.') }
    finally { setFileBusy(false) }
  }

  async function remove(e: Evidence) {
    if (!project || disabled) return
    if (!(await change({evidence:project.evidence.filter(x=>x.id!==e.id)},'Evidence removed: '+e.title))) return
    if (accountId && filePrefix && e.filePath?.startsWith(filePrefix)) {
      setFileBusy(true)
      try { const result=await supabase.storage.from(bucket).remove([e.filePath]); if(result.error) throw result.error }
      catch { setError('Evidence removed from the dossier, but the private file could not be deleted.'); }
      finally { setFileBusy(false) }
    }
  }

  return <section className="min-h-full bg-[#10171b] text-[#eeeae2] p-6 md:p-10">
    <header className="rounded-2xl border border-[#3a565a] bg-gradient-to-br from-[#213c3b] to-[#19272b] p-8">
      <div className="flex justify-between flex-wrap gap-4"><div><p className="text-xs tracking-widest text-emerald-200">LUMINA ONE / PROJECT DOSSIERS</p><h1 className="text-4xl mt-3">Enterprise workspace</h1><p className="mt-3 text-slate-300">Keep project decisions, evidence and activity together.</p></div><div className="rounded-lg border border-[#59756d] bg-[#122322] px-4 py-3 h-fit text-sm flex items-center gap-2"><Cloud size={18}/>{cloud?(organisation?.name||'Private cloud workspace'):'Local demo workspace'}</div></div>
      {!cloud?<p className="mt-4 text-sm text-amber-200">Demo dossiers stay on this device. Do not enter confidential data. <Link to="/login" className="underline">Sign in to create private cloud dossiers.</Link></p>:<p className="mt-4 text-xs text-slate-300">{organisation?'Team dossiers and evidence are visible to members according to their role.':'Dossiers and evidence are private to your account.'} Existing demo records are not uploaded.</p>}
    </header>
    {error&&<p role="alert" className="text-rose-200 bg-rose-950/50 border border-rose-700 rounded-lg p-4 mt-4">{error}</p>}
    <div className="grid lg:grid-cols-[320px_1fr] gap-5 mt-6">
      <aside className="bg-[#19272b] border border-[#33494b] rounded-xl p-5 self-start">
        <div className="flex items-center justify-between"><h2 className="text-xl">Projects ({projects.length})</h2><button aria-label="Refresh dossiers" onClick={()=>void refresh()} className={button} disabled={loading||busy||fileBusy}><RefreshCw size={18}/></button></div>
        <input aria-label="Search projects" placeholder="Search projects" value={query} onChange={e=>setQuery(e.target.value)} className={field}/>
        {loading&&<p role="status" className="mt-3">Loading dossiers…</p>}
        {projects.filter(p=>(p.name+' '+p.organization).toLowerCase().includes(query.toLowerCase())).map(p=><button key={p.id} disabled={busy||fileBusy} onClick={()=>{setSelected(p.id);setFile(null)}} className={'block w-full text-left border border-[#53686a] rounded-lg p-3 mt-2 '+(selected===p.id?'bg-[#36564e]':'')}><span className="flex gap-2 items-center"><FolderOpen size={16}/>{p.name}</span><span className="block text-xs text-slate-300 mt-1">{p.organization} · {p.status}</span></button>)}
        <form className="mt-6" onSubmit={e=>{e.preventDefault();void create()}}><h3>Create project</h3><input aria-label="Project name" placeholder="Project name" required maxLength={200} value={name} onChange={e=>setName(e.target.value)} className={field}/><input aria-label="Organisation" placeholder="Organisation" required maxLength={200} value={org} onChange={e=>setOrg(e.target.value)} className={field}/><button disabled={disabled||!name.trim()||!org.trim()} className={primary+' mt-3'}>Create dossier</button></form>
      </aside>
      <main className="bg-[#19272b] border border-[#33494b] rounded-xl p-5">
      {project?<><div className="flex flex-wrap gap-4 justify-between"><div><h2 className="text-2xl">{project.name}</h2><p className="text-slate-300">{project.organization}</p></div><button className={button+' flex items-center gap-2 h-fit'} onClick={()=>download(new Blob([JSON.stringify({version:1,project},null,2)],{type:'application/json'}),'lumina-dossier.json')}><Download size={16}/>Export dossier</button></div>
      <p className="text-xs mt-2">Scenario ID: {project.scenarioId||'Unassigned'}</p><button className={button+' mt-2'} disabled={disabled||!linkedId} onClick={()=>void change({scenarioId:linkedId},'Associated active scenario')}>Associate active scenario</button>{cloud&&!linkedId&&<Link className="text-xs text-emerald-200 underline ml-2" to="/app/collaboration?tab=scenarios">Load a cloud scenario</Link>}
      <label className="block mt-4">Status <select disabled={disabled} value={project.status} onChange={e=>void change({status:e.target.value as Project['status']},'Status changed to '+e.target.value)} className="bg-[#10171b] border rounded p-2 ml-2">{statuses.map(s=><option key={s}>{s}</option>)}</select></label>
      <h3 className="text-xl mt-8">Evidence register ({project.evidence.length})</h3>
      {!project.evidence.length&&<p className="text-sm text-slate-300 mt-2">Add your first source or supporting document.</p>}
      {project.evidence.map(e=><article key={e.id} className="border-b border-[#35484b] py-4"><p className="flex items-center gap-2"><FileText size={17}/>{e.title}</p>{safeURL(e.url)&&<a href={safeURL(e.url)} target="_blank" rel="noopener noreferrer" className="text-emerald-300 break-all">{e.url}</a>}<p className="whitespace-pre-wrap text-slate-300">{e.notes}</p><div className="flex gap-3 mt-2">{cloud&&e.filePath&&<button className={button+' text-xs'} disabled={!ready||busy||fileBusy} onClick={()=>void getFile(e)}>Download file</button>}<button className={button+' text-xs'} disabled={disabled} onClick={()=>void remove(e)}>Remove evidence</button></div></article>)}
      <form className="mt-5" onSubmit={e=>{e.preventDefault();void add()}}><h4>Add source</h4><input aria-label="Evidence title" required maxLength={300} placeholder="Evidence title" value={title} onChange={e=>setTitle(e.target.value)} className={field}/><input aria-label="Evidence URL" maxLength={2048} placeholder="HTTPS source URL (optional)" value={url} onChange={e=>setUrl(e.target.value)} className={field}/><textarea aria-label="Evidence notes" maxLength={8000} placeholder="Evidence notes" value={notes} onChange={e=>setNotes(e.target.value)} className={field}/><button className={button+' mt-2'} disabled={disabled||!title.trim()}>Add evidence</button></form>
      {cloud&&canWrite&&<div className="border border-dashed border-[#59756d] rounded-xl p-4 mt-5"><h4 className="flex items-center gap-2"><Upload size={18}/>Upload private document</h4><p className="text-xs text-slate-300 mt-1">PDF, Word, Excel, CSV, text, JPEG or PNG · 10 MB per file</p><input key={file===null?'empty':'selected'} type="file" aria-label="Choose private evidence document" accept=".pdf,.docx,.xlsx,.csv,.txt,.jpg,.jpeg,.png" onChange={e=>setFile(e.target.files?.[0]||null)} className="block w-full text-sm mt-3" disabled={disabled}/>{file&&<p className="text-sm mt-2">{file.name}</p>}<button className={primary+' mt-3'} onClick={()=>void upload()} disabled={disabled||!file}>{fileBusy?'Working…':'Upload document'}</button></div>}
      <h3 className="text-xl mt-8">Activity history</h3>{project.history.map((h,j)=><p key={j} className="text-sm border-b border-[#35484b] py-2 text-slate-300">{new Date(h.date).toLocaleString()} · {h.event}</p>)}</>:<div className="text-center py-14"><FolderOpen className="mx-auto mb-4 text-emerald-200" size={38}/><p>Select or create a project.</p></div>}
      </main>
    </div>
  </section>
}
