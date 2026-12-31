export type SimulationInput={revenue:number;growth:number;costRatio:number;growthVol:number;costVol:number;correlation:number;years:number;discount:number;investment:number;seed:number;paths:number}
export const defaults:SimulationInput={revenue:100,growth:12,costRatio:72,growthVol:8,costVol:6,correlation:-0.3,years:5,discount:10,investment:70,seed:2026,paths:4000}
const clamp=(v:number,min:number,max:number)=>Math.min(max,Math.max(min,v))
function generator(seed:number){let s=seed>>>0;return()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return (s+0.5)/4294967296}}
function normal(rand:()=>number){return Math.sqrt(-2*Math.log(rand()))*Math.cos(2*Math.PI*rand())}
const percentile=(sorted:number[],p:number)=>{const i=(sorted.length-1)*p,k=Math.floor(i);return sorted[k]+(sorted[Math.min(k+1,sorted.length-1)]-sorted[k])*(i-k)}
export function normaliseInput(v:SimulationInput):SimulationInput{
 const n=(x:number,def:number,min:number,max:number)=>clamp(Number.isFinite(x)?x:def,min,max)
 return {revenue:n(v.revenue,100,1,10000),growth:n(v.growth,12,-35,60),costRatio:n(v.costRatio,72,20,120),growthVol:n(v.growthVol,8,0,40),costVol:n(v.costVol,6,0,30),correlation:n(v.correlation,-.3,-.95,.95),years:Math.round(n(v.years,5,1,10)),discount:n(v.discount,10,0,35),investment:n(v.investment,70,0,50000),seed:Math.round(n(v.seed,2026,1,2147483647)),paths:Math.round(n(v.paths,4000,100,10000))}
}
export function deterministicNpv(v:SimulationInput){
 const x=normaliseInput(v);let total=-x.investment,revenue=x.revenue
 for(let year=1;year<=x.years;year++){total+=revenue*(1-x.costRatio/100)/(1+x.discount/100)**year;revenue*=1+x.growth/100}
 return total
}
/** Annual growth and cost-ratio shocks are correlated within years; independent between years.
    NPV is a simplified discounted operating cash-flow proxy, not a valuation. */
export function simulateUncertainty(input:SimulationInput){
 const x=normaliseInput(input),rand=generator(x.seed),totals:number[]=[],yearly=Array.from({length:x.years},()=>[] as number[])
 let losses=0
 for(let i=0;i<x.paths;i++){
  let revenue=x.revenue,npv=-x.investment
  for(let y=0;y<x.years;y++){
   const a=normal(rand),b=normal(rand),growth=clamp(x.growth+x.growthVol*a,-90,150),ratio=clamp(x.costRatio+x.costVol*(x.correlation*a+Math.sqrt(1-x.correlation*x.correlation)*b),0,180)
   if(y>0)revenue*=1+growth/100
   const cash=revenue*(1-ratio/100);yearly[y].push(cash);npv+=cash/(1+x.discount/100)**(y+1)
  }
  totals.push(npv);if(npv<0)losses++
 }
 totals.sort((a,b)=>a-b)
 const min=totals[0],max=totals[totals.length-1],span=Math.max(max-min,1),bins=Array.from({length:24},(_,i)=>({low:min+i*span/24,high:min+(i+1)*span/24,count:0}))
 for(const n of totals)bins[Math.min(23,Math.floor((n-min)/span*24))].count++
 const p05=percentile(totals,.05)
 const base=deterministicNpv(x)
 const factors=[{name:'Growth',key:'growth' as const,range:5},{name:'Cost ratio',key:'costRatio' as const,range:5},{name:'Discount rate',key:'discount' as const,range:3},{name:'Initial investment',key:'investment' as const,range:Math.max(x.investment*.2,5)},{name:'Starting revenue',key:'revenue' as const,range:x.revenue*.15}]
 const sensitivity=factors.map(f=>{const a=deterministicNpv({...x,[f.key]:x[f.key]-f.range}),b=deterministicNpv({...x,[f.key]:x[f.key]+f.range});return {name:f.name,low:Math.min(a,b)-base,high:Math.max(a,b)-base,delta:f.range}}).sort((a,b)=>(b.high-b.low)-(a.high-a.low))
 return {input:x,base,mean:totals.reduce((a,b)=>a+b,0)/totals.length,p05,p50:percentile(totals,.5),p95:percentile(totals,.95),lossProbability:losses/x.paths,tailMean:totals.slice(0,Math.max(1,Math.ceil(x.paths*.05))).reduce((a,b)=>a+b,0)/Math.max(1,Math.ceil(x.paths*.05)),bins,yearly:yearly.map((ys,i)=>{ys.sort((a,b)=>a-b);return {year:i+1,p05:percentile(ys,.05),p50:percentile(ys,.5),p95:percentile(ys,.95)}}),sensitivity}
}
