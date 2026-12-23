import {Corrections} from './Corrections'
import {useState} from 'react'
import {useWorkspaceRecords} from '../auth/useWorkspaceRecords'
import {useOrganisation} from '../auth/OrganisationContext'
import {dossierAdapter} from './EnterpriseWorkspaceData'
import {capture,restore} from './checkpoints'
import {approvalChanges,pillarVersions,type Pillar} from '../core/pillarOutputs'
import {useAuth} from '../auth/AuthContext'
export default function Versions({pillar,scenario,onRestore}:{pillar:string;scenario:string|null;onRestore:()=>void}){
 const {scope,organisation}=useOrganisation()
 const {records,ready,busy,save,canWrite,error,cloud,refresh}=useWorkspaceRecords(dossierAdapter)
 const [name,setName]=useState('')
 const [status,setStatus]=useState('')
 const [selected,setSelected]=useState('')
 const target={pillar,workspace:scope,scenario}
 const label='Lumina '+pillar+' model v1'
 const {user}=useAuth()
 const parsed=pillarVersions(records,pillar as Pillar,scenario).versions
 const approved=parsed.filter(v=>v.provenance.state==='Approved')
 const states=new Map(parsed.map(v=>[v.provenance.evidenceId,v.provenance.state]))
 const versions=records.flatMap(r=>r.scenarioId===scenario?r.evidence.filter(x=>x.title===label).map(x=>({...x,name:r.name,dossier:r.id,state:states.get(x.id)??'Invalid'})):[]).sort((a,b)=>b.added.localeCompare(a.added))
 const version=versions.find(v=>v.id===selected)
 async function approve(){
 if(!version||version.state==='Invalid'||version.state==='Approved')return
 if(!window.confirm('Approve "'+version.name+'"? Lumina ONE and reports will use this version for this scenario. Any previously approved version is marked superseded.'))return
 try{
 const changes=approvalChanges(records,pillar as Pillar,scenario,version.dossier,new Date().toISOString(),user?.email||'guest on this device')
 for(const change of changes){if(!await save(change)){setStatus('Approval stopped. Refresh and check which versions changed.');return}}
 setStatus('Version approved.')
 }catch{setStatus('Unable to approve this version.')}
 }
 async function storeVersion(){
 try{
 const notes=capture(target),added=new Date().toISOString()
 const ok=await save({id:crypto.randomUUID(),scenarioId:scenario,name:pillar.toUpperCase()+' · '+name.trim(),organization:organisation?.name||'Private workspace',status:'Draft',history:[{date:added,event:'Model version saved'}],evidence:[{id:crypto.randomUUID(),title:label,url:window.location.origin+window.location.pathname,added,notes}]})
 setStatus(ok?'Version saved.':'Could not save this version.')
 if(ok)setName('')
 }catch{setStatus('Check model inputs and browser storage before saving.')}
 }
 return <><details className="lp-versions"><summary>Save or restore · {versions.length} versions</summary>
 <p>{cloud?organisation?'Shared with '+organisation.name:'Private account':'Saved on this device only'} · Includes inputs, notes and attached evidence. Each save creates a new dossier.</p>
 <div><label>Version name<input maxLength={110} value={name} onChange={e=>setName(e.target.value)}/></label>
 <button disabled={!ready||busy||!name.trim()||!canWrite} onClick={()=>void storeVersion()}>Save version</button></div>
 {!canWrite&&<p>This workspace is read-only.</p>}
 {versions.length>0&&<div><label>Saved versions<select value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Choose a version</option>{versions.map(v=><option key={v.id} value={v.id}>{v.name} · {new Date(v.added).toLocaleString('en-GB')} · {v.state}</option>)}</select></label>
 <button disabled={!version||busy} onClick={()=>{if(!version||!window.confirm('Replace this draft with the saved version? Unsaved changes will be lost.'))return
 try{restore(target,version.notes);onRestore()}catch{setStatus('Unable to restore. Check the version and available storage.')}}}>Restore draft</button>
 <button disabled={!version||busy||!canWrite||version.state==='Approved'||version.state==='Invalid'} onClick={()=>void approve()}>Approve for ONE</button></div>}
 {status&&<p role="status">{status}</p>}{error&&<p role="alert">{error} <button onClick={()=>void refresh()}>Refresh</button></p>}
 </details>
 {ready&&<Corrections records={records} scenario={scenario} pillar={pillar as Pillar} version={approved.length===1?approved[0]:undefined} save={save} disabled={busy||!canWrite||!!error} actor={user?.email||'Guest on this device'} organisation={organisation?.name||'Private workspace'}/>}</>
}