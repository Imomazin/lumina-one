import {createContext,useContext,useState,useEffect,useLayoutEffect,useCallback,useRef,type ReactNode} from 'react'
import {supabase,useAuth} from './AuthContext'
import {switchStrategyScope,useStrategyStore,type StrategyScenario} from '../store/strategyStore'
import {useRiskStore} from '../store/riskStore'
import {useFinanceStore} from '../store/financeStore'

export type TeamRole='owner'|'admin'|'editor'|'viewer'
export type Organisation={id:string;name:string;owner_id:string;role:TeamRole}
type ActiveCloud={id:string;revision:number;scope:string}
interface OrganisationState {
 organisations:Organisation[]; organisation:Organisation|null; organisationId:string|null; scope:string;
 accountId:string|null; canWrite:boolean; ready:boolean; error:string;
 refresh:()=>Promise<void>; selectOrganisation:(id:string|null)=>void;
 activeCloud:ActiveCloud|null; activateScenario:(scenario:StrategyScenario,revision:number)=>void;
}
const Context=createContext<OrganisationState|null>(null)
export function OrganisationProvider({children}:{children:ReactNode}){
 const {user,loading}=useAuth()
 const accountId=user?.id||null
 const [data,setData]=useState<{account:string|null;items:Organisation[]}>({account:null,items:[]})
 const [selection,setSelection]=useState<{account:string|null;id:string|null}>({account:null,id:null})
 const [querying,setQuerying]=useState(false)
 const serial=useRef(0)
 const [error,setError]=useState('')
 const [active,setActive]=useState<ActiveCloud|null>(null)
 const organisations=data.account===accountId?data.items:[]
 const organisation=selection.account===accountId?organisations.find(o=>o.id===selection.id)||null:null
 const organisationId=organisation?.id||null
 const scope=accountId?accountId+':'+(organisationId||'private'):'demo'
 const ready=!loading&&!querying&&data.account===accountId&&!error
 const canWrite=!accountId||!organisation||organisation.role!=='viewer'
 const refresh=useCallback(async()=>{
  const ticket=++serial.current
  if(!accountId){setQuerying(false);setData({account:null,items:[]});setError('');return}
  setQuerying(true);setError('')
  try{
   const [orgs,members]=await Promise.all([supabase.from('lumina_organisations').select('id,name,owner_id').order('name'),supabase.from('lumina_memberships').select('organisation_id,role').eq('user_id',accountId)])
   if(orgs.error)throw orgs.error;if(members.error)throw members.error
   const roles=new Map((members.data||[]).map(m=>[m.organisation_id,m.role as TeamRole]))
   const items=(orgs.data||[]).map(o=>({...o,role:(o.owner_id===accountId?'owner':roles.get(o.id)) as TeamRole})).filter(o=>Boolean(o.role)) as Organisation[]
   if(ticket===serial.current)setData({account:accountId,items})
  }catch{if(ticket===serial.current)setError('Could not load organisations. Refresh to retry.')}
  finally{if(ticket===serial.current)setQuerying(false)}
 },[accountId])
 useEffect(()=>{if(!loading)void refresh()},[refresh,loading])
 useEffect(()=>{if(!accountId)return;const listener=()=>void refresh();window.addEventListener('focus',listener);return()=>window.removeEventListener('focus',listener)},[accountId,refresh])
 useLayoutEffect(()=>{
  switchStrategyScope(scope)
  useRiskStore.setState({activityLog:[]})
  useFinanceStore.setState({activityLog:[]})
  setActive(null)
 },[scope])
 const selectOrganisation=(id:string|null)=>setSelection({account:accountId,id})
 const activateScenario=(snapshot:StrategyScenario,revision:number)=>{
  useStrategyStore.setState(state=>({scenarios:[...state.scenarios.filter(s=>s.id!==snapshot.id),snapshot],scenario:snapshot,activeScenarioId:snapshot.id,error:null}))
  setActive({id:snapshot.id,revision,scope})
 }
 return <Context.Provider value={{organisations,organisation,organisationId,accountId,scope,canWrite,ready,error,refresh,selectOrganisation,activeCloud:active?.scope===scope?active:null,activateScenario}}>{children}</Context.Provider>
}
export function useOrganisation(){const ctx=useContext(Context);if(!ctx)throw new Error('OrganisationProvider required');return ctx}
