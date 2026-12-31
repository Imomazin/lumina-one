import {test} from 'node:test'
import assert from 'node:assert/strict'
import {handleConnectedEvidence as handle,connectorIds} from '../server/connected-evidence.mjs'
const email='reviewer@example.test'
const c={token:'server-secret-test',allowedEmails:[email]}
const config={github:{...c,repository:'approved/project'},sheets:{...c,spreadsheet:'sheet123',range:'Evidence!A1:C30'},drive:{...c,folder:'folder123'},microsoft:{...c,drive:'drive!123',item:'item123'},slack:{...c,channel:'C0123456789'},notion:{...c,page:'12345678123456781234567812345678'},jira:{...c,email:'api@example.test',site:'example',project:'PROJ'},linear:c,asana:{...c,project:'12345'},airtable:{...c,base:'app123456',table:'tbl123456',titleField:'Title'},hubspot:c}
const env={LUMINA_SUPABASE_URL:'https://example.supabase.co',LUMINA_SUPABASE_ANON_KEY:'anon',LUMINA_CONNECTOR_ALLOWED_EMAILS:email,LUMINA_CONNECTOR_CONFIG:JSON.stringify(config)}
const verify=async token=>token==='valid'?{id:'account-'+Math.random(),email}:null
const req=(connector,parameters={},token='valid',consent=true)=>new Request('https://preview.example/api/connected-evidence',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({connector,parameters,consent})})
const json=(x,status=200)=>Response.json(x,{status})
test('directory only reveals availability and no credentials',async()=>{const guest=await handle(new Request('https://test'),env,fetch,verify);const j=await guest.json();assert.equal(j.connectors.length,13);assert.equal(j.connectors.filter(x=>x.available).length,2);assert.ok(!JSON.stringify(j).includes('server-secret'));const auth=await handle(new Request('https://test',{headers:{Authorization:'Bearer valid'}}),env,fetch,verify);assert.equal((await auth.json()).connectors.filter(x=>x.available).length,13)})
test('private source denied to demo, missing allowlist, and unapproved account',async()=>{const fail=()=>assert.fail('Provider should not be called');assert.equal((await handle(req('github',{},'demo-token'),env,fail,verify)).status,403);assert.equal((await handle(req('github'),{...env,LUMINA_CONNECTOR_ALLOWED_EMAILS:'another@test'},fail,verify)).status,403);assert.equal((await handle(req('github'),env,fail,async()=>({id:'other',email:'other@test'}))).status,403);assert.equal((await handle(req('github'),{...env,LUMINA_CONNECTOR_CONFIG:JSON.stringify({github:{...config.github,allowedEmails:['other@test']}})},fail,verify)).status,403)})
test('consent required and unknown/prototype adapter refused',async()=>{const fail=()=>assert.fail();assert.equal((await handle(req('github-public',{},'demo-token',false),env,fail,verify)).status,400);assert.equal((await handle(req('__proto__'),env,fail,verify)).status,400);assert.equal((await handle(new Request('https://test',{method:'DELETE'}),env,fail,verify)).status,405)})
const cases=[
 ['github-public',{repo:'public/project'},'api.github.com','/repos/public/project/issues',[{id:1,title:'Delivery',body:'Context',html_url:'https://github.com/public/project/issues/1',updated_at:'2026-12-01',state:'open'}]],
 ['world-bank',{country:'GBR',indicator:'NY.GDP.MKTP.KD.ZG'},'api.worldbank.org','/v2/country/GBR/indicator/NY.GDP.MKTP.KD.ZG',[{},[{country:{value:'UK'},value:1.3,date:'2025'},{country:{value:'UK'},value:null,date:'2024'}]]],
 ['github',{repo:'attacker/target'},'api.github.com','/repos/approved/project/issues',[{id:1,title:'Private issue',html_url:'https://github.com/approved/project/issues/1'}]],
 ['sheets',{spreadsheet:'unapproved'},'sheets.googleapis.com','/v4/spreadsheets/sheet123/values/',{values:[['Title','Risk'],['Volume',5]]}],
 ['drive',{},'www.googleapis.com','/drive/v3/files',{files:[{id:'file1',name:'Test file',webViewLink:'https://docs.google.com/document/d/test/edit',mimeType:'text/plain'}]}],
 ['microsoft',{},'graph.microsoft.com','/v1.0/drives/drive!123/items/item123/children',{value:[{id:'1',name:'File',webUrl:'https://tenant.sharepoint.com/file',size:2000}]}],
 ['slack',{},'slack.com','/api/conversations.history',{ok:true,messages:[{ts:'1700000000.123',text:'Decision context'}]}],
 ['notion',{},'api.notion.com','/v1/blocks/12345678123456781234567812345678/children',{results:[{id:'abc',type:'paragraph',paragraph:{rich_text:[{plain_text:'Notes'}]}}]}],
 ['jira',{},'example.atlassian.net','/rest/api/3/search/jql',{issues:[{id:'1',key:'PROJ-1',fields:{summary:'Issue',status:{name:'Open'}}}]}],
 ['linear',{},'api.linear.app','/graphql',{data:{issues:{nodes:[{id:'1',identifier:'LIN-1',title:'Issue',url:'https://linear.app/test/issue/LIN-1'}]}}}],
 ['asana',{},'app.asana.com','/api/1.0/projects/12345/tasks',{data:[{gid:'123',name:'Task',completed:false}]}],
 ['airtable',{},'api.airtable.com','/v0/app123456/tbl123456',{records:[{id:'rec123',fields:{Title:'Record'}}]}],
 ['hubspot',{},'api.hubapi.com','/crm/v3/objects/deals',{results:[{id:'1',properties:{dealname:'Deal',amount:'100'}}]}]
]
for(const [id,params,host,path,fixture] of cases)test('adapter '+id+' normalises source records',async()=>{const r=await handle(req(id,params),env,async(u,opts)=>{const url=new URL(u);assert.equal(url.hostname,host);assert.ok(decodeURIComponent(url.pathname).startsWith(path));assert.equal(opts.redirect,'error');if(!['github-public','world-bank'].includes(id))assert.ok(opts.headers.Authorization);else assert.ok(!opts.headers.Authorization);if(id==='linear')assert.ok(opts.body.includes('query LuminaEvidence')&&!opts.body.includes('mutation'));return json(fixture)},verify);assert.equal(r.status,200);const body=await r.json();assert.equal(body.records.length,1);assert.ok(body.records[0].id&&body.records[0].title);assert.ok(!JSON.stringify(body).includes('server-secret-test'))})
test('arbitrary targets, dangerous paths and indicators fail closed',async()=>{const fail=()=>assert.fail('Unapproved source called');for(const [id,params] of [['github-public',{repo:'../../etc'}],['github-public',{repo:'../private'}],['world-bank',{country:'https://evil.test',indicator:'NY.GDP.MKTP.KD.ZG'}],['world-bank',{country:'US',indicator:'__proto__'}]])assert.equal((await handle(req(id,params),env,fail,verify)).status,502)})
test('provider failures are sanitised and size bounded',async()=>{const e=await handle(req('github'),env,async()=>new Response('SECRET_PROVIDER_DETAIL',{status:401}),verify);assert.equal(e.status,502);assert.ok(!(await e.text()).includes('SECRET_PROVIDER_DETAIL'));const huge=await handle(req('github'),env,async()=>new Response('x'.repeat(400000)),verify);assert.equal(huge.status,502)})
test('response links cannot be javascript/data URLs',async()=>{const r=await handle(req('github'),env,async()=>json([{id:1,title:'Unsafe',html_url:'javascript:alert(1)'}]),verify);assert.equal((await r.json()).records[0].url,'')})
test('Google refresh grant is server-only, fixed host and uses renewed token',async()=>{
 const cfg={sheets:{...config.sheets,token:undefined,clientId:'client',clientSecret:'test-client-secret',refreshToken:'test-refresh-secret'}}
 let requests=0
 const r=await handle(req('sheets'),{...env,LUMINA_CONNECTOR_CONFIG:JSON.stringify(cfg)},async(url,opts)=>{
  requests++
  if(requests===1){assert.equal(url,'https://oauth2.googleapis.com/token');assert.ok(opts.body.includes('grant_type=refresh_token'));return json({access_token:'new-token'})}
  assert.equal(new URL(url).hostname,'sheets.googleapis.com');assert.equal(opts.headers.Authorization,'Bearer new-token');return json({values:[['Title'],['Evidence']]})
 },verify)
 assert.equal(requests,2);assert.equal(r.status,200);assert.ok(!(await r.text()).includes('secret'))
})
test('Graph client credentials request only configured tenant and fixed Graph scope',async()=>{
 const cfg={microsoft:{...config.microsoft,token:undefined,clientId:'client',clientSecret:'secret',tenant:'11111111-2222-3333-4444-555555555555'}}
 let requests=0
 const r=await handle(req('microsoft'),{...env,LUMINA_CONNECTOR_CONFIG:JSON.stringify(cfg)},async(url,opts)=>{
  requests++;if(requests===1){assert.equal(new URL(url).hostname,'login.microsoftonline.com');assert.equal(new URLSearchParams(opts.body).get('scope'),'https://graph.microsoft.com/.default');return json({access_token:'renewed'})}
  assert.equal(new URL(url).hostname,'graph.microsoft.com');assert.equal(opts.headers.Authorization,'Bearer renewed');return json({value:[{id:'1',name:'Doc'}]})
 },verify)
 assert.equal(requests,2);assert.equal(r.status,200)
})
