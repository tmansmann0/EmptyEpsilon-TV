import test from 'node:test'
import assert from 'node:assert/strict'
import {Engine} from '../server/engine.js'
import {MissionLibrary} from '../legacy/library.js'
import {commonScripts,scenarioSource} from '../server/original-data.js'
import {stationState,stationViews} from '../server/sim/observations.js'
import {playerShips} from '../client/ui/mission-library.js'

function station(t,init='',rules,template='Atlantis') {
  const library=new MissionLibrary()
  const source=`-- Name: Drive test
    function init()
      p=PlayerSpaceship():setTemplate("${template}"):setCallSign("Alpha"):setPosition(0,0):setRotation(270)
      ${init}
    end`
  const id=library.add({id:'drive-proof',scripts:[{name:'scenario_drive.lua',source}]})
  const e=new Engine(library.build(id,{rules,seed:14}),{multiCrew:true})
  t.after(()=>e.scenario.dispose(e))
  assert.equal(e.state.classicScriptError,undefined)
  return e
}
const phone=(e,id)=>stationState(e.snapshot(id,false,true),e,{instrumentsOnly:true})
function send(e,role,type,fields={}) {
  const reply=e.act(role,{type,...fields})
  assert.ok(reply.ok,role+' '+type+' '+reply.error)
}

test('Ghost from the Past actually has a working jump-only ship and a charge period',t=>{
  const library=new MissionLibrary({helpers:commonScripts(),read:scenarioSource})
  const mission=library.build('legacy-07_gftp',{seed:14})
  const e=new Engine(mission,{multiCrew:true})
  t.after(()=>mission.dispose(e))
  const g=phone(e)
  assert.equal(g.player.classicTemplate,'Atlantis')
  assert.equal(g.player.classicJumpDrive,true)
  assert.equal(g.player.classicWarpReason,'No warp drive')
  assert.match(playerShips({game:g,crew:[]}),/Atlantis · Jump/)
  assert.match(e.act('helm',{type:'warp',enabled:true,level:2}).error,/No warp drive/)
  const p=e.state.player,x=p.x,y=p.y
  send(e,'helm','jump',{distance:100})
  assert.equal(p.jumpDistance,10000)
  assert.ok(p.jumpDelay>0)
  e.tick(10.3)
  assert.equal(p.jumpDelay,0)
  assert.ok(Math.abs(Math.hypot(p.x-x,p.y-y)-100)<1)
  assert.ok(p.classicJumpDriveCharge < p.classicJumpRange[1])
  assert.equal(e.act('helm',{type:'jump',distance:100}).ok,false)
  const charge=p.classicJumpDriveCharge
  e.tick(2)
  assert.ok(p.classicJumpDriveCharge>charge)
})

test('Maverick slows from full impulse, charges at the native rate, then flies at Warp 2',t=>{
  const e=station(t,'',undefined,'Maverick'), p=e.state.player
  assert.equal(phone(e).classicPlayerShips[0].drives,'warp')
  send(e,'helm','throttle',{value:100})
  e.tick(15)
  assert.ok(p.impulseActual>.95)
  send(e,'helm','warp',{enabled:true,level:2})
  e.tick(.5)
  assert.equal(p.warpRequest,2)
  assert.ok(p.impulseActual>0&&p.impulseActual<1)
  assert.equal(p.warpLevel,0)
  e.tick(25)
  assert.equal(p.warpLevel,2)
  assert.ok(Math.abs(p.speed-2*p.warpSpeed)<1e-7)
  const y=p.y
  e.tick(1)
  assert.ok(Math.abs(p.y-y-p.speed)<.01)
  send(e,'helm','warp',{enabled:false})
  e.tick(5)
  assert.equal(phone(e).player.warpLevel,0)
  assert.ok(p.impulseActual>0)
})

test('drive loadout is optional, never changes NPCs and yields to later Lua changes',t=>{
  for (const [rule,warp,jump] of [['none',false,false],['warp',true,false],['jump',false,true],['both',true,true]]) {
    const e=station(t,`
      assert(p:hasWarpDrive()==${warp} and p:hasJumpDrive()==${jump})
      assert((p.components.warp_drive~=nil)==${warp} and (p.components.jump_drive~=nil)==${jump})
      b=PlayerSpaceship():setTemplate("Atlantis"):setPosition(20000,0):setWarpDrive(false):setJumpDrive(true)
      n=CpuShip():setTemplate("Phobos T3"):setPosition(-10000,0)
      assert(not n:hasJumpDrive())
    `,{playerDrives:rule})
    const g=phone(e)
    assert.equal(g.classicPlayerShips[0].drives,rule)
    assert.equal(g.classicPlayerShips[1].drives,'jump')
    assert.equal(g.classicSpawnable.find(s=>s.id==='Maverick')?.drives,rule)
    assert.equal(!!g.player.classicSystems.warpdrive,warp)
    assert.equal(!!g.player.classicSystems.jumpdrive,jump)
    assert.equal(e.act('helm',{type:'warp',enabled:true,level:2}).ok,warp)
  }
})

test('drive inhibition is visible before a failed command and clears with the actual fault',t=>{
  const e=station(t,'w=WarpJammer():setRange(80000):setPosition(64000,0)',{playerDrives:'both'})
  const p=e.state.player, warp=p.classicSystems.warpdrive
  const check=reason=>{
    const g=phone(e)
    assert.equal(g.player.classicWarpReason,reason)
    assert.equal(e.act('helm',{type:'warp',enabled:true,level:2}).error,reason+'.')
    send(e,'helm','warp',{enabled:false})
  }
  check('Drive jammed')
  assert.equal(phone(e).player.classicJumpReason,'Drive jammed')
  assert.equal(phone(e).objects.length,0)
  e.state.objects[0].x=1000
  warp.power=0
  check('No power')
  warp.power=100
  warp.health=0
  check('Drive damaged')
  warp.health=100
  send(e,'helm','jump',{distance:100})
  check('Jump active')
  send(e,'helm','abortJump')
  assert.equal(phone(e).player.classicWarpReason,undefined)
  send(e,'helm','warp',{enabled:true,level:1})
})

test('Relay updates waypoint in place without losing Helm navigation or granting cross-role controls',t=>{
  for (const e of [station(t), new Engine({setup(){}})]) {
    send(e,'comms','waypoint',{x:10,y:13})
    const [w]=e.snapshot().waypoints
    send(e,'helm','navigate',{id:w.id})
    send(e,'comms','moveWaypoint',{id:w.id,x:30,y:-99})
    const g=e.snapshot()
    assert.deepEqual(g.waypoints,[{...w,x:30,y:-99}])
    assert.equal(g.player.destination,w.id)
    assert.equal(e.act('helm',{type:'moveWaypoint',id:w.id,x:8,y:0}).ok,false)
    assert.equal(e.act('comms',{type:'moveWaypoint',id:w.id,x:2000000,y:0}).ok,false)
    assert.equal(e.act('comms',{type:'moveWaypoint',id:'alien',x:3,y:2}).ok,false)
    send(e,'comms','removeWaypoint',{id:w.id})
    assert.equal(e.snapshot().player.destination,null)
  }
})

test('the TV projection forwarded to phones marks compatible nearby docks, including neutral stations',t=>{
  const e=station(t,`
    s=SpaceStation():setTemplate("Small Station"):setPosition(1100,0):setFaction("Independent")
    a=SpaceStation():setTemplate("Small Station"):setPosition(-1100,0):setFaction("Kraylor")
    d=SpaceStation():setTemplate("Small Station"):setPosition(0,7000):setFaction("Human Navy")
  `)
  const [s,a,d]=e.state.objects
  const compatible=()=>phone(e).objects.filter(o=>o.classicDockable).map(o=>o.id)
  assert.deepEqual(compatible(),[s.id])
  for (const other of [a,d])assert.equal(e.act('helm',{type:'dock',id:other.id}).ok,false)
  send(e,'helm','dock',{id:s.id})
  assert.deepEqual(compatible(),[])
  assert.equal(phone(e).player.classicJumpReason,'Undock first')
  send(e,'helm','undock')
  assert.deepEqual(compatible(),[s.id])
})

test('Engineering distributes spare coolant evenly and reclaims it proportionally',t=>{
  const e=station(t), p=e.state.player
  const all=Object.values(p.classicSystems)
  for(const s of all)s.coolantRequest=0
  all[0].coolantRequest=6
  all[1].coolantRequest=2
  send(e,'engineering','coolantReserve',{value:6})
  assert.equal(all[0].coolantRequest,3)
  assert.equal(all[1].coolantRequest,1)
  send(e,'engineering','coolantReserve',{value:2})
  assert.ok(Math.abs(all[0].coolantRequest-3-4/all.length)<1e-7)
  assert.ok(Math.abs(all.reduce((sum,s)=>sum+s.coolantRequest,0)-8)<1e-7)
  assert.equal(e.act('engineering',{type:'coolantReserve',value:-1}).ok,false)
  p.classicProperties.autoCoolant=true
  assert.equal(e.act('engineering',{type:'coolantReserve',value:1}).ok,false)
})

test('Weapons cannot operate destroyed launchers or fire and unload unpowered tubes',t=>{
  const e=station(t), p=e.state.player
  const launcher=p.classicSystems.missilesystem
  launcher.health=0
  assert.match(e.act('weapons',{type:'loadTube',tube:0,ammo:'homing'}).error,/damaged/)
  launcher.health=100
  launcher.power=0
  send(e,'weapons','loadTube',{tube:0,ammo:'homing'})
  for(const type of ['fireTube','unloadTube'])assert.match(e.act('weapons',{type,tube:0}).error,/power/)
})

test('an autopilot warp hold is explained, and taking the helm manually releases it',t=>{
  const e=station(t,'',{playerDrives:'both'})
  send(e,'comms','waypoint',{x:0,y:9})
  send(e,'helm','navigate',{id:'wp-1'})
  e.tick(.12)
  assert.equal(phone(e).player.classicWarpReason,'Near destination')
  assert.match(e.act('helm',{type:'warp',level:1,enabled:true}).error,/Near destination/)
  send(e,'helm','throttle',{value:0})
  assert.equal(phone(e).player.classicWarpReason,undefined)
  send(e,'helm','warp',{enabled:true,level:1})
  e.tick(5)
  assert.equal(e.state.player.warpLevel,1)
})

test('announcements reach both private logs, while GM history and unobserved combat stay private',t=>{
  const e=station(t,`
    b=PlayerSpaceship():setTemplate("Maverick"):setPosition(30000,0)
    p:addToShipLog("Private chart", "Green")
    b:addToShipLog("Other course", "Red")
    globalMessage("Proceed to Gemini",2)
    globalMessage("Proceed to Gemini",2)
    for n=1,24 do addGMMessage("Director note "..n) end
  `)
  const a=e.state.player.id,b=e.state.objects[0].id
  for(let i=0;i<160;i++)e.log('Unobserved contact '+i)
  const game=e.snapshot(undefined,false,true)
  const views=stationViews(e,[{shipId:a,admin:true},{shipId:a},{shipId:b}],game)
  for(const [id,other] of [[a,'Other course'],[b,'Private chart']]) {
    const crew=views[id]
    assert.equal(crew.log.filter(row=>row.text==='Proceed to Gemini').length,1)
    assert.ok(!JSON.stringify(crew).includes(other))
    assert.ok(!JSON.stringify(crew).includes('Director note'))
  }
  const gm=views[a+'/admin'].classicGM
  assert.equal(gm.messages.length,16)
  assert.equal(gm.message,'Director note 24')
  assert.equal(gm.messages[0].text,'Director note 9')
  assert.ok(!e.readShipLog({requestId:42,query:'Unobserved'}).entries.length)
})

test('reputation follows the current faction when a script transfers allegiance',t=>{
  const e=station(t,`
    p:setFaction("Human Navy"):setReputationPoints(196)
    b=PlayerSpaceship():setTemplate("Maverick"):setPosition(30000,0):setFaction("Human Navy")
    assert(p:takeReputationPoints(40))
    p:setFaction("Independent")
    assert(p:getReputationPoints()==0)
  `)
  assert.equal(phone(e).player.classicReputation,0)
  assert.equal(phone(e).player.reputation,0)
  assert.equal(phone(e,e.state.objects[0].id).player.classicReputation,156)
})
