import {expect,it} from 'vitest'
import {releaseReview} from './releaseReview'
import type {PillarVersion} from './pillarOutputs'
const strategy={provenance:{state:'Approved'},output:{pillar:'strategy',ranked:[{name:'Pilot'}]}} as unknown as PillarVersion
const risk={provenance:{state:'Approved'},output:{pillar:'risk',register:{open:1,aboveAppetiteRisks:[]}}} as unknown as PillarVersion
const finance={provenance:{state:'Approved'},output:{pillar:'finance',dcfUsed:true,result:{npv:1}}} as unknown as PillarVersion
it('requires all three approved models and prevents an empty board decision',()=>{
  expect(releaseReview({strategy,risk,finance},[],null).status).toBe('Ready for board review')
  expect(releaseReview({strategy,risk,finance:null},[],null).status).toBe('Review required')
  const draft={...risk,provenance:{...risk.provenance,state:'Awaiting approval' as const}}
  expect(releaseReview({strategy,risk:draft,finance},[],null).issues[0].pillar).toBe('risk')
  expect(releaseReview({strategy,risk,finance},[],null,{strategy:false,risk:false,finance:false}).status).toBe('Select a pillar')
})
it('flags negative economics even when no outstanding task exists',()=>{
  const loss={...finance,output:{pillar:'finance',dcfUsed:true,inputs:{initialInvestment:10},result:{npv:-5}}} as unknown as PillarVersion
  expect(releaseReview({strategy,risk,finance:loss},[],null).issues[0].pillar).toBe('finance')
})
