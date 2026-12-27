import { seedOf,randomUnit } from '../../hangar-traffic.js'
import { pads } from '../../hangars.js'
import { unit,floor } from './parking.js'

// An express pad down on the apron, underneath the main approach.
// The vehicles stay in their own lane all the way out to the membrane.
// The same deterministic clock drives the lift, call lights and field.
const {PI,cos,sin,min,max}=Math
const limit=t=>min(1,max(0,t))
const ease=t=>limit(t)**2*(3-2*limit(t))
const launch=14.5,warp=1.35,flight=launch+warp
const sample=(rng,range)=>range[0]+randomUnit(rng)*(range[1]-range[0])
const livery=['Blue','Green','Yellow','White','Red','Grey']
export function expressModel(slot,i){
  // Alternate the local scouts without changing their allotted runway.
  const type=i%2?(slot.classicModel.startsWith('WespeScout')?'LindwurmFighter':'WespeScout'):slot.classicModel.replace(/(Red|Grey|Blue|Yellow|Green|White)$/,'')
  return i%6?type+livery[(slot.seed+i)%livery.length]:slot.classicModel
}
export function departures(config,slot) {
  const rng={seed:seedOf(config.seed,slot.seed,'timetable')}
  let total=0
  const schedule=[]
  for(let i=0;i<80;i++){
    const stay=sample(rng,config.stay),gap=sample(rng,config.gap)
    const start=total
    total+=stay+2*flight+gap
    schedule.push({i,start,stay,end:total})
  }
  let current=0
  const read=elapsed=>{
    const t=((elapsed%total)+total)%total
    if(t<schedule[current].start)current=0
    while(schedule[current].end<=t)current++
    const {i,start,end,stay}=schedule[current]
    if(t-start<stay)return {i,age:0,remaining:start+stay-t}
    if(t-start<stay+flight)return {i,age:t-start-stay,outbound:true}
    if(t>end-flight){
      const age=end-t,next=(i+1)%schedule.length
      // Pick the equipped airframe before the incoming ship is visible.
      const assigned=config.events?.find(e=>e.lane===slot.lane&&
        e.turn===Math.floor(elapsed/total)*schedule.length+i+1)
      return {i:assigned?(next-next%2):next,age,outbound:false}
    }
  }
  return Object.assign(read,{schedule,total,flight})
}

// Local metres, at the assigned stand. x,z travel is integrated
// analytically, so time scrubbing never changes a trajectory. Inbound
// visitors brake first and yaw into the stand only after clearing it.
export function runout(stop,age,outbound,scale,lane) {
  const height=scale>1?89:72
  const lift=ease((age-.32)/4.14),line=ease((age-2.34)/4.34)
  const u=limit((age-4.7)/(launch-4.7))
  const thrust=limit(age/2)
  const distance=stop.depth+486
  const warpTime=limit((age-launch)/warp)
  const course=outbound?0:PI
  const yaw=stop.yaw+(course-stop.yaw)*ease((age-.65)/6.02)
  const bank=sin(PI*line)*(outbound?-.112:.112)
  const slip=warpTime*(2*distance*warp/(launch-4.7)+22300*warpTime**3)
  const x=stop.x+(pads[lane]*scale/unit-stop.x)*line
  const z=-distance*u*u-slip
  const y=height*lift
  return {
    x,y,z,yaw,bank,gear:1-ease((age-.49)/1.34),shade:(1-lift)**2,
    thrust,warpTime,stretch:1+warpTime**3*13,flare:sin(warpTime*PI),
    gate:{x:x*unit/scale,y:floor+(y+stop.keel)*unit/scale,
      crossing:(outbound?1:-1)*(age-4.7-(launch-4.7)*Math.sqrt(stop.depth/distance)),
      depth:(stop.depth+z)*unit/scale,radius:.26,outbound,classicModel:stop.classicModel}
  }
}

export function stopPoint(slot,keel) {
  return {x:slot.x,depth:slot.z,yaw:slot.yaw,keel,classicModel:slot.classicModel}
}
