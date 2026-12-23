import {expect,it} from 'vitest'
import {workflowFile} from './workflowExchange'
import type {Task} from './WorkflowStudio'
const t:Task={id:'task1',title:'=SUM("test")',owner:'Team',due:'2026-12-22',scenarioId:null,status:'Open'}
it('formats external work items and escapes formulas',()=>{
 const jira=workflowFile([t],'jira')
 expect(jira).toContain('Summary,Description,Due Date')
 expect(jira).toContain("'=SUM")
 expect(jira).toContain('2026-12-22')
 expect(workflowFile([t],'asana')).toContain('12/22/2026')
})
