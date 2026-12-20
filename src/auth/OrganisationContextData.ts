import {createContext,useContext} from 'react'
import type {StrategyScenario} from '../store/strategyStore'
export type TeamRole='owner'|'admin'|'editor'|'viewer'
export type Organisation={id:string;name:string;owner_id:string;role:TeamRole}
export type ActiveCloud={id:string;revision:number;scope:string}
interface OrganisationState {
 organisations:Organisation[]; organisation:Organisation|null; organisationId:string|null; scope:string;
 accountId:string|null; canWrite:boolean; ready:boolean; error:string;
 refresh:()=>Promise<void>; selectOrganisation:(id:string|null)=>void;
 activeCloud:ActiveCloud|null; activateScenario:(scenario:StrategyScenario,revision:number)=>void;
}
export const Context=createContext<OrganisationState|null>(null)
export function useOrganisation(){const ctx=useContext(Context);if(!ctx)throw new Error('OrganisationProvider required');return ctx}
