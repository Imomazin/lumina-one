import {useState} from 'react'
/** Browser-local preference / document state; never an account entitlement. */
export function useDeviceState<T>(key:string,initial:T){
 const [value,setValue]=useState<T>(()=>{try{const raw=localStorage.getItem(key);return raw?JSON.parse(raw) as T:initial}catch{return initial}})
 const [error,setError]=useState('')
 const update=(next:T)=>{try{localStorage.setItem(key,JSON.stringify(next));setValue(next);setError('');return true}catch{setError('Could not save to this browser. Check storage availability.');return false}}
 return [value,update,error] as const
}
