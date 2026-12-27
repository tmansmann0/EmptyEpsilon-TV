import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {runningBoards} from '../client/space/hangar/running-boards.js'
import {rideStep,gripX,gripZ,gripHeight,stepTop} from '../client/space/hangar/rider.js'
import {closeActor} from '../client/space/hangar/apron-detail.js'
import {harbourPlan} from '../client/space/hangar/plan.js'
import {apronTraffic} from '../client/space/hangar/departures.js'
import {disposeAssembly} from '../client/space/hangar/assembly.js'
import {createCrowd} from '../client/space/hangar/crowd.js'

const species=['human','arlenian','exuari','skandar','ghost','ktlitan','osari','kraylor']
const crew={faction:'independent',seed:948191408,species,robots:['sweeper','loader','escort','tug','attendant']}
const onBoard=species.filter(s=>!['arlenian','ghost','ktlitan'].includes(s))

test('the five riders brace both arms, step one foot at a time and plant their boots on a sloped tractor',()=>{
  const crowd=createCrowd({capacity:2})
  const grip=new T.Vector3(),sole=new T.Vector3(),toDeck=new T.Matrix4()
  for(const s of onBoard){
    const p={species:s,faction:crew.faction,seed:31,action:'cling',ride:{},yaw:Math.PI}
    const a=closeActor(p)
    const {root}=a,scale=root.userData.stature
    const limbs=[-1,1].map(side=>{
      const name=side<0?'R':'L'
      return {side,hand:root.getObjectByName((s==='skandar'?'Hand.High.':'Hand.')+name),
        foot:root.getObjectByName('Foot.'+name)}
    })
    for(let i=0;i<=160;i++){
      const u=1-Math.abs(i-80)/80
      const b=rideStep(p.ride,u,p.time=21+i/60,p.seed,.136)
      const deck=new T.Matrix4().makeRotationZ(b.pitch)
      toDeck.copy(deck).invert()
      Object.assign(p,new T.Vector3(b.x,b.y,b.z).applyMatrix4(deck))
      a.show(p,i<80?10:32)
      root.updateWorldMatrix(true,true)
      // A cheap view of the same ride must also be safe to render.
      crowd.add(p,7)
      crowd.finish()
      let supports=0
      for(const {side,hand,foot} of limbs){
        const right=side<0
        grip.set(0,-.09,.037).applyMatrix4(hand.matrixWorld).applyMatrix4(toDeck)
        sole.set(0,-.087,.051).applyMatrix4(foot.matrixWorld).applyMatrix4(toDeck)
        if(!(right?b.releaseRight:b.releaseLeft)){
          const target=new T.Vector3(-side*gripX,gripHeight(right,scale),gripZ)
          assert.ok(grip.distanceTo(target)<.001,[s,i,grip.toArray()])
        }
        const h=right?b.rightY:b.leftY
        assert.ok(Math.abs(sole.y-h)<.001,[s,i,sole.y,h])
        if(Math.min(Math.abs(sole.y-stepTop),Math.abs(sole.y))<.0001)supports++
        if(sole.y<stepTop-.001)assert.ok(sole.z>2.08)
      }
      assert.ok(supports>=1)
    }
    a.dispose()
  }
  crowd.dispose()
})

test('station stops play the whole dismount. No jumping off in moving traffic or around an accident',()=>{
  const traffic=apronTraffic(harbourPlan('orbital',108551986),crew)
  const root=new T.Group(),routes=[]
  const boards=runningBoards(root,traffic,crew,{scheduled:r=>routes.push(r)})
  const vehicle=traffic.trains[88]
  const car=vehicle.cars[0]
  const actor=boards.riders.get(car)
  const m=new T.Matrix4().makeScale(car.sx,car.sy,car.sz)
  assert.deepEqual(new Set([...boards.riders.values()].map(a=>a.species)),new Set(onBoard))
  for(const train of traffic.trains)if(train.spills)assert.ok(!boards.riders.has(train.cars[0]))
  let at,max=0,prev=0
  for(let frame=0;frame<=300;frame++){
    const t=32+frame/60
    traffic.update(t)
    boards.begin()
    boards.place(car,m,t,vehicle.dismount)
    boards.finish()
    assert.equal(routes.filter(r=>r.sample({})).length,1)
    assert.ok(Math.abs(actor.ride.progress-prev)<.03)
    if(actor.ride.progress){
      at??=vehicle.run
      assert.ok(Math.abs(vehicle.run-at)<.001)
      max=Math.max(max,actor.ride.progress)
    }
    prev=actor.ride.progress
  }
  assert.equal(max,1)
  assert.equal(prev,0)
  assert.equal(actor.ride.y,stepTop)
  assert.ok(vehicle.run>at)
  boards.begin()
  boards.finish()
  assert.ok(!root.children[0].visible)
  disposeAssembly(root)
})
