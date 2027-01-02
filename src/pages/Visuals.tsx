type Option={id:string;name:string;capability:number;feasibility:number;attractiveness:number}
export function Ranking({items,weight,select,active}:{items:Option[];weight:number;select:(s:string)=>void;active:string}){
 const y=(n:number)=>201-42*(n-1)
 const score=(o:Option,w:number)=>(o.capability+o.feasibility)/2*(1-w/100)+o.attractiveness*w/100
 const colours=['#d5b4ff','#6becd0','#ffbd74','#8dbaff','#ff97b4']
 const left=items.find(v=>v.id===active)??items[0]
 const crossings=items.flatMap(o=>{
 const d=score(o,0)-score(left,0),end=score(o,100)-score(left,100)
 if(d*end>=0)return []
 return [{name:o.name,at:100*d/(d-end)}]
 }).sort((a,b)=>Math.abs(a.at-weight)-Math.abs(b.at-weight))
 return <div className="pv-rank">
 <svg viewBox="0 0 600 245" role="img" aria-label="Opportunity scores as market weight increases from zero to one hundred per cent">
 {[1,2,3,4,5].map(v=><g key={v}><path d={'M30 '+y(v)+'h540'} stroke="#ffffff22"/><text x="8" y={y(v)+4}>{v}</text></g>)}
 {[0,20,40,60,80,100].map(w=><text key={w} x={30+w*5.4} y="227" textAnchor="middle">{w}%</text>)}
 <path d={'M'+(30+5.4*weight)+' 16v190'} stroke="white" strokeDasharray="4 4"/>
 {items.map((o,i)=><g key={o.id} stroke={colours[i%5]} opacity={left===o?1:.65}><line className="pv-trace" pathLength="1" x1="30" x2="570" y1={y(score(o,0))} y2={y(score(o,100))} strokeWidth={left===o?4:2}/><circle cx={30+5.4*weight} cy={y(score(o,weight))} r={left===o?7:4} fill="#181526" strokeWidth="3"><title>{o.name} · {score(o,weight).toFixed(2)}</title></circle></g>)}
 </svg><div>{items.map((o,i)=><button key={o.id} aria-pressed={left===o} onClick={()=>select(o.id)}><i style={{background:colours[i%5]}}/>{o.name} · {score(o,weight).toFixed(2)}</button>)}
 <p>{crossings.length?left.name+' and '+crossings[0].name+' switch order at '+crossings[0].at.toFixed(1)+'% market weight.':'The selected option does not switch order with another inside this range.'}</p></div></div>
}
export function Exposure({before,after,limit}:{before:number;after:number;limit:number}){
 return <div className="pv-risk">{[['Inherent',before],['Residual',after]].map(([name,n])=><div key={name}>{name} · {n}/25<div><i style={{width:Number(n)*4+'%',background:Number(n)>limit?'#fe9183':'#5bddc0'}}/><span style={{left:limit*4+'%'}}/></div></div>)}<small>White line · tolerance {limit}</small></div>
}
export function Bridge({initial,flows,tail}:{initial:number;flows:number[];tail:number|null}){
 let total=0
 const bars=[-initial,...flows,...(tail===null?[]:[tail])].map((value,i)=>{const start=total;total+=value;return {name:i===0?'Outlay':i===6?'Terminal':'Y'+i,start,end:total,value}})
 bars.push({name:tail===null?'5y NPV':'NPV',start:0,end:total,value:total})
 const min=Math.min(0,...bars.map(b=>b.end)),max=Math.max(0,...bars.map(b=>b.end))
 const y=(n:number)=>181-(n-min)/(max-min||1)*148
 return <div className="pv-flow" tabIndex={0} role="region" aria-label="Discounted cash flows"><h3>Discounted cash flows · £m</h3>
 <svg viewBox="0 0 720 224" role="img" aria-label="Valuation waterfall from initial investment to net present value">
 <path stroke="#ffffff66" d={'M0 '+y(0)+'H720'}/>
 {bars.map(({name,start,end,value},j)=>{const top=Math.min(y(start),y(end)),bottom=Math.max(y(start),y(end)),last=j===bars.length-1
 return <g key={name} transform={'translate('+(j*90+45)+' 0)'}>{!last&&<path stroke="#ffffff55" strokeDasharray="3 3" d={'M27 '+y(end)+'h36'}/>}
 <rect x="-27" y={top} width="54" rx="3" height={Math.max(1,bottom-top)} fill={value<0?'#ff978c':last?'#ffe4ad':'#65cdbe'}/>
 <text textAnchor="middle" y={value<0?bottom+15:top-8}>{value.toFixed(1)}</text><text textAnchor="middle" y="218">{name}</text></g>})}</svg>
 <p>{tail===null?'Terminal value excluded because discount rate must exceed terminal growth.':total>0&&total-tail<0?'The project requires cash flows beyond year five to produce a positive NPV.':'Each annual contribution is discounted to today’s value.'}</p></div>
}