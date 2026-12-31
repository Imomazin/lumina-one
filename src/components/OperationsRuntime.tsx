import {useEffect} from 'react'
import {useOperationsStore} from '../store/operationsStore'
import {useAuth} from '../auth/AuthContext'
import {useStrategyStore} from '../store/strategyStore'
import {useAgentStore} from '../store/agentStore'
import {runPlaybook} from '../core/intelligence/operations'
export function useOperationsScope(){
 const {user,session}=useAuth()
 return {scope:session?.access_token&&session.access_token!=='demo-token'&&user?.id?'account:'+user.id:'guest',real:!!(user?.id&&session?.access_token&&session.access_token!=='demo-token'),user,session}
}
export function OperationsRuntime(){
 const {scope}=useOperationsScope(),w=useOperationsStore(s=>s.workspaces[scope]),set=useOperationsStore(s=>s.setWorkspace)
 const scenario=useStrategyStore(s=>s.scenario),run=useAgentStore(s=>s.runs.find(r=>r.scenarioId===scenario?.id&&r.revision===scenario?.updatedAt))
 const evidence=w?.evidence,auto=w?.auto
 useEffect(()=>{if(!auto)return;set(scope,old=>{const result=runPlaybook(old,scenario?.id||'',run?.findings||[],{agents:true,evidence:true});return result.added?result.workspace:old})},[scope,auto,evidence,scenario?.id,run,set])
 return null
}
