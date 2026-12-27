import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {harbourPlan} from '../client/space/hangar/plan.js'
import {apronTraffic} from '../client/space/hangar/departures.js'
import {footways} from '../client/space/hangar/footways.js'
import {tidelineStop} from '../client/space/hangar/tideline-life.js'
import {porters,cabBreak} from '../client/space/hangar/porters.js'
import {launchDeck,daybook} from '../client/space/hangar/dock-walk.js'
import {mess} from '../client/space/hangar/lunch.js'
import {parcel,shiftGear} from '../client/space/hangar/shift-gear.js'
import {shoreLeave} from '../client/space/hangar/shore-leave.js'
import {closeActor} from '../client/space/hangar/apron-detail.js'
import {motorWatch} from '../client/space/hangar/motor-watch.js'

// The Open Berth crossing at the orange courier. Sample the same actors
// from independently seeking windows, including time moving backwards.
const plan=harbourPlan('orbital',108551986)
const crew={faction:'independent',seed:948191408,
  species:['human','arlenian','exuari','skandar','ghost','ktlitan','osari','kraylor'],
  robots:['sweeper','loader','escort','tug','attendant']}
const roads=apronTraffic(plan,crew)
const map=footways(plan)
const drivers=porters(plan,crew,roads,map)
const hotels=plan.ships.filter(s=>s.type==='hotel').map(tidelineStop)
const shifts=plan.ships.filter(s=>s.type==='courier').map(s=>launchDeck(s,crew,map,drivers,hotels))
const deck=shifts.find(s=>s.slot===plan.ships[220])
const day=daybook(deck,roads)
const v=()=>new T.Vector3()

test('the same Ktlitan checks traffic, recoils, returns from lunch and collects a case',()=>{
  assert.equal(day.sample(60).species,'ktlitan')
  assert.deepEqual(day.read(60).events.map(e=>e.kind),['lower ramp','diagnostics','near miss','cross',
    'call on neighbour','off to Tideline','order','cross','return','bring case'])
  const track=t=>{
    const {x,z,yaw,time,action,road}=day.sample(t)
    return [x,z,yaw,time,action,road?.startle]
  }
  const before=track(62.77),after=track(63.37)
  assert.ok(after[3]<before[3],'the gait actually reverses on the retreat')
  assert.ok(after[5]>.64)
  assert.equal(track(66)[4],'protest')
  assert.equal(track(77.5)[4],'idle')
  assert.equal(track(79)[4],'run')
  assert.equal(track(94)[4],'greet')
  assert.equal(track(229)[4],'greet')
  assert.equal(track(241)[4],'receive')
  day.sample(day.period*8+145)
  assert.deepEqual(track(63.37),after)
  assert.deepEqual(track(62.77),before)
})

test('the pilot walks with the case, plants all eight feet and braces to set it down',()=>{
  const actor=closeActor(day.sample(475))
  const feet=[],grip=actor.root.getObjectByName('Handoff')
  actor.root.traverse(o=>{if(o.isBone&&o.name.startsWith('Tarsus '))feet.push(o)})
  assert.equal(feet.length,8)
  const lifts=feet.map(()=>0)
  try {
    for(let frame=0;frame<117;frame++){
      const t=475+frame/24,p=day.sample(t)
      const box=parcel(p,deck,day.read(t),day.local(t))
      actor.show(p,frame%2?8:100)
      actor.root.updateWorldMatrix(true,true)
      if(p.right&&p.action==='stoop'&&p.reach>.25){
        assert.ok(grip.getWorldPosition(v()).distanceTo(p.right)<.002)
        assert.ok(box.y>=.16)
      }
      const toes=feet.map(o=>actor.root.worldToLocal(o.getWorldPosition(v())))
      if(t<477){
        assert.equal(p.action,'haul')
        toes.forEach((q,i)=>{lifts[i]=Math.max(lifts[i],q.y)})
      }
      if(t>=478.7&&t<479.27){
        for(const toe of toes){
          assert.ok(toe.y>.025&&toe.y<.052)
          assert.ok(Math.abs(toe.x)>.61)
        }
      }
      if(t>478&&t<479.3)assert.ok(toes.filter(o=>o.y<.055).length>=4)
    }
    assert.ok(lifts.every(y=>y>.094))
  }finally{actor.dispose()}
})

test('a held meal follows the moving palm through a bite and changes in resolution',()=>{
  const lunch=mess(deck,crew,day)
  const kit={put(){}}
  lunch.update(72,kit)
  const actor=closeActor(lunch.cast[1])
  const palm=actor.root.getObjectByName('Handoff')
  const inverse=new T.Matrix4()
  try {
    let start,reach=0
    for(let f=0;f<65;f++){
      lunch.update(70+f/15,kit)
      const diner=lunch.cast[1]
      assert.equal(diner.species,'skandar')
      assert.equal(diner.action,'lounge')
      assert.equal(diner.food.lift,1)
      actor.show(diner,f<25?7:120)
      actor.root.updateWorldMatrix(true,true)
      actor.locate(diner,inverse)
      const anchor=palm.localToWorld(new T.Vector3(0,.008,-.01))
      // The bitten edge moves inward as the remaining food shrinks.
      anchor.x-=diner.food.offset*Math.sin(diner.yaw)
      anchor.z-=diner.food.offset*Math.cos(diner.yaw)
      assert.ok(anchor.distanceTo(diner.food)<.001)
      start??=anchor
      reach=Math.max(reach,anchor.distanceTo(start))
      if(diner.bite===1){
        const head=actor.root.getObjectByName('Head').getWorldPosition(v())
        assert.ok(Math.abs(head.y-anchor.y)<.06)
        assert.ok(anchor.distanceTo(head)<.23)
      }
    }
    assert.ok(reach>.4)
  }finally{actor.dispose()}
})

test('the porter interrupts lunch for the rollover, helps with the load and the sweeper clears the spill',()=>{
  const cab=cabBreak(deck.cab,crew)
  function sample(t){
    const objects=[]
    cab.draw(t,{put:x=>objects.push(x.kind)},null)
    return [cab.sample(t).action,...objects]
  }
  const rescue=sample(358)
  assert.deepEqual(rescue,['push','bin','burger','crumbs'])
  assert.deepEqual(sample(336),['run','bin','burger','crumbs'])
  assert.deepEqual(sample(364),['walk','bin','burger','crumbs','sweeper'])
  assert.deepEqual(sample(367),['greet','bin','sweeper'])
  assert.deepEqual(sample(358),rescue)
})

test('a fault can interrupt an engine test, require two responders and end in a working engine',()=>{
  const station=motorWatch(plan.ships[134],crew)
  function state(t){
    station.update(t)
    const {power,lift,alarm}=station.craftState(t)
    return [power,lift,alarm,...station.cast.map(p=>p.action)]
  }
  assert.deepEqual(state(158),[0,0,1,'help','spray'])
  assert.ok(state(179)[1]>.94)
  assert.deepEqual(state(215),[1,0,0,'relief','cheer'])
  assert.deepEqual(state(155),[0,0,1,'panic','spray'])
  assert.equal(state(146)[0],1)
  const jobs=new Set()
  for(let i=0;i<40;i++){
    const {trip,remove,jacket}=station.read(i*station.period)
    jobs.add([trip,remove,jacket].join('/'))
  }
  assert.ok(jobs.size>=3)
})


test('the volley keeps its stripe still in the palm, follows gravity and absorbs the catch',t=>{
  const site=shifts.find(s=>s.slot===plan.ships[152])
  const clock=daybook(site,roads),match=shoreLeave(site,crew,clock,mess(site,crew,clock))
  const root=new T.Group(),gear=shiftGear(root,1)
  t.after(()=>gear.dispose())
  const game=match.read(66),{epoch}=clock.read(66)
  const rigs=game.cast.map(closeActor)
  t.after(()=>rigs.forEach(r=>r.dispose()))
  const mesh=root.getObjectByName('Deck handballs')
  const identity=new T.Matrix4()
  function sample(t){
    gear.begin()
    match.update(epoch+t,gear)
    for(const [i,p] of game.cast.entries())if(p.ball){
      const actor=rigs[i]
      actor.show(p)
      actor.root.updateMatrixWorld()
      actor.locate(p,identity)
      const grip=actor.root.getObjectByName('Handoff').getWorldPosition(v())
      grip.y+=.09
      assert.ok(grip.distanceTo(p.ball)<1e-6)
    }
    gear.finish()
    const m=new T.Matrix4()
    assert.equal(mesh.count,1)
    mesh.getMatrixAt(0,m)
    return {rot:m.elements.slice(0,12),pos:v().setFromMatrixPosition(m)}
  }
  const h=.001
  for(const [i,q] of game.rounds.slice(0,4).entries()){
    const a=sample(q.release),b=sample(q.received)
    const mid=sample(q.release+q.air*.5)
    const apex=a.pos.clone().lerp(b.pos,.5)
    apex.y+=9.81*q.air*q.air/8
    assert.ok(apex.distanceTo(mid.pos)<.0002)
    assert.notDeepEqual(mid.rot,a.rot)
    assert.deepEqual(sample(q.release-.39).rot,a.rot)
    assert.deepEqual(sample(game.rounds[i+1].release-.03).rot,b.rot)
    assert.deepEqual(sample(q.received+.42).rot,b.rot)
    for(const at of [q.release,q.received]){
      const before=sample(at-h),after=sample(at+h)
      assert.ok(before.pos.distanceTo(after.pos)<.013)
      assert.ok(before.pos.clone().lerp(after.pos,.5).distanceTo(sample(at).pos)<.00015)
    }
    assert.deepEqual(mid,sample(q.release+q.air*.5))
  }
})
