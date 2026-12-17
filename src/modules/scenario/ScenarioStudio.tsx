import { useState } from 'react'
import { Activity, Download, Globe, ArrowUpRight } from 'lucide-react'

export default function ScenarioStudio() {
 const [country,setCountry]=useState('GBR')
 const [metric,setMetric]=useState('NY.GDP.MKTP.KD.ZG')
 const metrics=[{id:'NY.GDP.MKTP.KD.ZG',name:'Real GDP growth',unit:'%'},{id:'FP.CPI.TOTL.ZG',name:'Consumer inflation',unit:'%'},{id:'SL.UEM.TOTL.ZS',name:'Unemployment',unit:'%'},{id:'NE.TRD.GNFS.ZS',name:'Trade as share of GDP',unit:'%'},{id:'FR.INR.LEND',name:'Lending interest rate',unit:'%'}]
 const countries=[['GBR','United Kingdom'],['USA','United States'],['DEU','Germany'],['ARE','United Arab Emirates'],['NGA','Nigeria'],['ZAF','South Africa'],['IND','India'],['CHN','China'],['WLD','World']]
 const [evidenceKey,setEvidenceKey]=useState('')
 const [revenue,setRevenue]=useState(100)
 const [growth,setGrowth]=useState(8)
 const [shock,setShock]=useState(15)
 const [margin,setMargin]=useState(22)
 const [indicator,setIndicator]=useState<{year:string;value:number}[]>([])
 const [status,setStatus]=useState('')
 const [loading,setLoading]=useState(false)
 const rows=Array.from({length:6},(_,year)=>({year,baseline:revenue*(1+growth/100)**year,disrupted:revenue*(1+growth/100)**year*(year?1-shock/100:1),upside:revenue*(1+(growth+5)/100)**year}))
 const last=rows[5]
 const max=Math.max(...rows.map(r=>Math.max(r.baseline,r.disrupted,r.upside)),1)*1.1
 async function loadIndicator(){
  setLoading(true);setStatus('');setIndicator([]);setEvidenceKey(country+'/'+metric)
  try{
   const response=await fetch('https://api.worldbank.org/v2/country/'+country+'/indicator/'+metric+'?format=json&per_page=20')
   if(!response.ok) throw new Error('HTTP '+response.status)
   const data=await response.json()
   if(!Array.isArray(data[1])) throw new Error('Unexpected data')
   const values=data[1].filter((x:{value:unknown})=>typeof x.value==='number').map((x:{date:string;value:number})=>({year:x.date,value:x.value}))
   setIndicator(values);setStatus(values.length?'Retrieved '+new Date().toISOString():'No observations returned')
  }catch{setStatus('World Bank unavailable. Try again later.')}finally{setLoading(false)}
 }
 function exportScenario(){
  const blob=new Blob([JSON.stringify({schemaVersion:1,engine:'scenario',createdAt:new Date().toISOString(),units:'GBP millions',assumptions:{revenue,growth,shock,margin},rows,evidence:{source:'World Bank',series:evidenceKey,status,indicator},note:'GDP observations are contextual evidence, not automatic forecast inputs.'},null,2)],{type:'application/json'})
  const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='lumina-scenario.json';a.click();URL.revokeObjectURL(url)
 }
 return <main className="min-h-screen bg-[#08111e] text-slate-100 p-5 md:p-10">
 <header className="relative overflow-hidden rounded-3xl border border-slate-700 p-8 md:p-12 mb-8" style={{background:'radial-gradient(ellipse at 85% 0%, #214f75, transparent 65%), #101c2c'}}>
 <div className="text-xs tracking-[.3em] text-sky-300">LUMINA ONE / STRATEGIC LABORATORY</div><h1 className="text-4xl md:text-6xl font-light mt-4">Scenario Intelligence</h1><p className="text-slate-300 mt-4 max-w-2xl">Explore alternative futures, quantify disruption and retain the assumptions behind each outcome.</p>
 <button onClick={exportScenario} className="mt-6 inline-flex gap-2 items-center rounded-lg bg-sky-200 text-slate-950 px-4 py-3"><Download size={18}/> Export scenario evidence</button></header>
 <div className="grid md:grid-cols-3 gap-4 mb-6">{[['Baseline year 5',last.baseline],['Disrupted year 5',last.disrupted],['Operating profit at risk',(last.baseline-last.disrupted)*margin/100]].map(([label,value])=><section key={label} className="border border-slate-700 rounded-2xl p-5 bg-[#101c2c]"><p className="text-slate-400 text-sm">{label}</p><p className="text-3xl mt-2 tabular-nums">£{Number(value).toFixed(1)}m</p></section>)}</div>
 <div className="grid lg:grid-cols-[300px_1fr] gap-6"><section className="border border-slate-700 rounded-2xl p-6"><h2 className="flex gap-2 items-center text-lg mb-6"><Activity size={20}/> Assumptions</h2>
 {([{label:'Revenue (£m)',value:revenue,min:1,max:500,set:setRevenue},{label:'Annual growth (%)',value:growth,min:-20,max:30,set:setGrowth},{label:'Disruption (%)',value:shock,min:0,max:80,set:setShock},{label:'Operating margin (%)',value:margin,min:0,max:60,set:setMargin}]).map(f=><label key={f.label} className="block mb-6"><span className="flex justify-between text-sm">{f.label}<span>{f.value}</span></span><input className="w-full accent-sky-400 mt-3" type="range" min={f.min} max={f.max} value={f.value} onChange={e=>f.set(Number(e.target.value))}/></label>)}</section>
 <section className="border border-slate-700 rounded-2xl p-6"><h2 className="text-lg">Revenue trajectories</h2><p className="text-sm text-slate-400">Deterministic scenarios, not probability forecasts. Upside assumes five additional growth percentage points.</p><svg role="img" aria-label="Five year revenue trajectories" viewBox="0 0 640 290" className="w-full mt-4">
 {[0,.25,.5,.75,1].map(t=><g key={t}><line x1="65" x2="620" y1={245-t*220} y2={245-t*220} stroke="#334155"/><text x="55" y={249-t*220} fill="#94a3b8" fontSize="11" textAnchor="end">{Math.round(max*t)}</text></g>)}
 {(['baseline','disrupted','upside'] as const).map((key,i)=><polyline key={key} points={rows.map(r=>[65+r.year*110,245-r[key]/max*220].join(',')).join(' ')} fill="none" stroke={['#7dd3fc','#fbbf24','#6ee7b7'][i]} strokeWidth="3"/>)}
 {rows.map(r=><text key={r.year} x={65+r.year*110} y="270" fill="#94a3b8" fontSize="12" textAnchor="middle">Y{r.year}</text>)}</svg><div className="flex flex-wrap gap-4 text-sm"><span className="text-sky-300">Baseline</span><span className="text-amber-300">Disruption</span><span className="text-emerald-300">Upside</span></div></section></div>
 <section className="mt-6 border border-slate-700 rounded-2xl p-6"><h2 className="flex gap-2 items-center text-xl"><Globe size={22}/> External intelligence</h2><p className="text-slate-400 mt-2">Compare economic conditions across markets using World Bank indicators. Contextual evidence only.</p><div className="grid sm:grid-cols-2 gap-4 mt-5"><label>Market<select disabled={loading} value={country} onChange={e=>{setCountry(e.target.value);setIndicator([]);setStatus('');setEvidenceKey('')}} className="block w-full bg-slate-800 border border-slate-600 p-3 rounded-lg mt-2">{countries.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label><label>Indicator<select disabled={loading} value={metric} onChange={e=>{setMetric(e.target.value);setIndicator([]);setStatus('');setEvidenceKey('')}} className="block w-full bg-slate-800 border border-slate-600 p-3 rounded-lg mt-2">{metrics.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select></label></div><button disabled={loading} onClick={loadIndicator} className="mt-4 px-4 py-2 rounded-lg border border-sky-500 text-sky-200 disabled:opacity-50">{loading?'Retrieving…':'Retrieve World Bank data'}</button><p role="status" className="mt-3 text-sm">{status}</p>{indicator.length>0&&<svg viewBox="0 0 640 220" role="img" aria-label="Historical indicator trend" className="w-full mt-6">{(()=>{const series=[...indicator].reverse();const low=Math.min(0,...series.map(x=>x.value)),high=Math.max(1,...series.map(x=>x.value));const y=(v:number)=>190-(v-low)/(high-low)*160;const x=(i:number)=>40+i*560/Math.max(1,series.length-1);return <><line x1="40" x2="600" y1={y(0)} y2={y(0)} stroke="#64748b"/><polyline fill="none" stroke="#6ee7b7" strokeWidth="3" points={series.map((p,i)=>x(i)+','+y(p.value)).join(' ')}/>{series.map((p,i)=><circle key={p.year} cx={x(i)} cy={y(p.value)} r="4" fill="#6ee7b7"><title>{p.year}: {p.value.toFixed(2)}%</title></circle>)}<text x="40" y="210" fill="#94a3b8" fontSize="12">{series[0].year}</text><text x="600" y="210" textAnchor="end" fill="#94a3b8" fontSize="12">{series[series.length-1].year}</text></>})()}</svg>}<div className="grid grid-cols-2 md:grid-cols-6 gap-3 mt-4">{indicator.map(x=><div key={x.year} className="bg-slate-800 rounded-lg p-3"><div className="text-slate-400 text-xs">{x.year}</div><div>{x.value.toFixed(2)}%</div></div>)}</div><a href={"https://data.worldbank.org/indicator/"+metric} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 mt-4 text-sky-300 text-sm">Indicator methodology <ArrowUpRight size={14}/></a></section>
 </main>
}
