import {useState} from 'react'

export default function SeriesReview({id,rows}:{id:string;rows:Record<string,unknown>[]}){
 const [focus,setFocus]=useState<number|null>(null)
 const [threshold,setThreshold]=useState('')
 const [above,setAbove]=useState(true)
 const points=['worldbank','imf','eurostat'].includes(id)
 if(!points&&!['fred','ons','oecd','bls'].includes(id))return null
 const ordered=points?rows:rows.slice().reverse()
 const data=ordered.flatMap(row=>{
 const raw=row.period??row.year??row.date
 const period=typeof raw==='string'||typeof raw==='number'?String(raw):''
 const n=Number(row.value??(typeof row.ref==='string'?row.ref:'').replace('%',''))
 return period&&Number.isFinite(n)?[{period,n}]:[]
 }).slice(-24)
 if(data.length<2)return null
 const index=Math.min(focus??data.length-1,data.length-1)
 const current=data[index],prior=data[index-1]
 const max=Math.max(...data.map(x=>x.n),0),min=Math.min(...data.map(x=>x.n),0)
 const span=max-min||1
 const breach=(n:number)=>threshold.trim()!==''&&Number.isFinite(Number(threshold))&&(above?n>=Number(threshold):n<=Number(threshold))
 const count=data.filter(x=>breach(x.n)).length
 return <section className="op-result"><div className="op-section-header"><h3>{id==='ons'?'UK consumer price inflation':id==='imf'||id==='worldbank'?'Annual GDP growth':'Unemployment rate'}</h3><span>{data.length} observations</span></div>
 {id==='imf'&&<p>Includes IMF projections. Later periods may be forecasts.</p>}
 <p aria-live="polite">{current.period} · {current.n.toFixed(2)}% {prior&&' · '+(current.n>prior.n?'+':'')+(current.n-prior.n).toFixed(2)+' percentage points from '+prior.period}</p>
 <div style={{display:'flex',height:145,gap:3,background:'linear-gradient(to bottom,transparent '+max/span*100+'%,#999 0,#999 calc('+max/span*100+'% + 1px),transparent 0)'}}>
 {data.map(({n,period},i)=><button type="button" key={period} aria-label={period+' · '+n+'%'} title={period+' · '+n+'%'} aria-pressed={i===index} style={{flex:1,minWidth:0,position:'relative',border:0,padding:0,background:'transparent',cursor:'pointer'}} onClick={()=>setFocus(i)} onFocus={()=>setFocus(i)}><span style={{position:'absolute',left:0,right:0,top:(max-Math.max(n,0))/span*100+'%',height:Math.abs(n)/span*100+'%',minHeight:2,borderRadius:3,background:breach(n)?'#ffb16a':i===index?'#ecfafe':'#6ad4bf',opacity:i===index?1:.78}}/></button>)}
 </div><div className="op-section-header"><small>{data[0].period}</small><small>{data[data.length-1].period}</small></div>
 <div className="op-form2"><label>Highlight values<select value={above?'above':'below'} onChange={e=>setAbove(e.target.value==='above')}><option value="above">At or above</option><option value="below">At or below</option></select></label><label>Threshold (%)<input type="number" step="any" placeholder="Optional" value={threshold} onChange={e=>setThreshold(e.target.value)}/></label></div>
 {threshold&&<p role="status">{count} matching period{count===1?'':'s'} · {data.filter(x=>breach(x.n)).map(x=>x.period).join(', ')||'None'}</p>}
 </section>
}