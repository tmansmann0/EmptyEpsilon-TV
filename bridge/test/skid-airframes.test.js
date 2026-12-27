import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Quaternion,Vector3 as V} from 'three'
import {harbourPlan} from '../client/space/hangar/plan.js'
import {departures} from '../client/space/hangar/turnaround.js'
import {skidNeighbours,skidWatch} from '../client/space/hangar/skid-watch.js'
import {structures} from '../client/space/hangar/skid-structures.js'
import {surfaceProbe} from '../client/space/hangar/skid-contact.js'
import {airframe} from '../client/space/hangar/skid-airframes.js'
import {salvagePose} from '../client/space/hangar/skid-dispatch.js'
import {liftContacts,liftSource} from '../client/space/hangar/skid-haul.js'

const crew={faction:'independent',seed:948191408,species:['human','arlenian','exuari','skandar','ghost','ktlitan','osari','kraylor'],robots:['sweeper','loader','escort','tug','attendant']}
const traffic={mode:'transit',seed:108551986,limit:360,at:0,stay:[6,12],gap:[2,6]}
const plan=harbourPlan('orbital',traffic.seed,false,crew,traffic.limit)
const rows=[...skidNeighbours(plan,traffic)].map(([s,other])=>{
  const slot={...s,classicModel:'LindwurmFighterGrey'}
  const watch=skidWatch(slot,other,traffic,departures(traffic,slot),{crew})
  return {slot,other,turn:i=>watch.read(watch.incident(i,true))}
})
const landing=rows[0].turn(5)

test('the tall keel needs tractor support and the lift, jet and leaks stay on the Lindwurm mesh',()=>{
  const {solve,response:r}=landing
  assert.equal(solve.model,'LindwurmFighter')
  const spec=airframe(solve),probe=surfaceProbe(solve.model),nearest=new V()
  assert.equal(r.sample(0).a.keel,11.76)
  assert.ok(r.rig.check.reason.includes('High side above stroke'))
  assert.equal(r.rig.hands,0)
  probe.set({p:new V(),q:new Quaternion()})
  const points=[...spec.brakes.map(b=>new V(...b)),new V(...spec.jet),
    ...r.site.eyes.flat(),...r.site.supports.map(p=>p.foot),r.leak.vent]
  for(const p of points)assert.ok(probe.near(p,.01,nearest)<.002)
  for(let t=r.rig.atJack;t<r.rig.raised;t+=.31){
    const a=r.sample(t).a
    probe.set(a)
    for(const i of [0,1]){
      const pos=liftSource(r.site,a,i,t,0,true),pads=liftContacts(r.site,a,i,pos)
      assert.ok(pads.length)
      for(const pad of pads)assert.ok(probe.near(pad.point,.01,nearest)<.002)
    }
  }
})

test('the repair carrier and its loose plate clear both hulls, then the beam closes a seam on each patch',()=>{
  const r=landing.response,nearest=new V()
  const probes=Object.entries(r.sample(0)).map(([side,b])=>[side,surfaceProbe(b.model)])
  assert.deepEqual(r.patches.map(j=>j.cut.side),['a','b'])
  for(const patch of r.patches){
    const h=r.salvage.heavy.find(h=>h.patch===patch)
    const start=patch.aim(patch.at)
    assert.ok(start.distanceTo(patch.aim(patch.finish))<1e-6)
    assert.ok(start.distanceTo(patch.aim(patch.at+1.37))>1)
    for(let t=h.down;t<=patch.finish+4.95;t+=.0625){
      const {p,item}=salvagePose(h,t,0),bodies=r.sample(t)
      for(const [side,probe] of probes){
        probe.set(bodies[side])
        assert.ok(probe.near(p,2,nearest)>1,'drone fouls hull '+side+' at '+t)
        if(t<h.end-1.42)assert.ok(probe.near(item,2,nearest)>1.7,'plate fouls hull '+side+' at '+t)
        if(patch.cut.side===side&&t>=patch.at&&t<=patch.finish)
          assert.ok(probe.near(patch.aim(t),.03,nearest)<.027)
      }
    }
  }
})

test('recovery waits for a sustained tumble to settle and clears the shelter and facade during lift',()=>{
  const {solve,response}=rows[0].turn(243)
  const last=solve.sample(solve.duration)
  assert.ok(solve.duration<response.rig.atJack)
  for(const body of [last.a,last.b]){
    assert.ok(body.v.length()<.001)
    assert.ok(body.w.length()<.001)
  }
  const row=rows[1],walls=structures(row.slot,row.other)
  for(const i of [37,268,365,387]){
    const e=row.turn(i),r=e.response,g=r.rig
    const hauling=i===268||i===365
    const w=walls.find(w=>w.type===(hauling?'motorShelter':'hotel'))
    const track=hauling?{start:g.atJack,stop:g.raised,pose:t=>r.sample(t).a,pair:w.first}:
      {start:0,stop:e.service.tow.ready,pose:e.service.tow.pose,pair:w.second}
    for(let t=track.start;t<track.stop;t+=.075)
      assert.ok(!track.pair.query(track.pose(t),w,.012),'building contact on '+i+' at '+t)
  }
})
