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
  fill(/^Owner/,'Alex')
  fill(/^Review date/,'2098-01-01')
  fireEvent.click(screen.getByText('Start action'))
  fireEvent.click(await screen.findByText(/^Open · Service/))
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
