// @vitest-environment jsdom
import {expect,it} from 'vitest'
import {fireEvent,render,screen,waitFor} from '@testing-library/react'
import {useState} from 'react'
import type {Project} from './EnterpriseWorkspaceData'
import type {PillarVersion} from '../core/pillarOutputs'
import {startPlan,reviewPlan} from '../core/corrections'
import {Corrections} from './Corrections'

it('assigns, retests and closes a capability gap with both evidence references',async()=>{
  const version={provenance:{name:'Pilot',savedAt:'2026-01-01',evidenceId:'v1'},output:{pillar:'strategy',diagnosis:{capabilityGaps:[{area:'Service',name:'Training',gap:3}]}}} as unknown as PillarVersion
  function Harness(){
    const [records,set]=useState<Project[]>([])
    return <Corrections records={records} scenario={null} pillar="strategy" version={version} organisation="Test" actor="Reviewer" disabled={false} save={p=>{set([p]);return Promise.resolve(true)}}/>
  }
  render(<Harness/>)
  const fill=(label:RegExp,value:string)=>fireEvent.change(screen.getByLabelText(label),{target:{value}})
  fireEvent.click(screen.getByText(/Review suggested/))
  expect(screen.queryByText('5. Approve')).toBeNull()
  fill(/^Likely cause/,'New staff start without service training')
  fill(/^Evidence for the cause/,'Onboarding log March')
  const effects=screen.getAllByLabelText(/^Expected effect/)
  fireEvent.change(effects[0],{target:{value:'Gap closes within one quarter'}})
  fireEvent.change(screen.getAllByLabelText(/^Main risk/)[0],{target:{value:'Trainer availability'}})
  fireEvent.change(effects[1],{target:{value:'Gap stays at 3'}})
  fireEvent.change(screen.getAllByLabelText(/^Main risk/)[1],{target:{value:'Customer complaints continue'}})
  fireEvent.click(screen.getByLabelText(/^Option 1: Run a pilot/))
  fill(/^Why this option/,'Cheapest test of the cause')
  fill(/^Owner/,'Alex')
  fill(/^Review date/,'2098-01-01')
  fill(/^Role/,'Service director')
  const approve=screen.getByText('Approve and start action')
  expect(approve.hasAttribute('disabled')).toBe(true)
  expect(screen.getByText(/Success means moving Service \/ Training gap \(points\) from 3 to 0/)).toBeTruthy()
  fireEvent.click(screen.getByLabelText(/^I have authority/))
  fireEvent.click(approve)
  fireEvent.click(await screen.findByText(/^Open · Service/))
  expect(screen.getByText('Approved and assigned. No measured result yet.')).toBeTruthy()
  expect(screen.getByText(/Reviewer, Service director/)).toBeTruthy()
  fill(/^Observed/,'1')
  fill(/^What changed/,'Test A')
  fill(/^Revised/,'Repeat pilot')
  fill(/^Next review/,'2099-01-01')
  fireEvent.click(screen.getByText('Record review and keep open'))
  fireEvent.click(await screen.findByText(/^Retest · Service/))
  fill(/^Observed/,'0')
  fill(/^What changed/,'Test B')
  fireEvent.click(screen.getByText('Record result and close'))
  await waitFor(()=>expect(screen.getByText(/^Reported met · Service/)).toBeTruthy())
  expect(screen.getByText('Test A')).toBeTruthy()
  expect(screen.getByText('Test B')).toBeTruthy()
  expect(screen.getByText('0 suggested · 0 open · 1 targets reported met')).toBeTruthy()
})

it('reserves team verification for a second editor with evidence',()=>{
  const created=startPlan({pillar:'risk',source:'Pilot',version:'v2',metric:'Risk score',baseline:12,target:9,owner:'QA',action:'Retest',due:'2099-01-01',reviews:[]},null,'Test','2026-12-23')
  const record:Project={...reviewPlan(created,{actual:8,evidence:'Test C',reviewer:'Owner',at:'2026-12-23',next:'',due:'2099-01-01'}),reviewState:'Pending',reporter:'a',status:'Active'}
  let result:Project|undefined
  const panel=(account:string)=><Corrections team records={[record]} account={account} scenario={null} pillar="risk" organisation="Test" actor="QA" disabled={false} save={p=>{result=p;return Promise.resolve(true)}}/>
  const view=render(panel('a'))
  fireEvent.click(screen.getByText(/^Awaiting verification · Risk score/))
  expect(screen.queryByText('Verify and close')).toBeNull()
  view.rerender(panel('b'))
  const verify=screen.getByText('Verify and close')
  expect(verify.hasAttribute('disabled')).toBe(true)
  fireEvent.change(screen.getByLabelText(/^Independent assessment/),{target:{value:'Matched control test'}})
  fireEvent.click(verify)
  expect(result?.decision).toEqual({state:'Verified',note:'Matched control test'})
})

it('saves nothing when doing nothing is recommended',()=>{
  const version={provenance:{name:'Pilot',savedAt:'2026-01-01',evidenceId:'v1'},output:{pillar:'strategy',diagnosis:{capabilityGaps:[{area:'Service',name:'Training',gap:3}]}}} as unknown as PillarVersion
  let saved=0
  render(<Corrections records={[]} scenario={null} pillar="strategy" version={version} organisation="Test" actor="Reviewer" disabled={false} save={()=>{saved++;return Promise.resolve(true)}}/>)
  const fill=(label:RegExp,value:string)=>fireEvent.change(screen.getByLabelText(label),{target:{value}})
  fireEvent.click(screen.getByText(/Review suggested/))
  fill(/^Likely cause/,'Cause')
  fill(/^Evidence for the cause/,'Ref')
  screen.getAllByLabelText(/^Expected effect/).forEach(e=>fireEvent.change(e,{target:{value:'Effect'}}))
  screen.getAllByLabelText(/^Main risk/).forEach(e=>fireEvent.change(e,{target:{value:'Risk'}}))
  fireEvent.click(screen.getByLabelText(/^Option 2: Take no action/))
  fill(/^Why this option/,'Gap is small')
  expect(screen.getByText(/nothing will be saved/)).toBeTruthy()
  expect(screen.queryByText('Approve and start action')).toBeNull()
  expect(saved).toBe(0)
})
