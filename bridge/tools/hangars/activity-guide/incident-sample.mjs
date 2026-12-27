import { incidentPlan, watchLength } from '../../../client/space/hangar/approach-incident-plan.js'
import { skidNeighbours, skidWatch } from '../../../client/space/hangar/skid-watch.js'
import { departures } from '../../../client/space/hangar/turnaround.js'
import { visitingFlights } from '../../../client/space/hangar/visiting-flights.js'
import { taxiRoutes } from '../../../client/space/hangar/cab-flights.js'
import { scoutRoutes } from '../../../client/space/hangar/scout-flights.js'

// Ask the actual two express watches for their outcomes. No lab options or
// forced trajectories. The outer service slot still has a live occupancy
// guard, so those candidate times are explicitly labelled as such.
export function incidents(plan,traffic,crew,routes,horizon,note){
  const list=[],pairs=skidNeighbours(plan,traffic)
  const visitors=visitingFlights(plan,traffic)
  const cabs=taxiRoutes(plan,traffic,routes)
  const scouts=scoutRoutes(plan,traffic,cabs,new Set(pairs.values()),crew.robots.length,routes)
  const fleet={visitors:plan.visitors.map(q=>q.model),flying:[...visitors.keys()].map(q=>q.model),
    cabs:cabs.size,taxis:plan.ships.filter(s=>s.type==='taxi').length,scouts:scouts.size}
  const outer=incidentPlan('orbital',traffic)
  if(outer)for(let i=0;i*watchLength<horizon;i++){
    const event=outer.window(i)
    if(event)note('outer-'+event.kind,event.crossing,'Outer service rail · candidate',event.model)
  }
  for(const [slot,target] of pairs){
    const cycle=departures(traffic,slot),watch=skidWatch(slot,target,traffic,cycle,{crew})
    for(let round=0;round*cycle.total<horizon;round++){
      const t=watch.incident(round).at
      if(t>=horizon)break
      const {initial,solve,emergency,response,service,leave}=watch.read(t+1)
      const label=target.type==='AdlerLongRangeScout'?'Adler':'Wespe'
      const where='Express · '+label+' side'
      const mark=(key,at,detail)=>note(key,t+at,where,detail)
      if(initial.thruster)mark('jet-loss',0)
      if(solve.failures.length)mark('gear-loss',solve.touch)
      if(solve.parts.length)mark('break-up',solve.touch,solve.parts.length+' pieces')
      if(solve.scrapes.length)mark('scrape',solve.touch)
      mark(solve.impacts.length?'collision':'miss',solve.impacts[0]?.time??solve.touch)
      for(const hit of solve.traffic?.hits??[])mark(hit.kind==='truck'?'truck-crash':'car-hit',hit.time)
      if(response.leak){
        mark('engine-fire',response.leak.start)
        mark('tender',response.leak.first)
        if(response.leak.flashback)mark('reignite',response.leak.next)
      }
      if(response.rig){
        const r=response.rig
        mark(r.beam?'tractor':'capstan',r.atPull)
        if(response.patches.length)mark('patch',r.raised)
      }
      if(response.tow)mark('tow-out',leave)
      if(emergency){
        mark('evade',0)
        if(emergency.lift)mark('wing-lift',response.inspect)
        for(const p of emergency.patients){
          const who=p.patient.species
          mark(who==='ktlitan'?'hive-'+p.w.kind:p.w.kind,p.transfer.at,who)
        }
      }
      if(service){
        const {events,proof,kind,finish}=service
        mark('repair-'+kind,leave+service.start,Math.round(finish/60)+' min order')
        if(finish>1800)mark('long-order',leave+service.start,Math.round(finish/60)+' min order')
        mark('proof-'+proof.type,leave+proof.at)
        for(const e of events)mark('work-'+e.id,leave+e.at,e.label)
        if(service.photos.length)mark(service.robot?'bot-picture':'crew-picture',leave+service.photos[0].flash)
      }
      list.push({t,label,impact:!!solve.impacts.length,patients:emergency?.patients.length??0,
        handLines:!!response.rig?.hands,beam:!!response.rig?.beam,reasons:response.rig?.check?.reason,
        work:service?.label,proof:service?.proof.type,finish:service?.finish})
    }
  }
  list.sort((a,b)=>a.t-b.t)
  return {fleet,incidents:list}
}
