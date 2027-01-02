import type {Pillar, PillarVersion} from './pillarOutputs'
import {queue,suggestions} from './corrections'
import type {Project} from '../pages/EnterpriseWorkspaceData'

type Scope = Record<Pillar,boolean>
const names={strategy:'Strategy',risk:'Risk',finance:'Finance'}
export function releaseReview(versions:Record<Pillar,PillarVersion|null>,records:Project[],scenario:string|null,
  include:Scope={strategy:true,risk:true,finance:true}) {
  const issues:{pillar:Pillar;reason:string}[]=[]
  const actions=queue(records,scenario)
  for(const pillar of Object.keys(names) as Pillar[]){
    if(!include[pillar])continue
    const version=versions[pillar]
    const add=(reason:string)=>issues.push({pillar,reason:names[pillar]+' · '+reason})
    if(!version||version.provenance.state!=='Approved'){
      add(version?'Approve or replace the draft.':'Save and approve a model.')
    }else{
      const o=version.output
      if(o.pillar==='strategy'){
        if(!o.portfolio&&!o.ranked.length)add('Compare at least one strategic option.')
        if(o.portfolio&&!o.portfolio.chosen.length)add('No portfolio option meets the current constraints. Revisit scope or funding.')
        if(o.execution&&o.execution.fundingRequired>o.execution.fundingApproved)add('Resolve the initiative funding shortfall before committing resources.')
      }
      if(o.pillar==='risk'&&!o.bowtieUsed&&!o.register.open)add('Assess residual exposure against the current appetite.')
      if(o.pillar==='finance'){
        if(!o.dcfUsed&&!o.statements&&!o.appraisal&&!o.actuals)add('Replace default inputs with a financial assessment.')
        if(o.dcfUsed&&o.result.npv===null)add('Check terminal growth and the discount rate. NPV is undefined.')
        if(o.actuals?.issues)add('Reconcile imported accounts before using actuals.')
        if(o.variance?.reason)add(o.variance.reason)
      }
      const findings=suggestions(o)
      if(findings.length)add(findings.length+(findings.length===1?' finding remains':' findings remain')+' in the approved model. Reassess after intervention and approve the updated figures.')
    }
    const open=actions.filter(x=>x.plan.pillar===pillar&&!x.closed)
    const pending=open.filter(x=>x.record.reviewState==='Pending').length
    if(open.length)add(open.length+(open.length===1?' open action.':' open actions.')+(pending?' Awaiting independent review · '+pending:''))
  }
  const selected=Object.values(include).filter(Boolean).length
  const status=!selected?'Select a pillar':issues.length?'Review required':selected===3?'Ready for board review':'Selected sections ready for review'
  return {status,issues,selected}
}
