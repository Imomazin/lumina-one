import {useEffect,useState,useCallback,useRef} from 'react'
import {Building2,ShieldCheck,Users,KeyRound,Copy,RefreshCw} from 'lucide-react'
import {supabase,useAuth} from '../auth/AuthContext'
import {useOrganisation,type TeamRole} from '../auth/OrganisationContext'
import {acceptInvitation,createOrganisation,isInviteCode,joinLink,newInviteCode,readableError} from '../auth/teams'

type Member={user_id:string;email:string;role:Exclude<TeamRole,'owner'>}
type Invitation={id:string;email:string;role:Member['role'];expires_at:string;redeemed_at:string|null}
const field='w-full rounded-lg border border-[#53686a] bg-[#10171b] px-3 py-2 mt-1'
const button='rounded-lg border border-[#53686a] px-4 py-2 disabled:opacity-40'
const primary='rounded-lg bg-[#c9ded7] text-[#10171b] px-4 py-2 disabled:opacity-40'
export default function TeamAdministration(){
 const {user}=useAuth()
 const {organisation,organisations,organisationId,accountId,ready,refresh,selectOrganisation,error:scopeError}=useOrganisation()
 const [members,setMembers]=useState<Member[]>([])
 const [invites,setInvites]=useState<Invitation[]>([])
 const [name,setName]=useState('')
 const [email,setEmail]=useState('')
 const [role,setRole]=useState<Member['role']>('editor')
 const [token,setToken]=useState('')
 const [redeem,setRedeem]=useState('')
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 const [message,setMessage]=useState('')
 const ticket=useRef(0)
 const manager=organisation?.role==='owner'||organisation?.role==='admin'
 const adminRoles:Member['role'][]=organisation?.role==='owner'?['admin','editor','viewer']:['editor','viewer']
 const load=useCallback(async()=>{
  const n=++ticket.current;setMembers([]);setInvites([])
  if(!organisationId)return
  const r=await supabase.from('lumina_memberships').select('user_id,email,role').eq('organisation_id',organisationId).order('email')
  if(n!==ticket.current)return
  if(r.error){setError('Could not load team members.');return}
  setMembers(r.data||[])
  if(manager){const i=await supabase.from('lumina_invitations').select('id,email,role,expires_at,redeemed_at').eq('organisation_id',organisationId).order('expires_at',{ascending:false});if(n===ticket.current&&!i.error)setInvites(i.data||[])}
 },[organisationId,manager])
 useEffect(()=>{setToken('');setMessage('');setError('');void load();const tokenRef=ticket;return ()=>{tokenRef.current++}},[load])
 async function run(fn:()=>Promise<void>){if(busy)return;setBusy(true);setError('');setMessage('');try{await fn()}catch(e){setError(readableError(e))}finally{setBusy(false)}}
 async function create(){await run(async()=>{if(!name.trim()||!accountId)return;const id=await createOrganisation(name,accountId);await refresh();selectOrganisation(id);setName('');setMessage('Organisation created.')})}
 async function invite(){await run(async()=>{if(!organisationId||!manager||!email.trim() )return;const chosenRole=adminRoles.includes(role)?role:'editor';const {code,hash}=await newInviteCode();const r=await supabase.from('lumina_invitations').insert({organisation_id:organisationId,email:email.trim().toLowerCase(),role:chosenRole,token_hash:hash});if(r.error)throw r.error;setToken(code);setEmail('');await load();setMessage('Invitation created. Send the link or code privately to the person invited; it only works for their email address.')})}
 async function accept(){await run(async()=>{const id=await acceptInvitation(redeem);await refresh();selectOrganisation(id);setRedeem('');setMessage('Invitation accepted.')})}
 async function changeMember(member:Member,next:Member['role']|'remove'){await run(async()=>{if(!organisationId||!manager)return;if(next==='remove'&&!window.confirm('Remove this member from the organisation?'))return;
  const q=next==='remove'?supabase.from('lumina_memberships').delete():supabase.from('lumina_memberships').update({role:next});
  const r=await q.eq('organisation_id',organisationId).eq('user_id',member.user_id).select('user_id').maybeSingle();if(r.error)throw r.error;if(!r.data)throw Error('No membership changed. Refresh the roster.');await load();setMessage('Membership updated.')})}
 if(!accountId)return <div className="rounded-2xl border border-[#33494b] bg-[#19272b] p-6"><ShieldCheck className="text-emerald-200 mb-4"/><h2 className="text-xl">Organisation access</h2><p className="mt-2 text-slate-300">Sign in to create a team or accept an invitation. Guest records stay on your device.</p></div>
 return <div className="space-y-5">
 {(scopeError||error)&&<p role="alert" className="rounded-lg border border-rose-800 bg-rose-950/40 p-3 text-rose-200">{scopeError||error}</p>}{message&&<p role="status" className="text-emerald-200">{message}</p>}
 <div className="grid xl:grid-cols-2 gap-5">
 <form className="rounded-2xl border border-[#33494b] bg-[#19272b] p-5" onSubmit={e=>{e.preventDefault();void create()}}><h2 className="text-lg flex items-center gap-2"><Building2 size={18}/>Create an organisation</h2><label className="block mt-4">Organisation name<input value={name} onChange={e=>setName(e.target.value)} required maxLength={160} className={field}/></label><button className={primary+' mt-3'} disabled={busy||!ready||!name.trim()}>Create organisation</button></form>
 <form className="rounded-2xl border border-[#33494b] bg-[#19272b] p-5" onSubmit={e=>{e.preventDefault();void accept()}}><h2 className="text-lg flex items-center gap-2"><KeyRound size={18}/>Accept an invitation</h2><label className="block mt-4">Invitation code<input value={redeem} onChange={e=>setRedeem(e.target.value)} maxLength={64} autoComplete="off" className={field}/></label><button className={primary+' mt-3'} disabled={busy||!isInviteCode(redeem)}>Join organisation</button><p className="text-xs text-slate-300 mt-2">The invitation must match your confirmed account email.</p></form></div>
 <div className="rounded-2xl border border-[#33494b] bg-[#19272b] p-5"><div className="flex justify-between items-center gap-2"><h2 className="text-xl">Your organisations</h2><button className={button} disabled={busy} onClick={()=>{void refresh();void load()}} aria-label="Refresh organisations"><RefreshCw size={18}/></button></div>
 <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3 mt-4"><button className={'rounded-xl text-left border p-4 '+(!organisation?'bg-[#36564e] border-emerald-200':'border-[#53686a]')} onClick={()=>selectOrganisation(null)}><p>Private workspace</p><span className="text-xs text-slate-300">Only you</span></button>{organisations.map(o=><button disabled={busy} key={o.id} onClick={()=>selectOrganisation(o.id)} className={'rounded-xl text-left border p-4 '+(organisation?.id===o.id?'bg-[#36564e] border-emerald-200':'border-[#53686a]')}><p className="break-words">{o.name}</p><span className="text-xs text-slate-300 capitalize">{o.role}</span></button>)}</div></div>
 {organisation&&<div className="grid xl:grid-cols-[1.2fr_1fr] gap-5"><div className="rounded-2xl border border-[#33494b] bg-[#19272b] p-5"><h2 className="flex items-center gap-2 text-xl"><Users size={20}/>Team members</h2><div className="flex justify-between py-4 border-b border-[#33494b]"><p>{organisation.owner_id===accountId?user?.email||'You':'Organisation owner'}</p><span className="text-emerald-200">Owner</span></div>{members.map(m=><div className="flex flex-wrap items-center justify-between gap-3 py-3 border-b border-[#33494b]" key={m.user_id}><p className="break-all text-sm">{m.email} {m.user_id===accountId?'(you)':''}</p>{manager&&m.user_id!==accountId&&(organisation.role==='owner'||m.role!=='admin')?<div className="flex gap-2"><select aria-label={'Role for '+m.email} value={m.role} disabled={busy} className="rounded bg-[#10171b] border p-2 capitalize" onChange={e=>void changeMember(m,e.target.value as Member['role'])}>{adminRoles.map(r=><option key={r}>{r}</option>)}</select><button className={button} disabled={busy} onClick={()=>void changeMember(m,'remove')}>Remove</button></div>:<span className="capitalize text-sm">{m.role}</span>}</div>)}</div>
 <div className="rounded-2xl border border-[#33494b] bg-[#19272b] p-5"><h2 className="text-xl">Access levels</h2><dl className="text-sm space-y-3 mt-4">{[['Owner','Manage all memberships and shared records.'],['Admin','Manage editor/viewer memberships and shared records.'],['Editor','Create and edit team dossiers, actions and scenarios.'],['Viewer','Read team records and supporting documents.']].map(([r,d])=><div key={r}><dt className="text-emerald-200">{r}</dt><dd className="text-slate-300">{d}</dd></div>)}</dl></div></div>}
 {organisation&&manager&&<div className="rounded-2xl border border-[#33494b] bg-[#19272b] p-5"><h2 className="text-xl">Invite team member</h2><form className="grid md:grid-cols-[1fr_160px_auto] gap-3 items-end mt-4" onSubmit={e=>{e.preventDefault();void invite()}}><label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} className={field} required maxLength={320}/></label><label>Role<select value={adminRoles.includes(role)?role:'editor'} onChange={e=>setRole(e.target.value as Member['role'])} className={field}>{adminRoles.map(r=><option key={r}>{r}</option>)}</select></label><button className={primary} disabled={busy||!email.trim()}>Create invitation</button></form>
 {token&&<div className="mt-4 rounded-lg bg-[#10171b] border border-emerald-800 p-4"><p className="text-xs text-slate-300">One-use invitation · expires in seven days · shown only now</p><p className="text-sm mt-3">Join link</p><p className="font-mono text-sm break-all mt-1">{joinLink(window.location.origin,token)}</p><p className="text-sm mt-3">Code</p><p className="font-mono text-sm break-all mt-1">{token}</p><div className="flex flex-wrap gap-2 mt-3"><button className={button+' flex items-center gap-2'} onClick={()=>void (async()=>{try{await navigator.clipboard.writeText(joinLink(window.location.origin,token));setMessage('Join link copied.')}catch{setError('Copy the visible link manually.')}})()}><Copy size={16}/>Copy link</button><button className={button+' flex items-center gap-2'} onClick={()=>void (async()=>{try{await navigator.clipboard.writeText(token);setMessage('Invitation code copied.')}catch{setError('Copy the visible code manually.')}})()}><Copy size={16}/>Copy code</button></div></div>}
 {invites.map(i=><div key={i.id} className="flex items-center justify-between flex-wrap gap-2 py-3 border-b border-[#33494b] text-sm"><div>{i.email} · {i.role}<p className="text-xs text-slate-300">{i.redeemed_at?'Accepted':new Date(i.expires_at)<new Date()?'Expired':'Pending · expires '+new Date(i.expires_at).toLocaleDateString()}</p></div>{!i.redeemed_at&&(organisation.role==='owner'||i.role!=='admin')&&<button className={button} disabled={busy} onClick={()=>void run(async()=>{if(!window.confirm('Revoke this invitation?'))return;const r=await supabase.from('lumina_invitations').delete().eq('id',i.id).select('id').maybeSingle();if(r.error)throw r.error;if(!r.data)throw Error('Invitation was not revoked.');await load()})}>Revoke</button>}</div>)}</div>}
 </div>
}
