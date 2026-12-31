import {test} from 'node:test'
import assert from 'node:assert/strict'
import {handleAgentReview} from '../api/agent-review.mjs'
const env={url:'https://example.supabase.co',anon:'test-anon',key:'dummy',model:'test-model',allowed:['reviewer@example.com']}
const body={consent:true,review:{scenario:'Example',findings:[{agent:'Strategy'},{agent:'Risk'},{agent:'Finance'},{agent:'Governance'}]}}
const make=(method='GET',token='test-token',payload=body)=>new Request('https://example.com/api/agent-review',{method,headers:{'Authorization':'Bearer '+token,'Content-Type':'application/json'},...(method==='POST'?{body:JSON.stringify(payload)}:{})})
const auth=async()=>({id:'user-1',email:'reviewer@example.com'})
const noFetch=async()=>{throw Error('Unexpected provider call')}
test('guest and demo tokens cannot use provider',async()=>assert.equal((await handleAgentReview(make('POST','demo-token'),env,noFetch,auth)).status,401))
test('disabled without config',async()=>assert.equal((await handleAgentReview(make(),{},noFetch,auth)).status,503))
test('unauthorised authenticated account denied',async()=>assert.equal((await handleAgentReview(make(),env,noFetch,async()=>({id:'u2',email:'unlisted@example.com'}))).status,403))
test('authorised readiness check does not call provider',async()=>assert.equal((await handleAgentReview(make(),env,noFetch,auth)).status,200))
test('consent mandatory',async()=>assert.equal((await handleAgentReview(make('POST','test-token',{...body,consent:false}),env,noFetch,auth)).status,400))
test('server sends scoped request with store false and extracts output',async()=>{
 const response=await handleAgentReview(make('POST'),env,async(url,opts)=>{
  assert.equal(url,'https://api.openai.com/v1/responses');const data=JSON.parse(opts.body);assert.equal(data.store,false);assert.equal(data.model,'test-model');assert.equal(data.max_output_tokens,1000);return Response.json({output:[{type:'message',content:[{type:'output_text',text:'Review the evidence.'}]}]})
 },auth)
 assert.equal(response.status,200);assert.equal((await response.json()).text,'Review the evidence.')
})
test('repeat request throttled in same instance',async()=>assert.equal((await handleAgentReview(make('POST'),env,noFetch,auth)).status,429))
