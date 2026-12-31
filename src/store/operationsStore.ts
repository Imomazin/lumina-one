import {create} from 'zustand'
import {persist} from 'zustand/middleware'
import {emptyWorkspace,type Workspace} from '../core/intelligence/operations'
type Store={workspaces:Record<string,Workspace>;setWorkspace:(scope:string,fn:(w:Workspace)=>Workspace)=>void}
export const useOperationsStore=create<Store>()(persist(set=>({workspaces:{},setWorkspace:(scope,fn)=>set(s=>({workspaces:{...s.workspaces,[scope]:fn(s.workspaces[scope]||emptyWorkspace())}}))}),{name:'lumina-operations-v1'}))
