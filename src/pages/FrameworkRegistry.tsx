import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useWorkspaceRecords } from '../auth/useWorkspaceRecords'
import { dossierAdapter, type Project } from './EnterpriseWorkspace'
import { proprietarySchema, emptyProprietary, readRegistry, frameworkText, registryPrefix, packetTitle, type Proprietary } from '../frameworks/proprietary'
import { pillars } from '../frameworks/catalogue'

const field = 'block w-full bg-[#10171b] border border-[#3b4c52] rounded p-2 mt-1'
const lines = (s: string) => s.split('\n').map(x => x.trim()).filter(Boolean)

export default function FrameworkRegistry() {
  const { records, ready, busy, save, canWrite, cloud, error } = useWorkspaceRecords(dossierAdapter)
  const { entries, invalid } = readRegistry(records)
  const [editing, setEditing] = useState<{ dossierId: string | null; f: Proprietary; prompts: string; citations: string } | null>(null)
  const [errors, setErrors] = useState<string[]>([])
  const [message, setMessage] = useState('')

  function open(dossierId: string | null, f: Proprietary) { setEditing({ dossierId, f, prompts: f.prompts.join('\n'), citations: f.citations.join('\n') }); setErrors([]); setMessage('') }
  async function store() {
    if (!editing || !canWrite || !ready) return
    const candidate = { ...editing.f, prompts: lines(editing.prompts), citations: lines(editing.citations) }
    const p = proprietarySchema.safeParse(candidate)
    if (!p.success) { setErrors(p.error.issues.map(i => i.message)); return }
    if (entries.some(e => e.framework.name.toLowerCase() === p.data.name.toLowerCase() && e.dossierId !== editing.dossierId)) { setErrors(['A framework with this name is already registered.']); return }
    const now = new Date().toISOString()
    const existing = records.find(r => r.id === editing.dossierId)
    const base: Project = existing ?? { id: crypto.randomUUID(), name: registryPrefix + p.data.name, organization: p.data.rightsHolder, scenarioId: null, status: 'Draft', evidence: [], history: [] }
    const item = { id: crypto.randomUUID(), title: packetTitle, url: '', notes: JSON.stringify(p.data), added: now }
    const event = existing ? `Framework saved (${p.data.status})` : 'Framework registered'
    if (await save({ ...base, name: registryPrefix + p.data.name, status: p.data.status === 'Authorised' ? 'Active' : p.data.status === 'Withdrawn' ? 'Closed' : 'Draft', evidence: [...base.evidence, item], history: [{ date: now, event }, ...base.history] })) {
      setEditing(null); setMessage(`${p.data.name} saved ${cloud ? 'to your cloud workspace' : 'on this device'}.`)
    }
  }
  const e = editing

  return <section className="min-h-full bg-[#10171b] text-[#eeeae2] p-6 md:p-10 text-sm">
    <header className="max-w-4xl"><p className="text-xs tracking-widest uppercase text-slate-400">Framework library</p><h1 className="text-3xl mt-1">Authorised proprietary frameworks</h1>
      <p className="text-slate-300 mt-3">Register frameworks that belong to your organisation or its founders so they can be used beside the published catalogue. Lumina provides the structure only: every description, construct, definition, prompt and citation is entered by the rights holder and shown as theirs. Nothing here is generated or pre-filled.</p>
      <p className="text-slate-400 mt-2">A framework appears in the library only once it records who authorised it, when and on what terms. Established concepts from published research, such as organisational ambidexterity, stay in the main catalogue under their original sources and should not be entered here as proprietary.</p>
      <div className="flex gap-3 mt-4"><Link className="underline" to="/app/frameworks/strategy">Back to the library</Link></div></header>

    {error && <p role="alert" className="text-rose-300 mt-4">{error}</p>}
    {!canWrite && <p className="text-amber-300 mt-4">Your role can view the registry but not change it.</p>}
    {invalid > 0 && <p className="text-amber-300 mt-4">{invalid} registry record{invalid > 1 ? 's' : ''} could not be read and {invalid > 1 ? 'are' : 'is'} not shown.</p>}
    {message && <p role="status" className="mt-4">{message}</p>}

    <div className="overflow-x-auto mt-6 max-w-5xl" tabIndex={0} role="region" aria-label="Framework registry table"><table className="w-full">
      <thead><tr className="text-left border-b border-[#3b4c52]"><th className="p-2">Framework</th><th>Library</th><th>Rights holder</th><th>Status</th><th>Authorised</th><th>Versions</th><th></th></tr></thead>
      <tbody>{entries.map(x => <tr key={x.dossierId} className="border-b border-[#24343a]"><td className="p-2">{x.framework.name}</td><td>{pillars.find(p => p.id === x.framework.pillar)?.name}</td><td>{x.framework.rightsHolder}</td><td>{x.framework.status}</td>
        <td>{x.framework.status === 'Authorised' ? `${x.framework.authorisation.by}, ${x.framework.authorisation.date}` : '—'}</td><td>{x.versions}</td>
        <td className="whitespace-nowrap"><button className="underline mr-2" onClick={() => open(x.dossierId, x.framework)}>Open</button><button className="underline" onClick={() => { const url = URL.createObjectURL(new Blob([frameworkText(x.framework)], { type: 'text/plain' })); const a = document.createElement('a'); a.href = url; a.download = x.framework.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase() + '.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000) }}>Export</button></td></tr>)}</tbody></table>
      {!entries.length && <p className="text-slate-400 mt-3">No frameworks registered.</p>}
    </div>
    <button className="bg-[#c9ded7] text-[#10171b] rounded px-4 py-2 mt-4 disabled:opacity-40" disabled={!canWrite || !ready} onClick={() => open(null, emptyProprietary())}>Register a framework</button>

    {e && <div className="mt-6 border border-[#c9ded7] rounded-xl p-5 max-w-5xl" role="dialog" aria-label="Framework">
      <div className="grid md:grid-cols-3 gap-3">
        <label className="md:col-span-2">Framework name<input className={field} value={e.f.name} onChange={v => setEditing({ ...e, f: { ...e.f, name: v.target.value } })} /></label>
        <label>Library<select className={field} value={e.f.pillar} onChange={v => setEditing({ ...e, f: { ...e.f, pillar: v.target.value as Proprietary['pillar'] } })}>{pillars.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <label>Rights holder<input className={field} value={e.f.rightsHolder} onChange={v => setEditing({ ...e, f: { ...e.f, rightsHolder: v.target.value } })} /></label>
        <label className="md:col-span-2">Authors<input className={field} value={e.f.authors} onChange={v => setEditing({ ...e, f: { ...e.f, authors: v.target.value } })} /></label>
        <label className="md:col-span-3">Description, as the rights holder states it<textarea rows={4} className={field} value={e.f.summary} onChange={v => setEditing({ ...e, f: { ...e.f, summary: v.target.value } })} /></label>
      </div>
      <fieldset className="mt-4"><legend>Constructs and definitions (rights holder's own wording, with where each is published or recorded)</legend>
        {e.f.constructs.map((c, k) => { const up = (p: Partial<typeof c>) => setEditing({ ...e, f: { ...e.f, constructs: e.f.constructs.map((x, j) => j === k ? { ...x, ...p } : x) } }); return <div key={k} className="grid md:grid-cols-[1fr_2fr_1fr_auto] gap-2 items-end mt-1">
          <label>Construct<input className={field} value={c.name} onChange={v => up({ name: v.target.value })} /></label>
          <label>Definition<input className={field} value={c.definition} onChange={v => up({ definition: v.target.value })} /></label>
          <label>Source<input className={field} value={c.source} onChange={v => up({ source: v.target.value })} /></label>
          <button className="underline text-xs pb-2" onClick={() => setEditing({ ...e, f: { ...e.f, constructs: e.f.constructs.filter((_, j) => j !== k) } })}>Remove</button></div> })}
        <button className="border rounded px-3 py-1 mt-2" disabled={e.f.constructs.length >= 20} onClick={() => setEditing({ ...e, f: { ...e.f, constructs: [...e.f.constructs, { name: '', definition: '', source: '' }] } })}>Add construct</button>
      </fieldset>
      <div className="grid md:grid-cols-2 gap-3 mt-4">
        <label>Worksheet prompts (one per line)<textarea rows={4} className={field} value={e.prompts} onChange={v => setEditing({ ...e, prompts: v.target.value })} /></label>
        <label>Citations (one per line)<textarea rows={4} className={field} value={e.citations} onChange={v => setEditing({ ...e, citations: v.target.value })} /></label>
      </div>
      <fieldset className="mt-4 border border-[#3b4c52] rounded p-3"><legend className="px-1">Authorisation</legend>
        <div className="grid md:grid-cols-4 gap-3">
          <label>Status<select className={field} value={e.f.status} onChange={v => setEditing({ ...e, f: { ...e.f, status: v.target.value as Proprietary['status'] } })}><option>Draft</option><option>Authorised</option><option>Withdrawn</option></select></label>
          <label>Authorised by<input className={field} value={e.f.authorisation.by} onChange={v => setEditing({ ...e, f: { ...e.f, authorisation: { ...e.f.authorisation, by: v.target.value } } })} /></label>
          <label>Role<input className={field} value={e.f.authorisation.role} onChange={v => setEditing({ ...e, f: { ...e.f, authorisation: { ...e.f.authorisation, role: v.target.value } } })} /></label>
          <label>Authorisation date<input type="date" className={field} value={e.f.authorisation.date} onChange={v => setEditing({ ...e, f: { ...e.f, authorisation: { ...e.f.authorisation, date: v.target.value } } })} /></label>
          <label className="md:col-span-4">Terms of use<input className={field} placeholder="Licence or permission statement from the rights holder" value={e.f.authorisation.terms} onChange={v => setEditing({ ...e, f: { ...e.f, authorisation: { ...e.f.authorisation, terms: v.target.value } } })} /></label>
        </div></fieldset>
      {errors.length > 0 && <ul role="alert" className="text-rose-300 mt-3 list-disc pl-5">{errors.map(x => <li key={x}>{x}</li>)}</ul>}
      <div className="flex gap-2 mt-4"><button className="bg-[#c9ded7] text-[#10171b] rounded px-4 py-2 disabled:opacity-40" disabled={busy || !canWrite} onClick={() => void store()}>Save framework</button><button className="border rounded px-4 py-2" onClick={() => setEditing(null)}>Cancel</button></div>
      <p className="text-xs text-slate-400 mt-2">Each save keeps the earlier versions in the record's history.</p>
    </div>}
  </section>
}
