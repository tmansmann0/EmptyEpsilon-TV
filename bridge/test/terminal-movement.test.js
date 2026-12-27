import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {encounter} from '../client/space/hangar/encounters.js'
import {relative,itinerary} from '../client/space/hangar/passengers.js'
import {closeActor} from '../client/space/hangar/apron-detail.js'
import {movement} from '../client/space/hangar/choreography.js'
import {counterVisit,seatZ,stools,usesSeat} from '../client/space/hangar/counter.js'

const origin={x:0,z:0,yaw:0}
test('Night Shift guests skirt both cushions before sitting and stepping out',()=>{
  for(const [place,x] of stools.entries()){
    const route=movement([6,-3])
    const at=counterVisit(route,place,{species:'kraylor'})
    const stages=new Set()
    let prior
    for(let t=0;t<route.at;t+=1/60){
      const p=route.pose(t)
      if(p.counter)stages.add(p.counter)
      if(t<at-1.04||t>at+10.4+.94){
        for(const stool of stools)assert.ok(Math.hypot(p.x-stool,p.z-seatZ)>.36)
      }
      if(t>=at&&t<=at+10.4){
        assert.equal(p.x,x)
        assert.equal(p.z,seatZ)
        assert.equal(p.action,'eat')
      }
      if(prior)assert.ok(Math.hypot(p.x-prior.x,p.z-prior.z)<.03)
      prior=p
    }
    assert.deepEqual([...stages],['in','across','aside','out'])
  }
})

test('a Ktlitan backs out before pivoting, with a signed stride and a clear place at the bar',()=>{
  const route=movement([5.16,-4])
  const at=counterVisit(route,0,{species:'ktlitan'})
  assert.equal(usesSeat('ktlitan'),false)
  const p=route.pose(at+12)
  assert.ok(p.turnStep.travel<0)
  assert.equal(p.yaw,Math.PI)
  const q=route.pose(at+14)
  assert.equal(q.turnStep.angle,-Math.PI)
  assert.equal(q.z,-6.31)
})

function measureFeet(path,duration){
  const p={seed:49,species:'ktlitan',faction:'independent'}
  const actor=closeActor(p),legs=[]
  actor.root.traverse(o=>{if(o.name.startsWith('Tarsus'))legs.push(o)})
  const k=actor.root.userData.stature
  let slip=0,prior,grounded=8,walked=0,turned=0
  const lifted=new Set()
  try{
    for(let i=0;i<=duration*60;i++){
      path.sample(p,i/60)
      actor.show(p)
      actor.root.updateMatrixWorld(true)
      if(p.turnStep?.angle)turned++
      if(p.turnStep?.travel)walked++
      const feet=legs.map(l=>l.getWorldPosition(new Vector3()))
      let support=0
      for(const [j,b] of feet.entries()){
        assert.ok(b.y/k>.0349)
        if(b.y/k>.12)lifted.add(j)
        if(b.y/k<.0351)support++
        if(prior&&b.y/k<.035001&&prior[j].y/k<.035001)
          slip=Math.max(slip,b.distanceTo(prior[j]))
      }
      grounded=Math.min(grounded,support)
      prior=feet
    }
    assert.ok(walked>60&&turned>60)
    assert.equal(legs.length,8)
    assert.equal(lifted.size,8)
    assert.ok(grounded>=4)
    assert.ok(slip<.00001,'slip in metres '+slip)
  }finally{actor.dispose()}
}
test('a Ktlitan plants alternating sets of four feet during a complete tower visit',()=>{
  const home=relative(origin,3.89,4.67,0,Math.PI)
  const route=encounter(origin,3.89,3.3,0,0,1.37,0,4,55,'chat',home,[[-2.1,4.58,0,'point','greet']])
  measureFeet(route,route.period)
})
test('procedural foot plants also survive unpaused corners and a complete return trip',()=>{
  const route=itinerary(origin,[[1,1,0,5,'inspect'],[6,1],[6,6,0,3,'greet'],[1,6]])
  measureFeet(route,route.period)
})
