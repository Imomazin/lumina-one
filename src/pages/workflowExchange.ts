import type {Task} from './WorkflowStudio'
export function workflowFile(tasks:Task[],format:'jira'|'asana'){
 const field=(x:string)=>'"'+(/^\s*[=+@-]/.test(x)?"'":'')+x.replace(/[\r\n]+/g,' ').replace(/"/g,'""')+'"'
 const header=format==='asana'?'Name,Description,Due Date':'Summary,Description,Due Date'
 return [header,...tasks.map(t=>{
 const [year,month,day]=t.due.split('-')
 return [field(t.title),field('Owner '+t.owner+' | '+t.status+' | Lumina '+t.id),format==='asana'?[month,day,year].join('/'):t.due].join(',')
 })].join('\r\n')
}
export function taskBrief(t:Task){
 return [t.title,'Owner · '+t.owner,'Due · '+t.due,'Status · '+t.status,'Lumina reference · '+t.id].join('\n')
}