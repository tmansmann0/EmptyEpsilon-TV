import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { sample, track, viewYaw, flightCamera, flightClock } from '../client/space/flight.js'
import { spaceDust } from '../client/space/dust.js'
import { skyAt } from '../client/space/skybox.js'
import { scenery } from '../client/space/scenery.js'
import { createModel } from '../client/space/models.js'
import { resolutionBudget } from '../client/space/quality.js'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`)
const player={x:1,y:4,speed:2,heading:359}
const camera=()=>new T.PerspectiveCamera(61,16/9,.1,700)

test('8 and 10 Hz poses move every frame at 60 Hz, including between Helm packets',()=>{
  for (const hz of [8,10]) {
    let entry
    for (let i=0;i<60;i++) {
      const time=i/60,t=Math.floor(time*hz)/hz
      const o={...player,x:1-t,y:4+2*t,heading:(359+65*t)%360}
      if (entry?.time!==t) entry=track(entry,o,t)
      if (i%3===2) entry=track(entry,{...o},t)
      if (t===0) continue
      const seconds=time-1/hz
      const pose=sample(entry,seconds,{})
      near(pose.x,1-seconds)
      near(pose.y,4+2*seconds)
      near(pose.turn,65)
      near(pose.heading%360,(359+65*seconds)%360)
      near(pose.vx,-1)
      near(pose.vy,2)
    }
  }
})

test('stale, jumped, held or rewound snapshots never extrapolate through a target',()=>{
  const first=track(null,player,5)
  for (const [time,y] of [[5.1,200],[6,8],[4,1],[5,6]]) {
    const latest=track(first,{...player,y},time)
    near(sample(latest,time+.004,{}).y,y)
  }
  const move=track(first,{...player,y:5},5.1)
  near(sample(move,10,{}).y,5)
  near(sample(move,Infinity,{}).y,5)
})

test('first person faces the ordered bearing and target mode uses the selected contact',()=>{
  const eye=camera(),rig=flightCamera(eye)
  const p={...player,heading:30}
  const game={player:p,target:'west',objects:[{id:'west',x:-8,y:4}]}
  for (const [view,bearing] of [['front',30],['rear',210],['left',-60],['right',120],['target',-90]]) {
    game.view=view
    rig.update(p,null,0,0,viewYaw(game),0,0,1/60,false)
    const a=T.MathUtils.degToRad(bearing)
    const axis=eye.getWorldDirection(new T.Vector3())
    near(axis.x,Math.sin(a))
    near(axis.z,-Math.cos(a))
    near(eye.position.x,p.x)
    near(eye.position.z,-p.y)
  }
  game.target=null
  near(viewYaw(game),0)
})

test('the turning ship stays inside the clear window in all directions and portrait',()=>{
  const eye=camera(),rig=flightCamera(eye),ship=createModel('epsilon')
  ship.scale.setScalar(2.7)
  const point=new T.Vector3()
  for (const aspect of [16/9,.45]) for (const yaw of [0,90,180,270]) {
    eye.aspect=aspect
    eye.updateProjectionMatrix()
    rig.reset()
    for (let i=0;i<50;i++) {
      const p={...player,heading:(359+65*i/60)%360,turn:65}
      rig.update(p,ship,2.7,-.05,yaw,0,0,1/60,false)
    }
    ship.updateMatrixWorld()
    const frame=new T.Box3()
    for (const mesh of ship.children) {
      const {position}=mesh.geometry.attributes
      for (let j=0;j<position.count;j++)
        frame.expandByPoint(point.fromBufferAttribute(position,j).applyMatrix4(mesh.matrixWorld).project(eye))
    }
    assert.ok(frame.min.y>-.73 && frame.max.y<.83)
    assert.ok(frame.min.x>-.9 && frame.max.x<.9)
    assert.ok(frame.max.z<1 && frame.min.z>0)
    assert.ok(rig.obstructs(point.lerpVectors(eye.position,ship.position,.5),.1))
    assert.ok(!rig.obstructs(point.lerpVectors(eye.position,ship.position,2),.1))
  }
  rig.update({...player,turn:65},ship,2.7,0,0,0,0,1/60,true)
  near(ship.rotation.z,0)
})

test('dust follows the actual forward, reverse or sideways vector and honors reduced motion',()=>{
  const scene=new T.Scene(),eye=camera()
  const dust=spaceDust(scene,()=>.64)
  const lines=scene.children[0]
  for (const [vx,vy] of [[0,2],[0,-1],[1,0]]) {
    dust(eye,{vx,vy},{player},false)
    const positions=lines.geometry.attributes.position
    assert.ok(lines.visible && lines.geometry.drawRange.count>0)
    near(positions.getX(1)-positions.getX(0),.046*vx)
    near(positions.getZ(1)-positions.getZ(0),-.046*vy)
  }
  dust(eye,{vx:1,vy:2},{player},true)
  assert.equal(lines.visible,false)
  dust(eye,{vx:0,vy:0},{player},false)
  assert.equal(lines.visible,false)
})

test('a belt shares one distant draw and is cleared when switching missions',()=>{
  const scene=new T.Scene(),eye=camera()
  const field=scenery(scene,eye)
  for (let i=0;i<640;i++) field.include({id:'rock'+i,kind:'asteroid',x:i%20-10,y:80+i*.1,radius:.5},1)
  field.include({id:'behind',kind:'asteroid',x:0,y:-40},1)
  field.prune(1)
  field.draw(0)
  assert.equal(scene.children.length,1)
  assert.equal(scene.children[0].count,640)
  field.prune(2)
  field.draw(.1)
  assert.equal(scene.children[0].visible,false)
  const game={skybox:'default',objects:[{localSkybox:'green',points:[{x:-1,y:-1},{x:1,y:-1},{x:0,y:2}]}]}
  assert.equal(skyAt(game,eye).local,'green')
  eye.position.x=3
  assert.equal(skyAt(game,eye).local,'default')
})

test('Auto ignores isolated stalls, scales back under sustained load and recovers slowly',()=>{
  const budget=resolutionBudget()
  for (let i=0;i<100;i++) budget.observe(i===17?220:17)
  assert.equal(budget.width(),1920)
  for (let i=0;i<50;i++) budget.observe(130)
  assert.equal(budget.width(),720)
  for (let i=0;i<120;i++) budget.observe(17)
  assert.equal(budget.width(),720)
  for (let i=0;i<2200;i++) budget.observe(17)
  assert.equal(budget.width(),1920)
})

test('steady 30 Hz displays recover from a slow load without promoting uneven 60 Hz frames',()=>{
  const budget=resolutionBudget()
  for(let i=0;i<50;i++)budget.observe(130)
  assert.equal(budget.width(),720)
  for(let i=0;i<1200;i++)budget.observe(i%2?17:50)
  assert.equal(budget.width(),720)
  for(let i=0;i<1250;i++)budget.observe(i%2?32:35)
  assert.equal(budget.width(),1920)
})

test('a local sky fades by the camera distance from the nearest zone edge',()=>{
  const eye=camera()
  const zone={localSkybox:'purple',skyboxFadeDistance:3,
    points:[{x:-5,y:-5},{x:5,y:-5},{x:5,y:1},{x:1,y:1},{x:1,y:5},{x:-5,y:5}]}
  const game={skybox:'green',objects:[zone]}
  near(skyAt(game,eye).fade,Math.SQRT2/3)
  eye.position.set(4.7,0,3)
  near(skyAt(game,eye).fade,.1)
  eye.position.set(2,0,-2)
  assert.deepEqual(skyAt(game,eye),{base:'green',local:'green',fade:0})
  zone.skyboxFadeDistance=0
  eye.position.set(0,0,0)
  assert.deepEqual(skyAt(game,eye),{base:'green',local:'purple',fade:1})
})

test('frame velocity is stable with variable simulation ticks and renderer delivery jitter',()=>{
  const clock=flightClock(),out={}
  let tick,arrival=0,received=0,t=0,previous
  for (let frame=0;frame<600;frame++) {
    const wall=frame/60
    if (wall>=arrival) {
      tick=track(tick,{...player,x:t*3},t)
      received=arrival
      t+=.103+Math.sin(t*11)*.006
      arrival=t+.012+.009*Math.sin(t*22)
    }
    const at=clock(tick,tick.time+wall-received,1/60,false)
    const x=sample(tick,at,out).x
    if (frame>60) assert.ok(Math.abs((x-previous)*60-3)<.15)
    assert.ok(x<=tick.time*3)
    previous=x
  }
  near(sample(tick,clock(tick,tick.time,1/60,true),out).x,tick.time*3)
  clock()
  near(clock(track(null,player,0),0,1/60,false),-.135)
})
