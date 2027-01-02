import { STAGES, type Stage } from '../core/lifecycle'
import './corrections.css'

export function LifecycleStrip({stage,done}:{stage:Stage;done?:boolean}){
  const at=STAGES.indexOf(stage)
  return <ol className="fix-stages" aria-label={'Intervention lifecycle, current stage '+stage+(done?', complete':'')}>
    {STAGES.map((s,i)=><li key={s} data-state={i<at||(done&&i===at)?'done':i===at?'current':'todo'} aria-current={i===at&&!done?'step':undefined}>{s}</li>)}
  </ol>
}
