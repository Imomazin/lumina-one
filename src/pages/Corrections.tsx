import {calendarEntry} from './decisionTools'
import {download} from '../intelligence/data'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Project } from './EnterpriseWorkspaceData'
import type { Pillar, PillarVersion } from '../core/pillarOutputs'
import { met, queue, reviewPlan, startPlan, suggestions, type Measure } from '../core/corrections'
import { STAGES, NO_ACTION, draftStage, emptyDraft, recordStage, type Draft, type Option, type Stage } from '../core/lifecycle'
import './corrections.css'

type Writer = { account?:string;team?:boolean;members?:{id:string;label:string}[]; save:(p:Project)=>Promise<boolean>; disabled:boolean; actor:string }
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
    {open.map(({record,plan,due,label})=><Link key={record.id} to={'/app/'+links[plan.pillar]+'#corrections'}>
      <span>{plan.pillar} / {plan.metric} · {plan.owner}</span>
      <span>{label} · {due<today()?'Overdue':'Due'} {due} →</span>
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
    {writer.team&&<p>When a target is met, a different editor must verify the evidence before the action closes.</p>}
    <p>{available.length} suggested · {rows.filter(x=>!x.closed).length} open · {rows.filter(x=>x.closed).length} targets reported met</p>
    {version ? <Create key={version.provenance.evidenceId+rows.length} {...writer} options={available} scenario={scenario} organisation={organisation} version={version}/> :
      <p>Save a version and approve it for ONE to start an action. A single approved version is required.</p>}
    {rows.map(row=><Review key={row.record.id+String(row.record.revision)+':'+row.plan.reviews.length} row={row} {...writer}/>)}
  </section>
}

export function LifecycleStrip({stage,done}:{stage:Stage;done?:boolean}){
  const at=STAGES.indexOf(stage)
  return <ol className="fix-stages" aria-label={'Intervention lifecycle, current stage '+stage+(done?', complete':'')}>
    {STAGES.map((s,i)=><li key={s} data-state={i<at||(done&&i===at)?'done':i===at?'current':'todo'} aria-current={i===at&&!done?'step':undefined}>{s}</li>)}
  </ol>
}

function Create({options,version,organisation,scenario,disabled,save,account,members,team,actor}:Writer & {
  options:Measure[];version:PillarVersion;organisation:string;scenario:string|null
}) {
  const [choice,choose] = useState(options.length?'0':'')
  const selected = choice===''?undefined:options[Number(choice)]
  const [draft,setDraft] = useState<Draft>(()=>emptyDraft(selected?.metric??'',selected?.action??''))
  const [custom,setCustom] = useState({metric:'',baseline:'',target:''})
  const [plan,setPlan] = useState({owner:'',member:'',due:'',by:actor,role:'',confirmed:false})
  const [error,report] = useState('')
  const source = version.provenance
  const stage = draftStage(draft)
  const reached = (s:Stage)=>STAGES.indexOf(stage)>=STAGES.indexOf(s)
  const patch = (p:Partial<Draft>)=>setDraft(d=>({...d,...p}))
  const setOption = (i:number,p:Partial<Option>)=>patch({options:draft.options.map((o,j)=>j===i?{...o,...p}:o)})
  const metric = selected?.metric??custom.metric.trim()
  const baseline = selected?.baseline??Number(custom.baseline)
  const target = selected?.target??Number(custom.target)
  const chosen = draft.chosen===null?undefined:draft.options[draft.chosen]
  const noAction = chosen?.action===NO_ACTION
  const affected = [
    'New corrective action for '+version.output.pillar+': '+(metric||'measure not set'),
    account?'Linked workflow task'+(team?' for the reminder recipient':'')+', with in-app reminders':'Stored on this device only',
    'Approved version '+source.name+' (read only, not changed)',
  ]
  const implications = metric&&chosen?'Commits '+(plan.owner||'the owner')+' to '+chosen.action.replace(/\.$/,'')+'. Success means moving '+metric+' from '+fmt(baseline)+' to '+fmt(target)+' by the review on '+(plan.due||'the review date')+'. A missed target keeps the action open and requires a revised intervention. Expected effect as stated: '+chosen.effect:''
  function pick(value:string){
    choose(value)
    const m=value===''?undefined:options[Number(value)]
    setDraft(emptyDraft(m?.metric??'',m?.action??''))
  }
  async function approve(){
    report('')
    if(draft.chosen===null||noAction)return
    const at=new Date().toISOString()
    try {
      const record = startPlan({pillar:version.output.pillar,source:source.name,version:source.evidenceId,metric,baseline,target,
        action:draft.options[draft.chosen].action,owner:plan.owner.trim(),assignedUserId:plan.member||account,due:plan.due,reviews:[],
        case:{finding:draft.finding.trim(),diagnosis:{cause:draft.cause.trim(),evidence:draft.evidence.trim()},options:draft.options,chosen:draft.chosen,rationale:draft.rationale.trim(),
          approval:{by:plan.by.trim(),role:plan.role.trim(),at,affected,implications,confirmed:true}}},
        scenario,organisation,at)
      if (!await save(record)) report('Save failed. Refresh before retrying.')
    } catch { report('Check the measure, owner, review date, approver and role. Baseline and target must differ.') }
  }
  const ready = !!metric && Number.isFinite(baseline) && Number.isFinite(target) && baseline!==target && !!plan.owner.trim() && !!plan.due && plan.due>=today() && !!plan.by.trim() && !!plan.role.trim() && plan.confirmed && !noAction && stage==='Approve'
  return <details><summary>{options.length?'Review suggested actions':'Define a measured action'} · {source.name}</summary>
    <p>Based on the approved version saved {source.savedAt.slice(0,10)}. Draft changes are excluded. Nothing is saved until the approval step.</p>
    <LifecycleStrip stage={stage}/>
    <fieldset><legend>1. Identify</legend>
      <label>Finding<select value={choice} onChange={e=>pick(e.target.value)}>
        {options.map((m,i)=><option key={i} value={i}>{m.metric}</option>)}<option value="">Enter another measure</option>
      </select></label>
      {selected?<p>Baseline {fmt(selected.baseline)} → target {fmt(selected.target)}, from the engine output of the approved version.</p>:<div className="fix-row">
        <label>Measure and unit<input value={custom.metric} onChange={e=>{setCustom(c=>({...c,metric:e.target.value}));patch({finding:e.target.value})}} maxLength={150}/></label>
        <label>Baseline<input type="number" step="any" value={custom.baseline} onChange={e=>setCustom(c=>({...c,baseline:e.target.value}))}/></label>
        <label>Target<input type="number" step="any" value={custom.target} onChange={e=>setCustom(c=>({...c,target:e.target.value}))}/></label></div>}
    </fieldset>
    {reached('Diagnose')&&<fieldset><legend>2. Diagnose</legend>
      <label>Likely cause<textarea maxLength={1500} value={draft.cause} onChange={e=>patch({cause:e.target.value})}/></label>
      <label>Evidence for the cause, with a reference<textarea maxLength={1000} value={draft.evidence} onChange={e=>patch({evidence:e.target.value})}/></label>
    </fieldset>}
    {reached('Evaluate')&&<fieldset><legend>3. Evaluate options</legend>
      <p>Compare at least two options, including doing nothing. Effects are your own expectation and are recorded as stated.</p>
      {draft.options.map((o,i)=><div className="fix-option" key={i}>
        <label>Option {i+1}<textarea maxLength={1500} value={o.action} readOnly={o.action===NO_ACTION&&i===1} onChange={e=>setOption(i,{action:e.target.value})}/></label>
        <label>Expected effect on the measure<input maxLength={600} value={o.effect} onChange={e=>setOption(i,{effect:e.target.value})}/></label>
        <label>Effort<select value={o.effort} onChange={e=>setOption(i,{effort:e.target.value as Option['effort']})}>{(['Low','Medium','High'] as const).map(v=><option key={v}>{v}</option>)}</select></label>
        <label>Main risk<input maxLength={600} value={o.risk} onChange={e=>setOption(i,{risk:e.target.value})}/></label>
        {i>1&&<button type="button" onClick={()=>patch({options:draft.options.filter((_,j)=>j!==i),chosen:null})}>Remove option {i+1}</button>}
      </div>)}
      {draft.options.length<5&&<button type="button" onClick={()=>patch({options:[...draft.options,{action:'',effect:'',effort:'Medium',risk:''}]})}>Add an option</button>}
    </fieldset>}
    {reached('Recommend')&&<fieldset><legend>4. Recommend</legend>
      <div role="radiogroup" aria-label="Recommended option">{draft.options.map((o,i)=><label key={i} className="fix-choice"><input type="radio" name={'rec-'+source.evidenceId} checked={draft.chosen===i} onChange={()=>patch({chosen:i})}/>Option {i+1}: {o.action}</label>)}</div>
      <label>Why this option<textarea maxLength={1500} value={draft.rationale} onChange={e=>patch({rationale:e.target.value})}/></label>
      {noAction&&<p>No action is recommended, so nothing will be saved. Keep monitoring the measure in the studio.</p>}
    </fieldset>}
    {stage==='Approve'&&!noAction&&<fieldset><legend>5. Approve</legend>
      <div className="fix-row">
        <label>Owner<input maxLength={100} value={plan.owner} onChange={e=>setPlan(p=>({...p,owner:e.target.value}))}/></label>
        {team&&<label>Reminder recipient<select value={plan.member} onChange={e=>setPlan(p=>({...p,member:e.target.value}))}><option value="">My account</option>{members?.filter(m=>m.id!==account).map(m=><option value={m.id} key={m.id}>{m.label}</option>)}</select></label>}
        <label>Review date<input type="date" min={today()} value={plan.due} onChange={e=>setPlan(p=>({...p,due:e.target.value}))}/></label>
      </div>
      <dl className="fix-summary">
        <dt>Proposed action</dt><dd>{chosen?.action}</dd>
        <dt>Records affected</dt><dd><ul>{affected.map(a=><li key={a}>{a}</li>)}</ul></dd>
        <dt>Expected implications</dt><dd>{implications}</dd>
        <dt>Authorisation required</dt><dd>An editor of this workspace with authority to commit the owner and budget for this intervention.</dd>
      </dl>
      <div className="fix-row">
        <label>Approved by<input maxLength={100} value={plan.by} onChange={e=>setPlan(p=>({...p,by:e.target.value}))}/></label>
        <label>Role<input maxLength={100} value={plan.role} onChange={e=>setPlan(p=>({...p,role:e.target.value}))}/></label>
      </div>
      <label className="fix-choice"><input type="checkbox" checked={plan.confirmed} onChange={e=>setPlan(p=>({...p,confirmed:e.target.checked}))}/>I have authority to approve this intervention and its records</label>
      <button type="button" disabled={disabled||!ready} onClick={()=>void approve()}>Approve and start action</button>
    </fieldset>}
    {error&&<p role="alert">{error}</p>}
  </details>
}

function Review({row,actor,disabled,save,account,team}:Writer & {row:Entry}) {
  const {plan:p,record,due,closed,label} = row
  const life=recordStage({status:record.status,reviewState:record.reviewState,reviews:p.reviews,met:v=>met(p,v)})
  const pending=record.reviewState==='Pending'
  const [note,setNote]=useState('')
  async function decide(state:'Verified'|'Returned'){
    if(!note.trim()||!account||account===record.reporter||disabled)return
    if(!await save({...record,decision:{state,note:note.trim()}}))report('Review failed. Refresh shared records and check your permissions.')
  }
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
  return <details><summary>{label}{!closed&&due<today()?' · Overdue':''} · {p.metric} · {p.owner} · {due}</summary>
    <LifecycleStrip stage={life.stage} done={life.done}/>
    <p>{life.note}</p>
    <p>{p.source} · Baseline {fmt(p.baseline)} → target {fmt(p.target)} · First review {p.due}</p>
    <p>{p.action}</p>
    {p.case?<dl className="fix-summary">
      <dt>Diagnosis</dt><dd>{p.case.diagnosis.cause}<br/>Evidence: {p.case.diagnosis.evidence}</dd>
      <dt>Options considered</dt><dd><ol>{p.case.options.map((o,i)=><li key={i}>{i===p.case!.chosen?'Chosen: ':''}{o.action} · Expected effect: {o.effect} · Effort {o.effort} · Risk: {o.risk}</li>)}</ol></dd>
      <dt>Recommendation</dt><dd>{p.case.rationale}</dd>
      <dt>Approval</dt><dd>{p.case.approval.by}, {p.case.approval.role}, {p.case.approval.at.slice(0,10)}. {p.case.approval.implications}</dd>
    </dl>:<p>Created before the lifecycle was added, so no diagnosis or approval is recorded.</p>}
    {!closed&&<button type="button" onClick={()=>download('lumina-review.ics',calendarEntry({id:record.id,title:'Review '+p.metric,due},new Date()),'text/calendar')}>Export calendar reminder</button>}
    {p.reviews.map((r,i)=><div className="fix-log" key={i}>{r.at.slice(0,10)} · {r.reviewer} · {fmt(r.actual)}<p>{r.evidence}</p>{r.next&&<p>Revised action by {r.due} · {r.next}</p>}</div>)}
    {record.history.filter(h=>h.event.startsWith('Returned by ')).map(h=><p key={h.date}>{h.date.slice(0,10)} · {h.event}</p>)}
    {record.reviewState==='Verified'&&record.verificationNote&&<p>{record.reviewedAt?.slice(0,10)} · {record.verificationNote}</p>}
    {pending&&(record.reporter===account||disabled?<p>A different editor must check the evidence before this action can close.</p>:<div>
      <label>Independent assessment and evidence reference<textarea maxLength={1500} value={note} onChange={e=>setNote(e.target.value)}/></label>
      <button disabled={!note.trim()||disabled} type="button" onClick={()=>void decide('Verified')}>Verify and close</button>
      <button disabled={!note.trim()||disabled} type="button" onClick={()=>void decide('Returned')}>Return for retest</button>
      {error&&<p role="alert">{error}</p>}
    </div>)}
    {!closed&&!pending&&<form onSubmit={e=>{e.preventDefault();void submit(e.currentTarget)}}>
      <label>Observed value in the original units<input required type="number" step="any" value={value} onChange={e=>set(e.target.value)}/></label>
      <label>What changed? Include the dated evidence reference<textarea name="evidence" required maxLength={2000}/></label>
      {value!==''&&!hit&&<><label>Revised intervention<textarea name="next" required maxLength={1500}/></label>
        <label>Next review<input type="date" name="due" required min={today()}/></label></>}
      <button disabled={disabled||value===''}>{hit?team?'Submit for independent review':'Record result and close':'Record review and keep open'}</button>
      {error&&<p role="alert">{error}</p>}
    </form>}
  </details>
}
