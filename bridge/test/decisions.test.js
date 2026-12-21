import test from 'node:test'
import assert from 'node:assert/strict'
import {MockLanguageModelV4} from 'ai/test'
import {Director} from '../server/agents.js'
import {hailDecision} from '../server/decisions.js'
import {configuration} from '../server/lan.js'
import {Engine} from '../server/engine.js'
import dawn from '../scenarios/dawn.js'

const config={...configuration({OPENAI_API_KEY:'direct',OPENROUTER_API_KEY:'router',LAN_IP:'127.0.0.1',SAVE_DIR:':memory:'}),provider:'openai'}
const signal=new AbortController().signal
function client(handler) {
  return class {
    constructor({apiKey,maxRetries}){
      assert.equal(apiKey,'direct')
      assert.equal(maxRetries,0)
      this.decisions={create:handler}
    }
  }
}
const answer=(choice='orders',confidence=.91)=>({name:'hail',type:'choice',choice,confidence})

test('direct Decisions uses a choice question and a private ship view, permits an immediate second attempt',async()=>{
  const engine=new Engine(dawn)
  engine.story.privateGMText='Private notes for the director'
  const calls=[]
  const Client=client(async(request,options)=>{
    calls.push({request,options})
    return {answers:[answer()]}
  })
  const director=new Director(engine,{...config,decisionTransport:{Client}},{ai:true,ships:true},()=>{},new MockLanguageModelV4())
  assert.equal(await director.accepts('crown'),false)
  const [entry]=engine.readShipLog({requestId:1,category:'ai'}).entries
  assert.equal(entry.speaker,engine.getObject('crown').name)
  assert.match(entry.text,/Declined the hail/)
  assert.doesNotMatch(JSON.stringify(entry),/Private notes for the director|Enri painted/)
  assert.equal(calls.length,1)
  const {request,options}=calls[0]
  assert.equal(request.model,'gpt-6-luna')
  assert.equal(request.questions[0].type,'choice')
  assert.ok(request.questions[0].choices.some(c=>c.value==='orders'))
  assert.equal(JSON.parse(request.input).self.id,'crown')
  assert.doesNotMatch(request.input,/Private notes for the director|Enri painted/)
  assert.ok(options.signal instanceof AbortSignal)
  assert.equal(await director.accepts('crown'),true)
  assert.equal(calls.length,1)
  assert.equal(director.remaining,config.cap-1)
})

test('OpenRouter Decisions uses a keyed map with its own credential and closed set of results',async()=>{
  const request=async(url,opts)=>{
    assert.equal(url,'https://openrouter.ai/api/v1/decisions')
    assert.equal(opts.headers.Authorization,'Bearer router')
    assert.equal(opts.signal,signal)
    const body=JSON.parse(opts.body)
    assert.equal(body.model,'liquid/d1.2')
    assert.equal(JSON.parse(body.state).self.name,'Patrol')
    assert.ok(body.questions.hail.criteria.danger)
    assert.ok(!body.input)
    return Response.json({answers:{hail:answer('danger')}})
  }
  const result=await hailDecision({...config,provider:'openrouter'},{self:{name:'Patrol'}},signal,{request})
  assert.equal(result.accept,false)
  assert.match(result.reason,/emergency/)
  await assert.rejects(()=>hailDecision({...config,provider:'openrouter',key:null},{},signal,{request}),/No decision/)
})

test('uncertain decisions, refusals and a response made obsolete by a new scene all let the crew proceed',async()=>{
  for(const value of [answer('orders',.35),answer('answer'),answer('unrecognized'),{type:'refusal'},null]) {
    const Client=client(async()=>({answers:[value]}))
    assert.deepEqual(await hailDecision(config,{},signal,{Client}),{accept:true})
  }
  const engine=new Engine(dawn)
  const Client=client(async()=>{
    engine.setPhase('Hearing','Choose a settlement')
    return {answers:[answer('distrust')]}
  })
  const director=new Director(engine,{...config,decisionTransport:{Client}},{ai:true,ships:true},()=>{},new MockLanguageModelV4())
  assert.equal(await director.accepts('crown'),true)
  assert.equal(director.declined.size,0)
  const error=client(async()=>{throw Error('API unavailable')})
  director.config.decisionTransport={Client:error}
  assert.equal(await director.accepts('crown'),true)
})
