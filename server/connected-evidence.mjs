/** Read-only source adapters. All private targets and credentials are fixed by the server operator. */
const out=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})
const str=(v,n=1000)=>typeof v==='string'?v.trim().slice(0,n):v==null?'':String(v).slice(0,n)
const list=v=>Array.isArray(v)?v:[]
const code=(v,regex)=>{if(typeof v!=='string'||!regex.test(v))throw new Error('Invalid or missing source configuration');return v}
const enc=encodeURIComponent
const safeUrl=v=>{try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}}
const rec=(id,title,summary,url,date,status='')=>({id:str(id,200),title:str(title,240),summary:str(summary,1800),url:safeUrl(url),date:str(date,50),status:str(status,80)})
const auth=c=>({Authorization:'Bearer '+c.token})
const googleReady=c=>!!(c.token||(c.clientId&&c.clientSecret&&c.refreshToken))
const microsoftReady=c=>!!(c.token||(c.clientId&&c.clientSecret&&c.tenant))
async function resolveCredential(id,c,get){
 if(c.token)return c
 let token
 if(['sheets','drive'].includes(id)){
   token=await get('https://oauth2.googleapis.com/token',{'Content-Type':'application/x-www-form-urlencoded'},{method:'POST',body:new URLSearchParams({grant_type:'refresh_token',client_id:c.clientId,client_secret:c.clientSecret,refresh_token:c.refreshToken}).toString()})
 }else if(id==='microsoft'){
   const tenant=code(c.tenant,/^[0-9a-fA-F-]{36}$/)
   token=await get('https://login.microsoftonline.com/'+tenant+'/oauth2/v2.0/token',{'Content-Type':'application/x-www-form-urlencoded'},{method:'POST',body:new URLSearchParams({grant_type:'client_credentials',client_id:c.clientId,client_secret:c.clientSecret,scope:'https://graph.microsoft.com/.default'}).toString()})
 }else return c
 if(typeof token?.access_token!=='string'||!token.access_token||token.access_token.length>12000)throw Error('Token renewal failed')
 return {...c,token:token.access_token}
}
const query=(url,params)=>{const u=new URL(url);for(const [k,v] of Object.entries(params))u.searchParams.set(k,String(v));return u.href}
const identifier=/^[A-Za-z0-9_-]{1,180}$/
const repoPattern=/^[A-Za-z0-9_.-]{1,100}\/[A-Za-z0-9_.-]{1,100}$/
const githubRecords=(d)=>list(d).map(x=>rec(x.id,x.title,x.body,x.html_url,x.updated_at,x.pull_request?'Pull request':x.state))
const worldIndicators={
 'NY.GDP.MKTP.KD.ZG':'GDP growth (annual %)',
 'FP.CPI.TOTL.ZG':'Inflation (annual %)',
 'SL.UEM.TOTL.ZS':'Unemployment (% of labour force)',
 'NE.TRD.GNFS.ZS':'Trade (% of GDP)',
 'BX.KLT.DINV.WD.GD.ZS':'FDI net inflows (% of GDP)'
}
const connectors={
 'github-public':{name:'GitHub public',public:true,run:async(c,p,get)=>{
   const repo=code(p.repo,repoPattern);if(repo.split('/').some(s=>s==='.'||s==='..'))throw Error('Invalid repository')
   return githubRecords(await get('https://api.github.com/repos/'+repo.split('/').map(enc).join('/')+'/issues?state=open&per_page=30',{Accept:'application/vnd.github+json'}))
 }},
 'world-bank':{name:'World Bank',public:true,run:async(c,p,get)=>{
   const country=code(p.country,/^[A-Za-z]{2,3}$/).toUpperCase();const metric=Object.hasOwn(worldIndicators,p.indicator)?p.indicator:null;if(!metric)throw Error('Choose an approved indicator')
   const rows=await get('https://api.worldbank.org/v2/country/'+country+'/indicator/'+metric+'?format=json&per_page=15')
   if(!Array.isArray(rows)||!Array.isArray(rows[1]))throw Error('No country series returned')
   return rows[1].filter(x=>typeof x.value==='number'&&Number.isFinite(x.value)).slice(0,12).map(x=>rec(country+':'+metric+':'+x.date,x.country?.value+' · '+worldIndicators[metric]+' · '+x.date,Number(x.value).toFixed(2)+' | World Bank reported observation','https://data.worldbank.org/indicator/'+metric+'?locations='+country,x.date,'Published observation'))
 }},
 github:{name:'GitHub private',ready:c=>!!(c.token&&c.repository),run:async(c,p,get)=>{const repo=code(c.repository,repoPattern);if(repo.split('/').some(s=>s==='.'||s==='..'))throw Error('Invalid repository')
   return githubRecords(await get('https://api.github.com/repos/'+repo.split('/').map(enc).join('/')+'/issues?state=open&per_page=30',{...auth(c),Accept:'application/vnd.github+json'}))
 }},
 sheets:{name:'Google Sheets',ready:c=>!!(googleReady(c)&&c.spreadsheet&&c.range),run:async(c,p,get)=>{
   const id=code(c.spreadsheet,identifier),range=code(c.range,/^[A-Za-z0-9_ !'\-.$:]{1,100}$/)
   const d=await get('https://sheets.googleapis.com/v4/spreadsheets/'+enc(id)+'/values/'+enc(range)+'?majorDimension=ROWS',auth(c));const rows=list(d.values);const header=list(rows[0]).map(x=>str(x,80))
   return rows.slice(1,31).map((r,i)=>rec(id+':'+range+':'+(i+2),str(r[0],240)||'Sheet row '+(i+2),list(r).slice(0,15).map((v,j)=>(header[j]||'Column '+(j+1))+': '+str(v,150)).join(' | '),'https://docs.google.com/spreadsheets/d/'+id+'/edit','','Sheet row'))
 }},
 drive:{name:'Google Drive',ready:c=>!!(googleReady(c)&&c.folder),run:async(c,p,get)=>{
   const folder=code(c.folder,identifier)
   const d=await get(query('https://www.googleapis.com/drive/v3/files',{q:"'"+folder+"' in parents and trashed = false",fields:'files(id,name,mimeType,modifiedTime,webViewLink),nextPageToken',pageSize:30,orderBy:'modifiedTime desc'}),auth(c))
   return list(d.files).map(x=>rec(x.id,x.name,x.mimeType,x.webViewLink,x.modifiedTime,'File metadata'))
 }},
 microsoft:{name:'Microsoft 365 / SharePoint',ready:c=>!!(microsoftReady(c)&&c.drive&&c.item),run:async(c,p,get)=>{
   const drive=code(c.drive,/^[A-Za-z0-9_!.-]{1,200}$/),item=code(c.item,/^[A-Za-z0-9_!.-]{1,200}$/)
   if([drive,item].some(x=>x==='.'||x==='..'))throw Error('Invalid item')
   const d=await get(query('https://graph.microsoft.com/v1.0/drives/'+enc(drive)+'/items/'+enc(item)+'/children',{'$top':30,'$select':'id,name,size,lastModifiedDateTime,webUrl,folder'}),auth(c))
   return list(d.value).map(x=>rec(x.id,x.name,x.folder?'Folder':str(x.size)+' bytes',x.webUrl,x.lastModifiedDateTime,'File metadata'))
 }},
 slack:{name:'Slack',ready:c=>!!(c.token&&c.channel),run:async(c,p,get)=>{
   const channel=code(c.channel,/^[CG][A-Z0-9]{8,30}$/)
   const d=await get(query('https://slack.com/api/conversations.history',{channel,limit:15}),auth(c));if(d.ok!==true)throw Error('Slack rejected the request')
   return list(d.messages).filter(x=>typeof x.text==='string').map(x=>rec(channel+':'+x.ts,x.text.slice(0,110),x.text,'',new Date(Number(x.ts)*1000).toISOString(),'Channel message'))
 }},
 notion:{name:'Notion',ready:c=>!!(c.token&&c.page),run:async(c,p,get)=>{
   const page=code(c.page,/^[0-9a-fA-F-]{32,36}$/)
   const d=await get('https://api.notion.com/v1/blocks/'+enc(page)+'/children?page_size=30',{...auth(c),'Notion-Version':'2026-12-01'})
   return list(d.results).map(x=>{const content=list(x[x.type]?.rich_text).map(t=>str(t.plain_text,1000)).join('');return rec(x.id,content.slice(0,140),content,'https://www.notion.so/'+page.replaceAll('-','')+'#'+str(x.id).replaceAll('-',''),x.last_edited_time,x.type)}).filter(x=>x.title)
 }},
 jira:{name:'Jira Cloud',ready:c=>!!(c.token&&c.email&&c.site&&c.project),run:async(c,p,get)=>{
   const site=code(c.site,/^[a-z0-9][a-z0-9-]{0,60}$/),project=code(c.project,/^[A-Z][A-Z0-9_]{0,19}$/)
   const d=await get(query('https://'+site+'.atlassian.net/rest/api/3/search/jql',{jql:'project = '+project+' ORDER BY updated DESC',maxResults:30,fields:'summary,status,priority,updated'}),{Authorization:'Basic '+Buffer.from(c.email+':'+c.token).toString('base64')})
   return list(d.issues).map(x=>rec(x.id,x.key+': '+x.fields?.summary,'Priority: '+str(x.fields?.priority?.name), 'https://'+site+'.atlassian.net/browse/'+enc(str(x.key)),x.fields?.updated,x.fields?.status?.name))
 }},
 linear:{name:'Linear',ready:c=>!!c.token,run:async(c,p,get)=>{
   const d=await get('https://api.linear.app/graphql',{Authorization:c.token,'Content-Type':'application/json'}, {method:'POST',body:JSON.stringify({query:'query LuminaEvidence { issues(first: 30) { nodes { id identifier title description url updatedAt state { name } } } }'})});if(list(d.errors).length)throw Error('Linear query failed')
   return list(d.data?.issues?.nodes).map(x=>rec(x.id,x.identifier+': '+x.title,x.description,x.url,x.updatedAt,x.state?.name))
 }},
 asana:{name:'Asana',ready:c=>!!(c.token&&c.project),run:async(c,p,get)=>{
   const project=code(c.project,/^[0-9]{1,30}$/)
   const d=await get(query('https://app.asana.com/api/1.0/projects/'+project+'/tasks',{limit:30,opt_fields:'gid,name,completed,modified_at,due_on,permalink_url',completed_since:'now'}),auth(c))
   return list(d.data).map(x=>rec(x.gid,x.name,'Due: '+(x.due_on||'not recorded'),x.permalink_url,x.modified_at,x.completed?'Completed':'Open'))
 }},
 airtable:{name:'Airtable',ready:c=>!!(c.token&&c.base&&c.table&&c.titleField),run:async(c,p,get)=>{
   const base=code(c.base,/^app[A-Za-z0-9]{5,40}$/),table=code(c.table,/^tbl[A-Za-z0-9]{5,40}$/),titleField=code(c.titleField,/^[\w .-]{1,80}$/)
   const d=await get(query('https://api.airtable.com/v0/'+base+'/'+table,{maxRecords:30,'fields[]':titleField}),auth(c))
   return list(d.records).map(x=>rec(x.id,str(x.fields?.[titleField])||'Untitled record','Scoped Airtable field','https://airtable.com/'+base+'/'+table+'/'+enc(str(x.id)),x.createdTime,'Table record'))
 }},
 hubspot:{name:'HubSpot',ready:c=>!!c.token,run:async(c,p,get)=>{
   const d=await get(query('https://api.hubapi.com/crm/v3/objects/deals',{limit:30,properties:'dealname,dealstage,amount,closedate'}),auth(c))
   return list(d.results).map(x=>rec(x.id,x.properties?.dealname,'Amount (account currency): '+str(x.properties?.amount)+' | Close date: '+str(x.properties?.closedate),'',x.updatedAt,x.properties?.dealstage))
 }}
}
export const connectorIds=Object.keys(connectors)
const windows=new Map()
async function boundedJson(response,limit=350_000){
 if(!response.ok)throw Error(response.status===429?'Provider rate limit reached':'Provider returned HTTP '+response.status)
 const reader=response.body?.getReader();if(!reader)throw Error('Missing provider response')
 let size=0;const decoder=new TextDecoder();let text=''
 try{while(true){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit)throw Error('Provider response exceeds limit');text+=decoder.decode(value,{stream:true})}return JSON.parse(text+decoder.decode())}finally{await reader.cancel().catch(()=>{})}
}
export async function handleConnectedEvidence(req,env=process.env,fetcher=fetch,authenticate){
 if(!['GET','POST'].includes(req.method))return out({error:'Method not allowed'},405)
 let config={};try{config=JSON.parse(env.LUMINA_CONNECTOR_CONFIG||'{}')||{}}catch{}
 let user=null;const token=req.headers.get('Authorization')?.match(/^Bearer (\S+)$/)?.[1]
 if(token&&token!=='demo-token'&&env.LUMINA_SUPABASE_URL&&env.LUMINA_SUPABASE_ANON_KEY&&authenticate){
  try{const candidate=await authenticate(token,env);const allow=(env.LUMINA_CONNECTOR_ALLOWED_EMAILS||'').split(',').map(e=>e.trim().toLowerCase()).filter(Boolean);if(candidate?.id&&candidate.email&&allow.includes(candidate.email.toLowerCase()))user=candidate}catch{}
 }
 const permitted=(id)=>!!(user&&config[id]&&connectors[id].ready?.(config[id])&&Array.isArray(config[id].allowedEmails)&&config[id].allowedEmails.map(e=>String(e).toLowerCase().trim()).includes(user.email.toLowerCase()))
 if(req.method==='GET')return out({connectors:connectorIds.map(id=>({id,available:!!connectors[id].public||permitted(id)}))})
 if(req.headers.get('Content-Type')?.split(';')[0]!=='application/json')return out({error:'JSON required'},415)
 let body;try{body=await boundedJson(new Response(req.body),4096)}catch{return out({error:'Invalid or oversized request'},400)}
 const id=body?.connector;if(typeof id!=='string'||!Object.hasOwn(connectors,id))return out({error:'Unknown connector'},400)
 const c=connectors[id];if(!c.public&&!permitted(id))return out({error:'An authorised account and a configured source are required'},403)
 if(body.consent!==true)return out({error:'Explicit retrieval confirmation required'},400)
 // Bounded per-instance request window. Distributed limits required before broad public use.
 const now=Date.now(),bucket=c.public?'public:'+id:'account:'+user.id
 for(const [k,v] of windows)if(now-v.at>=60000)windows.delete(k)
 const slot=windows.get(bucket)||{at:now,count:0};if(slot.count>=(c.public?40:12))return out({error:'Rate limit reached; try again in one minute'},429)
 slot.count++;windows.set(bucket,slot)
 const get=async(url,headers={},opts={})=>boundedJson(await fetcher(url,{...opts,headers:{Accept:'application/json',...headers},redirect:'error',signal:AbortSignal.timeout(12000)}))
 try{const scoped=c.public?{}:await resolveCredential(id,config[id],get);const records=(await c.run(scoped,body.parameters||{},get)).filter(x=>x.id&&x.title).slice(0,30);return out({connector:id,source:c.name,retrievedAt:new Date().toISOString(),records,cap:30})}
 catch{return out({error:'Source request failed. Check the configured scope, resource, token expiry or provider availability.'},502)}
}
