import {useEffect,useRef,useState} from 'react'
import {Pause,Play} from 'lucide-react'
export type PrismId='strategy'|'risk'|'finance'
export function Prism({id}:{id:PrismId}){
 const svg=useRef<SVGSVGElement>(null)
 const [motion,toggle]=useState(()=>!window.matchMedia('(prefers-reduced-motion: reduce)').matches&&sessionStorage.getItem('lumina.motion')!=='off')
 useEffect(()=>{
 const el=svg.current
 if(!el)return
 const faces=el.querySelectorAll('polygon')
 let frame=0,last=-100
 const draw=(t:number)=>{
 if(motion)frame=requestAnimationFrame(draw)
 if(t-last<35)return
 last=t
 const a=t/4500+.45
 const point=(i:number,r:number,h:number)=>{
 const x=r*Math.cos(i*Math.PI/4+a),z=r*Math.sin(i*Math.PI/4+a)
 const tilt=.28+.09*Math.sin(a*2),scale=440/(440-z)
 return {xy:[130+x*scale,130+(h*Math.cos(tilt)-z*Math.sin(tilt))*scale].join(','),z}
 }
 const mesh=[]
 for(let i=0;i<8;i++){
 const a=point(i,49,-55),b=point(i+1,49,-55),c=point(i,83,-14),d=point(i+1,83,-14),tip=point(0,0,93)
 for(const pts of [[a,b,c],[b,c,d],[c,d,tip]])mesh.push({pts,z:pts.reduce((v,p)=>v+p.z,0)/3})
 }
 mesh.sort((x,y)=>x.z-y.z).forEach(({pts,z},i)=>{
 faces[i].setAttribute('points',pts.map(p=>p.xy).join(' '))
 faces[i].setAttribute('fill-opacity',String(.1+.34*Math.pow(Math.cos(z/29+a),4)))
 })
 }
 draw(0)
 const observer=new IntersectionObserver(entries=>{cancelAnimationFrame(frame);if(motion&&entries[0].isIntersecting)frame=requestAnimationFrame(draw)})
 observer.observe(el)
 return()=>{cancelAnimationFrame(frame);observer.disconnect()}
 },[motion])
 return <div className="prism-art" data-engine={id} data-motion={motion}>
 <svg ref={svg} aria-hidden="true" viewBox="0 0 260 260" fill="currentColor" stroke="currentColor" strokeWidth=".9">
 <circle cx="130" cy="130" r="117" fill="none" strokeOpacity=".4" strokeDasharray="1 6"/><circle cx="130" cy="130" r="102" fill="none" strokeOpacity=".4"/>
 {Array.from({length:24},(_,i)=><polygon key={i}/>)}</svg>
 <button type="button" aria-label={motion?'Pause animation':'Play animation'} onClick={()=>{sessionStorage.setItem('lumina.motion',motion?'off':'on');toggle(!motion)}}>{motion?<Pause size={15}/>:<Play size={15}/>}</button></div>
}