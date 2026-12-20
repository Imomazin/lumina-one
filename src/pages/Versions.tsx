import {useState} from 'react'
import {useWorkspaceRecords} from '../auth/useWorkspaceRecords'
import {useOrganisation} from '../auth/OrganisationContext'
import {dossierAdapter} from './EnterpriseWorkspaceData'
import {capture,restore} from './checkpoints'
export default function Versions({pillar,scenario,onRestore}:{pillar:string;scenario:string|null;onRestore:()=>void}){
 const {scope,organisation}=useOrganisation()
 const {records,ready,busy,save,canWrite,error,cloud,refresh}=useWorkspaceRecords(dossierAdapter)
 const [name,setName]=useState('')
 const [status,setStatus]=useState('')
 const [selected,setSelected]=useState('')
 const target={pillar,workspace:scope,scenario}
 const label='Lumina '+pillar+' model v1'
 const versions=records.flatMap(r=>r.scenarioId===scenario?r.evidence.filter(x=>x.title===label).map(x=>({...x,name:r.name})):[]).sort((a,b)=>b.added.localeCompare(a.added))
 const version=versions.find(v=>v.id===selected)
 async function storeVersion(){
 try{
 const notes=capture(target),added=new Date().toISOString()
 const ok=await save({id:crypto.randomUUID(),scenarioId:scenario,name:pillar.toUpperCase()+' · '+name.trim(),organization:organisation?.name||'Private workspace',status:'Draft',history:[{date:added,event:'Model version saved'}],evidence:[{id:crypto.randomUUID(),title:label,url:window.location.origin+window.location.pathname,added,notes}]})
 setStatus(ok?'Version saved.':'Could not save this version.')
 if(ok)setName('')
 }catch{setStatus('Check model inputs and browser storage before saving.')}
 }
 return <details className="lp-versions"><summary>Save or restore · {versions.length} versions</summary>
 <p>{cloud?organisation?'Shared with '+organisation.name:'Private account':'Saved on this device only'} · Includes inputs, notes and attached evidence. Each save creates a new dossier.</p>
 <div><label>Version name<input maxLength={110} value={name} onChange={e=>setName(e.target.value)}/></label>
 <button disabled={!ready||busy||!name.trim()||!canWrite} onClick={()=>void storeVersion()}>Save version</button></div>
 {!canWrite&&<p>This workspace is read-only.</p>}
 {versions.length>0&&<div><label>Saved versions<select value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Choose a version</option>{versions.map(v=><option key={v.id} value={v.id}>{v.name} · {new Date(v.added).toLocaleString('en-GB')}</option>)}</select></label>
 <button disabled={!version||busy} onClick={()=>{if(!version||!window.confirm('Replace this draft with the saved version? Unsaved changes will be lost.'))return
 try{restore(target,version.notes);onRestore()}catch{setStatus('Unable to restore. Check the version and available storage.')}}}>Restore draft</button></div>}
 {status&&<p role="status">{status}</p>}{error&&<p role="alert">{error} <button onClick={()=>void refresh()}>Refresh</button></p>}
 </details>
}