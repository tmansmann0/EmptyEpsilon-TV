import {bumperStop} from './lift-contact.js'
import {flatbedRun} from './road-freight.js'
import { service } from './busway.js'
import { seedOf } from '../../hangar-traffic.js'
import { dispatch,incidentRun,queue } from './traffic-order.js'

const {min,max,abs,sin,hypot}=Math
const phaseAt=(v,L)=>(v%L+L)%L
export const standingTime=6.92
const halfStop=standingTime*.5

// A vehicle slows into the marked stop, waits with its doors beside the
// passengers, then eases back into its running slot. Work in metres so the
// timetable remains seekable by a projector joining partway through a call.
function schedule(stops,period,kind,cruise) {
  const list=stops.filter(s=>kind==='bus'?s.kind==='lounge'||s.kind==='gate':
    kind==='tractor'?s.kind==='pump':s.kind==='tower').sort((a,b)=>a.at-b.at)
  return list.map(({at,seed},i)=>{
    const next=list[i+1]?.at??(list[0].at+period)
    const last=list[i-1]?.at??(list.at(-1).at-period)
    const zone=min(89,.49*(next-at),.49*(at-last))
    const hold=kind==='bus'?cruise*halfStop:min(zone*.21,12+(seed%55)*.071)
    return {at,zone,hold}
  })
}

function checkpoint(position,train,period,cruise) {
  const {stops}=train
  train.open=0
  train.dismount=0
  const phase=(position%period+period)%period
  for(const {at,hold,zone} of stops) {
    let offset=phase-at
    if(offset>period*.5)offset-=period
    if(offset< -period*.5)offset+=period
    const distance=abs(offset)
    if(distance>=zone)continue
    if(distance<=hold){
      const u=min(1,max(0,((hold-distance)/cruise-.12)/.616))
      train.open=u*u*(3-2*u)
      // A human needs two steps and a weight transfer. The powered
      // doors finish much sooner. Use travel through the whole stop
      // so even a fast tractor waits for the rider to get back on.
      if(hold>0)train.dismount=min(1,max(0,(1-distance/hold-.049)/.726))
      return position-offset
    }
    const u=(distance-hold)/(zone-hold)
    const fromStop=u*u*(zone*(3-2*u)+(zone-hold)*(u-1))
    return position-offset+Math.sign(offset)*fromStop
  }
  return position
}

export function apronTraffic(plan,crew) {
  const length=plan.roads.length
  const seed=seedOf(crew.seed,'apron',plan.scale)
  const {trains,speed,phase}=service(seed,1,length,crew.robots.length,.063)
  const cruise=speed*.754
  const calls=Object.fromEntries(['bus','tractor','courier'].map(k=>[k,schedule(plan.stops,length,k,cruise)]))
  // Local services take the long dispatch gaps. This reserves room to
  // slow down, unload and rejoin without getting held short of a platform.
  // Other coaches run express. All vehicles still queue behind a local.
  const timetable=[],locals=new Map()
  for(const [i,train] of trains.entries()) {
    const first=train.cars[0]
    const next=trains[i+1]??trains[0]
    const space=next.start-next.length-train.start+(i+1===trains.length?length:0)
    train.local=first.kind==='bus' && space>=78
    train.stops=first.kind==='bus'&&!train.local?[]:calls[first.kind]
    if(train.local){
      const key=phaseAt(first.offset-train.start,length)
      timetable.push(key)
      locals.set(key,train)
    }
  }
  timetable.sort((a,b)=>a-b)
  const incidents=dispatch(plan,crew,trains,cruise,seed)
  // GM calls are one-off bookings on the same load, curb and road as
  // normal spills. Forecasts hold the same jobs array as their real train.
  const extra=[]
  let bookings
  function setEvents(events){
    if(bookings===events)return
    bookings=events
    while(extra.length){
      const job=extra.pop()
      incidents.pop()
      job.vehicle.spills.pop()
    }
    for(const e of events??[]){
      if(e.kind!=='rollover')continue
      const bay=incidents[e.site],vehicle=trains[e.truck]
      if(!bay||!vehicle?.spills)continue
      // A porter promised to the regular run may be elsewhere today.
      const job={...bay,when:e.at,vehicle,once:true,seed:e.key,volunteer:undefined}
      extra.push(job)
      vehicle.spills.push(job)
      incidents.push(job)
    }
  }
  // Work in absolute timetable coordinates. A rider who arrives on one
  // coach boards the next one, including when time wraps past the origin.
  function arrivals(t,at) {
    const n=timetable.length
    if(!n)return
    const pos=(t+halfStop)*cruise-at
    const distance=phaseAt(pos,length)
    const next=timetable.findIndex(d=>d>distance)
    const i=(next===-1?n:next)-1
    const id=Math.floor(pos/length)*n+i
    const delta=phaseAt(distance-timetable[(i+n)%n],length)
    const gap=phaseAt(timetable[(i+1)%n]-timetable[(i+n)%n],length)||length
    return {id,elapsed:delta/cruise,until:(gap-delta)/cruise}
  }
  // An arrival number is local to its stop. Match the actual coach,
  // even across distance zero, and reject a trip blocked by a queue.
  function coach(stop,id){
    const key=timetable[phaseAt(id,timetable.length)]
    if(key==null)return
    const train=locals.get(key)
    const at=(Math.floor(id/timetable.length)*length+key+stop.at)/cruise-halfStop
    const i=trains.indexOf(train)
    for(const dt of [.84,standingTime-.84]){
      const q=update(at+dt,forecast)[i]
      if(q.open<.99||abs(q.free-q.run)>.01)return
    }
    return {stop,id,at,train}
  }
  function ride(start,from,to){
    const next=arrivals(start,from.at)
    if(!next||from===to)return
    const leave=coach(from,next.id+1)
    const exit=coach(to,next.id+1+(from.at>to.at?timetable.length:0))
    if(!leave||!exit||leave.train!==exit.train)return
    return {leave,exit,previous:start-next.elapsed,next:exit.at+next.elapsed+next.until}
  }
  let freight
  function update(t,line=trains,orders=freight?.(t)) {
    const lead=t*cruise,variation=1.04*sin(phase+t*.553)
    for(const train of line) {
      if(train.flatbed){
        train.run=flatbedRun(train,t,cruise,orders)
        continue
      }
      if(train.spills){
        train.run=incidentRun(train,t,cruise)
        continue
      }
      const amplitude=min(17,5+train.front*.29)
      const pace=.43+.38*train.variation
      const walk=amplitude*sin(train.phase+t*cruise*pace/amplitude)
      const run=lead+train.start+(train.local?0:variation+walk)
      const center=train.cars[0].offset
      train.run=checkpoint(run-center,train,length,cruise)+center
    }
    // A stop caused by a loaded lift belongs to the actual convoy.
    // Apply it before following distances, including on forecast runs.
    if(orders?.size)for(const [car,hits] of orders){
      if(hits[0]?.step==null)continue
      for(const hit of hits){
        if(t<hit.time||t>=hit.time+26)continue
        const tr=line[hit.index]
        if(tr.cars[0]!==car)continue
        tr.run=bumperStop(tr.run,t,hit)
        tr.open=tr.dismount=0
      }
    }
    // Enforce following distance behind a loading vehicle, including over
    // the route seam. Delay propagates backwards, so a stopped bus cannot
    // be overtaken by a tractor on the same lane.
    queue(line,length)
    return line
  }
  // Look for a gap *behind* a particular passing vehicle. Forecast on a
  // separate set of records: a pedestrian cannot advance the shared road
  // clock, even if a second camera is building its first frame.
  const forecast=trains.map(train=>({...train}))
  // A pre-flight sample uses separate records. A queue ahead of the
  // flatbed must not leave a porter reaching out into an empty street.
  const trial=trains.map(train=>({...train}))
  function clearStop(train,t,orders){
    const q=update(t,trial,orders)[trains.indexOf(train)]
    return abs(q.run-q.free)<.001
  }
  function setFreight(fleet,sample){
    freight=sample
    for(const train of fleet){
      const i=trains.indexOf(train)
      train.flatbed=forecast[i].flatbed=trial[i].flatbed=true
    }
  }
  function passage(at,from,impatient=false,options) {
    // A cart cannot run the three-second pedestrian sprint. Check the
    // whole crossing, including the person behind the bar. At a given
    // instant every vehicle is either already clear or must remain on
    // the approach until the last foot leaves the road. Runs are absolute
    // and monotonic, so this also protects against the following trailer.
    if(options){
      const {duration,margin=2,limit=85,orders}=options
      const half=length*.5
      let close
      for(let t=from;t<from+limit;){
        update(t,forecast,orders)
        let front=-Infinity,rear=Infinity,next
        for(const tr of forecast){
          const x=phaseAt(tr.run-at+half,length)-half
          if(x>0)rear=min(rear,x-tr.length)
          else if(x>front){front=x;next=tr}
        }
        if(front<=-margin&&rear>=margin){
          const previous=next.run
          update(t+duration,forecast,orders)
          if(next.run-previous+front<=-margin)return {cross:t,...close}
        }
        if(impatient&&!close&&front>=-12&&front< -2.5){
          const previous=next.run
          update(t+1,forecast,orders)
          const speed=next.run-previous
          if(speed>cruise*.94)close={pass:t-front/speed,speed,driver:next.start}
        }
        t+=min(1.46,max(.45,-front*.069))
      }
      return
    }
    let best
    for(let t=from;t<from+58;) {
      update(t,forecast)
      let front=-Infinity,target
      for(const p of forecast){
        const x=phaseAt(p.run-at+length*.5,length)-length*.5
        if(x>front&&x<=.01){front=x;target=p}
      }
      // The whole road is checked from the first foot off the curb to
      // the last one clear, including any trailers and queued vehicles.
      if(front< -2.6){
        let clear=Infinity
        for(const p of forecast){
          const x=phaseAt(p.run-at,length)
          clear=min(clear,x-p.length)
        }
        if(clear>1.42){
          const prev=target.run
          update(t+3.02,forecast)
          if(target.run-prev+front< -1.5&&(!impatient||(best?t>best.pass+2.4:t>from+27)))
            return {cross:t,...best}
        }
      }
      if(impatient&&front>=-9&&!best&&t>=from+.84) {
        const prev=target.run
        update(t+1,forecast)
        const speed=target.run-prev
        if(speed>cruise*1.06||t>from+16&&speed>=cruise*.8)
          best={pass:t-front/speed,speed,driver:target.start}
      }
      t+=min(1.2,max(.31,-front*.067))
    }
    return best
  }
  return {trains,roads:plan.roads,update,arrivals,ride,incidents,extra,setEvents,cruise,passage,setFreight,clearStop}
}

// Chassis and each articulated trailer take the chord under their own
// wheelbase. The vertical tangent follows the graded ramps over the trunk.
export function carriage(route,d,span) {
  const a=route.sample(d-span/2),b=route.sample(d+span/2)
  const dx=b.x-a.x,dz=a.z-b.z,dy=b.y-a.y
  const flat=hypot(dx,dz),length=hypot(flat,dy)
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,z:(a.z+b.z)/2,
    c:dx/flat,s:dz/flat,cosine:flat/length,sine:dy/length}
}
