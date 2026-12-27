import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import {harbourPlan} from '../client/space/hangar/plan.js'
import {departures} from '../client/space/hangar/turnaround.js'
import {skidNeighbours,skidWatch} from '../client/space/hangar/skid-watch.js'
import {solveSkid} from '../client/space/hangar/skid-dynamics.js'
import {recoveryPlan} from '../client/space/hangar/skid-recovery.js'
import {recoveryCrew} from '../client/space/hangar/skid-crew.js'
import {prepareDispatch} from '../client/space/hangar/skid-dispatch.js'
import {serviceOrder} from '../client/space/hangar/skid-service.js'
import {emergencyCrew,emergencyPlan} from '../client/space/hangar/skid-emergency.js'
import {gateAt,musterStart,crewDoor} from '../client/space/hangar/skid-shift.js'
import {witnessPose} from '../client/space/hangar/skid-evade.js'
import {onWatch} from '../client/space/hangar/response-station.js'
import {responseHouse} from '../client/space/hangar/response-house.js'
import {skidEffects} from '../client/space/hangar/skid-effects.js'
import {surfaceProbe} from '../client/space/hangar/skid-contact.js'
import {structures} from '../client/space/hangar/skid-structures.js'

const crew={faction:'independent',seed:948191408,
  species:['human','arlenian','exuari','skandar','ghost','ktlitan','osari','kraylor'],
  robots:['sweeper','loader','escort','tug','attendant']}
const traffic={mode:'transit',seed:108551986,limit:360,at:0,stay:[6,12],gap:[2,6]}
const plan=harbourPlan('orbital',traffic.seed,false,crew,traffic.limit)
const [slot,other]=[...skidNeighbours(plan,traffic)].find(([s])=>s.lane===2)
const watch=skidWatch(slot,other,traffic,departures(traffic,slot),{crew})
const turn=i=>watch.read(watch.incident(i,true))
const {hypot,abs}=Math

function landing(speed){
  const e=watch.incident(6)
  e.initial={...e.initial,speed,maxTime:92}
  e.solve=solveSkid(slot,other,e.initial)
  e.response=recoveryPlan(e,slot,other)
  emergencyPlan(e,slot,other,{crew})
  e.leave=e.response.ready+1.85
  e.service=serviceOrder(e,slot,other,{crew})
  prepareDispatch(e)
  return e
}

test('the struck ship transfers energy to the terminal without going through it',()=>{
  const e=turn(24)
  const wall=structures(slot,other).find(f=>f.type==='hotel')
  const hits=e.solve.scrapes.filter(v=>v.building===wall.type&&v.side==='b')
  assert.ok(hits.length>0&&hits[0].time>e.solve.impacts[0].time)
  assert.ok(hits.reduce((sum,h)=>sum+h.lost,0)>1e6)
  let minGap=Infinity
  function check(p){
    const contact=wall.second.query(p,wall,.25)
    if(contact)minGap=Math.min(minGap,contact.gap)
  }
  for(let t=0;t<e.solve.duration;t+=1/120)check(e.solve.sample(t).b)
  for(let t=0;t<e.service.tow.ready;t+=.1)check(e.service.tow.pose(t))
  assert.ok(minGap>.012&&minGap<.1)
  assert.equal(e.emergency.injured.length,0)
  assert.ok(!e.emergency.lift)
})

test('two dispatched tenders hold a wing while the medics work and set it down after takeoff',()=>{
  const e=landing(94)
  const {patients,lift}=e.emergency
  const {sample,dispatch}=e.response
  assert.equal(patients.length,1)
  assert.equal(patients[0].w.kind,'stretcher')
  assert.ok(lift.height>0)
  assert.ok(lift.ready<patients[0].route.at)
  assert.ok(lift.down>patients[0].route.end+2)
  assert.ok(lift.end<e.leave)
  const {b}=sample(lift.arrive)
  const probe=surfaceProbe(other.type)
  const point=new Vector3()
  for(const c of lift.crane){
    assert.ok(dispatch.air.includes(c.path))
    assert.ok(c.path.launch>patients[0].w.fall.at)
    assert.ok(c.path.out.origin.distanceTo(c.path.back.origin)<1e-7)
    assert.ok(c.path.out.dest.distanceTo(lift.pose(c,lift.arrive).p)<1e-7)
    assert.ok(c.path.back.dest.distanceTo(lift.pose(c,lift.end).p)<1e-7)
  }
  for(let t=lift.arrive;t<lift.end;t+=.13){
    const y=sample(t).b
    probe.set(y)
    for(const c of lift.crane){
      const pose=lift.pose(c,t)
      assert.ok(probe.near(pose.target,.1,point)<.001)
      if(y.p.y>b.p.y+.001)assert.equal(pose.weight,1)
    }
    if(t>=lift.ready&&t<=lift.down)assert.ok(abs(y.p.y-b.p.y-lift.height)<1e-6)
  }
  assert.ok(b.p.distanceTo(sample(lift.end).b.p)<1e-6)
  assert.ok(!landing(95).emergency.lift,'an open alternative route needs no lift')
})

test('the crew door opens as each walker passes and unhurt staff return without a cut',()=>{
  const e=turn(24),{shift,shiftEnd}=e.emergency
  const people=emergencyCrew(slot,crew).slice(0,4)
  const door=shift.point(crewDoor,7.03)
  for(const row of people){
    let last,entries=0,exits=0,below=true
    for(let t=musterStart;t<shiftEnd+.4;t+=.05){
      const event=watch.read(e.at+t)??watch.ongoing(e.at+t)??watch.muster(e.at+t)
      const p=row.sample({},event)
      if(!p){last=null;continue}
      if(last)assert.ok(hypot(last.x-p.x,last.z-p.z)<.35,'jump at '+t)
      const depth=(p.x-slot.x-door.x)*shift.out.x+(p.z-slot.z-door.z)*shift.out.z
      const inside=depth<0
      if(inside!==below&&hypot(p.x-slot.x-door.x,p.z-slot.z-door.z)<.3){
        assert.ok(gateAt(event)>.99)
        if(inside)exits++
        else entries++
      }
      below=inside
      last=p
    }
    assert.equal(entries,1)
    assert.equal(exits,1)
    assert.ok(!last)
  }
})

test('finishing an inspection keeps the last running marshal on the route home',()=>{
  const e=turn(21),row=recoveryCrew(crew,slot,other)[4]
  let last
  for(let t=e.leave-1;t<e.leave+43;t+=.06){
    const at=e.at+t
    const p=row.sample({},watch.read(at)??watch.ongoing(at),at)
    if(last)assert.ok(hypot(p.x-last.x,p.z-last.z)<.19)
    last=p
  }
})

test('fire and survey use the actual standby models and roller shutters',()=>{
  const parent=new Group()
  const garage=responseHouse(parent,slot)
  const effects=skidEffects(parent,slot,false,undefined,garage.standby)
  const e=turn(24)
  try{
    for(const spec of onWatch){
      const craft=garage.standby.get(spec.name).root
      const route=e.response.dispatch.air.find(p=>p.name===spec.name)
      const home=garage.station.home(spec.id,spec.height)
      const show=age=>{
        const frame={...e,age}
        garage.update(frame)
        effects.clear(frame)
        return craft.position.clone()
      }
      assert.ok(route&&route.launch>0)
      assert.ok(show(route.launch-1).distanceTo(home)<.001)
      assert.ok(show(route.launch+1.6).y>home.y+.4)
      assert.ok(show(route.launch+3.2).distanceTo(home)>8)
      assert.ok(show(route.finish+.1).distanceTo(home)<.001)
      assert.equal(garage.standby.get(spec.name).root,craft)
      effects.clear(null)
      garage.update()
      assert.ok(craft.visible&&craft.parent.visible)
    }
  }finally{
    effects.dispose()
    garage.dispose()
  }
  assert.equal(parent.children.length,0)
})

test('a sub-millisecond last gesture cannot stall the workshop clock',()=>{
  const e=turn(161)
  assert.ok(e.service.finish>500)
  assert.equal(e.service.events.at(-1).id,'signoff')
  assert.ok(e.response.dispatch.finish>=e.leave+e.service.finish-2)
})

const [west,parked]=[...skidNeighbours(plan,traffic)].find(([s])=>s.lane===0)
const arrivals=skidWatch(west,parked,traffic,departures(traffic,west),{crew})
const westTurn=i=>arrivals.read(arrivals.incident(i,true))

test('a bystander makes room for the stretcher before the medics arrive',()=>{
  const c=westTurn(209).emergency
  const w=c.workers.find(p=>p.stand)
  const [call]=c.patients
  assert.equal(call.w.kind,'stretcher')
  assert.ok(call.w.route.clear)
  const {start,stop,p}=w.stand
  assert.ok(stop<call.route.at)
  const sample=t=>witnessPose(c,w,t)
  const mid=sample((start+stop)/2),end=sample(stop+1)
  assert.equal(mid.action,'walk')
  assert.ok(abs(hypot(mid.x-w.p.x,mid.z-w.p.z)-1.15*(stop-start)/2)<1e-5)
  assert.ok(hypot(end.x-p.x,end.z-p.z)<1e-5)
  assert.ok(hypot(end.x-call.w.p.x,end.z-call.w.p.z)>2.25)
})

test('a blocked tow is redirected around Tideline before the tractors start pulling',()=>{
  const hotel=structures(west,parked).find(w=>w.type==='hotel')
  for(const i of [398,417]){
    const {rig,sample}=westTurn(i).response
    assert.ok(rig.beam&&rig.check.reason.includes('Alternate bearing clears terminal'))
    for(let t=rig.atJack;t<rig.raised;t+=.08){
      const hit=hotel.first.query(sample(t).a,hotel,.012)
      assert.ok(!hit,'clipped terminal at '+t)
    }
    assert.ok(!hotel.first.query(sample(rig.raised).a,hotel,.3))
  }
})
