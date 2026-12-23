import {useState} from 'react'
import {Link} from 'react-router-dom'
import {readEntry,yearly} from './business'
import type {Project} from './EnterpriseWorkspace'
export default function CashHistory({projects,currency,years,apply}:{projects:Project[];currency:string;years:number;apply:(values:string[],label:string)=>void}){
 const [first,setFirst]=useState(new Date().getFullYear()-years+1)
 const rows=projects.flatMap(p=>{const entry=readEntry(p);return entry?[entry]:[]})
 const values=yearly(rows,currency,first,years)
 return <details><summary>Use historical cash from the business register</summary>
 <label>First calendar year<input type="number" min={1900} max={9999-years} value={first||''} onChange={e=>setFirst(Number(e.target.value))}/></label>
 <p>{values.map((x,i)=>String(first+i)+' · '+(x?currency+' '+x:'No records')).join(' / ')}</p>
 <p>Use annual receipts less payments as a starting assumption. Review for exceptional items and losses already included. Years without records must be entered manually.</p>
 <div className="op-actions"><button className="op-secondary" type="button" disabled={!values.some(Boolean)} onClick={()=>apply(values,'Business register · '+currency+' '+first+' to '+(first+years-1))}>Replace forecast with these amounts</button><Link to="/app/business">Open register</Link></div></details>
}