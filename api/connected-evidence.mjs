import {createClient} from '@supabase/supabase-js'
import {handleConnectedEvidence} from '../server/connected-evidence.mjs'
async function authenticate(token,env){
 const client=createClient(env.LUMINA_SUPABASE_URL,env.LUMINA_SUPABASE_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
 const {data,error}=await client.auth.getUser(token)
 return error||!data.user?.email_confirmed_at?null:data.user
}
export default {fetch(req){return handleConnectedEvidence(req,process.env,fetch,authenticate)}}
