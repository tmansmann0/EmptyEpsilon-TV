import test from 'node:test'
import assert from 'node:assert/strict'
import {MockLanguageModelV4} from 'ai/test'
import {Room} from '../server/room.js'
import {Director} from '../server/agents.js'

const invite={code:'TEST',url:'test.local',address:'test',local:'test',qr:''}
const config={model:'mock',openAIModel:'mock',cap:24,interval:15}
const privateText='Secret co-GM plan: add a subtle neutral patrol.'
const usage={inputTokens:{total:20,noCache:20},outputTokens:{total:10,text:10}}
const response=(text)=>({content:[{type:'text',text}],finishReason:{unified:'stop',raw:'stop'},usage})
const toolResponse=(...tools)=>({content:tools.map(([toolName,args],index)=>({
  type:'tool-call',toolCallId:'call-'+index,toolName,input:JSON.stringify(args)
})),finishReason:{unified:'tool-calls',raw:'tool-calls'},usage})

class MockRoom extends Room {
  constructor(model) {
    super(config,invite)
    this.mockModel=model
    this.settings.voice=false
  }
  createDirector() {
    const director=new Director(this.engine,this.routes(),this.settings,()=>{},this.mockModel)
    director.gmChatMemory=()=>this.adminSession()?.client ? this.gmChat.memory() : []
    return director
  }
}
function client(tv=false) {
  return {
    tv,packets:[],errors:[],
    send(packet) { this.packets.push(structuredClone(packet)) },
    error(message) { this.errors.push(message) },
    close() {},
    get state() { return this.packets.findLast(packet=>packet.type==='state')?.state }
  }
}
async function join(room,c,name) {
  room.attach(c)
  await room.receive(c,{type:'join',code:invite.code,name,role:'captain'})
}
async function setup(model) {
  const room=new MockRoom(model)
  const admin=client(), crew=client(), tv=client(true), visitor=client()
  await join(room,admin,'Admin')
  await join(room,crew,'Crew')
  room.attach(tv)
  room.attach(visitor)
  return {room,admin,crew,tv,visitor}
}
async function start(room,admin,mission='dawn') {
  // Deliberately use no provider credentials. Toggle capabilities only for the
  // injected local mock, never creating an external model or sending a request.
  room.settings.hasKey=true
  await room.receive(admin,{type:'settings',patch:{ai:true,gm:true,gmChat:true,ships:true,voice:false}})
  await room.receive(admin,{type:'select',id:mission})
  await room.receive(admin,{type:'start'})
}
function assertPrivate(...clients) {
  for (const c of clients) {
    assert.equal(Object.hasOwn(c.state,'gmChat'), false)
    assert.ok(!JSON.stringify(c.packets).includes(privateText))
  }
}
const place={id:'patrol',name:'Survey Patrol',kind:'ship',model:'patrol',faction:'Survey Corps',
  relation:'neutral',x:20,y:20,hull:60,shields:10,aggression:0,description:'A survey patrol.',
  persona:'A quiet observer.',goal:'Observe the sector.'}

test('private chat is default-off, joined-admin-only, validates keys and mission policy',async t=>{
  const model=new MockLanguageModelV4({doGenerate:[response('Unexpected')]})
  const {room,admin,crew,tv,visitor}=await setup(model)
  t.after(()=>room.close())
  assert.equal(admin.state.settings.gmChat,false)
  assert.equal(admin.state.settings.frame,true)
  assert.deepEqual(admin.state.gmChat,{messages:[],pending:false})
  assertPrivate(crew,tv,visitor)
  await room.receive(crew,{type:'settings',patch:{gmChat:true}})
  assert.equal(room.settings.gmChat,false)
  await room.receive(tv,{type:'settings',patch:{gmChat:true,frame:false,ai:true,gm:true}})
  assert.equal(room.settings.gmChat,true)
  assert.equal(room.settings.frame,false)
  assert.equal(room.settings.ai,false)
  for (const c of [crew,tv,visitor,admin]) await room.receive(c,{type:'gmChat',text:'Test'})
  assert.equal(model.doGenerateCalls.length,0)
  assert.ok(crew.errors.includes('Joined admin access required.'))
  assert.ok(tv.errors.includes('Joined admin access required.'))
  assert.ok(visitor.errors.includes('Joined admin access required.'))
  assert.ok(admin.errors.at(-1).includes('Enable AI'))
  await start(room,admin,'tutorial')
  await room.receive(admin,{type:'gmChat',text:'Test'})
  assert.equal(model.doGenerateCalls.length,0)
  assert.deepEqual(admin.state.gmChat.messages,[])
})

test('co-GM can arrange a real encounter privately, protects plot ships and retains memory only for GM turns',async t=>{
  const model=new MockLanguageModelV4({doGenerate:[
    toolResponse(['place',place],['maneuver',{id:'crown',order:'retreat',target:null}]),
    response('I arranged the survey patrol. Crown is bound by this act.'),
    response('For our next encounter I remember the plan.'),
    response('Ship remains on station.')
  ]})
  const {room,admin,crew,tv,visitor}=await setup(model)
  t.after(()=>room.close())
  await start(room,admin)
  const missionOrder=room.engine.getObject('crown').order
  const pending=room.receive(admin,{type:'gmChat',text:privateText})
  assert.equal(admin.state.gmChat.pending,true)
  assert.deepEqual(admin.state.gmChat.messages.map(message=>message.sender),['admin'])
  assertPrivate(crew,tv,visitor)
  await pending
  assert.equal(admin.state.gmChat.pending,false)
  assert.equal(admin.state.gmChat.messages[0].text,privateText)
  assert.match(admin.state.gmChat.messages[1].text,/Applied place \(gm-patrol · neutral\)/)
  assert.match(admin.state.gmChat.messages[1].text,/Declined maneuver \(crown/)
  assert.ok(room.engine.getObject('gm-patrol'))
  assert.equal(room.engine.getObject('crown').order,missionOrder)
  room.sync()
  assertPrivate(crew,tv,visitor)
  assert.ok(!JSON.stringify(room.engine.context()).includes(privateText))
  assert.equal(model.doGenerateCalls.length,2)
  const firstPrompt=JSON.stringify(model.doGenerateCalls[0].prompt)
  assert.match(firstPrompt,/co-GM/)
  assert.match(firstPrompt,/Open with an intimate emergency/)
  assert.ok(firstPrompt.includes(privateText))
  room.director.nextGM=0
  room.director.update()
  await room.director.automatic
  assert.ok(JSON.stringify(model.doGenerateCalls[2].prompt).includes(privateText))
  await room.director.turn('React.', 'crown')
  assert.ok(!JSON.stringify(model.doGenerateCalls[3].prompt).includes(privateText))
})

test('validation, rapid requests, follow-ups and mission lifecycle remain private',async t=>{
  const model=new MockLanguageModelV4({doGenerate:[response('First response.'),response('Follow-up response.')]})
  const {room,admin,crew,tv}=await setup(model)
  t.after(()=>room.close())
  await start(room,admin)
  let now=0
  room.gmChat.now=()=>now
  for (const text of ['',' ',42,'x'.repeat(601)]) await room.receive(admin,{type:'gmChat',text})
  assert.equal(model.doGenerateCalls.length,0)
  await room.receive(admin,{type:'gmChat',text:privateText})
  await room.receive(admin,{type:'gmChat',text:'Too fast'})
  assert.equal(model.doGenerateCalls.length,1)
  assert.match(admin.errors.at(-1),/Wait a moment/)
  now=3000
  await room.receive(admin,{type:'gmChat',text:'Follow up.'})
  assert.ok(JSON.stringify(model.doGenerateCalls[1].prompt).includes(privateText))
  assert.equal(admin.state.gmChat.messages.length,4)
  await room.receive(admin,{type:'pause'})
  await room.receive(admin,{type:'gmChat',text:'Paused'})
  assert.equal(model.doGenerateCalls.length,2)
  await room.receive(admin,{type:'resume'})
  room.engine.setOutcome({title:'Finished',text:'Mission ended',success:true})
  room.tick(0.1)
  assert.deepEqual(admin.state.gmChat,{messages:[],pending:false})
  assert.deepEqual(room.gmChat.memory(),[])
  await room.receive(admin,{type:'lobby'})
  await room.receive(admin,{type:'start'})
  assert.deepEqual(admin.state.gmChat.messages,[])
  assertPrivate(crew,tv)
})

test('admin transfer aborts pending turns and prevents stale tool actions or messages',async t=>{
  let release, startedResolve
  const started=new Promise(resolve=>{startedResolve=resolve})
  const gate=new Promise(resolve=>{release=resolve})
  const model=new MockLanguageModelV4({doGenerate:async()=>{
    startedResolve()
    await gate
    return toolResponse(['place',place])
  }})
  const {room,admin,crew,tv}=await setup(model)
  t.after(()=>room.close())
  await start(room,admin)
  const pending=room.receive(admin,{type:'gmChat',text:privateText})
  await started
  const signal=model.doGenerateCalls[0].abortSignal
  assert.equal(signal.aborted,false)
  await room.receive(admin,{type:'leave'})
  assert.equal(signal.aborted,true)
  assert.equal(crew.state.me.admin,true)
  assert.deepEqual(crew.state.gmChat,{messages:[],pending:false})
  assert.deepEqual(room.gmChat.memory(),[])
  release()
  await pending
  room.sync()
  assert.equal(room.engine.getObject('gm-patrol'),undefined)
  assert.deepEqual(crew.state.gmChat.messages,[])
  assert.ok(!JSON.stringify(crew.packets).includes(privateText))
  assertPrivate(tv)
})

test('disabling GM chat cancels a pending turn without disclosing failures to the crew',async t=>{
  let release, startedResolve
  const started=new Promise(resolve=>{startedResolve=resolve})
  const gate=new Promise(resolve=>{release=resolve})
  const model=new MockLanguageModelV4({doGenerate:async()=>{
    startedResolve(); await gate; return response('Stale reply')
  }})
  const {room,admin,crew,tv}=await setup(model)
  t.after(()=>room.close())
  await start(room,admin)
  const pending=room.receive(admin,{type:'gmChat',text:privateText})
  await started
  const signal=model.doGenerateCalls[0].abortSignal
  await room.receive(admin,{type:'settings',patch:{gmChat:false}})
  assert.equal(signal.aborted,true)
  assert.equal(admin.state.gmChat.pending,false)
  assert.match(admin.state.gmChat.messages.at(-1).text,/interrupted/)
  release()
  await pending
  assert.deepEqual(room.gmChat.memory(),[])
  assert.ok(!JSON.stringify(admin.state.gmChat).includes('Stale reply'))
  assertPrivate(crew,tv)
})

test('a private request queues behind automatic GM work, rejects duplicates, then resumes',async t=>{
  let releaseAuto, autoStartedResolve, releaseChat, chatStartedResolve
  const autoStarted=new Promise(resolve=>{autoStartedResolve=resolve})
  const autoGate=new Promise(resolve=>{releaseAuto=resolve})
  const chatStarted=new Promise(resolve=>{chatStartedResolve=resolve})
  const chatGate=new Promise(resolve=>{releaseChat=resolve})
  let calls=0
  const model=new MockLanguageModelV4({doGenerate:async()=>{
    if (calls++===0) {
      autoStartedResolve()
      await autoGate
      return response('Background assessment.')
    }
    chatStartedResolve()
    await chatGate
    return response('Private answer.')
  }})
  const {room,admin,crew}=await setup(model)
  t.after(()=>room.close())
  await start(room,admin)
  room.director.nextGM=0
  room.director.update()
  await autoStarted
  const pending=room.receive(admin,{type:'gmChat',text:privateText})
  assert.equal(admin.state.gmChat.pending,true)
  await room.receive(admin,{type:'gmChat',text:'Duplicate'})
  assert.match(admin.errors.at(-1),/Wait for the GM/)
  assert.equal(calls,1)
  releaseAuto()
  await chatStarted
  assert.equal(calls,2)
  room.director.nextGM=0
  room.director.update()
  assert.equal(calls,2)
  releaseChat()
  await pending
  assert.equal(admin.state.gmChat.pending,false)
  assert.equal(admin.state.gmChat.messages.length,2)
  assertPrivate(crew)
})

test('admin reconnect retains completed history but cancels any work tied to the old socket',async t=>{
  let release, startedResolve
  const started=new Promise(resolve=>{startedResolve=resolve})
  const gate=new Promise(resolve=>{release=resolve})
  let calls=0
  const model=new MockLanguageModelV4({doGenerate:async()=>{
    if (calls++===0) return response('Remember this.')
    startedResolve(); await gate; return response('Stale reply.')
  }})
  const {room,admin,crew}=await setup(model)
  t.after(()=>room.close())
  await start(room,admin)
  let now=0
  room.gmChat.now=()=>now
  await room.receive(admin,{type:'gmChat',text:privateText})
  now=3000
  const oldPending=room.receive(admin,{type:'gmChat',text:'Please revise.'})
  await started
  const token=admin.member.token
  room.detach(admin)
  assert.equal(model.doGenerateCalls[1].abortSignal.aborted,true)
  const reconnected=client()
  room.attach(reconnected)
  await room.receive(reconnected,{type:'restore',token})
  assert.equal(reconnected.state.me.admin,true)
  assert.equal(reconnected.state.gmChat.pending,false)
  assert.match(reconnected.state.gmChat.messages.at(-1).text,/interrupted/)
  assert.equal(room.gmChat.memory().length,2)
  release()
  await oldPending
  room.sync()
  assert.ok(!JSON.stringify(reconnected.state.gmChat).includes('Stale reply.'))
  assertPrivate(crew)
})
