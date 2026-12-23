import {describe,expect,it} from 'vitest'
import {startPlan,reviewPlan,queue,suggestions,type Plan} from './corrections'
import type {PillarOutput} from './pillarOutputs'
const now='2026-12-23T11:00:00Z'
const plan:Plan={pillar:'risk',source:'December',version:'v1',owner:'Operations',due:'2026-12-24',metric:'Exposure',baseline:20,target:8,action:'Repair barrier',reviews:[]}
const review={actual:9,evidence:'Test 42',reviewer:'QA',at:now,next:'Replace barrier',due:'2027-01-01'}
const make=(p=plan)=>startPlan(p,'s','Test',now)
describe('corrective actions',()=>{
  it('keeps a miss open, preserves the original and requires another intervention',()=>{
    const original=make()
    expect(()=>reviewPlan(original,{...review,next:' '})).toThrow()
    expect(()=>reviewPlan(original,{...review,due:'2026-12-23'})).toThrow()
    const updated=reviewPlan(original,review)
    expect(queue([updated],'s')[0]).toMatchObject({closed:false,due:review.due})
    expect(queue([updated],null)).toEqual([])
    const closed=reviewPlan(updated,{...review,actual:8,next:''})
    expect(queue([closed],'s')[0].plan.reviews).toHaveLength(2)
    expect(closed.status).toBe('Closed')
    expect(()=>reviewPlan(closed,review)).toThrow()
    expect(queue([original],'s')[0].plan.reviews).toHaveLength(0)
  })
  it('handles increasing measures and rejects empty evidence or unchanged targets',()=>{
    expect(()=>make({...plan,target:20})).toThrow()
    const record=make({...plan,baseline:-12,target:0})
    expect(()=>reviewPlan(record,{...review,evidence:' '})).toThrow()
    expect(reviewPlan(record,{...review,actual:-1}).status).toBe('Active')
    expect(reviewPlan(record,{...review,actual:0}).status).toBe('Closed')
  })
  it('derives a capability intervention',()=>{
    expect(suggestions({pillar:'strategy',diagnosis:{capabilityGaps:[{area:'Service',name:'Training',gap:2}]}} as unknown as PillarOutput)[0]).toMatchObject({baseline:2,target:0})
  })
  it('uses the category appetite',()=>{
    expect(suggestions({pillar:'risk',register:{aboveAppetiteRisks:[{ref:'R1',title:'Loss',residual:16,limit:6,owner:''}]}} as unknown as PillarOutput)[0]).toMatchObject({baseline:16,target:6})
  })
  it('distinguishes actual and budget, preserves units and excludes defaults',()=>{
    const result=suggestions({pillar:'finance',variance:{currency:'GBP',latest:{label:'FY',through:'Q2',revenue:[10,7],ebitda:[1,2],netIncome:[-2,-2]}},dcfUsed:false} as unknown as PillarOutput)
    expect(result).toHaveLength(1)
    expect(result[0]).toMatchObject({baseline:7,target:10})
    expect(result[0].metric).toContain('GBP millions')
  })
})

it('keeps shared results open until a second editor verifies them',()=>{
  const hit=reviewPlan(make(),{...review,actual:8,next:''})
  const pending={...hit,status:'Active' as const,reviewState:'Pending' as const}
  expect(queue([pending],'s')[0]).toMatchObject({closed:false,label:'Awaiting verification'})
  expect(()=>reviewPlan(pending,review)).toThrow()
  const returned={...pending,reviewState:'Returned' as const}
  expect(reviewPlan(returned,review).status).toBe('Active')
  expect(queue([{...hit,reviewState:'Verified'}],'s')[0]).toMatchObject({closed:true,label:'Verified'})
})
