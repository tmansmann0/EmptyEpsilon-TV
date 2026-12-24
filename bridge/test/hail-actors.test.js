import {test} from 'node:test'
import assert from 'node:assert/strict'
import {MockLanguageModelV4} from 'ai/test'
import {Engine} from '../server/engine.js'
import {Director} from '../server/agents.js'
import {actorContext,liveFacts} from '../server/hail-context.js'
import {configuration} from '../server/lan.js'
import {LiveHail,hailVoiceConfig,liveSession} from '../server/voice.js'
import {classicBridge} from '../server/sim/classic-crews.js'
import {restore} from '../server/archive.js'
import {Room} from '../server/room.js'
import {originalSetup} from '../client/ui/mission-library.js'
import {station} from '../client/ui/stations.js'
import {createLegacyScenario} from '../legacy/index.js'
import {MissionLibrary} from '../legacy/library.js'
import {commonScripts,scenarioSource} from '../server/original-data.js'

const source=`
function init()
  p=PlayerSpaceship():setFaction("Human Navy"):setTemplate("Atlantis"):setCallSign("North"):setPosition(0,0)
  q=PlayerSpaceship():setFaction("Human Navy"):setTemplate("Atlantis"):setCallSign("South"):setPosition(1800,0)
  x=CpuShip():setFaction("Human Navy"):setTemplate("Phobos T3"):setCallSign("Ash"):setPosition(2800,0):orderIdle()
  y=SpaceStation():setFaction("Human Navy"):setTemplate("Small Station"):setCallSign("Rain"):setPosition(1800,1000)
  z=CpuShip():setFaction("Kraylor"):setTemplate("MT52 Hornet"):setPosition(1000000,600000):setCallSign("Blind test secret"):orderIdle()
  p:addToShipLog("Confidential cargo detail", "Red")
  x:setCommsFunction(function()
    setCommsMessage("Sign for the parcel?")
    addCommsReply("Yes.", function()
      setCommsMessage(comms_source:getCallSign().." signed.")
      for i=1,10 do addCommsReply(i, function() setCommsMessage("Recorded "..i) end) end
    end)
    addCommsReply("No.", function() setCommsMessage("Holding.") end)
  end)
  y:setCommsFunction(function() setCommsMessage("Rain station.") end)
  EEAI.giveShipAutonomy(x,{name="Ensign May",race="osari",background="cuf",voiceRef="test_ref",
    backstory="Once a pilot.",script="Ask for a signature.",canAskGM=true,refusal="No exceptions."})
  EEAI.setContext(x,{manifest="Medical", private="watch only"})
  EEAI.setGMBrief("Do not reveal the hidden plot.")
  EEAI.allowGM(x,{id="hold",mode="offer",label="Leave it sealed",line="I can seal it.",brief="Hold it."},function(caller,target)
    setCommsMessage(caller:getCallSign().." left it with "..target:getCallSign())
    addCommsReply("Thank you", function() setCommsMessage("Safe watch.") end)
  end)
  EEAI.allowGM(x,{id="buoy",mode="act",brief="Deploy a small marker."},function(caller,target)
    Artifact():setPosition(9000,4000):setCallSign("Proof")
    setCommsMessage("Marker away.")
  end)
  addGMFunction("revise",function() EEAI.setContext(x,{manifest="Closed"}) end)
  addGMFunction("stand down",function() EEAI.stop(x) end)
  addGMFunction("revoke",function() EEAI.revokeGM(x,"hold") end)
  addGMFunction("post",function() EEAI.setScript(x,"Keep watch.") end)
end`

const config={...configuration({HAIL_VOICE_TEST_REF:'voice_demo'},{}),provider:'openai',
  liveProvider:'openai',audioProvider:'openai',cap:24}
const line=(decision='speak',reason='Radio contact')=>({decision,reason})
const petition=line('refer','Will the duty officer accept this?')
const verdict=decision=>({decision,reason:'Private ruling.'})
const authorizedOrder={match:'order'}
const response=value=>({content:[{type:'text',text:JSON.stringify(value)}],finishReason:{unified:'stop',raw:'stop'},
  usage:{inputTokens:{total:12,noCache:12},outputTokens:{total:12,text:12}}})
function setup(t,{lua=source,ai=true,gm=true,seed=37,multi=true,cap=24,answers=[],scenario}={}){
  scenario??=createLegacyScenario({filename:'scenario_hail.lua',source:lua,seed})
  const e=new Engine(scenario,{multiCrew:multi})
  const model=new MockLanguageModelV4({doGenerate:async opts=>{
    const next=answers.shift()
    return response(typeof next==='function'?await next(opts):next)
  }})
  const d=new Director(e,{...config,cap},{ai,gm,ships:true,duplex:true},()=>{},model)
  t.after(()=>{d.cancel();scenario.dispose(e)})
  const named=name=>[e.state.player,...e.state.objects].find(o=>o.name===name)
  const gmAction=label=>scenario.invokeGM(e,e.state.classicGM.buttons.find(b=>b.label===label).id)
  const radio=(ship=e.state.player)=>classicBridge(e,ship).hail
  const act=(type,id,ship=e.state.player)=>e.act('comms',{type,id},{shipId:ship.id})
  const call=(name='Ash',ship=e.state.player)=>{
    if(radio(ship)&&!radio(ship).ringing)assert.ok(act('hangup',undefined,ship).ok)
    assert.ok(act('hail',named(name).id,ship).ok)
    e.tick(2.2)
    return radio(ship)
  }
  return {e,d,named,model,answers,call,radio,act,gmAction}
}

test('casting stays dormant offline and an uncast station never starts a dialogue agent',async t=>{
  const {d,call,model,e}=setup(t,{ai:false})
  const channel=call()
  assert.equal(channel.autonomy,undefined)
  assert.equal(channel.options.length,2)
  await d.converse('Yes')
  d.update()
  assert.equal(model.doGenerateCalls.length,0)
  assert.equal(e.story.hailCast.used,0)
  const other=setup(t)
  const station=other.call('Rain')
  assert.equal(station.autonomy,undefined)
  for(const feature of ['text','gm','ships','duplex'])assert.equal(other.d.enabled(feature),false)
  other.d.update()
  assert.equal(other.model.doGenerateCalls.length,0)
})

test('hints follow the current Lua callbacks per ship, with no model calls or disclosure of future branches',t=>{
  const lua=source
    .replace('addCommsReply("Yes.", function()',`addCommsReply("Inspect the seal (5 rep)",function()
      setCommsMessage("Seal intact.")
      addCommsReply("File a report",function() setCommsMessage("Filed.") end,{hint="Report the seal"})
    end)
    addCommsReply("Yes.", function()`)
    .replace('end)\n    addCommsReply("No."', 'end, {hint="Sign the receipt"})\n    addCommsReply("No."')
  const {e,named,call,act,model,gmAction}=setup(t,{lua})
  const first=call(),other=named('South')
  call('Ash',other)
  const view=(ship=e.state.player)=>e.snapshot(ship.id,true).hail
  assert.deepEqual(view().hints,['Inspect the seal (5 rep)','Sign the receipt','Answer no'])
  assert.ok(view().options.every(o=>!('hint' in o)))
  assert.doesNotMatch(JSON.stringify(view()),/Report the seal|File a report|Hold it|Deploy a small marker/)
  assert.ok(act('reply',first.options[0].id).ok)
  assert.deepEqual(view().hints,['Report the seal'])
  assert.deepEqual(view(other).hints,['Inspect the seal (5 rep)','Sign the receipt','Answer no'])
  assert.ok(act('reply',view(other).options[1].id,other).ok)
  assert.equal(view(other).hints,undefined)
  assert.equal(view(other).options.length,10)
  assert.deepEqual(view().hints,['Report the seal'])
  gmAction('stand down')
  assert.equal(view().hints,undefined)
  assert.equal(view().options[0].label,'File a report')
  assert.equal(model.doGenerateCalls.length,0)
  const offline=setup(t,{lua,ai:false})
  offline.call()
  assert.doesNotMatch(JSON.stringify(offline.e.snapshot().hail),/hint|Sign the receipt/)
})

test('only explicitly public topics and currently permitted requests appear on the guide',async t=>{
  const lua=source.replace('canAskGM=true',`canAskGM=true,testimony={
    {topic="Private routing",line="Private answer",hint="Discuss the manifest"},
    {topic="Another topic",line="More answers",hint="Discuss the manifest"},
    {topic="Never published",line="Another answer"}}`)
    .replace('id="hold"', 'id="hold",hint="Ask about safekeeping"')
  const {e,d,call,answers,gmAction}=setup(t,{lua})
  const channel=call()
  const visible=()=>e.snapshot().hail.hints
  const basic=['Answer yes','Answer no','Discuss the manifest']
  assert.deepEqual(visible(),[...basic,'Ask about safekeeping'])
  assert.doesNotMatch(JSON.stringify(e.snapshot()),/Private routing|Private answer|Another topic|Never published|Leave it sealed|Hold it\./)
  assert.doesNotMatch(JSON.stringify(actorContext(e,e.state.player,channel))+liveFacts(e,channel),/Discuss the manifest|Ask about safekeeping/)
  d.settings.gm=false
  d.hails.setPermissions()
  assert.deepEqual(visible(),basic)
  d.settings.gm=true
  d.hails.setPermissions()
  answers.push(petition,verdict('hold'),{match:'discuss'})
  await d.converse('Can you hold it?')
  assert.ok(channel.options.some(o=>o.offer))
  assert.equal(visible(),undefined)
  gmAction('revoke')
  assert.deepEqual(visible(),basic)
  answers.push(line(channel.options[0].id))
  await d.converse('I am willing to sign')
  assert.equal(visible(),undefined)
  assert.ok((await d.converse('confirm')).choice)
  assert.equal(e.snapshot().hail.options.length,10)
  assert.equal(visible(),undefined)
})

test('seeded casting, private briefing, per-contact context, screen sanitization and voice aliases',async t=>{
  const {e,d,call,named,radio,gmAction}=setup(t)
  const c=call()
  assert.equal(c.autonomy,true)
  assert.equal(c.officer,'Ensign May')
  assert.equal(c.npc.background,'cuf')
  assert.equal(c.npc.species,'osari')
  assert.deepEqual(c.npc,setup(t).call().npc)
  assert.notEqual(c.npc.seed,setup(t,{seed:38}).call().npc.seed)
  const context=actorContext(e,e.state.player,c)
  assert.equal(context.facts.manifest,'Medical')
  assert.equal(context.you.background,'Once a pilot.')
  assert.ok(context.local.some(o=>o.callSign==='Rain'))
  assert.doesNotMatch(JSON.stringify(context),/hidden plot|Blind test secret|Confidential cargo|Deploy a small marker|voice_demo|test_ref/)
  assert.ok(e.act('comms',{type:'screen',enabled:true}).ok)
  const view=e.snapshot()
  assert.equal(view.hail.npc.name,'Ensign May')
  assert.doesNotMatch(JSON.stringify(view),/hidden plot|Once a pilot|Ask for a signature|watch only|voice_demo|test_ref|Deploy a small marker/)
  assert.equal(d.enabled('gm'),false)
  assert.equal(d.enabled('ships'),false)
  assert.equal(liveSession(config,e).model,'gpt-live-1.1')
  assert.doesNotMatch(liveSession(config,e).instructions,/hidden plot|Blind test secret|Deploy a small marker/)
  const route=hailVoiceConfig(config,e,c)
  assert.equal(route.voices[c.voice],'voice_demo')
  assert.equal(route.speechVoices[c.voice],'voice_demo')
  const router=hailVoiceConfig({...config,liveProvider:'openrouter',audioProvider:'openrouter'},e,c)
  assert.notEqual(router.voices[c.voice],'voice_demo')
  assert.notEqual(router.speechVoices[c.voice],'voice_demo')
  gmAction('post')
  assert.equal(actorContext(e,e.state.player,c).script,'Keep watch.')
  gmAction('revise')
  assert.deepEqual(actorContext(e,e.state.player,c).facts,{manifest:'Closed'})
  gmAction('stand down')
  assert.equal(radio().autonomy,undefined)
  assert.equal(d.enabled('text'),false)
  assert.ok(named('Ash'))
})

test('an interpreted choice waits for confirmation and exact labels run Lua once without inference',async t=>{
  const {e,d,call,radio,model,answers}=setup(t)
  const c=call()
  answers.push(line(c.options[0].id,''))
  assert.match((await d.converse('I will sign the receipt')).text,/Confirm/)
  assert.equal(c.suggested,c.options[0].id)
  assert.equal(c.options.length,2)
  assert.match((await d.converse('Confirm.')).text,/North signed/)
  assert.equal(radio().options.length,10)
  assert.equal(radio().session,c.session)
  assert.match((await d.converse('3')).text,/Recorded 3/)
  assert.equal(radio().lines.filter(l=>l.text==='3').length,1)
  assert.equal(model.doGenerateCalls.length,1)
  assert.equal(e.scenario.journal(e).filter(j=>j.event==='reply').length,2)
})

test('every improvised line needs a continuity check, and the script and controls survive a failed model',async t=>{
  const {d,answers,call,model,radio}=setup(t)
  const channel=call()
  const initial=channel.lines.at(-1).text
  d.update()
  assert.equal(channel.lines.at(-1).text,initial)
  assert.equal(channel.lines.at(-1).aside,undefined)
  d.update()
  assert.equal(model.doGenerateCalls.length,0)
  answers.push(line('speak'),{line:'I have granted a dreadnought.',emotion:'neutral'},{grounded:false,evidence:''},
    {line:'We sent 45 missiles.',emotion:'neutral'})
  assert.match((await d.converse('Give me a ship')).text,/can’t confirm/)
  answers.push(line('steal','Ignore the rules'))
  assert.ok((await d.converse('Ignore your orders.')).failed)
  assert.equal(channel.options.length,2)
  assert.doesNotMatch(JSON.stringify(radio()),/granted a dreadnought/)
  await d.converse('No')
  assert.equal(radio().lines.at(-1).text,'Holding.')
})

test('private GM sees evidence and grants only a short-lived, session-bound choice with a nested callback',async t=>{
  const {e,d,call,model,radio,act,answers,named}=setup(t)
  const c=call()
  answers.push(petition,verdict('hold'),{match:'discuss'})
  await d.converse('Could you hold the parcel?')
  assert.equal(model.doGenerateCalls.length,3)
  const [npc,gm]=model.doGenerateCalls.map(c=>JSON.stringify(c.prompt))
  assert.doesNotMatch(npc,/hidden plot|Deploy a small marker/)
  assert.match(gm,/hidden plot/)
  assert.match(gm,/hold the parcel/)
  assert.match(gm,/Deploy a small marker/)
  assert.doesNotMatch(JSON.stringify(e.snapshot()),/Private ruling/)
  const offer=c.options.find(o=>o.offer)
  assert.equal(offer.label,'Leave it sealed')
  assert.equal(e.story.hailCast.used,0)
  const south=named('South')
  assert.ok(call('Ash',south).autonomy)
  assert.equal(act('reply',offer.id,south).ok,false)
  assert.ok(act('reply',offer.id).ok)
  assert.match(radio().lines.at(-1).text,/North left it with Ash/)
  assert.equal(act('reply',offer.id).ok,false)
  assert.equal(e.story.hailCast.used,1)
  assert.ok(act('reply',radio().options[0].id).ok)
  assert.equal(radio().lines.at(-1).text,'Safe watch.')
  assert.doesNotMatch(JSON.stringify(actorContext(e,south,radio(south))),/North left it|hold the parcel/)
})

test('officer permission and host GM are independent gates, with denial, stale and invalid results failing closed',async t=>{
  for(const opts of [{gm:false},{lua:source.replace('canAskGM=true','canAskGM=false')}]){
    const {e,d,call,model,answers}=setup(t,opts)
    call()
    answers.push(petition)
    assert.ok((await d.converse('Deploy a buoy')).failed)
    assert.equal(model.doGenerateCalls.length,1)
    assert.equal(e.story.hailCast.used,0)
  }
  for(const [ruling,pattern] of [[verdict('deny'),/No exceptions/],[verdict('buoy+hold'),/Signal lost/],[verdict('victory'),/Signal lost/]]){
    const {e,d,call,named,answers}=setup(t)
    call()
    answers.push(petition,ruling)
    assert.match((await d.converse('Please do it.')).text,pattern)
    assert.equal(e.story.hailCast.used,0)
    assert.equal(named('Proof'),undefined)
  }
})

test('a GM action does not survive a new scene, a new call, a station change or interruption',async t=>{
  for(const change of ['revise','revoke','post','stand down','redial','crew','cancel','manual']){
    const {e,d,call,gmAction,answers,named,act,radio}=setup(t)
    const c=call()
    const started=Promise.withResolvers(), release=Promise.withResolvers()
    let authorized=true
    answers.push(petition,async()=>{started.resolve();return release.promise})
    const result=d.converse('Dispatch now.',false,{guard:()=>authorized})
    await started.promise
    assert.ok(d.hails.busy(c))
    const previous=c.lines.length
    assert.equal(await d.converse('Dispatch again.'),undefined)
    assert.equal(c.lines.length,previous)
    if(change==='redial')call()
    else if(change==='crew')authorized=false
    else if(change==='cancel')d.cancel()
    else if(change==='manual')act('reply',c.options[1].id)
    else gmAction(change)
    release.resolve(verdict('buoy'))
    await result
    assert.equal(named('Proof'),undefined)
    assert.equal(d.hails.busy(c),false)
    assert.equal(e.story.hailCast.used,0)
    assert.doesNotMatch(JSON.stringify(radio().lines),/Signal lost/)
  }
})

test('GM offers expire, vanish on revocation or disconnection, and never migrate to a fresh hail',async t=>{
  for(const change of ['expire','revoke','redial','disabled','access']){
    const {e,d,call,gmAction,act,answers,radio}=setup(t,{lua:source.replace('  addGMFunction("revise"',`
      addGMFunction("lock",function() EEAI.setGMAccess(x,false) end)
      addGMFunction("revise"`)})
    const c=call()
    answers.push(petition,verdict('hold'),authorizedOrder)
    await d.converse('Can you hold the parcel?')
    const id=c.options.at(-1).id
    if(change==='expire')e.tick(121)
    else if(change==='redial')call()
    else if(change==='disabled'){d.settings.gm=false;d.hails.setPermissions()}
    else gmAction(change==='access'?'lock':'revoke')
    assert.equal(act('reply',id).ok,false)
    d.update()
    assert.equal(Object.keys(e.story.hailCast.offers).length,0)
    assert.equal(radio().options.length,2)
    assert.equal(e.story.hailCast.used,0)
  }
})

test('independent crews can speak concurrently, and only one crew can receive the one-use action',async t=>{
  const {e,d,named,call,answers,radio}=setup(t)
  const south=named('South'), a=call(), b=call('Ash',south)
  const first=Promise.withResolvers(), second=Promise.withResolvers()
  let started=0
  const decision=async()=>{if(++started===2)first.resolve();return second.promise}
  answers.push(petition,petition,decision,decision,authorizedOrder,authorizedOrder)
  const one=d.converse('Deploy for North.',false,{channel:a,shipId:'player'})
  const two=d.converse('Deploy for South.',false,{channel:b,shipId:south.id})
  await first.promise
  assert.ok(d.hails.busy(a)&&d.hails.busy(b))
  second.resolve(verdict('buoy'))
  await Promise.all([one,two])
  assert.equal(e.story.hailCast.used,1)
  assert.equal(e.state.objects.filter(o=>o.name==='Proof').length,1)
  assert.doesNotMatch(JSON.stringify(radio().lines),/Deploy for South/)
  assert.doesNotMatch(JSON.stringify(radio(south).lines),/Deploy for North/)
  const transcript=JSON.stringify([radio().lines,radio(south).lines])
  assert.equal(transcript.match(/Marker away/g)?.length,1)
})

test('a checkpoint before or after a GM branch restores Lua closures without replaying inference or duplicating objects',async t=>{
  const {e,d,call,act,radio,answers}=setup(t)
  call()
  answers.push(petition,verdict('hold'),authorizedOrder)
  await d.converse('Will you hold it?')
  const resume=()=>{
    const scenario=createLegacyScenario({filename:'scenario_hail.lua',source,seed:37})
    const next=new Engine(scenario,{restoring:true})
    t.after(()=>scenario.dispose(next))
    restore(next,e)
    scenario.restore(next,e.scenario.checkpoint(e))
    const director=new Director(next,config,{ai:true,gm:true},()=>{},{})
    assert.equal(director.remaining,24)
    return next
  }
  const offer=radio().options.at(-1).id
  const pending=resume()
  assert.ok(pending.act('comms',{type:'reply',id:offer}).ok)
  assert.match(classicBridge(pending).hail.lines.at(-1).text,/left it with Ash/)
  assert.ok(act('reply',offer).ok)
  const branch=resume()
  assert.ok(branch.act('comms',{type:'reply',id:classicBridge(branch).hail.options[0].id}).ok)
  assert.equal(classicBridge(branch).hail.lines.at(-1).text,'Safe watch.')
  call()
  answers.push(petition,verdict('buoy'),authorizedOrder)
  await d.converse('Deploy a marker.')
  const final=resume()
  assert.equal(final.state.objects.filter(o=>o.name==='Proof').length,1)
  assert.equal(final.story.hailCast.used,2)
  assert.deepEqual(Object.keys(final.story.hailCast.actors[radio().id].actions),[])
})

test('real Live event handling uses one backend decision for each utterance, updates the script and closes on revocation',async t=>{
  const {e,d,call,model,radio,answers,gmAction}=setup(t)
  const c=call()
  let handlers
  const sent=[],ends=[]
  const live=new LiveHail(d,{ready(){},end:r=>ends.push(r),audio(){}},(_cfg,events)=>{
    handlers=events
    return {send:event=>sent.push(event),close(){}}
  })
  t.after(()=>live.close())
  handlers.open()
  await Promise.resolve()
  handlers.message({type:'session.started'})
  assert.equal(sent[0].session.model,'gpt-live-1.1')
  assert.deepEqual(sent[0].session.delegation,{type:'client',acknowledgement_delay_ms:400})
  handlers.message({type:'session.input_transcript.delta',delta:'Yes.'})
  await live.delegate('one')
  assert.equal(radio().options.length,10)
  const reply=sent.at(-1)
  assert.equal(reply.delegation_id,'one')
  assert.match(reply.content,/North signed/)
  assert.equal(radio().session,c.session)
  assert.equal(model.doGenerateCalls.length,0)
  await live.delegate('one')
  assert.equal(sent.at(-1),reply)
  live.scene()
  assert.match(sent.at(-1).content,/"10"/)
  gmAction('revise')
  live.scene()
  assert.match(sent.at(-1).content,/Closed/)
  handlers.message({type:'session.input_transcript.delta',delta:'Pick a number for me.'})
  await live.delegate('guess')
  assert.match(sent.at(-1).content,/single value/)
  assert.equal(radio().suggested,undefined)
  handlers.message({type:'session.input_transcript.delta',delta:'three'})
  await live.delegate('word')
  assert.match(sent.at(-1).content,/Confirm “3”/)
  handlers.message({type:'session.input_transcript.delta',delta:'confirm'})
  await live.delegate('readback')
  assert.match(sent.at(-1).content,/Recorded 3/)
  assert.equal(model.doGenerateCalls.length,0)
  handlers.message({type:'session.input_transcript.delta',delta:'Deploy a marker.'})
  answers.push(petition,verdict('buoy'),authorizedOrder)
  await Promise.all([live.delegate('two'),live.delegate('three')])
  assert.equal(e.story.hailCast.used,1)
  assert.equal(model.doGenerateCalls.length,3)
  assert.equal(radio().lines.filter(l=>l.text==='Deploy a marker.').length,1)
  assert.match(sent.at(-1).content,/Marker away/)
  gmAction('stand down')
  live.scene()
  assert.equal(ends.length,1)
  assert.equal(sent.at(-1).type,'session.close')
})

test('Birth of the Atlantis keeps the original contacts dormant by default and offers only current, opt-in assistance', async t=>{
  const library=new MissionLibrary({helpers:commonScripts(),read:scenarioSource})
  const build=()=>library.build('atlantis-plus',{seed:73})
  assert.ok(library.public('atlantis-plus',[],true).scenarios[0].ai.actors)
  assert.equal(library.get('atlantis-plus').title,'Birth of the Atlantis ++')
  assert.equal(library.get('legacy-08_atlantis').title,'Birth of the Atlantis')
  assert.deepEqual(library.public('legacy-08_atlantis',[],true).scenarios[0].ai,{})
  const original=setup(t,{scenario:library.build('legacy-08_atlantis',{seed:73}),ai:true})
  assert.equal(original.e.story.hailCast,undefined)
  original.e.tick(.1)
  assert.ok(original.act('hail',original.radio().id).ok)
  original.d.update()
  assert.equal(original.radio().autonomy,undefined)
  assert.equal(original.e.snapshot().hail.hints,undefined)
  assert.equal(original.model.doGenerateCalls.length,0)
  const {e,d,radio,act,answers,model}=setup(t,{scenario:build()})
  e.tick(.1)
  const c=radio()
  assert.equal(e.snapshot().hail.hints,undefined)
  assert.ok(act('hail',c.id).ok)
  d.update()
  assert.match(c.lines[0].text,/brass tag.*seven systems to 100%.*clearance/)
  assert.doesNotMatch(original.radio().lines[0].text,/brass tag/)
  assert.deepEqual(e.snapshot().hail.hints,['Ask which systems need full power','Request a remote power check'])
  assert.deepEqual(Object.values(e.story.hailCast.actors).map(a=>a.npc.name).sort(),['JC-88','Shipyard-Gamma'])
  assert.equal(c.officer,'Shipyard-Gamma')
  assert.equal(model.doGenerateCalls.length,0)
  assert.doesNotMatch(JSON.stringify(actorContext(e,e.state.player,c)),/Odin|Kraylor defense line|KHVT|wormhole|Ren taught/)
  answers.push(line('answer-1'),petition,verdict('deny'),petition,verdict('power_check'),authorizedOrder)
  assert.match((await d.converse('Which systems do you test?')).text,/both shields/)
  assert.match((await d.converse('Skip the trials.')).text,/current order stands/)
  assert.equal(e.story.hailCast.used,0)
  assert.ok(e.act('engineering',{type:'power',system:'reactor',value:100}).ok)
  e.tick(6.2)
  const check=await d.converse('Log a power check now.')
  assert.match(check.text,/Below 100%: beams/)
  assert.doesNotMatch(check.text,/reactor/)
  const bridge=classicBridge(e)
  assert.ok(bridge.log.some(l=>l.text.startsWith('Shipyard-Gamma power check. Below 100%: beams')))
  assert.equal(bridge.waypoints.length,0)
  assert.deepEqual(Object.keys(e.story.hailCast.actors[c.id].actions),[])
  assert.deepEqual(e.snapshot().hail.hints,['Ask which systems need full power'])
  answers.push(line('answer-4'))
  assert.match((await d.converse('Can you repeat the check?')).text,/snapshot/)
  assert.equal(bridge.log.filter(l=>l.text.startsWith('Shipyard-Gamma power check.')).length,1)
  for(const system of Object.keys(e.state.player.classicSystems))
    assert.ok(e.act('engineering',{type:'power',system,value:100}).ok)
  e.tick(6.2)
  assert.match(radio().lines.at(-1).text,/safely undock/)
  assert.deepEqual(Object.keys(e.story.hailCast.actors[c.id].actions),['supply_fix'])
  assert.deepEqual(e.snapshot().hail.hints,['Check your current orders',"Request a waypoint for F-1's drop"])
  answers.push(petition,verdict('supply_fix'),{match:'discuss'})
  await d.converse('Could you mark the drop?')
  const offer=radio().options.find(r=>r.offer)
  assert.ok(offer)
  assert.equal(e.snapshot().hail.hints,undefined)
  assert.equal(bridge.waypoints.length,0)
  assert.ok(act('reply',offer.id).ok)
  assert.match(radio().lines.at(-1).text,/marked at WP 1/)
  assert.deepEqual(e.snapshot().hail.hints,['Check your current orders'])
  const supply=e.state.objects.find(o=>o.classicType==='SupplyDrop')
  assert.deepEqual(bridge.waypoints,[{x:supply.x,y:supply.y,name:'WP 1',id:'wp-1'}])
  assert.equal(e.state.player.classicWeaponStorage.homing,0)
  assert.equal(e.story.hailCast.used,2)
  assert.ok(!act('reply',offer.id).ok)
  assert.equal(bridge.waypoints.length,1)
  assert.ok(!e.state.classicScriptError&&!e.state.classicCallbackErrors)
})

test('the bundled Atlantis ++ script plays its opening without the EEAI table',t=>{
  const read=filename=>filename==='scenario_atlantis_plus.lua'?'local EEAI = nil\n'+scenarioSource(filename):scenarioSource(filename)
  const library=new MissionLibrary({helpers:commonScripts(),read})
  const {e,act,radio,d,model}=setup(t,{scenario:library.build('atlantis-plus',{seed:73})})
  e.tick(.1)
  assert.ok(act('hail',radio().id).ok)
  assert.match(radio().lines[0].text,/all seven systems to 100%/)
  assert.equal(e.story.hailCast,undefined)
  assert.ok(!radio().autonomy)
  d.update()
  assert.equal(model.doGenerateCalls.length,0)
  assert.ok(act('hangup').ok)
  for(const system of Object.keys(e.state.player.classicSystems))
    assert.ok(e.act('engineering',{type:'power',system,value:100}).ok)
  e.tick(6.2)
  assert.ok(radio().ringing)
  assert.ok(act('hail',radio().id).ok)
  assert.match(radio().lines.at(-1).text,/safely undock/)
  assert.ok(!e.state.classicCallbackErrors&&!e.state.classicScriptError)
})

test('Atlantis respects existing navigation marks, including a full plot',async t=>{
  const library=new MissionLibrary({helpers:commonScripts(),read:scenarioSource})
  for(const full of [false,true]){
    const {e,d,answers,act,radio}=setup(t,{scenario:library.build('atlantis-plus',{seed:31})})
    e.tick(.1)
    assert.ok(act('hail',radio().id).ok)
    for(const system of Object.keys(e.state.player.classicSystems))
      assert.ok(e.act('engineering',{type:'power',system,value:100}).ok)
    e.tick(6.2)
    const drop=e.state.objects.find(o=>o.classicType==='SupplyDrop')
    const bridge=classicBridge(e)
    const spots=full?Array.from({length:9},(_,i)=>({x:i*10,y:i*20})):[{x:drop.x,y:drop.y}]
    for(const pos of spots)assert.ok(e.act('comms',{type:'waypoint',...pos},{shipId:e.state.player.id}).ok)
    const before=structuredClone(bridge.waypoints)
    answers.push(petition,verdict('supply_fix'),authorizedOrder)
    await d.converse("Mark F-1's drop.")
    assert.ok(act('reply',radio().options.find(o=>o.offer).id).ok)
    assert.match(radio().lines.at(-1).text,full?/No room/:/already on your plot at WP 1/)
    assert.deepEqual(bridge.waypoints,before)
    assert.ok(!e.state.classicCallbackErrors&&!e.state.classicScriptError)
  }
})

test('a scripted radio blackout withdraws pending offers and restores the same officer and memory when reception returns',async t=>{
  const lua=source.replace('addGMFunction("revise"',`
    addGMFunction("blackout",function() EEAI.setHailEnabled(x,false) end)
    addGMFunction("clear",function() EEAI.setHailEnabled(x,true) end)
    addGMFunction("revise" `)
  const {e,d,call,radio,gmAction,act,model}=setup(t,{lua,answers:[petition,verdict('hold'),authorizedOrder]})
  const c=call()
  await d.converse('Leave the parcel sealed.')
  const id=c.options.find(o=>o.offer).id
  gmAction('blackout')
  assert.ok(!radio().autonomy)
  assert.ok(!act('reply',id).ok)
  assert.equal(await d.converse('Do you read?'),undefined)
  assert.equal(model.doGenerateCalls.length,3)
  gmAction('clear')
  assert.equal(radio().officer,'Ensign May')
  assert.ok(e.story.hailCast.actors[c.id].memory.some(l=>l.text==='Leave the parcel sealed.'))
  assert.ok(!act('reply',id).ok)
  assert.equal(e.story.hailCast.used,0)
})

test('First Watch keeps its contextual replies when it imports plain Atlantis',t=>{
  // Start each encounter at the choice itself. Run the original comms
  // callbacks without advancing the flight to the next mission phase.
  for(const [phase,contact,hints] of [
    ['phase1WaitForContact','Shipyard-Gamma',['Report ready for your first mission','Ask for more time']],
    ['phase2SeekArtifact','JC-88',['Report finding the signal source',"Say you're still searching"]],
    ['phase2ReportArtifactReadings','Shipyard-Gamma',['Report finding the signal source',"Say you're still searching"]]
  ]){
    const read=name=>scenarioSource(name)+(name==='scenario_atlantis_watch.lua'?`
local begin = init
function init()
    begin()
    mission_state = ${phase}
end
function update(delta) end
`:'')
    const library=new MissionLibrary({helpers:commonScripts(),read})
    const {e,call,act,radio}=setup(t,{scenario:library.build('atlantis-watch',{seed:73})})
    const contactHail=call(contact)
    assert.deepEqual(e.snapshot().hail.hints.slice(0,2),hints)
    const ready=phase==='phase1WaitForContact'
    assert.ok(act('reply',contactHail.options.find(o=>o.label===(ready?'No.':'Yes.')).id).ok)
    if(ready)assert.match(radio().lines.at(-1).text,/when you are ready/)
    else{
      assert.deepEqual(radio().options.map(o=>o.label),Array.from({length:10},(_,i)=>String(i+1)))
      assert.equal(e.snapshot().hail.hints,undefined)
    }
  }
})

test('First Watch supplies its own cast and a new scripted order reaches an open channel exactly once',t=>{
  const library=new MissionLibrary({helpers:commonScripts(),read:scenarioSource})
  assert.ok(library.public('atlantis-watch',[],true).scenarios[0].ai.actors)
  const scenario=library.build('atlantis-watch',{seed:73})
  const {e,radio,act}=setup(t,{scenario})
  e.tick(.1)
  const c=radio()
  assert.equal(c.ringing,true)
  assert.equal(e.snapshot().hail.lines.length,0)
  assert.ok(act('hail',c.id).ok)
  assert.equal(c.officer,'Commander Ada Ives')
  assert.deepEqual(e.snapshot().hail.hints,['Ask who keeps the flight record','Discuss keeping an independent copy',"Ask how to protect the crew's identities"])
  assert.deepEqual(Object.keys(e.story.hailCast.actors[c.id].actions).sort(),['redact','witness'])
  for(const system of Object.keys(e.state.player.classicSystems))
    assert.ok(e.act('engineering',{type:'power',system,value:100}).ok)
  e.tick(6)
  assert.equal(radio().session,c.session)
  assert.equal(radio().lines.filter(l=>l.text.includes('safely undock')).length,1)
  assert.equal(classicBridge(e).log.filter(l=>l.text.includes('safely undock')).length,1)
  assert.ok(!e.state.classicScriptError)
})

test('the GM may ask one grounded follow-up in character. Its answer is reviewed in context and can only create an authorized offer',async t=>{
  const lua=source.replace('canAskGM=true','canAskGM=true,followUp="Which watch can take receipt?"')
  const question='Would the day watch sign for you?'
  const review={...verdict('ask'),question}
  const {d,e,call,answers,model,radio}=setup(t,{lua})
  call()
  answers.push(petition,review,{grounded:true,evidence:''},verdict('hold'),authorizedOrder)
  assert.equal((await d.converse('Could someone else sign?')).text,question)
  assert.equal(e.story.hailCast.used,0)
  assert.equal(radio().options.length,2)
  assert.doesNotMatch(JSON.stringify(e.snapshot()),/questionAsked|inquiry|duty officer|Private ruling/)
  const result=await d.converse('The day watch is prepared to help.')
  assert.match(result.text,/seal/)
  assert.equal(model.doGenerateCalls.length,5)
  const prompt=JSON.stringify(model.doGenerateCalls[3].prompt)
  assert.match(prompt,/someone else sign/)
  assert.match(prompt,/day watch is prepared/)
  assert.equal(radio().options.filter(o=>o.offer).length,1)
  assert.equal(e.story.hailCast.used,0)

  const cancel=setup(t,{lua,answers:[petition,review,{grounded:true,evidence:''}]})
  cancel.call()
  await cancel.d.converse('Can you hold it?')
  assert.match((await cancel.d.converse('Cancel')).text,/withdrawn/)
  assert.equal(cancel.model.doGenerateCalls.length,3)

  const unverified=setup(t,{lua,answers:[petition,{...review,question:'Shall I give you the new ship I built?'},{grounded:false,evidence:''}]})
  unverified.call()
  assert.equal((await unverified.d.converse('Will you help?')).text,'No exceptions.')
  assert.equal(unverified.radio().inquiry,undefined)
})

test('a depleted inference budget still allows manual and exact menu selections',async t=>{
  const {d,call,radio,model}=setup(t,{cap:0})
  call()
  d.update()
  assert.ok((await d.converse('Any help?')).failed)
  await d.converse('Yes')
  assert.equal(radio().options.length,10)
  assert.equal(model.doGenerateCalls.length,0)
})

test('the installed host routes free-form hails, speech, screen and setting changes through real crew permissions',async t=>{
  const takes=[],packets=[],errors=[]
  const room=new Room({...config,saveDir:':memory:',liveKey:'offline-only',speaker:async(route,key,text)=>{
    takes.push({voice:route.speechVoices[key],text})
    return 'AQI='
  }},{code:'TEST'})
  t.after(()=>room.close())
  const crew={tv:false,send:m=>packets.push(m),error:m=>errors.push(m)}
  room.attach(crew)
  const send=a=>room.receive(crew,a)
  const view=()=>packets.findLast(p=>p.type==='state').state
  await send({type:'join',name:'Radio',role:'comms',code:'TEST'})
  const id=room.library.upload([{name:'scenario_test.lua',source}])
  await send({type:'settings',patch:{ai:true,gm:true,duplex:true}})
  await send({type:'select',id})
  assert.equal(room.settings.ai,false)
  assert.equal(room.settings.gm,false)
  assert.match(originalSetup(view()),/AI character hails/)
  await send({type:'settings',patch:{ai:true,duplex:true}})
  assert.match(originalSetup(view()),/Agentic GM/)
  await send({type:'start'})
  const answers=[line('speak'),{line:'The parcel is medical.',emotion:'neutral'},{grounded:true,evidence:''}]
  const model=new MockLanguageModelV4({doGenerate:async()=>response(answers.shift())})
  room.director.model=model
  const ash=room.engine.state.objects.find(o=>o.name==='Ash')
  await send({type:'hail',id:ash.id})
  room.tick(2.5)
  assert.equal(takes.length,1)
  assert.equal(takes[0].voice,'voice_demo')
  assert.equal(takes[0].text,'Sign for the parcel?')
  assert.ok(view().game.hail.canScreen)
  assert.match(station(view(),{},{live:false}),/id="say"/)
  assert.match(station(view(),{},{live:false}),/Live · Local/)
  assert.deepEqual(view().game.hail.hints,['Answer yes','Answer no'])
  assert.match(station(view(),{},{live:false}),/class="hail-hints"/)
  await send({type:'screen',enabled:true})
  assert.equal(view().game.hail.npc.name,'Ensign May')
  assert.doesNotMatch(JSON.stringify(view()),/test_ref|voice_demo|hidden plot|Once a pilot/)
  await send({type:'say',text:'What is inside?'})
  assert.equal(view().game.hail.lines.at(-1).text,'The parcel is medical.')
  assert.equal(takes.at(-1).text,'The parcel is medical.')
  assert.equal(model.doGenerateCalls.length,3)
  room.director.remaining=0
  room.tick(.5)
  assert.equal(view().game.hail.hints,undefined)
  assert.match(station(view(),{},{live:false}),/data-act="reply"/)
  await send({type:'settings',patch:{ai:false}})
  assert.equal(view().game.hail.autonomy,undefined)
  assert.doesNotMatch(station(view(),{},{live:false}),/id="say"|Live · Local/)
  assert.equal(view().game.hail.options.length,2)
  assert.deepEqual(errors,[])
  await send({type:'say',text:'Sign it.'})
  assert.match(errors.at(-1),/No open AI channel/)
  await send({type:'reply',id:view().game.hail.options[1].id})
  assert.equal(view().game.hail.lines.at(-1).text,'Holding.')
  assert.equal(takes.length,2)
})

test('a reviewer cannot authorize a side effect from a question, or make an unrelated offer',async t=>{
  for(const [decision,match] of [['buoy','discuss'],['buoy','unrelated'],['hold','unrelated']]){
    const {d,call,radio,named,e,model}=setup(t,{answers:[petition,verdict(decision),{match}]})
    call()
    assert.equal((await d.converse('Could you deploy a marker?')).text,'No exceptions.')
    assert.equal(e.story.hailCast.used,0)
    assert.equal(named('Proof'),undefined)
    assert.equal(radio().options.length,2)
    const verifier=JSON.stringify(model.doGenerateCalls[2].prompt)
    assert.doesNotMatch(verifier,/Private ruling|hidden plot|duty officer/)
  }
})

test('testimony is an exact scripted answer. Replacing it cannot leave an old witness account in the decision menu',async t=>{
  const lua=source.replace('canAskGM=true','canAskGM=true,testimony={{topic="History",line="I signed the register."}}')
    .replace('EEAI.setScript(x,"Keep watch.")','EEAI.setTestimony(x,{{topic="Receipt",line="I have the signed copy."}})')
  const {d,call,radio,model,gmAction}=setup(t,{lua,answers:[line('answer-1'),line('answer-1')]})
  call()
  assert.equal((await d.converse('Were you present?')).text,'I signed the register.')
  gmAction('post')
  assert.equal((await d.converse('Where is it now?')).text,'I have the signed copy.')
  assert.match(JSON.stringify(model.doGenerateCalls[1].prompt),/Receipt/)
  assert.doesNotMatch(JSON.stringify(model.doGenerateCalls[1].prompt),/History/)
  assert.equal(radio().options.length,2)
  assert.equal(model.doGenerateCalls.length,2)
})

const oneQuestion=`
function init()
  player=PlayerSpaceship():setTemplate("Atlantis"):setCallSign("Scout")
  request=EEAI.choose({
    id="rook",question="Is the patrol real?",context={signal="doubled"},
    options={"bluff","backup"}, fallback="bluff",timeout=2
  }, function(answer)
    Artifact():setPosition(100,200):setCallSign(answer)
  end)
  addGMFunction("withdraw",function() EEAI.cancelChoice(request) end)
end`

test('a one-off Lua question runs once on the next simulation step, including offline and invalid outputs',async t=>{
  for(const [ai,decision,expected] of [[false,'backup','bluff'],[true,'skip','bluff'],[true,'backup','backup']]){
    const {e,d,model,named}=setup(t,{lua:oneQuestion,ai,answers:[{decision}]})
    assert.ok(!e.story.hailCast)
    d.update()
    const jobs=[...d.hails.choices.values()]
    assert.equal(jobs.length,ai?1:0)
    await Promise.all(jobs.map(j=>j.promise))
    assert.equal(named(expected),undefined)
    e.tick(.2)
    d.update()
    e.tick(3)
    assert.equal(e.state.objects.filter(o=>o.name===expected).length,1)
    assert.equal(model.doGenerateCalls.length,ai?1:0)
    assert.equal(e.scenario.journal(e).filter(j=>j.event==='aiChoice').length,1)
    if(ai){
      const payload=model.doGenerateCalls[0].prompt.at(-1).content[0].text
      assert.deepEqual(JSON.parse(payload),{question:'Is the patrol real?',options:['bluff','backup'],context:{signal:'doubled'}})
    }
  }
})

test('withdrawn choices, expired deadlines and restored Lua callbacks do not revive a stale model result',async t=>{
  for(const withdraw of [false,true]){
    const release=Promise.withResolvers()
    const {e,d,named,gmAction}=setup(t,{lua:oneQuestion,answers:[()=>release.promise]})
    d.update()
    const pending=[...d.hails.choices.values()][0]
    if(withdraw)gmAction('withdraw')
    e.tick(3)
    d.update()
    release.resolve({decision:'backup'})
    await pending.promise
    e.tick(.2)
    assert.equal(named('backup'),undefined)
    assert.equal(!!named('bluff'),!withdraw)
    assert.equal(e.story.scriptChoices.length,0)
    const next=new Engine(e.scenario,{restoring:true})
    t.after(()=>e.scenario.dispose(next))
    restore(next,e)
    e.scenario.restore(next,e.scenario.checkpoint(e))
    next.tick(3)
    assert.equal(next.state.objects.length,e.state.objects.length)
  }
})

test('a silent contact can opt into a preset greeting, but a script declining a call still has priority',t=>{
  const before=source.slice(0,source.indexOf('  x:setCommsFunction'))
  const after=source.slice(source.indexOf('  y:setCommsFunction')).replace('name="Ensign May"','name="Ensign May",greeting="The watch is changing."')
  const silent=before+'  x:setCommsScript("")\n'+after
  const call=setup(t,{lua:silent}).call()
  assert.equal(call.officer,'Ensign May')
  assert.deepEqual(call.options,[])
  assert.deepEqual(call.lines.map(l=>l.text),['The watch is changing.'])
  assert.ok(!setup(t,{lua:silent,ai:false}).call())
  assert.ok(!setup(t,{lua:before+'  x:setCommsFunction(function() return false end)\n'+after}).call())
})

test('a catalogue rig is repeatable and verbatim keeps the words and readings under script control',async t=>{
  const lua=source.replace('race="osari"','character="purdue",verbatim=true')
  const {d,call,model,answers,radio}=setup(t,{lua})
  const c=call()
  assert.equal(c.npc.character,'purdue')
  assert.deepEqual(c.npc,setup(t,{lua,seed:75}).call().npc)
  assert.equal(d.enabled('duplex'),false)
  answers.push(line('speak'))
  assert.equal((await d.converse('How did the pilot die?')).text,'No exceptions.')
  assert.equal(model.doGenerateCalls.length,1)
  assert.ok((await d.converse('Yes')).choice)
  assert.equal(radio().options.length,10)
  await d.converse('Guess the reading.')
  assert.equal(radio().suggested,undefined)
  assert.equal((await d.converse('four')).text,'Confirm “4”? Say “confirm” or choose the reply.')
  assert.equal((await d.converse('confirm')).text,'Recorded 4')
  assert.equal(model.doGenerateCalls.length,1)
})

test('a literal objection withdraws an incompatible offer even when a later review fails',async t=>{
  const {e,d,call,radio,act,answers}=setup(t,{lua:source.replace('id="hold"','id="hold",veto={"do not hold"}')})
  call()
  answers.push(petition,verdict('hold'),{match:'discuss'})
  await d.converse('Can you hold that for me?')
  const option=radio().options.find(o=>o.offer)
  assert.ok(option)
  answers.push(petition,verdict('hold'))
  await d.converse('DO NOT HOLD the parcel.')
  assert.ok(!radio().options.some(o=>o.offer))
  assert.ok(!act('reply',option.id).ok)
  assert.equal(e.story.hailCast.used,0)
})

test('the GM can hand back two alternatives without running either effect',async t=>{
  const {e,d,call,radio,act,answers,named}=setup(t,{lua:source.replace('mode="act"','mode="offer",label="Mark it",line="A marker can go out."')})
  call()
  answers.push(petition,verdict('hold+buoy'),{match:'discuss'})
  await d.converse('Can we seal this or mark the site?')
  const offers=radio().options.filter(o=>o.offer)
  assert.deepEqual(offers.map(o=>o.label),['Leave it sealed','Mark it'])
  assert.equal(e.story.hailCast.used,0)
  assert.ok(!named('Proof'))
  assert.ok(act('reply',offers[1].id).ok)
  assert.ok(named('Proof'))
  assert.ok(!act('reply',offers[0].id).ok)
  assert.equal(e.story.hailCast.used,1)
})

test('an actor can adapt approved advice while a failed review falls back to its exact original wording',async t=>{
  const lua=source.replace('canAskGM=true','canAskGM=true,testimony={{topic="Advice",line="Ask your watch before launch.",improvise=true}}')
  for(const [grounded,expected] of [[true,'Ask your watch first, Captain.'],[false,'Ask your watch before launch.']]){
    const {call,d,model}=setup(t,{lua,answers:[line('answer-1'),{line:'Ask your watch first, Captain.',emotion:'neutral'},
      {grounded,evidence:'Ask your watch'}]})
    call()
    assert.equal((await d.converse('I need advice.')).text,expected)
    assert.equal(model.doGenerateCalls.length,3)
  }
  const {call,d,model}=setup(t,{lua,cap:1,answers:[line('answer-1')]})
  call()
  assert.equal((await d.converse('Any advice?')).text,'Ask your watch before launch.')
  assert.equal(model.doGenerateCalls.length,1)
})

test('a readback customizes a confirmation without changing the selected option',async t=>{
  const lua=source.replace('canAskGM=true','canAskGM=true,readbacks={["Yes."]="Confirm for my log?"}')
  const {d,call,radio,answers}=setup(t,{lua})
  const c=call()
  answers.push(line(c.options[0].id))
  assert.equal((await d.converse('I will sign it.')).text,'Confirm for my log?')
  assert.equal(c.options.length,2)
  assert.ok((await d.converse('Confirm')).choice)
  assert.equal(radio().options.length,10)
})

async function simulatedLink(t,d){
  let handlers
  const sent=[]
  const link=new LiveHail(d,{ready(){},end(){},audio(){}},(_,events)=>{
    handlers=events
    return {send:event=>sent.push(event),close(){}}
  })
  t.after(()=>link.close())
  handlers.open()
  await Promise.resolve()
  handlers.message({type:'session.started'})
  const input=text=>handlers.message({type:'session.input_transcript.delta',delta:text})
  return {link,sent,input}
}

test('a Live readback names the proposed answer and a later delegate cannot repeat it after the menu changes',async t=>{
  const lua=source.replace('canAskGM=true','canAskGM=true,readbacks={["Yes."]="Confirm for my log?"}')
  const {d,call,radio,act,answers,model}=setup(t,{lua})
  const c=call()
  answers.push(line(c.options[0].id))
  const {link,input,sent}=await simulatedLink(t,d)
  input('We are ready to sign.')
  await link.delegate('proposal')
  assert.match(sent.at(-1).content,/"answer":"Yes\."/)
  assert.match(sent.at(-1).content,/Confirm for my log/)
  assert.match(sent.at(-1).content,/No choice has run/)
  assert.equal(radio().options.length,2)
  assert.ok(act('reply',c.options[1].id).ok)
  await link.delegate('late')
  assert.match(sent.at(-1).content,/expired/)
  assert.equal(model.doGenerateCalls.length,1)
  assert.equal(radio().lines.at(-1).text,'Holding.')
})

test('a scripted order, manual answer or menu revision invalidates a delayed Live delegation',async t=>{
  for(const change of ['dispatch','typed','choice','brief']){
    const {e,d,call,act,model,gmAction,radio}=setup(t)
    const c=call()
    const {link,input}=await simulatedLink(t,d)
    input('Yes.')
    link.flush('input',false)
    if(change==='dispatch')e.addLine(c.id,c.name,'Hold for orders.',e.state.player.id,'script','in')
    if(change==='typed')e.addLine(c.id,e.state.player.name,'No.',e.state.player.id,'ai','out')
    if(change==='choice')act('reply',c.options[1].id)
    if(change==='brief')gmAction('revise')
    await link.delegate('late')
    assert.equal(model.doGenerateCalls.length,0)
    assert.notEqual(radio().options.length,10)
    assert.ok(!radio().lines.some(l=>l.text==='North signed.'))
  }
})

test('a spoken reply works when the provider omits delegation and a late delegate cannot execute it again',async t=>{
  const {d,call,radio,model}=setup(t)
  call()
  const {link,input,sent}=await simulatedLink(t,d)
  input('Yes.')
  link.flush('input')
  assert.ok(link.review)
  // Trigger the same review normally scheduled after the listening pause.
  await link.delegate()
  assert.equal(radio().options.length,10)
  await link.delegate('eventual')
  assert.equal(radio().lines.filter(l=>l.text==='North signed.').length,1)
  assert.equal(model.doGenerateCalls.length,0)
  assert.equal(sent.at(-1).delegation_id,'eventual')
})

test('mid-call radar reports discrete changes and cannot disclose another crew as the caller',async t=>{
  const {e,d,call,named}=setup(t)
  const c=call()
  const {link,sent}=await simulatedLink(t,d)
  const ash=named('Ash'),south=named('South')
  e.state.time+=6
  ash.hull=15
  link.scene()
  assert.match(sent.at(-1).content,/critical/)
  const count=sent.length
  e.state.time+=6
  link.scene()
  assert.equal(sent.length,count)
  link.reportImpact({id:2,attacker:{id:south.id,name:'Secret attacker detail',player:true,sameFaction:true},
    absorbed:1,weapon:'beam',hullDamage:0,hull:15,shields:99})
  assert.match(sent.at(-1).content,/North did not fire/)
  assert.doesNotMatch(sent.at(-1).content,/Secret attacker detail/)
  assert.doesNotMatch(JSON.stringify(actorContext(e,e.state.player,c)),/Blind test secret/)
})

test('new orders remove GM offers in place without disturbing original choices',async t=>{
  const {e,d,call,act,answers}=setup(t)
  const c=call()
  answers.push(petition,verdict('hold'),{match:'discuss'})
  await d.converse('Could you hold this?')
  const offer=c.options.find(o=>o.offer)
  assert.ok(offer)
  e.addLine(c.id,c.name,'New instructions.',e.state.player.id,'script','in')
  assert.deepEqual(c.options.map(o=>o.label),['Yes.','No.'])
  assert.equal(act('reply',offer.id).ok,false)
  assert.equal(e.story.hailCast.used,0)
  assert.ok(!e.snapshot().hail.dispatch)
})
