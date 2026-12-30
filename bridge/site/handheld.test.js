import {directoryKeys,deviceOnly,displayMemory,remoteCommand,shipChannel} from './crew/handheld-online.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {ScriptedSession} from './scripted-session.js'
import {MissionLibrary} from '../legacy/library.js'
import {hailPhrases,playHail,qwenSpeech} from './crew/qwen-voice.js'

test('Qwen casts a repeatable 3D caller and speaks the original text with an assigned speaker',()=>{
  const clips=[]
  const session=new ScriptedSession({scenario:'tutorial',role:'comms',handheld:true,clip:packet=>clips.push(packet)})
  assert.equal(session.start().ok,true)
  assert.equal(session.settings.qwenVoice,false)
  session.dispatch({type:'settings',patch:{qwenVoice:true}})
  assert.equal(session.dispatch({type:'hail',id:'academy'}).ok,true)
  assert.equal(session.dispatch({type:'screen',enabled:true}).ok,true)
  const first=session.snapshot().game.hail
  assert.ok(first.qwen && first.npc?.species && first.onScreen)
  assert.match(clips.at(-1)?.speaker??'',/^(aiden|dylan|eric|ono_anna|ryan|serena|sohee|uncle_fu|vivian)$/)
  assert.equal(clips.at(-1)?.type,'qwen')
  assert.equal(clips.at(-1)?.text,first.lines.at(-1).text)
  session.dispatch({type:'hangup'})
  session.dispatch({type:'hail',id:'academy'})
  session.dispatch({type:'screen',enabled:true})
  assert.equal(session.snapshot().game.hail.npc.seed,first.npc.seed)
  session.dispatch({type:'settings',patch:{qwenVoice:false}})
  assert.equal(session.snapshot().game.hail.qwen,undefined)
})

test('flight assist adds helm and weapons input without changing the selected station',()=>{
  const session=new ScriptedSession({scenario:'tutorial',handheld:true,role:'science'})
  assert.equal(session.start().ok,true)
  const move={type:'controllerFlight',control:'throttle',value:42}
  const shields={type:'controllerFlight',control:'shields',enabled:true}
  assert.equal(session.controller(move,session.member).ok,false)
  assert.equal(session.controller(shields,session.member).ok,false)
  session.dispatch({type:'settings',patch:{controllerAssist:true}})
  assert.equal(session.controller(move,session.member).ok,true)
  assert.equal(session.controller(shields,session.member).ok,true)
  const snapshot=session.snapshot()
  assert.equal(snapshot.me.role,'science')
  assert.equal(snapshot.game.player.throttle,42)
  assert.equal(snapshot.game.player.shieldsUp,true)
  assert.equal(session.controller({control:'classicCustom',id:'admin'},session.member).ok,false)
  session.dispatch({type:'pause'})
  assert.equal(session.controller(move,session.member).ok,false)
})

test('Qwen speaks Lua hails from the player ship console',()=>{
  const library=new MissionLibrary()
  const id=library.add({id:'qwen-test',scripts:[{name:'scenario_qwen_test.lua',source:`
    function init()
      ship = PlayerSpaceship():setTemplate("Atlantis"):setFaction("Human Navy")
      station = SpaceStation():setTemplate("Small Station"):setFaction("Human Navy"):setCallSign("Relay One")
      station:sendCommsMessage(ship,"The outer docking doors are open.")
    end
  `}]})
  const clips=[]
  const session=new ScriptedSession({scenario:id,library,handheld:true,clip:p=>clips.push(p),settings:{qwenVoice:true}})
  session.activeSeats=[{id:'comms-seat',role:'comms'}]
  assert.equal(session.start().ok,true)
  assert.equal(session.snapshot().game.hail.ringing,true)
  assert.equal(session.command({type:'screen',enabled:true},{id:'comms-seat',role:'comms'}).ok,true)
  assert.equal(session.snapshot().game.hail.onScreen,true)
  assert.equal(clips.at(-1)?.text,'The outer docking doors are open.')
  assert.equal(clips.at(-1)?.type,'qwen')
})

test('Qwen waits for the model and speaks only the latest line of the open hail',async t=>{
  t.mock.method(globalThis,'setInterval',()=>0)
  t.mock.timers.enable({apis:['setTimeout']})
  const prior=globalThis.window
  globalThis.window=new EventTarget()
  t.after(()=>{globalThis.window=prior})
  const requested=[]
  const id='00000000-0000-4000-8000-000000000001'
  let state='download:50:100:idle'
  const voice=qwenSpeech({
    status:()=>state,enable(){},cancel(){},result:()=>'ready',
    speak(speaker,text){requested.push({speaker,text});return id},
  })
  voice.enable(true,true)
  const old=voice.synthesize({speaker:'ryan',text:'Old greeting'})
  const latest=voice.synthesize({speaker:'ryan',text:'Updated greeting'})
  assert.deepEqual(requested,[])
  state='ready:100:100:idle'
  t.mock.timers.tick(500)
  assert.equal(await old,null)
  assert.equal(await latest,'/__qwen/'+id)
  assert.deepEqual(requested,[{speaker:'ryan',text:'Updated greeting'}])
})

test('long Qwen hails play in order and can be interrupted between phrases',async()=>{
  const packet={text:'The Ktlitans keep sending harassing ships. Return to base. Stand by.',speaker:'ryan',playId:'last'}
  const events=[]
  const voice={async synthesize({text,speaker,part,parts}){
    assert.equal(speaker,'ryan')
    assert.equal(parts,3)
    events.push(text)
    return '/__qwen/'+part
  }}
  await playHail(voice,packet,()=>true,async(clip,append)=>events.push([clip.url,append,clip.playId]))
  assert.deepEqual(events,[
    'The Ktlitans keep sending harassing ships.',['/__qwen/1',false,undefined],
    'Return to base.',['/__qwen/2',true,undefined],
    'Stand by.',['/__qwen/3',true,'last'],
  ])
  events.length=0
  await playHail(voice,packet,()=>events.length<2,async()=>events.push('played'))
  assert.deepEqual(events,['The Ktlitans keep sending harassing ships.','played'])
  const long='A'+'🚀'.repeat(90)
  const parts=hailPhrases(long)
  assert.equal(parts.join(''),long)
  assert.ok(parts.every(part=>part.length<=72 && part.isWellFormed()))
  assert.equal(await playHail({synthesize:()=>null},{...packet,fallback:'backup.mp3'},()=>true,assert.fail),false)
})

test('Handheld holds Lua time until the crew launches the first available ship',()=>{
  const library=new MissionLibrary()
  const id=library.add({id:'handheld-ship',scripts:[{name:'scenario_handheld_test.lua',source:`
    function init() end
    function update(delta)
      if delta > 0 and #getActivePlayerShips() == 0 then victory("Kraylor") end
    end
  `}]})
  const session=new ScriptedSession({scenario:id,library,handheld:true})
  session.activeSeats=[{id:'pilot',role:'helm'}]
  assert.equal(session.start().ok,true)
  session.step(.1)
  assert.equal(session.engine.state.time,0)
  assert.equal(session.status,'running')
  assert.equal(session.dispatch({type:'classicSpawn',id:'Atlantis',x:0,y:24}).ok,true)
  session.step(.1)
  assert.ok(session.engine.state.time>0)
  assert.equal(session.status,'running')
})


test('remote controllers use ordinary station commands and cannot change local hardware settings',()=>{
  const move={type:'controllerFlight',control:'throttle',value:60}
  assert.equal(deviceOnly(move),true)
  assert.deepEqual(remoteCommand(move),{type:'throttle',value:60})
  assert.equal(deviceOnly(remoteCommand(move)),false)
  for(const setting of ['controllerAssist','qwenVoice']) {
    assert.equal(deviceOnly({type:'settings',patch:{volume:20,[setting]:false}}),true)
  }
  assert.equal(deviceOnly({type:'settings',patch:{volume:20}}),false)
})

test('renderer replacement reclaims the correct directory and ship aliases',t=>{
  const area=new Map()
  const prior=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:key=>area.get(key),setItem:(key,value)=>area.set(key,value),removeItem:key=>area.delete(key),
  }})
  t.after(()=>prior?Object.defineProperty(globalThis,'localStorage',prior):delete globalThis.localStorage)
  const session=crypto.randomUUID()
  const emptyTab={save(){},load(){return null}}
  const token='de'.repeat(32)
  displayMemory(session,emptyTab).save('fleet:ABCD2345',token)
  const viewer=displayMemory(session,emptyTab)
  assert.equal(viewer.load('fleet:ABCD2345'),token)
  assert.equal(viewer.load('fleet:ABCD6789'),null)
  assert.equal(displayMemory(crypto.randomUUID(),emptyTab).load('fleet:ABCD2345'),null)
  viewer.save('fleet:ABCD2345',null)
  assert.equal(viewer.load('fleet:ABCD2345'),null)
  const keys=directoryKeys('ABCD2345')
  const room=keys('ABCD2345'), ship=keys('ABCD6789')
  assert.notEqual(room,ship)
  const restored=directoryKeys('ABCD2345')
  assert.equal(restored('ABCD2345'),room)
  assert.equal(restored('ABCD6789'),ship)
  assert.notEqual(directoryKeys('ABCD2222')('ABCD6789'),ship)
})

test('a late or restarted station receives only a validated ship code',async t=>{
  const prior=globalThis.window
  globalThis.window=new EventTarget()
  t.after(()=>{
    window.dispatchEvent(new Event('pagehide'))
    globalThis.window=prior
  })
  const session=crypto.randomUUID()
  const offer=shipChannel(session)
  offer('ABCD2345')
  assert.equal(await new Promise(resolve=>shipChannel(session,resolve)),'ABCD2345')
  offer('https://example.org')
  assert.equal(await new Promise(resolve=>shipChannel(session,resolve)),'')
})

test('controller commands preserve independent classic thrusters and helm authority',()=>{
  const library=new MissionLibrary()
  const id=library.add({id:'controller-test',scripts:[{name:'scenario_controller_test.lua',source:
    'function init() PlayerSpaceship():setTemplate("Atlantis"):setFaction("Human Navy") end'}]})
  const session=new ScriptedSession({scenario:id,library,handheld:true,role:'helm'})
  assert.equal(session.start().ok,true)
  const move=fields=>session.controller({control:'maneuver',...fields},session.member)
  assert.ok(move({boost:1}).ok)
  assert.ok(move({strafe:-1}).ok)
  assert.ok(move({boost:0}).ok)
  const combat=session.snapshot().game.player.classicCombat
  assert.equal(combat.boostRequest,0)
  assert.equal(combat.strafeRequest,-1)
  assert.equal(move({strafe:2}).ok,false)
  assert.ok(move({strafe:0}).ok)
  const station=new ScriptedSession({scenario:'tutorial',handheld:true,role:'science'})
  assert.equal(station.start().ok,true)
  const strafe={control:'strafe',direction:1}
  assert.equal(station.controller(strafe,station.member).ok,false)
  station.dispatch({type:'settings',patch:{controllerAssist:true}})
  assert.ok(station.controller(strafe,station.member).ok)
  assert.equal(station.member.role,'science')
})
