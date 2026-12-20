// @vitest-environment jsdom
import {it,expect,vi,afterEach} from 'vitest'
import {render,screen,fireEvent,cleanup,waitFor} from '@testing-library/react'
import {MemoryRouter} from 'react-router-dom'
import Opportunities from './Opportunities'
import {readEntry} from './business'
import type {Project} from './EnterpriseWorkspace'
afterEach(cleanup)
const row={ref:'ref-1',title:'Analysis services',buyer:'Test buyer',status:'active',deadline:'2099-04-10T10:00:00Z',notice:'https://www.contractsfinder.service.gov.uk/Notice/test',amount:500000,currency:'GBP',ocid:'ocds-test'}
function mount(rows:unknown[],projects:Project[]=[]){
 const save=vi.fn((_p:Project)=>Promise.resolve(true))
 render(<MemoryRouter><Opportunities projects={projects} organisation="QA" rows={rows as Record<string,unknown>[]} save={save} locked={false} source="https://www.contractsfinder.service.gov.uk/" at="2026-12-20T00:00:00Z"/></MemoryRouter>)
 return save
}
it('keeps expired and cancelled notices out of the opportunity form',()=>{
 mount([{...row,deadline:'2020-01-01T00:00:00Z'},{...row,ref:'ref-2',status:'cancelled'}])
 expect(screen.queryByText('Review as opportunity')).toBeNull()
})
it('stores the bid separately from the advertised value and preserves the notice',async()=>{
 const save=mount([row])
 fireEvent.click(screen.getByText('Review as opportunity'))
 for(const [field,value] of [['Owner','QA'],['Estimated bid value','100'],['Win probability (%)','30'],['Review date','2099-04-01']]){
 fireEvent.change(screen.getByLabelText(field),{target:{value}})
 }
 fireEvent.click(screen.getByText('Save opportunity and evidence'))
 await waitFor(()=>expect(save).toHaveBeenCalledTimes(1))
 const project=save.mock.calls[0][0]
 expect(readEntry(project)?.amount).toBe(10000)
 expect(project.evidence[0].notes).toContain('500000')
 expect(project.evidence[0].url).toBe(row.notice)
})