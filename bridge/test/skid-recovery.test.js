import {test} from 'node:test'
import assert from 'node:assert/strict'
import {harbourPlan} from '../client/space/hangar/plan.js'
import {departures} from '../client/space/hangar/turnaround.js'
import {skidNeighbours,skidWatch} from '../client/space/hangar/skid-watch.js'
import {Vector3} from 'three'
import {shells} from '../client/space/hangar/skid-shells.js'
import {contactPair,surfaceProbe} from '../client/space/hangar/skid-contact.js'
import {solveHaul,liftSource,liftContacts} from '../client/space/hangar/skid-haul.js'
import {tailAt} from '../client/space/hangar/skid-line.js'
import {recoveryCrew} from '../client/space/hangar/skid-crew.js'
import {recoveryPlan} from '../client/space/hangar/skid-recovery.js'

const traffic={seed:108551986,mode:'transit',at:0,limit:360,stay:[6,12],gap:[2,6]}
const crew={seed:948191408,faction:'independent',species:['human','ktlitan','osari'],robots:['tug']}
const plan=harbourPlan('orbital',traffic.seed,false,crew,traffic.limit)
const [slot,target]=[...skidNeighbours(plan,traffic)].find(([s])=>s.lane===0)
const watch=skidWatch(slot,target,traffic,departures(traffic,slot),{crew})
const turn=i=>watch.read(watch.incident(i).at)

test('light scouts get more hands on real winch tails, including in the live station schedule',()=>{
  const team=recoveryCrew(crew,slot,target)
  let last=0
  for(const [i,n] of [[10,4],[24,3],[31,2]]){
    const e=turn(i),{rig,site}=e.response
    assert.ok(e.initial.mass>last)
    last=e.initial.mass
    assert.equal(rig.beam,false)
    assert.equal(rig.hands,n)
    assert.equal(rig.rope.helpers,n)
    const sample=t=>team.map(a=>a.sample({},{...e,age:t},t))
    assert.ok(sample(rig.rollIn).every(p=>p.rescue?.mode!=='haul'))
    for(const t of [rig.atJack+.7,rig.atPull+2,rig.atLock-.5]){
      const people=sample(t)
      const pulling=people.filter(p=>p.rescue?.mode==='haul')
      assert.equal(pulling.length,n)
      for(const [k,p] of pulling.entries()){
        const h=tailAt(rig,t,k),at=site.point(h.z,h.x)
        assert.ok(h.grip>.99)
        assert.ok(Math.hypot(p.x-slot.x-at.x,p.z-slot.z-at.z)<1e-5)
        for(const q of pulling.slice(k+1))assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>1.5)
      }
    }
    assert.ok(sample(rig.atLock+4).every(p=>p.rescue?.mode!=='haul'))
    assert.ok(rig.rope.sample(3).manual>0)
    assert.ok(rig.rope.sample(3).manual<=n*260)
    assert.ok(rig.rope.sample(3).tension>rig.rope.sample(3).manual)
  }
})

test('a blocked light lift still calls tractors and a crewless hangar gets no phantom pullers',()=>{
  const blocked=turn(11)
  assert.ok(blocked.initial.mass<105000)
  assert.ok(blocked.response.rig.check.reason.length)
  for(const rig of [blocked.response.rig,recoveryPlan(turn(10),slot,target,{hands:0}).rig]){
    assert.ok(rig.beam)
    assert.equal(rig.hands,0)
    assert.equal(rig.rope.helpers,0)
    for(let t=0;t<rig.rope.duration;t+=.2){
      assert.equal(rig.rope.sample(t).hands,0)
      assert.equal(rig.rope.sample(t).manual,0)
    }
  }
})

test('a light hull lying upside down on a neighbour clears the other wing before righting',()=>{
  const e=turn(63)
  const {rig:g,site,sample}=e.response
  const pair=contactPair('WespeScout',target.type)
  const v=shells.WespeScout.vertices,point=new Vector3()
  const probe=surfaceProbe('WespeScout')
  assert.ok(e.initial.mass<105000&&g.roll&&g.beam&&!g.hands)
  assert.ok(point.set(0,1,0).applyQuaternion(site.a.q).y<-.6)
  assert.ok(g.roll.turn>7)
  for(let t=g.atJack;t<g.raised;t+=.12){
    const {a,b}=sample(t)
    assert.ok(!pair.query(a,b,.012),'fouled parked ship at '+t)
    for(let j=0;j<v.length;j+=3){
      const y=point.fromArray(v,j).multiplyScalar(.01).applyQuaternion(a.q).y+a.p.y
      assert.ok(y>-.001,'through the floor at '+t)
    }
    if(t<=g.atLock)assert.ok(a.q.angleTo(site.a.q)<.001)
    probe.set(a)
    for(const i of [0,1]){
      const pos=liftSource(site,a,i,t,0,true)
      assert.ok(pos.y>a.p.y+8)
      const hits=liftContacts(site,a,i,pos)
      for(const pad of hits){
        assert.ok(probe.near(pad.point,.01,point)<.002)
        assert.ok(pad.normal.dot(pos.clone().sub(pad.point))>=-.001)
      }
    }
  }
  const {a}=sample(g.raised)
  assert.ok(a.q.angleTo(site.flat)<.001)
  assert.ok(Math.abs(a.p.y-a.keel-.55)<.001)
})

test('extra hands help the capstan under load and have no influence on a tractor lift',()=>{
  const haul=(helpers,beam)=>solveHaul({mass:94000,length:8.5,helpers,beam,sticky:true})
  assert.ok(haul(4,false).duration<haul(1,false).duration)
  assert.equal(haul(4,true).duration,haul(0,true).duration)
})
