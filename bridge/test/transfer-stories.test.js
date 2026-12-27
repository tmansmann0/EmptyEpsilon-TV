import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {closeActor} from '../client/space/hangar/apron-detail.js'
import {harbourPlan} from '../client/space/hangar/plan.js'
import {footways,localPoint,separationXZ} from '../client/space/hangar/footways.js'
import {transferClock,transferPads,transferRoutes} from '../client/space/hangar/transfer-routes.js'
import {transferCrew} from '../client/space/hangar/transfer-crew.js'
import {connectionsFor} from '../client/space/hangar/transfer-bookings.js'
import {linkCafes} from '../client/space/hangar/coffee-break.js'
import {apronTraffic,carriage} from '../client/space/hangar/departures.js'
import {fleet} from '../client/space/hangar/busway.js'
import {rider} from '../client/space/hangar/shuttle-stop.js'
import {passengerTrips} from '../client/space/hangar/passenger-trips.js'
import {roadFreight,bedX} from '../client/space/hangar/road-freight.js'
import {truckParcel} from '../client/space/hangar/flatbed-loading.js'
import {freightOrders} from '../client/space/hangar/freight-orders.js'
import {liftMotion} from '../client/space/hangar/hover-lift.js'
import {liftContact} from '../client/space/hangar/lift-contact.js'
import {eventAge} from '../client/space/hangar/traffic-order.js'
import {caseSize} from '../client/space/hangar/lift-load.js'
import {cargoList,rollerLift,rollerX,stowedCargo} from '../client/space/hangar/freight-handling.js'

// Orbital, Hornet, local traffic, scenario seed 1. Use the real loading
// walks, coach queues, cargo paths and character samplers without a GPU.
const traffic={seed:2579336102,mode:'transit',limit:360,at:0,stay:[9,29],gap:[3,13]}
const cast={faction:'independent',seed:3499301991,robots:['sweeper','loader','escort','tug','attendant'],
  species:['human','arlenian','exuari','skandar','ghost','ktlitan','osari','kraylor']}
function station(crew=cast){
  const plan=harbourPlan('orbital',traffic.seed,false,crew,traffic.limit)
  const road=apronTraffic(plan,crew),paths=footways(plan)
  const pads=transferPads(plan,traffic),routes=transferRoutes(plan,traffic,pads)
  linkCafes(plan,pads,paths)
  const cases=[],cups=[],visitors=[]
  const gear={parcel(pt,lot){cases.push({pt,lot})}}
  const props={gear,kit:{put(cup){cups.push(cup)}}}
  const stands=pads.map(pad=>{
    const clock=transferClock(pad,routes.get(pad),traffic)
    const links=connectionsFor(clock,crew),people=[]
    const read=transferCrew(pad,clock,{scheduled(q){people.push(q)}},crew,props,links)
    return {pad,clock,links,read,who:t=>people.map(p=>p.sample({},t)).filter(Boolean)}
  })
  const apron=pad=>stands[pads.indexOf(pad)]
  const trucks=roadFreight(plan,pads,paths,road,crew)
  const orders=freightOrders(plan,stands,traffic,trucks,road,crew)
  const trips=passengerTrips(plan,stands,paths,road,traffic,crew,
    {scheduled(q){visitors.push(q)}},props,routes)
  return {crew,stands,road,orders,trips,visitors,cases,cups,gear,apron}
}

const deck=station()
function samples(read,n=12,step=7200){return Array.from({length:n},(_,i)=>read(i*step)).flat()}

test('each guest continues down the taxi steps to the hotel or has a reserved flight',()=>{
  const {trips,visitors,cups}=deck
  const people=samples(trips.at,6,14400).filter(q=>q.start>=0)
  assert.ok(people.some(q=>q.ride)&&people.some(q=>!q.ride))
  assert.ok(people.some(q=>q.coffee)&&people.some(q=>!q.coffee))
  for(const q of people){
    assert.ok(![...q.stand.links.people.values()].some(t=>t.origin===q.v.id))
    const passenger=t=>visitors[q.slot].sample({},t)
    const before=q.stand.who(q.start-.01).find(p=>p.seed===q.seed)
    const after=passenger(q.start+.01)
    assert.ok(before&&after)
    assert.equal(after.species,before.species)
    assert.equal(after.seed,before.seed)
    assert.ok(separationXZ(before,after)<.015&&Math.cos(before.yaw-after.yaw)>.995)
    assert.equal(q.stand.who(q.start+.01).filter(p=>p.seed===q.seed).length,0)
    if(q.coffee){
      const {take,set,i}=q.coffee
      assert.equal(trips.coffee(q.hotel,i,take)?.take,take)
      for(const t of [take-.01,take+.01,(take+set)/2,set-.01,set+.01]){
        cups.length=0
        assert.equal(passenger(t).seed,q.seed)
        assert.equal(cups.length,1)
        assert.equal(!!cups[0].held,t>=take&&t<set)
      }
    }
    assert.equal(trips.door(q.hotel,q.open-.01),0)
    assert.equal(trips.door(q.hotel,q.open+2),1)
    const inside=localPoint(q.hotel.face,passenger(q.close))
    assert.ok(inside.z< -7&&Math.abs(inside.x+13.179)<.02)
    assert.equal(trips.door(q.hotel,q.finish),0)
    assert.equal(passenger(q.finish+.02),false)
    // Replay after cache eviction, as on an independent side screen.
    trips.at(q.start+4*14400)
    assert.equal(q.stand.links.onward(q.v,q.turn)?.finish,q.finish)
  }
})

test('a passenger steps into and out of the same stopped coach, with both regular door slots held',()=>{
  const {trips,visitors,road,crew}=deck
  const journeys=samples(trips.at,6,14400).filter(q=>q.ride)
  assert.ok(journeys.length)
  assert.ok(journeys.some(q=>q.ride.exit.stop.at<q.ride.leave.stop.at))
  for(const q of journeys){
    const {leave,exit}=q.ride
    assert.equal(leave.train,exit.train)
    assert.ok(q.ready<leave.at&&exit.at>leave.at+7)
    const passenger=t=>visitors[q.slot].sample({},t)
    assert.equal(passenger((leave.at+exit.at)*.5),false)
    for(const stopTime of [leave,exit]){
      const {stop,at,id,train}=stopTime
      const board=stopTime===leave
      const regular=rider(stop,road.roads,road,crew,board)
      for(const dt of [.94,2.5,4.4,5.95]){
        const t=at+dt
        road.update(t)
        assert.ok(train.open>.98&&Math.abs(train.free-train.run)<.02)
        assert.equal(road.arrivals(t,stop.at).id,id)
        assert.equal(regular.sample({},t),false)
        const actor=passenger(t)
        assert.equal(actor.seed,q.seed)
        if(dt===.94||dt===5.95)
          assert.ok(Math.abs(actor.y-((dt===.94)===board?.125:.411))<.015)
      }
    }
  }
})

test('freight dispatch keeps hands, gear and travellers attached to the correct flight',()=>{
  for(const d of [deck,station({...cast,species:['ktlitan']})]){
    const jobs=samples(d.orders.at,30)
    assert.ok(jobs.some(q=>q.hire)&&jobs.some(q=>!q.hire))
    assert.ok(jobs.some(q=>q.count===6))
    assert.ok(jobs.some(q=>q.lane.length>=350))
    assert.deepEqual(new Set(jobs.map(q=>q.receive)),new Set(['signed','late','dispute','inspection']))
    if(d!==deck)assert.equal(d.trips,undefined)
    for(const q of jobs){
      const a=d.apron(q.from.pad),b=d.apron(q.to.pad)
      assert.notEqual(a,b)
      assert.notEqual(q.from.id,q.to.id)
      assert.ok(q.finish<=q.from.end&&q.leave<=q.to.end&&q.drop>=q.meet)
      assert.equal(a.read(q.finish).visit.id,q.from.id)
      assert.equal(b.read(q.leave).visit.id,q.to.id)
      const motion=liftMotion(q,d.crew)
      const {first,end}=motion
      for(const t of [first,end]){
        const box=localPoint(a.pad.base,motion.at(t))
        if(q.hire)assert.ok(Math.abs(box.x)<.01&&box.z< -12)
        else assert.ok(a.pad.s*box.x>9.5&&Math.abs(box.z)<.01)
      }
      const returnEvent=a.read(end+1).order.events.find(e=>e.who.seed===q.who.seed)
      assert.equal(returnEvent.task,q.hire?'return hire':'stow aboard')
      if(q.hire){
        const t=q.from.down+returnEvent.end-1
        const porter=a.who(t).find(p=>p.seed===q.who.seed)
        assert.ok(porter&&localPoint(a.pad.base,porter).x*a.pad.s>8)
      }
      const cases=cargoList(q)
      for(const [stand,at,task] of [[a,q.loadAt,'load lift'],[b,q.drop,'receive shipment']]){
        const order=stand.read(at+39).order
        const rows=order.events.filter(e=>e.task===task).sort((x,y)=>x.start-y.start)
        assert.equal(rows.length,q.count)
        assert.deepEqual(new Set(rows.map(e=>e.seal)),new Set(cases.map(c=>c.lot)))
        for(const [i,row] of rows.entries()){
          assert.ok(row.start>=order.start&&row.end<=order.end)
          assert.notEqual(row.who.seed,q.who.seed)
          if(i)assert.ok(rows[i-1].end<=row.start,'clear ramp before the next loader starts')
        }
      }
    }
  }
})

test('each sealed case stays accounted for from pickup to unloading, including spills',()=>{
  const jobs=samples(deck.orders.at)
  assert.deepEqual(new Set(jobs.map(q=>q.count)),new Set([2,3,4,5,6]))
  for(const q of jobs){
    const motion=liftMotion(q,deck.crew)
    const cases=cargoList(q)
    for(const item of cases){
      for(const t0 of [item.take+2.39,item.give]){
        let previous
        for(const dt of [-.05,-.001,.001,.05]){
          const t=t0+dt
          deck.cases.length=0
          const pos=motion.at(t)
          stowedCargo(q,cases,pos,t,deck.gear)
          const stand=deck.apron((t<q.depart?q.from:q.to).pad)
          stand.who(t)
          const cargo=deck.cases.filter(c=>c.lot===item.lot)
          assert.equal(cargo.length,1,'exactly one copy in the hands or on the lift')
          const p=cargo[0].pt
          if(previous)assert.ok(separationXZ(previous,p)<.04&&Math.abs(previous.y-p.y)<.04)
          previous=p
        }
      }
    }
    for(const f of [.13,.54,.92,.998]){
      const t=q.depart+(q.arrive-q.depart)*f
      const pos=motion.at(t)
      deck.cases.length=0
      stowedCargo(q,cases,pos,t,deck.gear)
      assert.equal(deck.cases.length,cases.length)
      for(const box of cases){
        const p=deck.cases.find(q=>q.lot===box.lot).pt
        const hit=q.out.impact
        if(hit&&t>=hit.time&&t<box.reset){
          assert.equal(p,pos.loose.get(box.lot))
          continue
        }
        assert.ok(!pos.loose?.has(box.lot))
        const {x,z}=localPoint(pos,p)
        const h=box.size[1]+rollerLift(q,box,t)
        assert.ok(Math.abs(x-rollerX(q,box,t))<.001)
        assert.ok(Math.abs(z-box.z*Math.cos(pos.pitch)-h*Math.sin(pos.pitch))<.001)
        assert.ok(Math.abs(p.y-pos.y-h*Math.cos(pos.pitch)+box.z*Math.sin(pos.pitch))<.001)
      }
    }
  }
})

// These are ordinary shifts in the scenario, with no forced event flag.
// The second takes place in a later rotation of the visitor timetable.
function collision(shift){
  const job=deck.orders.at(shift).find(j=>j.out.impact)
  assert.ok(job,'expected a collision during the sampled shift')
  assert.equal(deck.orders.active(job.out.impact.time),job)
  return job
}

test('a real queue can cause contact independently of a risky start',()=>{
  const {road}=deck
  const job=collision(3711952),hit=job.out.impact
  const {time,index,wreck}=hit
  assert.equal(hit.cause,'queue')
  assert.ok(eventAge(wreck,time)>0)
  assert.ok(hit.speed>10)
  const empty=new Map()
  const contact=liftContact(job,hit,road,empty,false)
  assert.equal(contact.time,time)
  assert.equal(contact.wreck,wreck)
  assert.equal(contact.car,road.trains[index].cars[0])
  const open={...road,trains:road.trains.map(train=>train.spills?
    {...train,spills:train.spills.filter(q=>q!==wreck)}:train)}
  // Keep the incident calendar, random numbers, launch and crossing.
  // Remove only the obstruction from the other vehicle's movement.
  assert.equal(liftContact(job,hit,open,empty,false),undefined)
  const position=t=>road.update(t)[index].run
  assert.ok(Math.abs(position(time)-hit.target)<.001)
  assert.ok(position(time-1)<hit.target-7)
  assert.equal(position(time+3),position(time+5))
  assert.ok(road.update(time+4,undefined,empty)[index].run>position(time+4)+3)
  assert.ok(position(time+25)>position(time+5)+40)
  const first=collision(6500),risk=first.out.impact
  assert.equal(risk.cause,'misjudged gap')
  assert.equal(liftContact(first,risk,road,empty,false),undefined)
  const behind=(risk.index+road.trains.length-1)%road.trains.length
  const later=risk.time+4.5
  assert.ok(road.update(later,undefined,empty)[behind].run>road.update(later)[behind].run+1)
})

test('the two workers recover their own cases, wait for a fresh gap and bring the lift back',()=>{
  for(const tick of [6500,3711952,3787453]){
    const job=collision(tick),hit=job.out.impact
    const cases=cargoList(job),motion=liftMotion(job,cast)
    const {spill,response,time}=hit
    const cross=job.out.events.find(e=>e.at===hit.at)
    assert.ok(cross.start>=hit.end&&cross.cross>cross.start)
    assert.ok(cross.cross>Math.max(...cases.map(c=>c.reset)))
    assert.equal(cases.length,response.pickup.length)
    assert.ok(job.finish<=job.from.end&&job.leave<=job.to.end)
    const crew=motion.at(job.depart+1).mate
    assert.equal(crew.seed,job.mate.seed)
    assert.notEqual(job.mate.seed,job.who.seed)
    assert.equal(motion.at(job.returned-.1).mate.seed,crew.seed)
    const show=t=>{
      deck.cases.length=0
      const cart=motion.at(t)
      stowedCargo(job,cases,cart,t,deck.gear)
      assert.equal(deck.cases.length,cases.length)
      assert.equal(new Set(deck.cases.map(c=>c.lot)).size,cases.length)
      return cart
    }
    const list=t=>{show(t);return structuredClone(deck.cases)}
    const reference=list(time+.47)
    assert.equal(show(time+.12).loose.size,cases.length)
    const picked=new Set()
    for(const r of response.pickup){
      const item=cases.find(c=>c.lot===r.item.lot)
      const shared=show(time+response.start+r.recovery.share+.79)
      for(const actor of [motion.driver,shared.mate]){
        assert.equal(actor.parcelGrip,1)
        assert.ok(actor.left&&actor.right)
      }
      assert.ok(shared.loose.has(item.lot))
      const before=show(item.reset-.0001).loose.get(item.lot)
      picked.add(item.lot)
      const after=show(item.reset+.0001)
      assert.equal(after.loose.size,cases.length-picked.size)
      assert.ok(!after.loose.has(item.lot))
      const {pt}=deck.cases.find(c=>c.lot===item.lot)
      assert.ok(Math.hypot(pt.x-before.x,pt.y-before.y,pt.z-before.z)<.0002)
      assert.ok(Math.abs(Math.cos(pt.yaw*.5)*before.rotation.w+Math.sin(pt.yaw*.5)*before.rotation.y)>.99999)
    }
    assert.ok(!show(cross.cross).loose)
    assert.deepEqual(list(time+.47),reference,'a second projector samples the identical impact after a seek')
    assert.equal(spill.clear,true)
  }
})

test('the lift and porter cross in real gaps through queued and faster traffic',()=>{
  const {road,orders,crew}=deck
  let checks=0,close=0
  for(const q of samples(orders.at,24)){
    const motion=liftMotion(q,crew)
    for(const e of [...q.out.events,...q.home.events]){
      if(e.pass)close++
      assert.ok(e.cross>=e.start)
      for(let t=e.start-.1;t<e.end+.3;t+=.136){
        const lift=motion.at(t)
        for(const train of road.update(t)){
          const L=road.roads.length
          const gap=((train.run-e.at+L/2)%L+L)%L-L/2
          if(gap< -13||gap>train.length+13)continue
          for(const car of train.cars){
            const {size,track}=fleet[car.kind]
            const vehicle=carriage(road.roads,train.run-car.offset,size*car.sx)
            for(const p of [motion.driver,lift]){
              const x=p.x-vehicle.x,z=p.z-vehicle.z
              const side=Math.abs(x*vehicle.s+z*vehicle.c)-car.sz*(track+.18)
              const nose=Math.abs(x*vehicle.c-z*vehicle.s)-size*car.sx/2
              const r=p===lift?.99:p.species==='ktlitan'?1.09:.39
              assert.ok(Math.hypot(Math.max(0,side),Math.max(0,nose))>r)
              checks++
            }
          }
        }
      }
    }
  }
  assert.ok(checks>100&&close>0)
})

test('the open truck holds still for each porter, carrying one continuous parcel between ramps',()=>{
  const {road,orders,apron,cases}=deck
  const jobs=samples(orders.waybills)
  assert.deepEqual(new Set(jobs.map(q=>q.kind)),new Set([undefined,'trunk','spar']))
  for(const q of jobs){
    assert.notEqual(q.from.pad,q.to.pad)
    for(const {time,curb,w} of [q.pickup,q.drop]){
      const stand=apron(w.pad)
      const order=stand.read(time).order
      assert.equal(order.kind,'flatbed')
      const event=order.events[0]
      assert.ok(event.start>=order.start&&event.end<=order.end)
      let previous
      for(let dt=.8;dt<10;dt+=.12){
        const t=time+dt
        road.update(t)
        const car=carriage(road.roads,q.truck.run-q.car.offset,4.82)
        const {x,z}=localPoint(curb.edge,car)
        assert.ok(Math.abs(x+bedX)+Math.abs(z)<.05)
        cases.length=0
        stand.who(t)
        const carried=cases.filter(p=>p.lot===q.lot)
        const onBed=truckParcel(q,t,road.roads)
        assert.equal(carried.length+Number(!!onBed),1)
        const p=onBed??carried[0].pt
        assert.equal(p.kind,q.kind)
        // Test the oriented footprint, including the turn away from
        // the kerb. Keep the bottom clear of the painted bed and lip.
        const [halfWidth,halfHeight,halfDepth]=caseSize(q.kind)
        const angle=p.yaw-curb.edge.yaw
        const side=localPoint(curb.edge,p).z-Math.abs(Math.sin(angle))*halfWidth-Math.abs(Math.cos(angle))*halfDepth
        if(side<1.18)assert.ok(p.y-halfHeight>=1.273,'cargo passed through truck deck')
        if(onBed){
          const [,height,depth]=caseSize(q.kind)
          assert.ok(Math.abs(onBed.y-height-1.274)<.003)
          const side=(p.z-car.z)*car.c+(p.x-car.x)*car.s
          assert.ok(Math.abs(side+depth-1.146)<.001)
        }
        if(previous)assert.ok(separationXZ(previous,p)<.25)
        previous=p
      }
    }
  }
})

// Check the skinned actor, not only the moving crate. Measuring the palm
// in world coordinates catches a one-frame jump when a porter releases
// a handle or the action clock restarts after a turn.
function watchPorter(staff){
  const actor=closeActor(staff),root=actor.root
  const hands=['R','L'].map(side=>root.getObjectByName('Hand.'+side)??root.getObjectByName('Hand.High.'+side))
  const prev=new Map()
  let grasped=0
  return {
    sample(p){
      actor.show(p)
      root.updateMatrixWorld(true)
      for(const [i,joint] of hands.entries()){
        const tip=new Vector3(0,-.09,.037).applyMatrix4(joint.matrixWorld)
        const last=prev.get(joint)
        if(last)assert.ok(tip.distanceTo(last)<.088,staff.species+' jumped during '+p.from+' to '+p.action)
        prev.set(joint,tip)
        if(p.parcel&&(p.parcelGrip??1)>.9999){
          const gap=tip.distanceTo(i?p.left:p.right)
          assert.ok(gap<.068,staff.species+' missed grip by '+gap)
          grasped++
        }
      }
    },
    finish(){
      actor.dispose()
      assert.ok(grasped>60)
    }
  }
}

test('porters grip both handles and release them smoothly at the raised flatbed',()=>{
  const seen=new Set()
  for(const job of samples(deck.orders.waybills,6))if(job.kind){
    for(const {time,w} of [job.pickup,job.drop]){
      const stand=deck.apron(w.pad)
      const {who}=stand.read(time).order.events.find(e=>e.seal===job.lot)
      const check=watchPorter(who)
      seen.add(who.species)
      for(let i=20;i<=637;i++){
        deck.cases.length=0
        check.sample(stand.who(time+i/60).find(p=>p.seed===who.seed))
      }
      check.finish()
    }
  }
  assert.deepEqual(seen,new Set(cast.species))
})

test('the recovery crew lets go, kneels, picks up and hands back without pose jumps',()=>{
  const job=collision(3711952),motion=liftMotion(job,cast)
  const driver=watchPorter(job.who),mate=watchPorter(job.mate)
  for(let frame=-300;frame<=68*60;frame++){
    const sample=motion.at(job.out.impact.time+frame/60)
    driver.sample(motion.driver)
    mate.sample(sample.mate)
  }
  driver.finish()
  mate.finish()
})
