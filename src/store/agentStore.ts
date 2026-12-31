import {create} from 'zustand'
import {persist} from 'zustand/middleware'
import type {AgentRun} from '../core/intelligence/agents'
type State={runs:AgentRun[];auto:boolean;setAuto:(auto:boolean)=>void;record:(run:AgentRun)=>void;review:(id:string)=>void}
export const useAgentStore=create<State>()(persist((set)=>({runs:[],auto:true,setAuto:auto=>set({auto}),record:run=>set(s=>({runs:[run,...s.runs].slice(0,30)})),review:id=>set(s=>({runs:s.runs.map(r=>r.id===id?{...r,reviewed:true}:r)}))}),{name:'lumina-local-agent-runs-v1'}))
