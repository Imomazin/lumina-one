import {DecisionCase} from '@lumina/contracts'
import {evaluateCase} from '@lumina/orchestrator'

export function stressCase(c:DecisionCase, haircut:number, shock:number, capital:number) {
 if([haircut,shock,capital].some(v=>!Number.isFinite(v)||v<0||v>100))throw Error('Use percentages from 0 to 100.')
 const stressed=DecisionCase.parse({...c,parameters:{...c.parameters,capitalBudget:c.parameters.capitalBudget*(1-capital/100)},
 options:c.options.map(o=>({...o,cashflows:o.cashflows.map(x=>x-Math.abs(x)*haircut/100),risks:o.risks.map(r=>({...r,impact:r.impact*(1+shock/100)}))}))})
 return {stressed,result:evaluateCase(stressed)}
}
export function parseFlows(raw:string,years:number,currency:string){
 const lines=raw.replace(/^\uFEFF/,'').trim().split(/\r?\n/).map(l=>l.split(',').map(v=>v.trim().replace(/^"([^"]*)"$/,'$1')))
 if(lines.length<2||lines.length>10001||lines[0].join(',').toLowerCase()!=='year,currency,amount')throw Error('Use the template with up to 10,000 data rows.')
 const totals=Array<number>(years).fill(0),seen=new Set<number>()
 for(const [i,row] of lines.slice(1).entries()){
  const [y,code,v]=row,n=Number(y)
  if(row.length!==3||!/^\d+$/.test(y)||n<1||n>years||code!==currency||! /^-?\d+(\.\d{1,2})?$/.test(v)||Math.abs(Number(v))>1e12)throw Error('Invalid year, currency or amount on line '+(i+2)+'.')
  totals[n-1]+=Math.round(Number(v)*100)
  if(!Number.isSafeInteger(totals[n-1]))throw Error('Total exceeds precision limit.')
  seen.add(n)
 }
 if(seen.size!==years)throw Error('Include every forecast year, using zero for a year without transactions.')
 return totals.map(x=>String(x/100))
}
export function calendarEntry(t:{id:string;title:string;due:string},now:Date){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(t.due)||!/^[a-zA-Z0-9-]+$/.test(t.id))throw Error('Invalid task details.')
 const summary=t.title.replace(/[\r\n]+/g,' ').replace(/[\\,;]/g,x=>'\\'+x)
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Lumina ONE//Actions//EN','BEGIN:VEVENT','UID:'+t.id+'@lumina.ambidexters.com','DTSTAMP:'+now.toISOString().replace(/[-:]/g,'').split('.')[0]+'Z','DTSTART;VALUE=DATE:'+t.due.replace(/-/g,''),'SUMMARY:'+summary,'BEGIN:VALARM','TRIGGER:-P1D','ACTION:DISPLAY','DESCRIPTION:Action due tomorrow','END:VALARM','END:VEVENT','END:VCALENDAR','']
 return lines.map(line=>{let out='',len=0;for(const ch of line){const size=new TextEncoder().encode(ch).length;if(len+size>74){out+='\r\n ';len=1}out+=ch;len+=size}return out}).join('\r\n')
}

// One common uniform variate drives every event across the horizon.
// Integrate the top 5% of the resulting loss distribution exactly.
export function commonShock(lines: {probability:number;reduction:number;impact:number}[]){
 let p95=0,tailMean=0
 for(const line of lines){
  const p=line.probability*(1-line.reduction)
  if(p>0.05+1e-12)p95+=line.impact
  tailMean+=line.impact*Math.min(1,p/0.05)
 }
 return {p95,tailMean}
}
