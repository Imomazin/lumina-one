import {describe,it,expect} from 'vitest'
import {buildCase,type Draft} from './DecisionExecution'
import {analysisHash,evaluateCase,createRevision} from '@lumina/orchestrator'
const implementation={dependencyDensity:3,technologyNovelty:3,organisationalChangeMagnitude:3,externalUncertainty:3,capabilityAlignmentScore:50,talentCapacityRatio:50,digitalMaturityIndex:50,capitalSecurityRatio:50,stakeholderAlignmentScore:50,governanceMaturityScore:50,criticalPathDependencies:0,crossFunctionalIntensity:3,culturalResistanceIndicator:3,leadershipTurnoverProbability:50,changeFatigueIndex:3}
function fixture():Draft{
 return {caseId:'case-test',title:'Capital choices',objective:'Compare two routes',currency:'GBP',budget:'100',appetite:'100',discount:'10',years:2,weights:[40,30,30,0],options:[
  {id:'first',name:'First',summary:'First route',investment:'100',cashflows:['60','60'],fit:'4',rationale:'Fits objective',evidence:'Assumed flow estimates',source:'Test case',risks:[],noRisks:true,implementation},
  {id:'second',name:'Second',summary:'Second route',investment:'150',cashflows:['100','100'],fit:'5',rationale:'Fits objective',evidence:'Assumed flow estimates',source:'Test case',risks:[{id:'risk-1',title:'Loss event',category:'market',probability:'20',impact:'100',year:'1',control:'Mitigate',reduction:'50',cost:'10',key:'loss'}],noRisks:false,implementation}
 ]}
}
describe('operational decision contract',()=>{
 it('evaluates stated cashflows, enforces capital and preserves reproducibility',()=>{
  const revision=createRevision(buildCase(fixture()),null,'Test','2026-12-20T00:00:00.000Z')
  const analysis=evaluateCase(revision.case)
  const first=analysis.alternatives.find(x=>x.optionId==='first')!
  expect(first.baseNpv).toBeCloseTo(4.1322314,6)
  expect(first.feasible).toBe(true)
  expect(analysis.alternatives.filter(x=>x.optionId==='second').every(x=>!x.feasible)).toBe(true)
  expect(analysisHash(analysis)).toBe(analysisHash(evaluateCase(revision.case)))
 })
 it('rejects missing financial inputs and undeclared risk assumptions',()=>{
  const d=fixture();d.options[0].cashflows[0]=''
  expect(()=>buildCase(d)).toThrow(/cash flow/)
  const r=fixture();r.options[0].noRisks=false
  expect(()=>buildCase(r)).toThrow(/material risks/)
 })
 it('estimates risk-adjusted cash flow after expected loss exactly once',()=>{
  const d=fixture();d.budget='200'
  const a=evaluateCase(buildCase(d))
  const raw=a.alternatives.find(x=>x.optionId==='second'&&!x.mitigated)!
  const mit=a.alternatives.find(x=>x.optionId==='second'&&x.mitigated)!
  expect(raw.residualEL).toBe(20)
  expect(raw.riskAdjustedCashflows).toEqual([-150,80,100])
  expect(mit.riskAdjustedCashflows).toEqual([-160,90,100])
 })
})

import {calendarEntry,parseFlows,stressCase,commonShock} from './decisionTools'
describe('recalibration and exchange',()=>{
 it('blocks a previously feasible route after a capital cut without changing the baseline',()=>{
 const c=buildCase(fixture())
 const {stressed,result}=stressCase(c,10,25,10)
 expect(stressed.options[0].cashflows).toEqual([54,54])
 expect(stressed.options[1].risks[0].impact).toBe(125)
 expect(result.alternatives.every(x=>!x.feasible)).toBe(true)
 expect(c.parameters.capitalBudget).toBe(100)
 expect(c.options[0].cashflows).toEqual([60,60])
 })
 it('aggregates signed amounts without silently filling gaps or converting currencies',()=>{
 const head='year,currency,amount\n'
 expect(parseFlows(head+'1,GBP,45.20\n1,GBP,-10.10\n2,GBP,9',2,'GBP')).toEqual(['35.1','9'])
 for(const bad of ['1,USD,8','1,GBP,=1','2,GBP,4','1,GBP,50'])expect(()=>parseFlows(head+bad,2,'GBP')).toThrow()
 })
 it('keeps task content inside the calendar summary',()=>{
 const s=calendarEntry({title:'One\r\nATTENDEE:fake',due:'2027-01-01',id:'test'},new Date())
 expect(s).not.toContain('\r\nATTENDEE:')
 expect(s).toContain('DTSTART;VALUE=DATE:20270101')
 })
})

it('accounts for rare events in common shock tail loss',()=>{
 const x=commonShock([{probability:0.1,reduction:0.5,impact:100},{probability:0.02,reduction:0,impact:50},{probability:0.4,reduction:0,impact:75}])
 expect(x.p95).toBe(75)
 expect(x.tailMean).toBeCloseTo(195)
})
