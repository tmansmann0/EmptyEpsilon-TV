import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {screenConfig,screenLayout} from '../client/screens.js'
import {calibrationCues,calibrationPlayhead,impactPitch} from '../client/space/windows/calibration.js'
import {exteriorGame,displayGame,calibrationLayer,localDamage,panelState} from '../client/space/windows/state.js'
import {calibrationClock,beaconDrive} from '../client/space/windows/beacon-drive.js'
import {sceneLights} from '../client/space/windows/lighting.js'
import {buildGlass} from '../client/space/windows/glass.js'
import {buildFailures} from '../client/space/windows/failures.js'

const config=screenConfig({preset:'starboard-long'})
const preview=(test,age,game)=>displayGame({game,screen:{config,test}},age)
const local=game=>localDamage(config,game,game.time)

test('a packet burst and slow frames cannot skip any stroke or rewind the running test',()=>{
  const sample=calibrationPlayhead()
  let age=sample('damage',0,0)
  const impacts=[]
  for(let frame=1;frame<=630;frame++){
    const delay=frame===90?.49:frame===91?-.35:0
    const dt=frame===183?.4:1/30
    const next=sample('damage',frame/30+delay,dt)
    assert.ok(next>age && next-age<=.073)
    age=next
    const hit=preview('damage',age).events.at(-1)
    if(hit && hit.id!==impacts.at(-1)?.id){
      assert.ok(age+20-hit.time<=.073)
      impacts.push(hit)
    }
  }
  assert.deepEqual(impacts.map(e=>e.hullDamage),[0,16,19,21,14])
  assert.ok(Math.abs(age-21)<.001)
  assert.equal(sample('damage',0,.03),0)
  assert.equal(sample('repair',0,.03),0)
  assert.equal(calibrationPlayhead()('damage',9.5,.03),9.5)
})

test('test impacts live on the selected native hull without advancing a paused sector',()=>{
  const live={time:621,classic:true,alert:'yellow',alertSince:610,objects:[{id:'base'}],events:[],
    player:{id:'custom-vessel',heading:220,x:113,y:-89,hull:41,systems:{}}}
  const saved=structuredClone(live)
  for(const test of Object.keys(calibrationCues)){
    const state={screen:{config,test},game:live}
    assert.equal(exteriorGame(state),live)
    assert.equal(exteriorGame({...state,game:null}).objects.length,0)
  }
  const damaged=preview('damage',13,live)
  assert.equal(local(damaged).zones.length,3)
  assert.equal(damaged.panelBanks.starboard.trips.length,3)
  assert.deepEqual(damaged.panelBanks.starboard.trips.map(t=>t.at),[23,26.1,29.3])
  assert.equal(impactPitch(preview('damage',3,live)),0)
  assert.ok(impactPitch(preview('damage',3.05,live))>0)
  assert.equal(impactPitch(preview('damage',4,live)),0)
  assert.equal(preview('off',0,live),live)
  assert.deepEqual(live,saved)
})

test('the same running beacon survives a test handoff, a stop and a mid-coast restart',()=>{
  const clock=calibrationClock(), motor=beaconDrive(0), lighting=sceneLights(new T.Scene(),16)
  function draw(test,age,dt=1/30){
    const game=preview(test,age)
    const timer=clock(test!=='off',game,dt,false)
    const lights=lighting(game,game.time,config,false,local(game),null,timer)
    return {...motor(lights),red:lights.red}
  }
  const active=draw('damage',12)
  const switched=draw('alert',0)
  const stop=draw('off',0)
  const restart=draw('alert',0)
  for(const [a,b] of [[active,switched],[switched,stop],[stop,restart]]){
    assert.ok(b.phase>a.phase && b.phase-a.phase<.22)
    assert.ok(b.drive>0)
  }
  assert.ok(stop.red<switched.red && restart.red>=stop.red)
  assert.equal(preview('alert',8.99).alert,'red')
  assert.equal(preview('alert',9).alert,'green')
  assert.equal(draw('alert',12).drive,0)
})

test('projected marks clear progressively after repair and leave a clean first frame for the next take',()=>{
  const layout=screenLayout(config)
  const glass=buildGlass(layout,{alerts:[],strips:[]})
  const deck=buildFailures({...layout,mode:config.mode,quality:'low'})
  const frame=age=>{
    const game=preview('damage',age)
    const power={time:game.time,alarm:0,bus:1,reduced:false}
    glass.update(null,config,local(game),power)
    deck.update(config,local(game),power)
    const crack=glass.group.getObjectByName('Fracture · starboard2')
    const breaker=deck.group.getObjectByName('Breaker bay')
    return {crack,radius:crack.visible?crack.material.uniforms.front.value:0,open:breaker.visible}
  }
  const full=frame(18.8)
  const part=frame(19.8)
  assert.equal(part.crack,full.crack)
  assert.ok(full.open && part.open && part.radius>0 && part.radius<full.radius)
  for(const t of [20.9,21,0]){
    const cleared=frame(t)
    assert.ok(!cleared.open && !cleared.radius)
  }
  glass.dispose()
})

test('interruption winds down old faults without adding a new strike or leaving the test stuck on',()=>{
  const layer=calibrationLayer()
  layer(preview('damage',9.22),.03,false)
  const normal=preview('off',0)
  let level=1
  for(let i=0;i<4;i++){
    const tail=layer(normal,.1,false)
    assert.equal(tail.events.length,3)
    assert.ok(tail.previewLevel<level && tail.previewLevel>0)
    level=tail.previewLevel
  }
  assert.equal(layer(normal,.1,false),normal)
  layer(preview('repair',2),.03,true)
  assert.equal(layer(normal,.03,true),normal)
  const panels=preview('panels',.25)
  const stage=i=>panelState(local(panels),i,3,i,panels.time)
  assert.ok(stage(0).age>stage(1).age)
  assert.equal(stage(2),null)
})
