import {capture,restore} from './checkpoints'
// @vitest-environment jsdom
import {it,expect,vi,afterEach} from 'vitest'
import {render,screen,fireEvent,cleanup} from '@testing-library/react'
import Risk from './RiskStudio'
import Finance from './FinancialStudio'
import Strategy from './StrategicIntelligence'
vi.mock('../store/strategyStore',()=>({useStrategyStore:()=>undefined}))
vi.mock('../auth/OrganisationContext',()=>({useOrganisation:()=>({scope:'demo'})}))
afterEach(()=>{cleanup();sessionStorage.clear()})
it('sets both residual axes and retains the assessment on remount',()=>{
 const view=render(<Risk/>)
 fireEvent.click(screen.getByLabelText('Likelihood 2, impact 3'))
 expect(screen.getByText('Within tolerance')).toBeTruthy()
 view.unmount()
 render(<Risk/>)
 expect(screen.getByLabelText('Likelihood 2, impact 3').getAttribute('aria-pressed')).toBe('true')
})
it('restores the saved comparison after a revenue shock',()=>{
 render(<Finance/>)
 fireEvent.click(screen.getByText('Set comparison case'))
 fireEvent.click(screen.getByRole('button',{name:/^−30%/}))
 expect(screen.getByRole('button',{name:/^−30%/}).getAttribute('aria-pressed')).toBe('true')
 fireEvent.click(screen.getByText('Restore comparison case'))
 expect(screen.getByRole('button',{name:/^No shock/}).getAttribute('aria-pressed')).toBe('true')
})
it('displays tied alternatives and applies a market weight',()=>{
 render(<Strategy/>)
 for(const name of ['North','South']){
 fireEvent.change(screen.getByLabelText('Opportunity'),{target:{value:name}})
 fireEvent.change(screen.getByLabelText('Supporting evidence'),{target:{value:'Observation'}})
 fireEvent.click(screen.getByText('Add opportunity'))
 }
 expect(screen.getAllByText('North / South')).toHaveLength(6)
 fireEvent.click(screen.getByRole('button',{name:/^80% market/}))
 expect(screen.getByRole('button',{name:/^80% market/}).getAttribute('aria-pressed')).toBe('true')
})

for(const [pillar,Model] of [['strategy',Strategy],['risk',Risk],['finance',Finance]] as const){
 it('round trips '+pillar+' and rejects cross-scenario and malformed versions',()=>{
 const target={workspace:'demo',pillar,scenario:null}
 const view=render(<Model/>)
 for(const [field,value] of [['memo','Decision A'],['sources',['Source A']]] as const)sessionStorage.setItem(JSON.stringify(['lumina.pillar.1','demo',null,pillar+'.'+field]),JSON.stringify(value))
 const saved=capture(target)
 view.unmount()
 sessionStorage.clear()
 expect(()=>restore({...target,scenario:'another'},saved)).toThrow()
 expect(()=>restore(target,JSON.stringify({version:1,pillar,scenario:null,values:{}}))).toThrow()
 expect(sessionStorage.length).toBe(0)
 restore(target,saved)
 expect(capture(target)).toBe(saved)
 expect(()=>capture({...target,workspace:'other'})).toThrow()
 })
}
