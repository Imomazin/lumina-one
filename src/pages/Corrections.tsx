import {calendarEntry} from './decisionTools'
import {download} from '../intelligence/data'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Project } from './EnterpriseWorkspaceData'
import type { Pillar, PillarVersion } from '../core/pillarOutputs'
import { met, queue, reviewPlan, startPlan, suggestions, type Measure } from '../core/corrections'
import './corrections.css'

type Writer = { save:(p:Project)=>Promise<boolean>; disabled:boolean; actor:string }
type Entry = ReturnType<typeof queue>[number]
function fieldValue(data:FormData,key:string,fallback='') {
  const value=data.get(key)
  return typeof value==='string'?value.trim():fallback
}
const today = () => new Date().toISOString().slice(0,10)
const fmt = (n:number) => n.toLocaleString('en-GB',{maximumSignificantDigits:10})
const links = {strategy:'strategic-studio',risk:'risk-studio',finance:'financial-studio'}

export function FollowUp({records,scenario}:{records:Project[];scenario:string|null}) {
  const all = queue(records,scenario)
  const open = all.filter(x=>!x.closed)
  if (!all.length) return null
  return <section className="fix-board"><h2>Corrective actions</h2>
    <p>{open.length} open · {open.filter(x=>x.due<today()).length} overdue · {all.length-open.length} targets reported met</p>
    {open.map(({record,plan,due})=><Link key={record.id} to={'/app/'+links[plan.pillar]+'#corrections'}>
      <span>{plan.pillar} / {plan.metric} · {plan.owner}</span>
      <span>{due<today()?'Overdue':plan.reviews.length?'Retest':'Due'} {due} →</span>
    </Link>)}
  </section>
}

export function Corrections({records,scenario,pillar,version,organisation,...writer}:Writer & {
  records:Project[]; scenario:string|null; pillar:Pillar; version?:PillarVersion; organisation:string
}) {
  const rows = queue(records,scenario).filter(x=>x.plan.pillar===pillar)
  const available = version ? suggestions(version.output).filter(m=>!rows.some(x=>x.plan.metric===m.metric && (!x.closed || x.plan.version===version.provenance.evidenceId))) : []
  return <section id="corrections" className="fix-board">
    <h2>Corrective actions</h2>
    <p>{available.length} suggested · {rows.filter(x=>!x.closed).length} open · {rows.filter(x=>x.closed).length} targets reported met</p>
    {version ? <Create key={version.provenance.evidenceId+rows.length} {...writer} options={available} scenario={scenario} organisation={organisation} version={version}/> :
      <p>Save a version and approve it for ONE to start an action. A single approved version is required.</p>}
    {rows.map(row=><Review key={row.record.id+':'+row.plan.reviews.length} row={row} {...writer}/>)}
  </section>
}

function Create({options,version,organisation,scenario,disabled,save}:Writer & {
  options:Measure[];version:PillarVersion;organisation:string;scenario:string|null
}) {
  const [choice,choose] = useState(options.length?'0':'')
  const [error,report] = useState('')
  const selected = choice===''?undefined:options[Number(choice)]
  const source = version.provenance
  async function submit(form:HTMLFormElement) {
    const data = new FormData(form)
    const field = (k:string)=>fieldValue(data,k)
    try {
      const record = startPlan({pillar:version.output.pillar,source:source.name,version:source.evidenceId,
        metric:selected?.metric??field('metric'),baseline:selected?.baseline??Number(field('baseline')),
        target:selected?.target??Number(field('target')),action:field('action'),owner:field('owner'),due:field('due'),reviews:[]},
        scenario,organisation,new Date().toISOString())
      if (!await save(record)) report('Save failed. Refresh before retrying.')
    } catch { report('Check the owner, action and deadline. Baseline and target must differ.') }
  }
  return <details><summary>{options.length?'Review suggested actions':'Define a measured action'} · {source.name}</summary>
    <p>Based on the approved version saved {source.savedAt.slice(0,10)}. Draft changes are excluded. Assignments are recorded here without sending messages.</p>
    <label>Finding<select value={choice} onChange={e=>choose(e.target.value)}>
      {options.map((m,i)=><option key={i} value={i}>{m.metric}</option>)}<option value="">Enter another measure</option>
    </select></label>
    <form key={choice} onSubmit={e=>{e.preventDefault();void submit(e.currentTarget)}}>
      {selected?<p>Baseline {fmt(selected.baseline)} → target {fmt(selected.target)}</p>:<>
        <label>Measure and unit<input name="metric" required maxLength={150}/></label>
        <label>Baseline<input name="baseline" type="number" step="any" required/></label>
        <label>Target<input name="target" type="number" step="any" required/></label></>}
      <label>Intervention<textarea name="action" required maxLength={1500} defaultValue={selected?.action}/></label>
      <label>Owner<input name="owner" required maxLength={100}/></label>
      <label>Review date<input name="due" type="date" required min={today()}/></label>
      <button disabled={disabled}>Start action</button>
      {error&&<p role="alert">{error}</p>}
    </form>
  </details>
}

function Review({row,actor,disabled,save}:Writer & {row:Entry}) {
  const {plan:p,record,due,closed} = row
  const [value,set] = useState('')
  const [error,report] = useState('')
  const hit = value!=='' && met(p,Number(value))
  async function submit(form:HTMLFormElement) {
    const data = new FormData(form)
    try {
      const updated = reviewPlan(record,{actual:Number(value),reviewer:actor,at:new Date().toISOString(),
        evidence:fieldValue(data,'evidence'),next:fieldValue(data,'next'),due:fieldValue(data,'due',due)})
      if (!await save(updated)) report('Could not save. Refresh to check for other changes.')
    } catch { report('Supply evidence. A missed target requires a revised intervention and a future review date.') }
  }
  return <details><summary>{closed?'Reported met':due<today()?'Overdue':p.reviews.length?'Retest':'Open'} · {p.metric} · {p.owner} · {due}</summary>
    <p>{p.source} · Baseline {fmt(p.baseline)} → target {fmt(p.target)} · First review {p.due}</p>
    <p>{p.action}</p>
    {!closed&&<button type="button" onClick={()=>download('lumina-review.ics',calendarEntry({id:record.id,title:'Review '+p.metric,due},new Date()),'text/calendar')}>Export calendar reminder</button>}
    {p.reviews.map((r,i)=><div className="fix-log" key={i}>{r.at.slice(0,10)} · {r.reviewer} · {fmt(r.actual)}<p>{r.evidence}</p>{r.next&&<p>Revised action by {r.due} · {r.next}</p>}</div>)}
    {!closed&&<form onSubmit={e=>{e.preventDefault();void submit(e.currentTarget)}}>
      <label>Observed value in the original units<input required type="number" step="any" value={value} onChange={e=>set(e.target.value)}/></label>
      <label>What changed? Include the dated evidence reference<textarea name="evidence" required maxLength={2000}/></label>
      {value!==''&&!hit&&<><label>Revised intervention<textarea name="next" required maxLength={1500}/></label>
        <label>Next review<input type="date" name="due" required min={today()}/></label></>}
      <button disabled={disabled||value===''}>{hit?'Record result and close':'Record review and keep open'}</button>
      {error&&<p role="alert">{error}</p>}
    </form>}
  </details>
}
