import {supabase} from '../../auth/AuthContext'
import {validateWorkspace,type Workspace} from './operations'
export async function loadCloud(owner:string){
 const {data,error}=await supabase.from('lumina_operations').select('version,payload,updated_at').eq('owner_id',owner).maybeSingle()
 if(error)throw Error('Cloud operations table is not available or access is denied.')
 return data?{version:Number(data.version),workspace:validateWorkspace(data.payload),updatedAt:String(data.updated_at)}:null
}
export async function saveCloud(owner:string,workspace:Workspace,expected:number){
 const payload=validateWorkspace(workspace)
 if(new TextEncoder().encode(JSON.stringify(payload)).length>850000)throw Error('Workspace exceeds cloud snapshot size. Export the local data and reduce its size.')
 const row={owner_id:owner,payload,version:expected+1,updated_at:new Date().toISOString()}
 const result=expected===0?await supabase.from('lumina_operations').insert(row).select('version').single():await supabase.from('lumina_operations').update(row).eq('owner_id',owner).eq('version',expected).select('version').maybeSingle()
 if(result.error||!result.data)throw Error('Cloud save unavailable or version changed. Inspect cloud snapshot before retrying; no local data was overwritten.')
 return Number(result.data.version)
}
