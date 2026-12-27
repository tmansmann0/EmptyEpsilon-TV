import {seedOf} from '../../hangar-traffic.js'
import {eventAge,rightedAt} from './traffic-order.js'
import {separationXZ} from './footways.js'

const {min,max,abs,round}=Math
const around=(d,n)=>((d+n*.5)%n+n)%n-n*.5

// The front corner of the lift and the painted bumper, in metres.
// Cars that carry passengers on a timed stop or freight booked onto
// a flatbed must be free to keep that appointment.
const corner=.405
const envelope={
  tractor:{span:1.299,mass:2380},
  bus:{span:1.49,mass:7780}
}

// Follow a pressure wave back from an actual obstruction. A truck
// resuming its journey after being righted can also catch a pedestrian
// who was watching the stopped queue. Nearness alone isn't a cause.
function disruption(line,i,n){
  const tr=line[i],next=line[(i+1)%line.length]
  if(tr.blocked&&tr.blocked!==tr.fault)return {cause:'hard brake',wreck:tr.blocked}
  if(next.blocked&&around(next.run-next.length-tr.run,n)<27)
    return {cause:'queue',wreck:next.blocked}
  if(tr.fault&&tr.faultAge>rightedAt)return {cause:'restarting truck',wreck:tr.fault}
  if(next.fault&&next.faultAge>rightedAt&&around(next.run-tr.run,n)<42&&tr.free-tr.run>.04)
    return {cause:'restart',wreck:next.fault}
}

// A risky start is just permission to move up to the lane. Resolve
// contact against the same ordered train fronts as the road renderer.
// Search in distance so a fast cab cannot tunnel across the crossing.
// Never read or advance a camera's live train records in this forecast.
export function liftContact(job,site,traffic,orders,
  risk=seedOf(job.seed,'crossing',round(site.at))%12===0){
  const {at,start,cross,point}=site
  const n=traffic.roads.length
  const limit=cross+.55
  if(limit<start+2.9)return
  if(!risk&&!traffic.incidents?.some(v=>{
    const age=eventAge(v,start),d=around(v.at-at,n)
    return age>start-limit-1&&age<88&&d> -680&&d<260
  }))return
  const line=traffic.trains.map(q=>({...q}))
  const run=t=>traffic.update(t,line,orders)
  const mark=traffic.roads.sample(at)
  const road=separationXZ(point,mark)
  const sample=run(start+2.68)
  const prev=sample.map(q=>q.run)
  for(let t=start+2.68;t<limit;){
    const end=min(limit,t+.72)
    run(end)
    for(let i=0;i<line.length;i++){
      const tr=line[i],car=tr.cars[0],body=envelope[car.kind]
      const old=prev[i]
      prev[i]=tr.run
      if(!body||tr.local||tr.flatbed)continue
      const front=around(tr.run-at+corner,n)
      if(front<0||front>=tr.run-old)continue
      const target=tr.run-front
      let lo=t,hi=end
      for(let k=0;k<17;k++){
        const mid=(lo+hi)*.5
        if(run(mid)[i].run<target)lo=mid
        else hi=mid
      }
      const time=(lo+hi)*.5
      const speed=(target-run(time-.085)[i].run)/.085
      run(time)
      const cause=disruption(line,i,n)
      const next=line[(i+1)%line.length]
      const room=around(next.run-next.length-target,n)
      const width=body.span*car.sz
      const advance=road-width-.84
      const pace=min(1.52,advance/(time-start-.66))
      const step=time-advance/pace-.28
      // A flat or slow-moving queue simply keeps the operator on the
      // curb. A fast closing front needs a clear approach for the lift.
      const collision=(cause||risk&&speed>traffic.cruise*1.04)&&speed>2.8&&room>4.1&&
        step>=start+.26&&(!tr.fault||tr.faultAge>rightedAt)
      run(end)
      if(!collision)continue
      const mass=body.mass*car.sx*car.sy*car.sz+(tr.cars.length>1?1470:0)
      return {...site,...(cause??{cause:'misjudged gap'}),index:i,car,step,time,advance,pace,
        speed,target,width,mass,road,sign:site.sign}
    }
    t=end
  }
}

// A short emergency stop, then ease back onto the timetable. The
// regular following-distance solver decides how many others must stop.
export function bumperStop(front,t,hit){
  const a=t-hit.time
  if(a<0||a>=26)return front
  const brake=hit.speed/7.2
  const run=hit.target+hit.speed*min(a,brake)*(1-.5*min(a,brake)/brake)
  const clear=brake+5.4
  if(a<=clear)return min(front,run)
  const u=(a-clear)/(26-clear)
  const merge=(front-run)*u*u*(3-2*u)
  return min(front,run+max(0,merge))
}
