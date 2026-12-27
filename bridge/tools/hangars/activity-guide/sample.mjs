import { Engine } from '../../../server/engine.js'
import { MissionLibrary } from '../../../legacy/library.js'
import { scenarioSource } from '../../../server/original-data.js'
import { harbourPlan } from '../../../client/space/hangar/plan.js'
import { roster,faces,stories } from '../../../client/port-stories.js'
import { shift,workers } from '../../../client/space/hangar/shift.js'
import { transferRoutes, transferClock, transferPads } from '../../../client/space/hangar/transfer-routes.js'
import { transferCrew } from '../../../client/space/hangar/transfer-crew.js'
import { connectionsFor } from '../../../client/space/hangar/transfer-bookings.js'
import { footways } from '../../../client/space/hangar/footways.js'
import { linkCafes } from '../../../client/space/hangar/coffee-break.js'
import { apronTraffic } from '../../../client/space/hangar/departures.js'
import { roadFreight } from '../../../client/space/hangar/road-freight.js'
import { freightOrders } from '../../../client/space/hangar/freight-orders.js'
import {cargoList} from '../../../client/space/hangar/lift-load.js'
import {sampleFreight} from './freight-sample.mjs'
import {passengerTrips} from '../../../client/space/hangar/passenger-trips.js'
import {incidents} from './incident-sample.mjs'
import assert from 'node:assert/strict'

// Sample the actual character callbacks. A taxi booking on its own
// does not prove that someone crossed the folding stairs.
function taxiSteps(coach,note){
  const {stand,v,turn,seed}=coach
  const down=stand.clock.epoch+turn*stand.clock.period+v.down
  const where='Kite '+v.registration
  function step(begin,end,boarding){
    for(let t=begin;t<end;t+=.25){
      const state=stand.read(t)
      if(!state.present||state.open<.99)continue
      const rider=state.connections.find(c=>c.board===boarding&&(boarding||c.who.seed===seed))
      if(!rider)continue
      for(const actor of stand.actors){
        const p=actor.sample({},t)
        if(p?.seed===rider.who.seed&&p.feet?.cab&&p.feet.sit===0){
          note(boarding?'taxi-board':'taxi-exit',t,where,p.species)
          return t
        }
      }
    }
  }
  const exit=step(down,coach.start,false)
  step(down+v.stay-20,down+v.stay,true)
  return exit
}

// Use the shipped mission and actual cast. This is a seek through the game
// schedules, not a recording or a count of how often rendered frames occur.
export function sample() {
  const mission=new MissionLibrary({read:scenarioSource}).build('docked',{seed:1})
  const engine=new Engine(mission,{multiCrew:true})
  let snapshot
  try {snapshot=engine.snapshot()} finally {mission.dispose(engine)}
  const port=snapshot.objects.find(o=>o.hangar==='orbital')
  const {traffic,groundCrew}=port
  const {berth,classicTemplate}=snapshot.player
  const plan=harbourPlan('orbital',traffic.seed,false,groundCrew,traffic.limit)
  const zone=plan.berths[berth.bay-1]
  const slots=[]
  assert.equal(berth.phase,'parked')
  assert.equal(traffic.mode,'transit')
  for(const side of faces){
    assert(zone.platforms.some(q=>q.side===side))
    assert(workers(berth.crew,side).length)
    const jobs=roster(berth.crew,side)
    const play=shift(berth.crew,side)
    const seen=new Set()
    for(let i=0;i<stories.length;i++){
      const job=jobs.entry(i),start=Math.max(0,job.start)
      const {script}=play(start+1)
      assert.equal(script.job.name,job.name)
      assert(script.cast.chief.pieces.length>0)
      seen.add(job.name)
      slots.push({side,id:job.name,start,end:job.start+job.duration})
    }
    assert.equal(seen.size,stories.length)
  }

  // The road dispatcher's stop list can change a lift's crossing times.
  // Build both with exactly the same stairs, roads and passenger bindings.
  const ways=footways(plan)
  const pads=transferPads(plan,traffic)
  const routes=transferRoutes(plan,traffic,pads)
  linkCafes(plan,pads,ways)
  const street=apronTraffic(plan,groundCrew)
  const stands=pads.map(pad=>{
    const clock=transferClock(pad,routes.get(pad),traffic)
    const links=connectionsFor(clock,groundCrew)
    const actors=[]
    const staff={scheduled(actor){actors.push(actor)}}
    const read=transferCrew(pad,clock,staff,groundCrew,{eye:{sample(){return 0}}},links)
    return {pad,clock,links,read,actors}
  })
  const road=roadFreight(plan,pads,ways,street,groundCrew)
  const dispatch=freightOrders(plan,stands,traffic,road,street,groundCrew)
  const trips=passengerTrips(plan,stands,ways,street,traffic,groundCrew,{scheduled(){}},{},routes)
  const examples={}
  const horizon=86400
  function note(key,t,where,detail=''){
    if(!(t>=0&&t<horizon)||examples[key]?.t<=t)return
    examples[key]={t,where,detail}
  }
  const journeys=new Set()
  for(let t=0;t<=horizon;t+=3600){
    for(const p of trips?.at(t)??[])if(p.start>=0&&p.start<horizon){
      journeys.add(p)
      const place='Taxi dispatch index '+stands.indexOf(p.stand)
      const detail=p.species+' / '+p.v.job
      note(p.ride?'coach-trip':'walk-trip',p.start,place,detail)
      note('enter-hotel',p.open,'Tideline',detail)
      if(p.coffee){
        const {at,i,take,set}=p.coffee
        note('en-route-coffee',at,'Orbit Roast',detail)
        if(trips.coffee(p.hotel,i,take)===p.coffee&&trips.coffee(p.hotel,i,set)===p.coffee){
          note('brew-cup',take,'Orbit Roast',detail)
          note('clear-cup',set,'Orbit Roast',detail)
        }
      }
    }
  }
  const legs=[...journeys].sort((a,b)=>a.start-b.start)
  const coach=legs.find(p=>p.ride)
  const exit=coach&&taxiSteps(coach,note)
  const passenger=coach&&{
    pad:stands.indexOf(coach.stand),who:coach.species,seed:coach.seed,
    bus:legs.filter(p=>p.ride).length,walk:legs.filter(p=>!p.ride).length,
    stops:[...(exit!=null?[[exit,'Step down from the Kite']]:[]),
      [coach.start,'Leave the taxi gate'],[coach.ready,'Wait on the platform'],
      [coach.ride.leave.at+3.036,'Board through the front door'],
      [coach.ride.exit.at+.931,'Leave through the rear door'],
      ...(coach.coffee?[[coach.coffee.at,'Order at Orbit Roast'],[coach.coffee.take,'Pick up the cup'],
        [coach.coffee.set,'Put the empty cup back']]:[]),
      [coach.open,'Check in at Tideline']]
  }
  let calls=0
  for(const {pad,clock,read} of stands){
    if(!routes.has(pad))continue
    const where=(pad.roof?'Tideline roof':'Local apron')+' · '+(pad.s===1?'B':'A')
    for(const v of clock.visits)for(let down=clock.epoch+v.down;down<horizon;down+=clock.period){
      if(down+v.stay<0)continue
      if(down>=0)calls++
      const detail=v.type+' / '+v.job
      note('ship-'+v.type,down,where,detail)
      note('visit-'+v.job,down,where,detail)
      let u=.01
      while(u<v.stay){
        const {order}=read(down+u)
        if(!order)break
        note('order-'+order.kind,down+order.start,where,detail)
        if(order.ticket)note('ticket-'+order.ticket.reason,down+order.start,where,detail)
        if(order.deal)note('deal-'+order.deal.result,down+order.start,where,detail)
        if(order.deal?.origin)note('repeat-broker',down+order.start,where,detail)
        for(const e of order.events??[])note(e.task,down+e.start,where,detail)
        if(order.end<u)break
        u=order.end+.01
      }
    }
  }
  const jobs=new Set(),trucks=new Set()
  for(let t=0;t<=horizon;t+=3600){
    for(const q of dispatch.at(t))if(q.start>=0&&q.start<horizon){
      jobs.add(q)
      const where='Ground launch'
      note(q.hire?'hire':'own',q.start,where)
      note('out',q.depart,where)
      note('returning',q.leave,where)
      note('home',q.returned,where)
      note('check-'+q.receive,q.meet,where)
      for(const e of [...q.out.events,...q.home.events]){
        note('crossing',e.start,'Freight crossing')
        if(e.pass)note('near miss',e.pass,'Freight crossing')
      }
    }
    for(const q of dispatch.waybills(t))if(q.start>=0&&q.start<horizon){
      trucks.add(q)
      note('truck',q.pickup.time,'Roadside pickup')
      note('truck-end',q.drop.time,'Roadside delivery')
    }
  }
  const first=[...jobs].sort((a,b)=>a.start-b.start)[0]
  const cases=first&&cargoList(first)
  const tour=first&&{
    from:first.from.registration,to:first.to.registration,operator:first.who.species,count:first.count,
    hire:first.hire,receive:first.receive,stops:[
      [first.start, first.hire?'Collect a rental':'Bring out the ship’s own lift'],
      [first.loadAt,'Prepare the lift at the ramp'],
      [cases[0].take,'Bring the first case to the lift'],
      [cases.at(-1).take,'Bring the last case to the lift'],
      [first.depart,'Take the full lift across the apron'],
      ...first.out.events.map(e=>[e.start,e.pass?'React to passing traffic':'Check the crossing']),
      [first.arrive,'Reach the receiving launch'],
      [first.drop,'Accept the shipment'],
      [Math.min(...cases.map(q=>q.give)),'Start taking cases into the launch'],
      [Math.max(...cases.map(q=>q.give)),'Remove the last case'],
      [first.leave,'Leave with the empty lift'],
      [first.returned,first.hire?'Return to the rental bay':'Reach the original pad'],
      [first.finish,'Finish the job at the original ship']
    ]
  }
  // Pick a short run. Verify that the same parcel is booked in the
  // two porters' actual shifts, not just in the vehicle timetable.
  const van=[...trucks].sort((a,b)=>a.start-b.start).find(q=>q.arrive-q.depart<=60)
  let truck
  if(van){
    const handoff=stop=>{
      const stand=stands.find(s=>s.pad===stop.w.pad)
      const event=stand.read(stop.time).order?.events?.find(e=>e.seal===van.lot)
      assert(event,'Missing flatbed handoff at '+stop.time)
      return {who:event.who.species,begin:stop.w.down+event.start,end:stop.w.down+event.end}
    }
    const a=handoff(van.pickup),b=handoff(van.drop)
    truck={lot:van.lot,from:van.from.registration,to:van.to.registration,
      stops:[[a.begin,'Leave the sending ship with the case'],[van.pickup.time,'Stop for pickup'],
        [van.depart,'Depart with the case on the open bed'],[van.arrive,'Stop at the receiving stand'],
        [b.end,'Bring the case aboard the receiving ship']],
      sender:a.who,recipient:b.who}
  }
  const freight=sampleFreight(jobs,dispatch,stands,groundCrew,horizon,note)
  for(const q of trucks)if(q.kind&&q.pickup.time<horizon){
    freight.equipment[q.kind]++
    note('case-'+q.kind,q.pickup.time,'Open truck at '+q.from.registration,'Seal '+q.lot)
  }
  const extra=incidents(plan,traffic,groundCrew,routes,horizon,note)
  return {...extra,...freight,tour,passenger,truck,slots,examples,calls,ships:routes.size,jobs:jobs.size,trucks:trucks.size,
    bay:zone.bay,ship:classicTemplate,crew:berth.crew.seed,traffic:traffic.seed}
}
