import {useEffect} from 'react'
import {useDecisionState} from './DecisionFlow'
import {useAgentStore} from '../store/agentStore'
import {reviewDecision} from '../core/intelligence/agents'
import {useStrategyStore} from '../store'
export function executeAgents(){
  const s=useStrategyStore.getState().scenario
  if(!s)return false
  return runCurrent(s.id)
}
import {useRiskStore,useFinanceStore} from '../store'
function runCurrent(id:string){
  const s=useStrategyStore.getState().scenario,r=useRiskStore.getState().profile,f=useFinanceStore.getState().model
  if(!s||s.id!==id||!r||!f||r.sourceScenarioId!==s.id||f.sourceScenarioId!==s.id||f.sourceRiskProfileId!==r.lastComputed)return false
  const run={id:crypto.randomUUID(),scenarioId:s.id,scenarioName:s.name,revision:s.updatedAt,at:new Date().toISOString(),findings:reviewDecision(s,r,f),reviewed:false}
  useAgentStore.getState().record(run)
  useStrategyStore.getState().logActivity('agent_review','Four local review agents inspected "'+s.name+'"',s.id)
  return true
}
export function AgentRuntime(){
  const {scenario,risk,finance}=useDecisionState()
  const auto=useAgentStore(s=>s.auto)
  useEffect(()=>{
    if(!auto||!scenario||!risk||!finance)return
    const found=useAgentStore.getState().runs.some(r=>r.scenarioId===scenario.id&&r.revision===scenario.updatedAt)
    if(!found)runCurrent(scenario.id)
  },[scenario,risk,finance,auto])
  return null
}
