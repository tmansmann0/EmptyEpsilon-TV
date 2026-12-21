import test from 'node:test'
import assert from 'node:assert/strict'
import { Mesh, Raycaster, Vector3 } from 'three'
import { Engine } from '../server/engine.js'
import { buildBulkhead } from '../client/space/bulkhead.js'
import { buildConsole } from '../client/space/console.js'
import { powerState } from '../client/space/practicals.js'
import { klaxonPeriod } from '../client/signal.js'
import { AlertSound, klaxon } from '../client/klaxon.js'

test('the picture aperture stays open and every lamp is visible from the camera',()=>{
  const desk=buildConsole(), shell=buildBulkhead()
  const meshes=[...desk.children,...shell.children]
  const origin=new Vector3(0,0,18)
  const cast=(x,y,z)=>new Raycaster(origin,new Vector3(x,y,z).sub(origin).normalize()).intersectObjects(meshes)
  let tris=0
  for (const mesh of meshes) {
    assert.ok(mesh instanceof Mesh)
    const geo=mesh.geometry
    for (const a of Object.values(geo.attributes)) assert.ok(a.array.every(Number.isFinite))
    assert.ok(geo.index.array.every(n=>n<geo.attributes.position.count))
    tris+=geo.index.count/3
  }
  assert.ok(tris<18000 && meshes.length<=10)
  for (const {x,y,z,lamp} of desk.userData.lamps) {
    assert.equal(cast(x,y,z)[0]?.object.material.userData.lamp,lamp)
  }
  for (const x of [-6,0,6]) for (const y of [-3.12,0,3.1]) assert.equal(cast(x,y,0).length,0)
  for (const x of [-7.97,7.97]) for (const y of [-4.47,0,4.47]) assert.ok(cast(x,y,0).length>0)
})

test('the struck side carries the light, with a shield flash or a deeper hull brownout',()=>{
  const engine=new Engine()
  const g=engine.state
  g.player.shieldsUp=true
  engine.damage('player',14,'attacker','beam',{id:'attacker',x:-9,y:0})
  g.player.heading=180
  const shield=powerState(g,.19)
  assert.equal(shield.side,-1)
  assert.ok(shield.shield && shield.lamps.port < shield.lamps.starboard)
  g.player.shieldsUp=false
  engine.damage('player',14,'attacker','beam',{id:'attacker',x:-9,y:0})
  const hull=powerState(g,.19)
  assert.equal(hull.side,1)
  assert.ok(!hull.shield && hull.dip>shield.dip && hull.brightness<shield.brightness)
  assert.ok(hull.lamps.starboard < hull.lamps.port)
  assert.ok(powerState(g,2).bus>hull.bus)
  assert.equal(powerState(g,.19,true).stress,0)
})

test('the tactical and hail feeds lose sync with damage and diverted power, then recover',()=>{
  const e=new Engine()
  const g=e.state
  assert.equal(powerState(g,0).fault,0)
  assert.ok(e.act('engineering',{type:'power',system:'sensors',value:15}).ok)
  const diverted=powerState(g,0)
  assert.ok(diverted.brightness<1 && diverted.lamps.power<powerState(new Engine().state,0).lamps.power)
  g.player.hull=28
  const damaged=powerState(g,0)
  assert.ok(damaged.fault>diverted.fault)
  const readings=Array.from({length:60},(_,i)=>powerState(g,i/30))
  assert.ok(readings.some(s=>s.stress>.3))
  for (const key in damaged.lamps) assert.notEqual(damaged.lamps[key],readings.at(-1).lamps[key])
  const steady=powerState(g,0,true)
  assert.ok(steady.brightness<1)
  assert.deepEqual(steady.lamps,powerState(g,2,true).lamps)
  g.player.hull=100
  assert.ok(e.act('engineering',{type:'power',system:'sensors',value:100}).ok)
  g.player.energy=3
  assert.ok(powerState(g,0).voltage<.35)
  g.player.energy=100
  assert.equal(powerState(g,0).brightness,1)
})

test('red alert records its own time and aligns the lamp period with a stereo horn',()=>{
  const e=new Engine()
  e.tick(3)
  assert.ok(e.act('captain',{type:'alert',level:'red'}).ok)
  const since=e.state.alertSince
  assert.ok(Math.abs(since-3)<1e-6)
  const a=powerState(e.state,since+.58)
  const b=powerState(e.state,since+.58+klaxonPeriod)
  assert.equal(a.alarm,b.alarm)
  assert.ok(a.alarm>powerState(e.state,since+1.5).alarm)
  const samples=klaxon()
  assert.equal(samples.length,2)
  for (const channel of samples) {
    assert.equal(channel.length,24000*klaxonPeriod)
    assert.ok(channel.every(n=>Math.abs(n)<1))
    assert.ok(channel.slice(2500,18000).some(n=>Math.abs(n)>.4))
    assert.ok(channel.slice(-1000).every(n=>Math.abs(n)<.02))
    assert.equal(channel.at(-1)**2,0)
  }
})

test('one alarm plays on the TV, ducks for a hail and fades on pause or stand down',()=>{
  const events=[]
  const ctx={
    currentTime:1,
    createBuffer:()=>({copyToChannel(){}}),
    createBufferSource:()=>({
      connect(node){return node}, start(at,offset){events.push(['start',offset])},stop(at){events.push(['stop',at])}
    }),
    createGain:()=>({gain:{setTargetAtTime(level){events.push(['level',level])}},connect(){}})
  }
  const alarm=new AlertSound(ctx,{})
  const g={alert:'red',time:4.2,alertSince:4}
  alarm.update(g,false)
  alarm.update(g,false)
  alarm.update(g,true)
  alarm.update(null)
  assert.equal(events[0][0],'start')
  assert.ok(Math.abs(events[0][1]-.2)<1e-7)
  assert.ok(events[2][1]<events[1][1])
  assert.equal(events[3][1],0)
  assert.equal(events[4][0],'stop')
  assert.equal(events.length,5)
})

test('the last hit leaves the glass clear of amber impact light while bridge lamps lose power',()=>{
  const engine=new Engine()
  const game=engine.state
  game.player.shieldsUp=false
  engine.damage('player',99999,'attacker','beam',{id:'attacker',x:-9,y:0})
  assert.ok(game.shipLoss)
  const loss=powerState(game,game.time+.08)
  assert.equal(loss.hit,0)
  assert.ok(loss.lamps.power>powerState(game,game.time+2).lamps.power)
})
