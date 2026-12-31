import { useEffect, useRef } from 'react'
import { useTheme } from '../modules/risk/contexts/ThemeContext'
type Row = {year:number; profit:number; revenue:number}
export function ProjectionGraph({base,alternative}:{base:Row[];alternative:Row[]}) {
  const ref=useRef<HTMLCanvasElement>(null)
  const {resolvedTheme}=useTheme()
  useEffect(()=>{
    const canvas=ref.current
    if(!canvas)return
    const draw=()=>{
      const w=canvas.clientWidth,h=canvas.clientHeight
      if(w===0||h===0)return
      const dpr=Math.min(window.devicePixelRatio,2);canvas.width=w*dpr;canvas.height=h*dpr
      const ctx=canvas.getContext('2d');if(!ctx)return;ctx.scale(dpr,dpr)
      const style=getComputedStyle(document.documentElement);const c=(x:string)=>style.getPropertyValue(x).trim()
      const left=w<400?38:49,right=20,top=23,bottom=34
      const max=Math.max(10,...base.flatMap(r=>[r.revenue,r.profit]),...alternative.flatMap(r=>[r.revenue,r.profit]))
      const min=Math.min(0,...base.map(r=>r.profit),...alternative.map(r=>r.profit))
      const years=Math.max(base.length,alternative.length,2)
      const x=(i:number)=>left+i*(w-left-right)/(years-1),y=(v:number)=>top+(max-v)/(max-min)*(h-top-bottom)
      ctx.font='11px system-ui';ctx.textBaseline='middle';ctx.lineWidth=1;ctx.fillStyle=c('--muted')
      for(let i=0;i<=4;i++){const v=min+(max-min)*i/4;const yy=y(v);ctx.strokeStyle=c('--line');ctx.beginPath();ctx.moveTo(left,yy);ctx.lineTo(w-right,yy);ctx.stroke();ctx.fillText(v.toFixed(0),3,yy)}
      for(let i=0;i<years;i++){if(w<450&&years>6&&i%2&&i!==years-1)continue;ctx.textAlign='center';ctx.fillText('Y'+(i+1),x(i),h-13)}
      const line=(rows:Row[],key:'revenue'|'profit',color:string,dash:number[],fill=false)=>{
        if(!rows.length)return
        ctx.strokeStyle=color;ctx.lineWidth=key==='revenue'?2.5:1.5;ctx.setLineDash(dash);ctx.beginPath()
        rows.forEach((r,i)=>i?ctx.lineTo(x(i),y(r[key])):ctx.moveTo(x(i),y(r[key])))
        ctx.stroke();ctx.setLineDash([])
        if(fill){ctx.lineTo(x(rows.length-1),y(0));ctx.lineTo(x(0),y(0));ctx.closePath();ctx.fillStyle=color+'18';ctx.fill()}
        rows.forEach((r,i)=>{ctx.beginPath();ctx.arc(x(i),y(r[key]),key==='revenue'?3:2,0,Math.PI*2);ctx.fillStyle=color;ctx.fill()})
      }
      line(base,'revenue',c('--muted'),[5,4]);line(base,'profit',c('--muted'),[2,4]);line(alternative,'revenue',c('--gold'),[],true);line(alternative,'profit',c('--positive'),[])
    }
    const ro=new ResizeObserver(draw);ro.observe(canvas);draw();return()=>ro.disconnect()
  },[base,alternative,resolvedTheme])
  return <canvas className="projection-canvas" ref={ref} role="img" aria-label="Revenue and profit for the baseline and alternative scenarios, in USD millions. Exact values in table below."/>
}
