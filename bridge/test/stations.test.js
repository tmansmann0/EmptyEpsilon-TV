import test from 'node:test'
import assert from 'node:assert/strict'
import { Engine } from '../server/engine.js'

function sandbox() {
  const e = new Engine({})
  e.addObject({id:'dock',kind:'station',x:5,y:5,relation:'ally'})
  e.addObject({id:'scout',kind:'ship',x:0,y:14,relation:'hostile',order:'hold',shields:50})
  e.addObject({id:'data',kind:'beacon',x:80,y:80})
  return e
}

test('shared waypoints, lateral bursts, recharging and docking',()=>{
  const e=sandbox()
  const p=e.state.player
  assert.ok(e.act('comms',{type:'waypoint',x:0,y:32}).ok)
  const id=e.state.waypoints[0].id
  assert.ok(e.act('helm',{type:'navigate',id}).ok)
  e.tick(22)
  assert.equal(p.destination,null)
  assert.ok(Math.abs(p.y-32)<.5)
  assert.ok(e.act('comms',{type:'removeWaypoint',id}).ok)
  assert.ok(e.act('helm',{type:'strafe',direction:1}).ok)
  e.tick(.7)
  assert.ok(p.x>2 && p.maneuver<80)
  assert.equal(e.act('helm',{type:'dock',id:'dock'}).ok,false)
  assert.ok(e.act('helm',{type:'navigate',id:'dock'}).ok)
  e.tick(35)
  assert.ok(e.act('helm',{type:'dock',id:'dock'}).ok)
  p.torpedoes=3
  p.hull=80
  assert.equal(e.act('helm',{type:'boost'}).ok,false)
  e.tick(16)
  assert.equal(p.torpedoes,4)
  assert.ok(p.hull>80)
  assert.ok(e.act('helm',{type:'undock'}).ok)
  assert.ok(e.act('helm',{type:'boost'}).ok)
})

test('remote probe enables tuned science, expires and obeys station boundaries',()=>{
  const e=sandbox()
  const scan={type:'scan',id:'data'}
  const probe={type:'probe',x:80,y:80}
  assert.equal(e.act('science',scan).ok,false)
  assert.equal(e.act('captain',probe).ok,false)
  assert.equal(e.act('comms',{...probe,x:Infinity}).ok,false)
  assert.ok(e.act('comms',probe).ok)
  assert.equal(e.state.player.probes,3)
  assert.ok(e.act('science',scan).ok)
  assert.ok(e.act('science',{type:'tune',value:e.state.scan.band}).ok)
  assert.equal(e.snapshot().objects[2].beamFrequency,undefined)
  e.tick(3.2)
  assert.ok(e.snapshot().objects[2].scanned)
  assert.ok(e.snapshot().objects[2].beamFrequency)
  e.tick(150)
  assert.equal(e.state.probes.length,0)
})

test('heat, coolant limits and protection against sustained overdrive',()=>{
  const e=sandbox()
  const control=(type,system,value)=>e.act('engineering',{type,system,value}).ok
  assert.equal(control('coolant','sensors',10),false)
  assert.equal(control('coolant','constructor',0),false)
  assert.ok(control('power','engines',0))
  assert.ok(control('power','sensors',200))
  e.tick(90)
  const sensor=e.state.player.systems.sensors
  assert.equal(sensor.heat,100)
  assert.ok(sensor.health<100)
  assert.ok(control('coolant','engines',0))
  assert.ok(control('coolant','sensors',10))
  assert.ok(control('power','sensors',115))
  e.tick(10)
  assert.ok(sensor.heat<90)
})

test('weapon frequency match, EMP without hull loss, subsystem shots and reloading',()=>{
  const e=sandbox(), p=e.state.player, scout=e.getObject('scout')
  const act=(type,fields={})=>e.act('weapons',{type,...fields}).ok
  assert.ok(act('target',{id:'scout'}))
  assert.ok(act('frequency',{system:'beam',value:scout.shieldFrequency}))
  assert.ok(act('fire',{weapon:'beam'}))
  assert.ok(scout.shields<30)
  assert.ok(act('load',{ammo:'emp'}))
  assert.equal(act('fire',{weapon:'torpedo'}),false)
  e.tick(2.1)
  assert.ok(act('fire',{weapon:'torpedo'}))
  e.tick(1)
  assert.equal(scout.hull,100)
  assert.equal(scout.shields,0)
  assert.ok(act('subsystem',{value:'engines'}))
  assert.ok(act('fire',{weapon:'beam'}))
  assert.ok(e.npcs.get('scout').crippledUntil>e.state.time)
  assert.ok(scout.hull>90 && scout.hull<100)
  assert.ok(act('frequency',{system:'shield',value:scout.beamFrequency}))
  assert.ok(act('shields',{enabled:true}))
  e.damage('player',10,'scout','beam')
  assert.equal(p.shields,93)
})
