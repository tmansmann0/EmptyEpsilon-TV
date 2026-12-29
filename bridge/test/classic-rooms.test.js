import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync,rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { MissionLibrary } from '../legacy/library.js'
import { BrowserRoom } from '../site/crew/room.js'
import { Room } from '../server/room.js'
import { commonScripts,scenarioSource } from '../server/original-data.js'
import { classicCrewRoles } from '../server/sim/classic-crews.js'
import { streamId, stationViews } from '../server/sim/observations.js'

const source=`-- Name: Two separate bridges
-- Description: Fly opposite courses and bring both ships home.
function init()
 a=PlayerSpaceship():setTemplate("Atlantis"):setFaction("Human Navy"):setPosition(0,0):setRotation(270):setCallSign("Osprey")
 b=PlayerSpaceship():setTemplate("Atlantis"):setFaction("Kraylor"):setPosition(7000,-800):setRotation(90):setCallSign("Kestrel"):setControlCode("stone")
 a:addCustomInfo("Helms", "orders", "Anchor at Delta")
 b:addCustomInfo("Helms", "orders", "Orbit the moon")
 a:addToShipLog("A private order for Osprey", "Green")
 b:addToShipLog("A private order for Kestrel", "Red")
 base=SpaceStation():setTemplate("Small Station"):setFaction("Human Navy"):setPosition(2100,1200):setCallSign("DS-7")
end
`
const scripts=[{name:'scenario_dual.lua',source}]
const makeLibrary=()=>new MissionLibrary({helpers:commonScripts(),read:scenarioSource})
const joinShip=(name,code='CREWROOM')=>({type:'join',name,role:'helm',code})
function web(t,library) {
  let tv,views
  const r=new BrowserRoom({library,token:randomUUID,emit:(v,s)=>{tv=v;views=s}})
  t.after(()=>r.session.dispose())
  const command=(peer,type,a={})=>{
    const result=r.receive(peer,{type,...a})
    assert.ok(result.ok,type+' '+String(result.error??''))
  }
  return {r,command,get tv(){return tv},station:name=>views[streamId(tv.crew.find(c=>c.name===name))]}
}

function separate(left,right) {
  assert.equal(left.player.name,'Osprey')
  assert.equal(right.player.name,'Kestrel')
  assert.match(JSON.stringify(left),/Anchor at Delta/)
  assert.match(JSON.stringify(right),/Orbit the moon/)
  assert.doesNotMatch(JSON.stringify(left),/A private order for Kestrel|Orbit the moon|stone|controlCode|classicStationState/)
  assert.doesNotMatch(JSON.stringify(right),/A private order for Osprey|Anchor at Delta|stone|controlCode|classicStationState|classicGM/)
  assert.equal(left.player.throttle,100)
  assert.equal(right.player.throttle,-50)
}

test('browser crew switch bridges, keep their logs and orders private, and resume with their own controls',t=>{
  const library=makeLibrary()
  const id=library.add({id:'fleet',scripts})
  const a=web(t,library)
  const {r,command}=a
  command('a','join',joinShip('Anna'))
  command('b','join',joinShip('Ben'))
  command('tv','select',{id})
  command('a','start')
  const locked=a.tv.game.classicPlayerShips[1].id
  assert.equal(r.receive('b',{type:'classicBoard',id:locked,code:'wrong'}).ok,false)
  assert.equal(r.receive('b',{type:'classicObserve',id:locked}).ok,false)
  assert.equal(a.station('Anna').player.name,'Osprey')
  assert.equal(a.station('Ben').classicWaiting,true)
  assert.equal(a.station('Ben').player.id,null)
  command('b','classicBoard',{id:locked,code:'sToNe'})
  const pages=[]
  r.shipLog=(peer,seat,page)=>pages.push({peer,seat,page})
  for (const [peer,spoof] of [['a',locked],['b','player']]) {
    command(peer,'shipLog',{requestId:1,shipId:spoof,query:'private order'})
  }
  assert.equal(pages.length,2)
  assert.equal(pages[0].page.shipId,'player')
  assert.equal(pages[1].page.shipId,locked)
  assert.deepEqual(pages.map(row=>row.page.entries.map(e=>e.text)),[['A private order for Osprey'],['A private order for Kestrel']])
  assert.equal(r.receive('stranger',{type:'shipLog',requestId:2}).ok,false)
  command('a','throttle',{value:100,shipId:locked})
  command('b','throttle',{value:-50,shipId:'player'})
  for(let i=0;i<20;i++)r.step(.1)
  separate(a.station('Anna'),a.station('Ben'))
  assert.ok(a.station('Anna').player.y>0)
  assert.ok(a.station('Ben').player.y>8)
  assert.equal(a.station('Ben').player.heading,180)
  command('a','view',{camera:'chase'})
  assert.equal(a.tv.game.camera,'chase')
  assert.equal(a.station('Anna').camera,'chase')
  assert.notEqual(a.station('Ben').camera,'chase')
  assert.equal(r.receive('b',{type:'view',view:'rear',camera:'bridge'}).ok,false)
  command('tv','classicObserve',{id:locked})
  assert.notEqual(a.tv.game.camera,'chase')
  assert.equal(r.receive('a',{type:'view',camera:'chase'}).ok,false)
  command('tv','view',{view:'strategic'})
  assert.equal(a.tv.game.player.id,locked)
  assert.equal(a.station('Anna').view,'front')
  assert.equal(a.station('Ben').view,'strategic')
  const save=structuredClone(r.checkpoint())
  const b=web(t,library)
  assert.ok(b.r.restore(save))
  b.command('a2','restore',{token:save.seats[0].token})
  b.command('b2','restore',{token:save.seats[1].token})
  b.command('a2','resume')
  b.r.step(.1)
  separate(b.station('Anna'),b.station('Ben'))
  assert.equal(b.station('Anna').camera,'chase')
  assert.notEqual(b.station('Ben').camera,'chase')
  b.r.disconnect('b2')
  assert.deepEqual(classicCrewRoles(b.r.session.engine,b.r.session.engine.getObject(locked)),[])
  b.command('b3','restore',{token:save.seats[1].token})
  assert.equal(b.station('Ben').player.name,'Kestrel')
})

test('locked ship selection and expired assignments cannot disclose another crew’s controls',t=>{
  const library=makeLibrary()
  const id=library.add({id:'fleet',scripts:[{...scripts[0],source:source.replace('setCallSign("Osprey")','setCallSign("Osprey"):setControlCode("star")')}]})
  const a=web(t,library)
  a.command('a','join',joinShip('Anna'))
  a.command('tv','select',{id})
  a.command('a','start')
  assert.ok(a.station('Anna').classicWaiting)
  assert.equal(a.station('Anna').player.id,null)
  assert.doesNotMatch(JSON.stringify(a.station('Anna')),/A private order|Anchor at Delta|Orbit the moon/)
  assert.equal(a.r.receive('a',{type:'throttle',value:100}).ok,false)
  const missing={id:'expired',shipId:'ghost'}
  assert.ok(stationViews(a.r.session.engine,[missing],a.tv.game).ghost.classicWaiting)
  a.command('a','classicBoard',{id:'player',code:'star'})
  assert.equal(a.station('Anna').player.name,'Osprey')
})

test('installed host routes seat-specific controls and reclaims the same ship on reconnect',async t=>{
  const saveDir=mkdtempSync(join(tmpdir(),'ee-fleet-'))
  const room=new Room({saveDir,cap:24,interval:15},{code:'TEST'})
  t.after(async()=>{await room.close();rmSync(saveDir,{recursive:true,force:true})})
  const client=tv=>{
    const result={tv,send(v){if(v.type==='state')this.state=v.state},error(m){this.reason=m}}
    room.attach(result)
    return result
  }
  const a=client(false),b=client(false),tv=client(true)
  await room.receive(a,joinShip('Anna','TEST'))
  await room.receive(b,joinShip('Ben','TEST'))
  await room.receive(a,{type:'select',id:room.library.upload(scripts)})
  await room.receive(tv,{type:'start'})
  const id=tv.state.game.classicPlayerShips[1].id
  await room.receive(b,{type:'classicBoard',id,code:'bad'})
  assert.match(b.reason,/control code/i)
  delete b.reason
  await room.receive(b,{type:'classicBoard',id,code:'stone'})
  await room.receive(a,{type:'throttle',value:100,shipId:id})
  await room.receive(b,{type:'throttle',value:-50,shipId:'player'})
  for(let i=0;i<4;i++)room.tick(.1)
  separate(a.state.game,b.state.game)
  const token=b.member.token
  room.detach(b)
  assert.deepEqual(classicCrewRoles(room.engine,room.engine.getObject(id)),[])
  const returned=client(false)
  await room.receive(returned,{type:'restore',token})
  assert.deepEqual(classicCrewRoles(room.engine,room.engine.getObject(id)),['helm'])
  separate(a.state.game,returned.state.game)
  assert.equal(a.reason,undefined)
  assert.equal(b.reason,undefined)
  await room.receive(a,{type:'view',camera:'chase'})
  assert.equal(a.state.game.camera,'chase')
  assert.equal(tv.state.game.camera,'chase')
  assert.notEqual(returned.state.game.camera,'chase')
  await room.receive(a,{type:'classicObserve',id})
  assert.notEqual(tv.state.game.camera,'chase')
  await room.receive(tv,{type:'view',view:'longRange'})
  assert.equal(returned.state.game.view,'longRange')
  assert.equal(a.state.game.view,'front')
  await room.receive(returned,{type:'role',role:'captain'})
  await room.receive(returned,{type:'view',camera:'chase'})
  assert.equal(tv.state.game.view,'front')
  assert.equal(tv.state.game.camera,'chase')
  await room.receive(tv,{type:'settings',patch:{camera:'bridge'}})
  assert.equal(returned.state.game.camera??returned.state.settings.camera,'bridge')
  assert.equal(a.state.game.camera,'chase')
})

function radioBridges(t) {
  const library=makeLibrary()
  const id=library.add({id:'radios',scripts})
  const game=web(t,library)
  const {command}=game
  command('a','join',{...joinShip('Anna'),role:'comms'})
  command('b','join',{...joinShip('Ben'),role:'comms'})
  command('tv','select',{id})
  command('a','start')
  const peer=game.tv.game.classicPlayerShips[1].id
  command('b','classicBoard',{id:peer,code:'stone'})
  const tick=(n=21)=>{for(let i=0;i<n;i++)game.r.step(.1)}
  return {game,peer,tick,command,a:()=>game.station('Anna'),b:()=>game.station('Ben')}
}

test('two player bridges can call, decline, exchange text, and clear the channel on ship loss',t=>{
  const {game,peer,command,tick,a,b}=radioBridges(t)
  command('a','hail',{id:peer})
  assert.ok(a().hail.dialing)
  assert.equal(b().hail,null)
  tick()
  assert.equal(b().hail.ringing,true)
  assert.equal(game.r.receive('a',{type:'classicSend',text:'Premature'}).ok,false)
  command('b','hangup')
  assert.equal(a().hail,null)
  assert.equal(b().hail,null)
  command('b','hail',{id:'player'})
  tick()
  command('a','screen',{enabled:false})
  command('a','classicSend',{text:'Escort us to Delta.'})
  command('b','classicSend',{text:'On our way.'})
  assert.deepEqual(a().hail.lines,b().hail.lines)
  assert.equal(a().hail.lines.at(-1).text,'On our way.')
  assert.deepEqual(a().classicGM.radio,[])
  command('a','hangup')
  assert.equal(b().hail,null)
  command('a','hail',{id:peer})
  command('b','hail',{id:'player'})
  tick()
  assert.equal(a().hail.dialing,false)
  assert.equal(b().hail.dialing,false)
  const engine=game.r.session.engine
  const station=engine.getObject(peer).classicStationState
  station.target='player'
  station.hack={id:'player'}
  engine.destroyClassicEntity('player','environment','hazard',undefined,{force:true})
  tick(1)
  assert.equal(b().target,null)
  assert.equal(b().hack,null)
  assert.equal(b().hail,null)
})

test('the GM can impersonate a station on a private text channel, only with the active session',t=>{
  const {game,peer,command,a,b}=radioBridges(t)
  const call={id:peer,operation:'hail',name:'Delta Control'}
  assert.equal(game.r.receive('b',{type:'classicChannel',...call}).ok,false)
  command('a','classicChannel',call)
  assert.ok(b().hail.ringing)
  assert.equal(a().hail,null)
  assert.equal(b().classicGM,undefined)
  const session=b().hail.session
  const message={id:peer,session,operation:'send',text:'Your docking slot is reserved.'}
  assert.equal(game.r.receive('a',{type:'classicChannel',...message}).ok,false)
  assert.equal(b().hail.canScreen,false)
  assert.equal(game.r.receive('b',{type:'screen',enabled:true}).ok,false)
  assert.ok(b().hail.ringing)
  command('b','screen',{enabled:false})
  command('a','classicChannel',message)
  command('b','classicSend',{text:'Request permission to dock.'})
  assert.equal(b().hail.lines[0].speaker,'Delta Control')
  assert.equal(b().hail.lines[0].text,message.text)
  assert.deepEqual(a().classicGM.radio[0].lines,b().hail.lines)
  assert.equal(a().log.some(row=>row.text.includes('permission to dock')),false)
  command('tv','classicChannel',{id:peer,session,operation:'close'})
  assert.equal(b().hail,null)
  command('a','classicChannel',call)
  command('b','screen',{enabled:false})
  assert.notEqual(b().hail.session,session)
  assert.equal(game.r.receive('a',{type:'classicChannel',...message}).ok,false)
  assert.equal(b().hail.lines.length,0)
})

test('lobby rules reach init, ship controls, intercepts, visibility and a saved browser crew',t=>{
  const library=makeLibrary()
  const rules=`
    assert(not isPerSystemDamageUsed())
    assert(not areBeamShieldFrequenciesUsed())
    assert(getScanningComplexity()=="simple")
    assert(getHackingGames()=="mines")
    assert(getHackingDifficulty()==3)
  `
  const id=library.add({id:'rules',scripts:[{name:'scenario_rules.lua',source:source.replace('function init()','function init()'+rules)}]})
  const game=web(t,library)
  const {command,r}=game
  command('a','join',{...joinShip('Anna'),role:'comms'})
  command('b','join',{...joinShip('Ben'),role:'weapons'})
  command('tv','select',{id})
  assert.equal(r.receive('b',{type:'classicOption',id,key:'scanning',value:0}).ok,false)
  for(const [key,value] of Object.entries({scanning:1,hackingGames:2,hackingDifficulty:3,
    tacticalRadar:1,systemDamage:1,frequencies:1,interceptAllComms:0,seed:19023})) {
    command('a','classicOption',{id,key,value})
  }
  assert.equal(r.receive('a',{type:'classicOption',id,key:'seed',value:-1}).ok,false)
  assert.equal(r.receive('a',{type:'classicOption',id,key:'systemDamage',value:2}).ok,false)
  command('tv','start')
  assert.equal(r.session.engine.scenario.legacySeed,19023)
  assert.equal(r.receive('b',{type:'frequency',system:'beam',value:5}).ok,false)
  assert.equal(r.receive('b',{type:'subsystem',value:'reactor'}).ok,false)
  assert.equal(r.receive('tv',{type:'view',view:'tactical'}).ok,false)
  command('tv','view',{view:'longRange'})
  const contact=game.tv.game.objects.find(ship=>ship.name==='DS-7')
  command('a','hail',{id:contact.id})
  assert.equal(game.station('Anna').hail.classicChat,'gm')
  command('a','classicSend',{text:'Inspect.'})
  assert.equal(game.tv.game.classicGM.radio[0].name,'DS-7')
  const saved=structuredClone(r.checkpoint())
  const back=web(t,library)
  assert.equal(back.r.restore(saved),true)
  assert.equal(back.tv.game.classicRules.tacticalRadar,false)
  assert.equal(back.tv.game.classicRules.scanning,'simple')
  assert.equal(back.tv.game.classicGM.radio[0].lines[0].text,'Inspect.')
})

const legs=[
  {name:'pack/scenario_departure.lua',source:`-- Name: Departure
    local calls=0
    function init()
      p=PlayerSpaceship():setTemplate("Atlantis"):setCallSign("First")
      pauseGame()
    end
    function update(dt)
      if isGamePaused() then
        assert(dt==0 and getScenarioTime()==0)
        calls=calls+1
        if calls==3 then unpauseGame() end
      elseif dt>0 then setScenario("arrival.lua",{Cargo="Medicine"}) end
    end`},
  {name:'pack/arrival.lua',source:`-- Name: Arrival
-- Setting[Cargo]: Type of cargo.
-- Cargo[Food|Default]: Food.
-- Cargo[Medicine]: Medicine.
function init()
  p=PlayerSpaceship():setTemplate("Atlantis"):setCallSign(getScenarioSetting("Cargo"))
end
function update(dt)
  if getScenarioTime()>=.15 then shutdownGame() end
end`},
]

test('Lua campaign pauses on zero-delta callbacks and changes mission without losing browser seats',t=>{
  const library=makeLibrary()
  const id=library.add({id:'campaign',scripts:legs})
  const game=web(t,library)
  const {command,r}=game
  command('a','join',joinShip('Anna'))
  command('tv','select',{id})
  command('tv','start')
  assert.equal(game.tv.game.classicScriptPaused,true)
  const before=game.tv.crew[0].id
  r.step(.1)
  assert.equal(game.tv.game.time,0)
  r.step(.1)
  assert.equal(game.tv.game.classicScriptPaused,false)
  assert.equal(game.tv.game.time,0)
  r.step(.1)
  assert.equal(game.tv.game.classicNextScenario,undefined)
  r.step(.1)
  assert.equal(game.tv.game.player.name,'Medicine')
  assert.equal(game.tv.selected,'import-campaign-1')
  assert.equal(game.tv.crew[0].id,before)
  command('a','throttle',{value:60})
  assert.equal(game.tv.game.player.throttle,60)
  r.step(.2)
  r.step(.1)
  assert.equal(game.tv.status,'lobby')
  assert.equal(game.tv.crew[0].id,before)
})

test('campaign legs use only the active bundle or known stock library, even with similar imported names',()=>{
  const library=makeLibrary()
  const first=library.add({id:'one',scripts:legs})
  const second=library.add({id:'two',scripts:[legs[0]]})
  assert.equal(library.followup(first,'arrival.lua'),'import-one-1')
  assert.throws(()=>library.followup(second,'arrival.lua'),/whole campaign/)
  assert.throws(()=>library.followup(first,'../arrival.lua'),/relative Lua/)
  assert.throws(()=>library.followup(first,'https://other.example/a.lua'),/relative Lua/)
  assert.equal(library.followup(second,'scenario_99_battlefield.lua'),'legacy-99_battlefield')
})

test('installed mission change records each leg independently and shutdown returns the same room to lobby',async t=>{
  let clock=0
  const r=new Room({saveDir:':memory:',saveClock:()=>clock,cap:24,interval:15},{code:'TEST'})
  t.after(()=>r.close())
  const client={tv:false,send(){},error(m){throw Error(m)}}
  r.attach(client)
  const send=action=>r.receive(client,action)
  await send(joinShip('Teri','TEST'))
  await send({type:'select',id:r.library.upload(legs)})
  await send({type:'start'})
  const first=r.archive.active
  r.tick(.1,clock+=100)
  assert.equal(r.engine.state.time,0)
  await send({type:'resume'})
  assert.equal(r.engine.state.classicScriptPaused,false)
  r.tick(.1,clock+=100)
  r.tick(.1,clock+=100)
  const second=r.archive.active
  assert.ok(second && first!==second)
  assert.equal(r.engine.state.player.name,'Medicine')
  await send({type:'course',heading:44})
  assert.equal(r.engine.state.player.course,44)
  r.tick(.2,clock+=200)
  r.tick(.1,clock+=100)
  assert.equal(r.status,'lobby')
  assert.equal(r.sessions.size,1)
  assert.equal(r.archive.session(first).status,'completed')
  assert.equal(r.archive.session(second).parent,first)
})

test('Huge map can command either fleet or all 1,066 ships with short messages and rejects stale orders',t=>{
  const a=web(t,makeLibrary()),{r,command}=a,id='legacy-99_battlefield'
  command('a','join',joinShip('Anna'))
  command('b','join',joinShip('Ben'))
  command('tv','select',{id})
  const option=a.tv.classicOptions.settings[0].options.findIndex(o=>o.value==='Huge')
  command('a','classicOption',{id,key:0,value:option})
  command('a','start')
  command('a','classicSpawn',{id:'Atlantis',x:0,y:24})
  const map=(op,payload={})=>{
    assert.ok(JSON.stringify({type:'classicMap',op,...payload}).length<256)
    command('a','classicMap',{op,...payload})
  }
  const gm=()=>a.station('Anna').classicGM
  map('watch',{enabled:true})
  map('box',{x:1000,y:1000,x2:-1000,y2:-1000})
  assert.ok(gm().selection.length>=1066)
  assert.equal(gm().atlas.details.length,0)
  map('fleet',{faction:'Human Navy'})
  assert.equal(gm().selection.length,498)
  const previous=gm().atlas.selection
  map('toggle',{selection:previous,id:gm().selection[0]})
  assert.equal(gm().selection.length,497)
  map('fleet',{faction:'Exuari'})
  assert.equal(gm().selection.length,563)
  map('fleet',{faction:''})
  assert.equal(gm().selection.length,1066)
  const selection=gm().atlas.selection
  const order={type:'classicMap',op:'order',order:'idle',selection}
  assert.equal(r.receive('b',order).ok,false)
  assert.equal(r.receive('a',{...order,selection:previous}).ok,false)
  assert.equal(a.station('Ben').classicMap,undefined)
  map('order',{selection,order:'idle'})
  const fleet=r.session.engine.state.objects.filter(o=>o.classicType==='CpuShip')
  assert.equal(fleet.filter(o=>o.legacyOrder==='idle').length,1066)
  map('watch',{enabled:false})
  assert.equal(r.receive('a',order).ok,false)
})

test('GM map uses the live Lua world, enforces selection and never exposes the plot to crew',t=>{
  const library=makeLibrary()
  const id=library.add({id:'map',scripts:[{name:'scenario_map.lua',source:source.replace('end\n',`
    addGMFunction("Report", function()
      local s=getGMSelection()
      if #s>0 then addGMMessage(s[1]:getCallSign()) end
    end)
  end\n`)}]})
  const a=web(t,library)
  const {r,command}=a
  command('a','join',joinShip('Anna'))
  command('b','join',joinShip('Ben'))
  command('tv','select',{id})
  command('a','start')
  const map=(op,payload)=>command('a','classicMap',{op,...payload})
  const gm=()=>a.station('Anna').classicGM
  const plot=()=>a.station('Anna').classicMap
  assert.equal(plot(),undefined)
  assert.equal(r.receive('b',{type:'classicMap',op:'watch',enabled:true}).ok,false)
  map('watch',{enabled:true})
  assert.ok(gm().atlas.templates.some(t=>t.id==='MT52 Hornet'))
  assert.ok(plot().some(row=>row.name==='Kestrel'))
  assert.doesNotMatch(JSON.stringify(plot()),/stone|controlCode|classicStationState/)
  map('create',{kind:'CpuShip',template:'MT52 Hornet',x:5000,y:-50,heading:10,faction:'Kraylor'})
  const ids=gm().selection
  assert.equal(ids.length,1)
  assert.equal(plot().find(m=>m.id===ids[0]).x,5000)
  assert.equal(a.station('Ben').classicMap,undefined)
  assert.equal(a.station('Ben').classicGM,undefined)
  assert.equal(a.station('Ben').objects.some(c=>c.id===ids[0]),false)
  assert.equal(r.receive('b',{type:'classicMap',op:'remove',ids,explode:true}).ok,false)
  assert.equal(r.receive('a',{type:'classicMap',op:'remove',ids:['player'],explode:true}).ok,false)
  assert.equal(r.receive('a',{type:'classicMap',op:'select',ids:Array(65).fill('player')}).ok,false)
  map('select',{ids:[]})
  assert.equal(gm().selection.length,0)
  map('select',{ids})
  map('edit',{ids,callsign:'KITE',x:200,y:45,hull:10})
  assert.equal(gm().atlas.details[0].points,10)
  command('a','classicGM',{id:gm().buttons[0].id})
  assert.equal(gm().message,'KITE')
  map('order',{ids,order:'attack',targetId:'player'})
  assert.equal(gm().atlas.details[0].order,'attack')
  const save=structuredClone(r.checkpoint())
  const b=web(t,library)
  assert.ok(b.r.restore(save))
  assert.equal(b.r.session.engine.getObject(ids[0]).name,'KITE')
  assert.equal(b.r.session.engine.getObject(ids[0]).legacyTarget,'player')
  assert.equal(b.r.session.engine.snapshot().classicMap,undefined)
  map('remove',{ids,explode:true})
  assert.equal(plot().find(o=>o.id===ids[0]),undefined)
  map('watch',{enabled:false})
  assert.equal(plot(),undefined)
  assert.equal(gm().atlas,undefined)
})

test('restricted bridges validate role, access code and ship together, even after a reconnect',t=>{
  const library=makeLibrary()
  const id=library.add({id:'restricted',scripts:[{...scripts[0],source:source.replace('end\n',`
    a.components.player_control.allowed_positions={"helms"}
    b.components.player_control.allowed_positions={"science"}
    addGMFunction("Transfer",function() b:transferPlayersToShip(a) end)
  end\n`)}]})
  const a=web(t,library)
  const {r,command}=a
  command('a','join',joinShip('Anna'))
  command('tv','select',{id})
  command('a','start')
  const pilot=()=>a.tv.crew[0]
  const [o,k]=a.tv.game.classicPlayerShips
  assert.deepEqual(o.allowedRoles,['helm','captain'])
  assert.deepEqual(k.allowedRoles,['science','captain'])
  for(const attempt of [
    {type:'role',role:'science'},{type:'classicBoard',id:k.id,code:'stone'},
    {type:'classicBoard',id:k.id,role:'science',code:'incorrect'},
    {type:'classicBoard',id:k.id,role:'helm',code:'stone'},
  ])assert.equal(r.receive('a',attempt).ok,false)
  assert.equal(pilot().role,'helm')
  assert.equal(pilot().shipId,o.id)
  command('a','classicBoard',{role:'science',id:k.id,code:'stone'})
  r.step(.1)
  assert.equal(pilot().shipId,k.id)
  assert.equal(pilot().role,'science')
  assert.equal(r.receive('a',{type:'throttle',role:'helm',value:100}).ok,false)
  const token=r.checkpoint().seats[0].token
  r.disconnect('a')
  command('b','restore',{token})
  assert.equal(pilot().role,'science')
  assert.equal(pilot().shipId,k.id)
  command('b','classicGM',{id:a.tv.game.classicGM.buttons[0].id})
  assert.equal(pilot().shipId,o.id)
  assert.equal(pilot().role,'helm')
})
