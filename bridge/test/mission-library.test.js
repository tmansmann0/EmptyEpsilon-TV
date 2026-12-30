import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync,rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { MissionLibrary,validatePackage } from '../legacy/library.js'
import { BrowserRoom } from '../site/crew/room.js'
import { Engine } from '../server/engine.js'
import { Room } from '../server/room.js'
import { commonScripts,scenarioSource } from '../server/original-data.js'
import { sectorCoordinates,sectorName } from '../legacy/ecs-compat.js'
import { classicBridge, classicPlayerShips } from '../server/sim/classic-crews.js'
import { stationState } from '../server/sim/observations.js'
import { originalSetup } from '../client/ui/mission-library.js'
import { fleetInvitation, fleetButton, fleetPanel } from '../client/ui/fleet-lobby.js'
import { fleetLobby, prepareFleet, selectFleetDisplayShip } from '../server/sim/fleet-lobby.js'

const scripts=[
  {name:'journey/scenario_harbor.lua',source:`-- Name: The harbor at daybreak
-- Description: Call the harbor and beam over the antidote.
-- Setting[Cargo]: Set starting cargo.
-- Cargo[Empty]: None aboard.
-- Cargo[Full|Default]: A full hold.
local cargo = require("parts/cargo.lua")
local player,station
local request=false
local transferred=false
local count=0
function init()
  assert(queryScienceDatabase("Ships","Corvette","Atlantis"))
  player=PlayerSpaceship():setTemplate("Atlantis"):setCallSign("Virtue"):setPosition(1000,0)
  station=SpaceStation():setTemplate("Small Station"):setFaction("Human Navy"):setCallSign("Port"):setPosition(3000,0)
  station:setCommsScript(""):setCommsFunction(function()
    setCommsMessage("Dock crews are standing by.")
    addCommsReply("Send a team",function()
      request=true
      setCommsMessage("Engineering may now transfer the cargo.")
      player:addCustomButton("Engineering","beam","Beam cargo",function()
        transferred=true
        player:removeCustom("beam")
      end)
    end)
    return true
  end)
  cargo.start(player,getScenarioSetting("Cargo"))
  addGMFunction("Raise warning",function()
    globalMessage("Solar flare approaching")
  end)
  onGMClick(function(x,y)
    Artifact():setPosition(x,y)
  end)
end
function update(dt)
  count=count+1
  if request and transferred and count>=6 then
    getScriptStorage():set("trip",{n=count,mass=player.mass,received=true})
    victory(player.mass>0 and "Human Navy" or "Kraylor")
  end
end
`},
  {name:'journey/parts/cargo.lua',source:`local M={}
function M.start(player,cargo)
  player.mass=cargo=="Full" and 100 or 0
  local last=getScriptStorage():get("trip")
  if last then player:setCallSign("Day "..last.n) end
  ScienceDatabase():setName("Cargo"):addEntry("Antidote"):setKeyValue("Mass", player.mass)
end
return M`},
]

test('native sector coordinates including negative and two-letter labels round-trip',()=>{
  for(const [key,x,y] of [['F5',0,0],['A0',-100000,-100000],['zz-23',-560000,-120000],['BA12',140000,940000]]) {
    assert.deepEqual(sectorCoordinates(key),[x,y,true])
    assert.equal(sectorName(x,y),key)
  }
  assert.deepEqual(sectorCoordinates('FOOBAR9000'),[0,0,false])
})
test('Lua imports stay inside their own virtual tree and display metadata only',()=>{
  const lib=new MissionLibrary()
  const id=lib.add({id:'custom',scripts})
  assert.equal(lib.get(id).title,'The harbor at daybreak')
  assert.doesNotMatch(JSON.stringify(lib.public(id,[],true)),/M\.start|addGMFunction/)
  assert.throws(()=>validatePackage({id:'x',scripts:[{name:'../outside.lua',source:'function init() end'}]}))
  assert.throws(()=>validatePackage({id:'x',scripts:[...scripts,scripts[0]]}),/Duplicate/)
  assert.throws(()=>lib.configure(id,0,8),/Invalid/)
})

test('bundled fleet setup follows the scenario and its selected starting fleet',()=>{
  const library=new MissionLibrary({helpers:commonScripts(),read:scenarioSource})
  let snapshot,access
  const room=new BrowserRoom({library,emit:(state,views,screens,codes)=>{snapshot=state;access=codes}})
  const run=action=>{
    const result=room.receive('tv',action)
    assert.ok(result.ok,result.error)
  }
  const choose=id=>run({type:'select',id})
  const stage=()=>run({type:'prepareFleet'})
  const button=()=>fleetButton({...snapshot,tv:true})
  const add=(faction='Human Navy')=>{
    const result=selectFleetDisplayShip(room.session.engine,true,{code:snapshot.fleet.joinCode,template:'Atlantis',faction})
    if (result.id)room.publish()
    return result
  }

  choose('legacy-79_kessler')
  assert.equal(button(),'')
  assert.match(room.receive('tv',{type:'prepareFleet'}).error,/supports fleet setup/)
  assert.equal(room.session.engine,null)

  const early='legacy-33_early'
  choose(early)
  assert.equal(button(),'')
  const setting=snapshot.classicOptions.settings.findIndex(entry=>entry.id==='Ships')
  run({type:'classicOption',id:early,key:setting,value:1})
  assert.match(button(),/Multiplayer/)
  const settingsPage=originalSetup({...snapshot,tv:true})
  assert.match(settingsPage,/data-act="prepareFleet"[^>]*>[^]*?Multiplayer/)
  assert.doesNotMatch(settingsPage,/data-act="fleetOpen"/)
  stage()
  const invitation=fleetInvitation({...snapshot,tv:true,room:{url:'https://example.test/join/#A2BC3DEF'}})
  assert.match(invitation,/Multiplayer code/)
  assert.match(invitation,/data-act="copyFleetInvite"/)
  assert.doesNotMatch(invitation,/role="switch"/)
  assert.deepEqual(snapshot.fleet.ships.map(ship=>ship.template),['Atlantis','Atlantis'])
  assert.equal(snapshot.fleet.shipLimit,2)
  assert.match(fleetPanel({...snapshot,tv:true},{},''),/2 \/ 2 ships/)
  assert.equal(new Set(snapshot.fleet.ships.map(ship=>ship.joinCode)).size,2)
  assert.equal(snapshot.fleet.spawnable.length,0)
  assert.match(add().error,/does not allow adding/)

  choose('legacy-56_carrierturret')
  stage()
  assert.equal(snapshot.fleet.ships.length,3)
  assert.equal(snapshot.fleet.spawnable.length,0)

  const berth='open-berth'
  choose(berth)
  assert.equal(button(),'')
  const location=snapshot.classicOptions.settings.findIndex(entry=>entry.id==='Location')
  run({type:'classicOption',id:berth,key:location,value:1})
  stage()
  assert.deepEqual(snapshot.fleet.ships.map(ship=>ship.name),['Skylark','Halcyon','Merlin'])
  assert.equal(snapshot.fleet.shipLimit,3)
  assert.equal(snapshot.fleet.spawnable.length,0)
  assert.equal(new Set(snapshot.fleet.ships.map(ship=>ship.joinCode)).size,3)

  choose('legacy-60_captureflag')
  stage()
  assert.deepEqual(snapshot.fleet.factions,['Human Navy'])
  assert.equal(snapshot.fleet.shipLimit,32)
  assert.match(add('Kraylor').error,/available faction/)
  assert.ok(add().id)
  assert.deepEqual(snapshot.fleet.ships.map(ship=>[ship.faction,ship.template]),[
    ['Human Navy','Atlantis'],['Kraylor','Atlantis'],
  ])
  assert.ok(add().id)
  assert.equal(snapshot.fleet.ships.length,4)

  choose('legacy-00_basic')
  stage()
  const hostPanel=fleetPanel({...snapshot,tv:true},{},'')
  assert.equal(snapshot.fleet.shipLimit,null)
  assert.match(hostPanel,/data-layout="single"/)
  assert.match(hostPanel,/1 ship · No mission cap/)
  assert.match(hostPanel,/Multiplayer code/)
  assert.doesNotMatch(hostPanel,/<button[^>]*>[^<]*Add ship|fleetSpawn/)
  assert.match(hostPanel,/data-act="start"/)

  const chaos='legacy-88_chaos'
  choose(chaos)
  const teamSetting=snapshot.classicOptions.settings.findIndex(entry=>entry.id==='Teams')
  const playersSetting=snapshot.classicOptions.settings.findIndex(entry=>entry.id==='Players')
  run({type:'classicOption',id:chaos,key:teamSetting,value:2})
  run({type:'classicOption',id:chaos,key:playersSetting,value:0})
  run({type:'classicOption',id:chaos,key:'seed',value:19023})
  stage()
  assert.equal(new Set(snapshot.fleet.ships.map(ship=>ship.faction)).size,4)
  assert.equal(snapshot.fleet.ships.length,4)
  assert.equal(snapshot.fleet.shipLimit,4)
  assert.equal(snapshot.fleet.spawnable.length,0)
  assert.ok(snapshot.fleet.ships.every(ship=>ship.locked&&access[ship.id]))
  assert.equal(Object.hasOwn(snapshot,'fleetAccessCodes'),false)
  const ship=snapshot.fleet.ships.at(-1)
  assert.equal(room.receive('wing',{type:'join',code:ship.joinCode,name:'Sato',role:'helm',access:access[ship.id]}).ok,true)
  assert.equal(snapshot.crew[0].shipId,ship.id)
  run({type:'start'})
  assert.equal(snapshot.game.time,0)
  assert.equal(snapshot.fleet.ships.length,4)
  assert.equal(access,undefined)
  room.step(.1)
  assert.equal(snapshot.status,'running')
  assert.equal(snapshot.game.classicScriptError,undefined)
  const restored=new BrowserRoom({library})
  assert.equal(restored.restore(room.checkpoint()),true)
  assert.equal(restored.snapshot().fleet.ships.length,4)
  restored.session.dispose()
  room.session.dispose()
})

test('bundled ship caps apply to fleet setup and both game master spawn paths',()=>{
  const library=new MissionLibrary({helpers:commonScripts(),read:scenarioSource})
  for(const [id,cap] of [['legacy-79_kessler',0],['legacy-81_pvp',0],['legacy-57_shoreline',8]]) {
    const scenario=library.build(id,{seed:19023})
    const engine=prepareFleet(new Engine(scenario,{multiCrew:true}))
    const ship={template:'Atlantis',faction:'Human Navy',x:4,y:4}
    if(cap) {
      const code=fleetLobby(engine,true,'CREWROOM').joinCode
      for(let count=classicPlayerShips(engine).length;count<cap;count++)
        assert.ok(selectFleetDisplayShip(engine,true,{code,template:ship.template,faction:ship.faction}).id)
      assert.equal(fleetLobby(engine,true,'CREWROOM').ships.length,cap)
      assert.equal(fleetLobby(engine,true,'CREWROOM').spawnable.length,0)
    }
    assert.equal(scenario.spawnPlayer(engine,ship),null)
    assert.equal(scenario.gmCreate(engine,{...ship,kind:'PlayerSpaceship'}),null)
    assert.equal(scenario.gmCatalog(engine).kinds.includes('PlayerSpaceship'),false)
    assert.ok(scenario.gmCreate(engine,{kind:'SpaceStation',x:4,y:4}))
    scenario.dispose(engine)
  }
})

test('web crew loads an independent mission with a helper, hails, uses a station callback and resumes its Lua locals',()=>{
  const library=new MissionLibrary({helpers:commonScripts(),read:scenarioSource})
  const id=library.add({id:randomUUID(),scripts})
  let latest
  const make=()=>new BrowserRoom({library,token:randomUUID,emit:s=>latest=s})
  const room=make()
  const command=(peer,type,fields={})=>{
    const result=room.receive(peer,{type,...fields})
    assert.ok(result.ok,result.error)
  }
  command('a','join',{code:'CREWROOM',name:'Anna',role:'comms'})
  command('b','join',{code:'CREWROOM',name:'Bob',role:'engineering'})
  command('a','select',{id})
  command('a','classicOption',{id,key:0,value:0})
  assert.equal(latest.classicOptions.values.Cargo,'Empty')
  command('a','start')
  const station=latest.game.objects.find(o=>o.name==='Port')
  assert.ok(station)
  assert.equal(latest.game.classicDBChanges['202'][5][0][1],'0')
  assert.equal(room.receive('b',{type:'classicGM',id:1}).ok,false)
  command('a','classicGM',{id:latest.game.classicGM.buttons[0].id})
  assert.equal(latest.game.classicMessage.text,'Solar flare approaching')
  command('a','classicGMClick',{x:50,y:-9})
  assert.ok(latest.game.objects.some(o=>o.x===50 && o.y===-9))
  command('a','hail',{id:station.id})
  assert.equal(latest.game.hail.options[0].label,'Send a team')
  command('a','reply',{id:latest.game.hail.options[0].id})
  assert.equal(room.receive('a',{type:'classicCustom',id:'beam'}).ok,false)
  room.step(.1)
  const save=room.checkpoint()
  const second=make()
  assert.equal(second.restore(save),true)
  assert.equal(latest.status,'paused')
  assert.ok(second.receive('next',{type:'restore',token:save.seats[1].token}).ok)
  assert.ok(second.receive('tv',{type:'resume'}).ok)
  assert.ok(second.receive('next',{type:'classicCustom',id:'beam'}).ok)
  for(let i=0;i<5;i++)second.step(.1)
  assert.equal(latest.game.classicScriptError,undefined)
  assert.equal(latest.game.outcome.success,false)
  assert.equal(second.session.engine.story.legacy.storage['@trip'].includes('received'),true)
  second.session.dispose()
  room.session.dispose()
})

test('installed library and saved Lua callbacks survive restart, branch, then persist scenario storage',async t=>{
  const saveDir=mkdtempSync(join(tmpdir(),'ee-library-'))
  let now=0
  const make=()=>new Room({saveDir,saveClock:()=>now,cap:24,interval:15},{code:'TEST'})
  let room=make()
  const admin={tv:true,send(){},error(m){throw Error(m)}}
  t.after(async()=>{await room.close();rmSync(saveDir,{recursive:true,force:true})})
  const id=room.library.upload(scripts)
  room.admin(admin,{type:'select',id})
  room.admin(admin,{type:'start'})
  const session=room.archive.active
  const e=room.engine, station=e.state.objects.find(o=>o.name==='Port')
  assert.ok(e.act('comms',{type:'hail',id:station.id}).ok)
  assert.ok(e.act('comms',{type:'reply',id:e.snapshot().hail.options[0].id}).ok)
  for(let i=0;i<4;i++){now+=100;room.tick(.1)}
  room.admin(admin,{type:'lobby'})
  await room.close()
  room=make()
  assert.equal(room.library.get(id).title,'The harbor at daybreak')
  await room.receive(admin,{type:'continue',id:session,at:300})
  assert.equal(room.status,'paused')
  assert.ok(room.engine.act('engineering',{type:'classicCustom',id:'beam'}).ok)
  room.admin(admin,{type:'resume'})
  for(let i=0;i<3;i++){now+=100;room.tick(.1)}
  assert.equal(room.engine.state.classicScriptError,undefined)
  assert.equal(room.engine.state.outcome?.success,true)
  room.admin(admin,{type:'lobby'})
  room.admin(admin,{type:'start'})
  assert.equal(room.engine.state.player.name,'Day 6')
})

test('controllers get an actionable sensor snapshot without scenery or solution data',()=>{
  const library=new MissionLibrary({helpers:commonScripts(),read:scenarioSource})
  const room=new BrowserRoom({library,token:randomUUID})
  room.receive('a',{type:'join',code:'CREWROOM',name:'Kate',role:'science'})
  room.receive('a',{type:'select',id:'legacy-00_basic'})
  assert.ok(room.receive('a',{type:'start'}).ok)
  const engine=room.session.engine
  classicBridge(engine).scan={id:'station',secrets:[.2,.5]}
  classicBridge(engine).hack={bombs:[2,9]}
  const state=stationState(engine.snapshot())
  assert.ok(engine.state.legacyScenery.length)
  assert.equal(state.legacyScenery,undefined)
  assert.equal(state.scan.secrets,undefined)
  assert.equal(state.hack.bombs,undefined)
  assert.ok(state.objects.length<engine.state.objects.length)
  assert.ok(JSON.stringify(state).length<200000)
  room.session.dispose()
})

test('browser instruments keep the entire radar sweep and own ship hits without remote 3D effects',()=>{
  const player={id:'alpha',x:1,y:1},a={id:'a',x:1,y:2},b={id:'b',x:1,y:3}
  const missile={id:'m1',x:2,y:2,heading:90,type:'emp',from:a.id,to:b.id,speed:2}
  const impact={id:8,type:'impact',from:a,to:b}
  const ownHit={id:9,type:'impact',from:b,to:player}
  const ownFire={id:10,type:'fire',from:player,to:a}
  const game={classic:true,player,objects:[a,b],events:[impact,ownHit,ownFire],
    projectiles:[{...missile,age:1}],hail:{id:b.id,impact}}
  const initial=structuredClone(game)
  const phone=stationState(game,undefined,{instrumentsOnly:true})
  assert.deepEqual(phone.objects,[a,b])
  assert.deepEqual(phone.projectiles,[missile])
  assert.deepEqual(phone.events,[ownHit,ownFire])
  assert.deepEqual(phone.hail.impact,impact)
  assert.deepEqual(game,initial)
  assert.deepEqual(stationState(game).events,game.events)
  assert.deepEqual(stationState(game).projectiles,game.projectiles)
})

test('Battlefield shows the fleet counts created by the original formations at every size',()=>{
  const library=new MissionLibrary({helpers:commonScripts(),read:scenarioSource})
  const id='legacy-99_battlefield'
  for(const Enemies of ['Medium','Large','Huge']) {
    library.select(id,{Enemies})
    const scenario=library.build(id,{seed:19023})
    const engine=new Engine(scenario)
    try {
      const lobby=library.public(id,[],true)
      const layout=originalSetup({selected:id,...lobby,browserCrew:true,crew:[]})
      const npcs=engine.state.objects.filter(o=>o.classicType==='CpuShip')
      assert.equal(lobby.scenarios[0].title,Enemies+' Battlefield')
      assert.equal(engine.state.phase,lobby.scenarios[0].title)
      assert.equal(engine.state.objective,lobby.scenarios[0].description)
      assert.ok(engine.state.objective.startsWith(npcs.length.toLocaleString('en-US')+' ships at launch'))
      assert.deepEqual(library.public(id,[],false).scenarios,lobby.scenarios)
      assert.ok(layout.includes(npcs.length.toLocaleString('en-US')+' ships'))
      for(const faction of ['Human Navy','Exuari']) {
        assert.ok(layout.includes(npcs.filter(n=>n.faction===faction).length+' '+faction))
      }
      assert.equal(npcs.filter(n=>n.faction==='Independent').length,5)
      assert.equal(engine.state.objects.filter(n=>n.classicType==='SpaceStation').length,2)
      assert.equal(engine.state.objects.filter(n=>n.classicType==='Mine').length,30)
      assert.match(layout,/data-act="start"\s+disabled/)
      assert.doesNotMatch(layout,/More than 60|500 ships per side/)
    } finally {scenario.dispose(engine)}
  }
  const imported=library.add({id:'custom',scripts:[{name:'scenario_99_battlefield.lua',
    source:'-- Name: Patrol\n-- Description: Patrol the perimeter.\nfunction init() end'}]})
  const original=library.public(imported,[],true).scenarios[0]
  assert.equal(original.title,'Patrol')
  assert.equal(original.description,'Patrol the perimeter.')
})

test('large fleet radar retains every visible ship, promotes requested contact data and respects fog of war',()=>{
  const library=new MissionLibrary({helpers:commonScripts(),read:scenarioSource})
  const id='legacy-99_battlefield'
  library.select(id,{Enemies:'Huge'})
  const scenario=library.build(id,{seed:19023})
  const engine=new Engine(scenario,{multiCrew:true,crew:[{id:'console',role:'science'}]})
  try {
    scenario.spawnPlayer(engine,{template:'Atlantis',x:0,y:24})
    const view=()=>stationState(engine.snapshot(undefined,false,true),engine)
    const tv=engine.snapshot(undefined,false,true)
    assert.equal(tv.objects.filter(o=>o.classicType==='CpuShip').length,1066)
    const initial=view()
    const keys=[...initial.objects,...initial.classicMarks].map(o=>o.id)
    const tracked=tv.objects.filter(o=>!o.outOfRange)
    assert.equal(keys.length,tracked.length)
    assert.deepEqual(new Set(keys),new Set(tracked.map(o=>o.id)))
    const mark=initial.classicMarks.find(o=>o.kind==='ship' && o.relation==='unknown')
    assert.ok(mark)
    assert.equal(mark.name,undefined)
    assert.equal(mark.classicBeamWeapons,undefined)
    assert.ok(engine.act('science',{type:'classicTrack',id:mark.id}).ok)
    const enhanced=view()
    assert.ok(enhanced.objects.some(o=>o.id===mark.id))
    assert.ok(!enhanced.classicMarks.some(o=>o.id===mark.id))
    assert.equal(enhanced.target,null)
    const pos=engine.getObject(mark.id)
    pos.x=300000
    assert.equal(engine.act('science',{type:'classicTrack',id:mark.id}).ok,false)
    const lost=view()
    assert.ok(!lost.objects.some(o=>o.id===mark.id)&&!lost.classicMarks.some(o=>o.id===mark.id))
    assert.equal(lost.classicTracks,undefined)
  } finally {scenario.dispose(engine)}
})
