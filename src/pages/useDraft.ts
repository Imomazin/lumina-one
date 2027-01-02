import {useState,useEffect} from 'react'
import {useOrganisation} from '../auth/OrganisationContext'
import {useStrategyStore} from '../store/strategyStore'
export function useDraft<T>(name:string,initial:T){
 const {scope}=useOrganisation()
 const id=useStrategyStore(s=>s.scenario?.id)
 const key=JSON.stringify(['lumina.pillar.1',scope,id,name])
 const [v,set]=useState<T>(()=>{try{const raw=sessionStorage.getItem(key);return raw?JSON.parse(raw) as T:initial}catch{return initial}})
 useEffect(()=>{try{sessionStorage.setItem(key,JSON.stringify(v))}catch{window.dispatchEvent(new Event('lumina-storage-error'))}},[v,key])
 return [v,set] as const
}