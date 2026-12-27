import {seedOf} from '../../hangar-traffic.js'
import {offset} from './plan.js'
import {separationXZ,localPoint} from './footways.js'

const {abs,ceil,cos,sin,min,max}=Math
export const bedX=-1.431
const brake=2.62,hold=10.68,recover=32

// A flatbed drops behind its slot, never ahead of it. Reserve the long
// gap behind the truck for braking. A cubic run-out catches up gradually
// on the way to the next stop. The rest of traffic keeps its own clock.
export function freightDelay(time,stop){
  const d=time-stop
  if(d<=-2*brake||d>=hold+recover)return 0
  if(d<0)return (d+2*brake)**2/(4*brake)
  if(d<=hold)return brake+d
  const u=(d-hold)/recover
  return (brake+hold)*(1-u)**2*(1+2*u)+recover*u*(1-u)**2
}

const reach=4.23
const clearKerb=13

// Walk out between the landing circles, then stay on the pavement on
// the near side of the road. No shortcut across a live carriageway.
export function freightCurbs(plan,pads,paths){
  const sites=new Map()
  if(!paths)return sites
  const {roads}=plan
  const curbs=[]
  for(const b of plan.berths)for(let i=0;i<4;i++){
    const span=i%2?b.d:b.w
    for(let u=-span;u<span;u+=6){
      const at=roads.address(b,i,u,9)
      if(at==null||abs(u)<6||plan.stops.some(q=>abs(q.at-at)<clearKerb))continue
      const {x,z,angle}=roads.sample(at)
      const edge={x,z,yaw:-angle}
      curbs.push({at,edge,wait:offset(edge,0,reach)})
    }
  }
  for(const pad of pads)if(!pad.roof&&pad.hulls.includes('launch')){
    let best
    for(const sign of [-1,1]){
      const exit=offset(pad.base,pad.s*3.91,sign*18.81)
      for(const point of curbs){
        const {at,wait,edge}=point
        const d=separationXZ(exit,wait)
        if(d>74||d<1.2||d>=best?.score||localPoint(edge,exit).z<reach-.02)continue
        if(!paths.clear(wait,exit,3,1.35)||!paths.clear(wait,exit,255))continue
        const score=d+abs(localPoint(edge,exit).x)*.27
        if(score>=best?.score)continue
        best={pad,sign,exit,at,wait,edge,score,allow:46+ceil(d/1.15)}
      }
    }
    if(best)sites.set(pad,best)
  }
  return sites
}

// Open tugs on the existing loop only. Container trains, spill vehicles
// and tractors fitted with a passenger step keep their previous duties.
export function flatbeds(traffic,crew){
  return traffic.trains.filter(p=>p.cars.length===1&&p.cars[0].kind==='tractor'&&
    !p.spills&&p.back>103&&seedOf('hitch',crew.seed,p.start)%5>=2)
}

// A stop is an appointment for a particular vehicle and crew, never an
// extra vehicle spawned at the kerb. Reserve the return walk as well as
// the outward one, even if the sender leaves before the recipient arrives.
export function roadFreight(plan,pads,paths,traffic,crew){
  if(!traffic||!crew.species.length)return
  const vehicles=flatbeds(traffic,crew)
  const sites=freightCurbs(plan,pads,paths)
  if(!vehicles.length||sites.size<2)return
  const {roads,cruise}=traffic
  const period=roads.length/cruise
  function shifts(slots,booked){
    const runs=[],stops=new Map()
    for(const train of vehicles){
      const car=train.cars[0]
      const calls=[]
      for(const [pad,curb] of sites){
        const first=(curb.at-bedX-train.start+car.offset)/cruise+brake
        for(const w of slots.get(pad)??[]){
          if(booked.has(w))continue
          let time=first+period*ceil((w.start+curb.allow-first)/period)
          for(;time+hold+curb.allow<=w.end;time+=period){
            calls.push({w,curb,time,start:time-curb.allow,finish:time+hold+curb.allow})
          }
        }
      }
      calls.sort((a,b)=>a.time-b.time)
      const runsForCar=[]
      stops.set(car,runsForCar)
      let free=-Infinity
      for(const a of calls){
        if(a.time<free||booked.has(a.w)||a.w.job==='collect')continue
        const choices=[]
        for(const b of calls){
          if(b.time<a.time+49||b.time>a.time+period*.82||b.w.job==='provisions'||
            booked.has(b.w)||b.w.pad.slot===a.w.pad.slot)continue
          const seed=seedOf('open bed',a.w.id,b.w.id,car.color)
          choices.push({truck:train,car,from:a.w,to:b.w,seed,lot:seedOf(seed,'seal'),
            pickup:a,drop:b,start:a.start,depart:a.time+hold,arrive:b.time,finish:b.finish})
        }
        for(const job of choices.sort((a,b)=>a.seed-b.seed)){
          const b=job.drop
          runsForCar.push(job)
          if(!traffic.clearStop(train,a.time+1,stops)||!traffic.clearStop(train,b.time+1,stops)){
            runsForCar.pop()
            continue
          }
          // Baggage transfers sometimes send a whole linen hamper.
          // Speciality consignments between traders can be full length.
          if(job.from.job==='bags'&&job.seed%3!==2)job.kind='trunk'
          if(job.from.job==='exchange'&&job.to.job==='exchange'&&job.seed%3!==1)job.kind='spar'
          runs.push(job)
          booked.set(a.w,job)
          booked.set(b.w,job)
          free=b.time+49
          break
        }
      }
    }
    return {stops,runs}
  }
  return {vehicles,sites,shifts,install:at=>traffic.setFreight(vehicles,at)}
}

export function flatbedRun(train,time,cruise,orders){
  const trips=orders?.get(train.cars[0])
  let delay=0
  if(trips)for(const job of trips){
    delay=freightDelay(time,job.pickup.time)||freightDelay(time,job.drop.time)
    if(delay)break
  }
  train.open=train.dismount=0
  return train.start+(time-delay)*cruise
}
