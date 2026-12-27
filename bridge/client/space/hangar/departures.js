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
  const timetable=[]
  for(const [i,train] of trains.entries()) {
    const first=train.cars[0]
    const next=trains[i+1]??trains[0]
    const space=next.start-next.length-train.start+(i+1===trains.length?length:0)
    train.local=first.kind==='bus' && space>=78
    train.stops=first.kind==='bus'&&!train.local?[]:calls[first.kind]
    if(train.local)timetable.push(phaseAt(first.offset-train.start,length))
  }
  timetable.sort((a,b)=>a-b)
  const incidents=dispatch(plan,crew,trains,cruise,seed)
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
  function update(t,line=trains) {
    const lead=t*cruise,variation=1.04*sin(phase+t*.553)
    for(const train of line) {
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
  function passage(at,from,impatient=false) {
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
  return {trains,roads:plan.roads,update,arrivals,incidents,cruise,passage}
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
