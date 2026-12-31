import type { StrategyScenario } from '../../store/strategyStore'
import type { RiskProfile } from '../../store/riskStore'
import type { FinancialModel } from '../../store/financeStore'
export type Finding={agent:'Strategy'|'Risk'|'Finance'|'Governance';status:'review'|'ready';headline:string; evidence:string[]; next:string[]}
export type AgentRun={id:string;scenarioId:string;scenarioName:string;revision:string;at:string;findings:Finding[];reviewed:boolean}
export function reviewDecision(s:StrategyScenario,r:RiskProfile,f:FinancialModel):Finding[]{
  const high=r.exposureCategories.filter(e=>e.level==='High')
  const assumptions=s.assumptions.filter(a=>a.trim())
  const duplicate=assumptions.length-new Set(assumptions.map(a=>a.trim().toLowerCase())).size
  const missingNumeric=assumptions.filter(a=>!/[0-9]/.test(a)).length
  const horizonLong=s.timeHorizon>5
  const riskEvidence=r.exposureCategories.map(e=>e.category+' ('+e.level+'): '+e.derivedFrom)
  return [
    {agent:'Strategy',status:assumptions.length<3||duplicate>0||missingNumeric>0?'review':'ready',headline:assumptions.length+' assumption'+(assumptions.length===1?'':'s')+' under '+s.timeHorizon+'-year horizon',evidence:['Objective: '+s.objective,duplicate+' duplicate assumptions; '+missingNumeric+' without explicit numerical bounds.'],next:[...(assumptions.length<3?['Add assumptions covering demand, delivery and resource availability.']:[]),...(duplicate?['Consolidate repeated assumptions.']:[]),...(missingNumeric?['Attach evidence, a measurable value and an owner to each material assumption.']:[]),'Review objective and confirm decision criteria before approval.']},
    {agent:'Risk',status:high.length||r.overallExposure!=='Low'?'review':'ready',headline:r.overallExposure+' overall exposure · '+high.length+' high-rated entries',evidence:riskEvidence,next:[...(high.length?high.slice(0,4).map(e=>'Assign a mitigation owner and validate likelihood/impact for '+e.category+'.'):['Validate the model classifications against the risk register.']),'Risk classifications are heuristic, not independently verified evidence.']},
    {agent:'Finance',status:f.pressureLevel!=='Low'||horizonLong?'review':'ready',headline:f.capitalBufferRequirement+' · '+f.pressureLevel+' pressure',evidence:['Rule-based capital buffer from risk and horizon.',...f.implications, 'Illustrative inputs only: $100m revenue, 15% growth and 70% cost ratio.'],next:['Use Scenario lab to test downside growth and cost sensitivity.','Replace illustrative inputs with approved forecasts before allocating capital.']},
    {agent:'Governance',status:'review',headline:'Human review required',evidence:['Scenario revision '+s.updatedAt, 'Risk and finance outputs share the active scenario identifier.','No independent source validation or delegated authority has been supplied.'],next:['Confirm evidence and model assumptions with accountable owners.','Review the decision brief and record approval outside this demonstration workspace.']},
  ]
}
