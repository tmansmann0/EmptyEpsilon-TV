import {seedOf} from '../../hangar-traffic.js'
import {visitorRoute} from './visiting-flights.js'
import {transferRoutes} from './transfer-routes.js'
import {unit,floor} from './parking.js'

const {abs,atan2,cos,sin,min,max,PI,sqrt}=Math
const ease=x=>(x=min(1,max(0,x)),x*x*(3-2*x))

// Visitor ships lift through the commuter levels. Reserve their entire
// vertical shafts even while the berth is vacant. If one blocks the
// direct route, ease to a clear parallel lane before crossing that shaft.
function clearPath(s,shafts,k){
  const ahead=shafts.filter(v=>v.z-v.d<s.z+5.1)
  const clear=x=>abs(x)<7.49*k&&ahead.every(v=>abs(v.x-x)>=v.w+7)
  if(clear(s.x))return {x:s.x,drift:0}
  const choices=ahead.flatMap(v=>[v.x-v.w-8,v.x+v.w+8]).filter(clear)
  choices.sort((a,b)=>abs(a-s.x)-abs(b-s.x))
  for(const x of choices){
    const crossing=ahead.filter(v=>v.x+v.w+7>min(x,s.x)&&v.x-v.w-7<max(x,s.x))
    const run=min(...crossing.map(v=>s.z-v.z-v.d-8))
    if(run<1)continue
    // A cab right beside a landing column may run out of room to
    // drift at speed. Slide at cruise altitude before accelerating.
    const drift=sqrt(run/8.43)
    const slide=run<max(48,abs(x-s.x)*1.52)?sqrt(abs(x-s.x)/2.8):0
    return {x,drift,slide}
  }
}

// Work from the field inward. A flight passing above another stand
// needs a higher level than that stand's entire lift column. The return
// follows the same level in reverse. Never merge lanes on the centreline.
export function taxiRoutes(plan,traffic,connections=transferRoutes(plan,traffic)){
  const slots=new Map()
  if(traffic?.mode!=='transit'||traffic.limit<8)return slots
  const k=plan.scale/unit
  const shafts=plan.visitors.filter(s=>visitorRoute(s,plan.scale)).concat(...connections.keys())
  const candidates=plan.ships.filter(s=>s.type==='taxi').sort((a,b)=>a.z-b.z||a.seed-b.seed)
  for(const s of candidates){
    if(abs(s.x)>7.49*k||s.z<42||s.z>17.52*k)continue
    const path=clearPath(s,shafts,k)
    if(!path)continue
    const lo=min(path.x,s.x),hi=max(path.x,s.x)
    let level=0
    for(const other of slots.values()){
      if(lo<other.hi+10.8&&hi>other.lo-10.8)level=max(level,other.level+1)
    }
    const height=1.14*k+level*7.5
    if(height>1.4*k)continue
    const run=sqrt((s.z+450)/8.43)
    const lift=8.13+height*.011+(path.slide??0)
    const cross=lift+run*sqrt(s.z/(s.z+450))
    const x=path.x
    const index=x< -6.74*k?0:x< -2.3*k?1:x<2.3*k?2:x<6.74*k?3:4
    slots.set(s,{traffic,k,height,run,lift,cross,index,lo,hi,level,...path})
  }
  return slots
}

export function taxiTimetable(slot,route,service){
  const {traffic,k,height,run,lift,cross,index,slide=0}=route
  const rise=lift-slide
  const check=service.points[6].start+2.37
  const launch=lift+run,flight=launch+1.1
  const leave=check+2*flight
  const cycle=[],start=traffic.at??0
  let period=0
  for(let i=0;i<64;i++){
    const key=seedOf(traffic.seed,slot.seed,i,'Kite')
    const [lo,hi]=traffic.gap??[3,13]
    const [low,high]=traffic.stay??[9,29]
    const away=lo+(hi-lo)*(key&65535)/65536
    const wait=low+(high-low)*(key>>>16)/65536
    const stay=slot.rank?wait:wait*(1+(key%4))
    cycle.push({at:period,back:leave+away,end:service.period+2*flight+away+stay})
    period+=cycle.at(-1).end
  }
  // Ranks are first off the line. The feeder stands launch in staggered
  // banks, interleaved with cabs returning from the previous shift.
  const offset=slot.rank?check-9-slot.seed%21:slot.seed%3===0?check-32-slot.seed%37:slot.seed%Math.floor(period)
  const gate={x:route.x/k,radius:.022,fieldSize:{wing:.022,keel:.014,roof:.018}}
  const f={x:slot.x,index,gate},sample={flight:null,away:false,clock:0}
  let last
  return function read(t){
    if(last===t)return sample
    last=t
    const now=((t-start+offset)%period+period)%period
    let lo=0,hi=cycle.length
    while(lo+1<hi){
      const j=(lo+hi)>>>1
      if(cycle[j].at<=now)lo=j
      else hi=j
    }
    const {at,back}=cycle[lo],age=now-at
    // Pause the dispatcher's inspection only at a safe spot beside the
    // nose with the stairs folded. Resume from that spot after touchdown.
    sample.clock=age<check?age:age<back?check:min(service.period,age-back+check)
    sample.away=age>=check&&age<back
    sample.departed=age-check
    sample.arrival=back-age
    sample.standby=max(0,age-back+check-service.period)
    sample.flight=null
    // Spin up the two lift ducts before the shoes clear the concrete.
    // The nozzle wash follows vertical thrust and dies at cruise.
    const ageInAir=min(sample.departed,sample.arrival)
    sample.wash=ease((ageInAir+1.31)/1.6)*(1-ease((ageInAir-lift*.55)/(lift*.48)))
    if(!sample.away)return sample
    const outbound=age-check<back-age
    const u=outbound?age-check:back-age
    if(u>=flight)return sample
    const hop=ease(u/4.43)
    const h=6.2*hop+(height-6.2)*ease((u-3.34)/(rise-3.34))
    const yaw=outbound?0:PI
    const angle=atan2(sin(yaw-slot.yaw),cos(yaw-slot.yaw))
    const align=ease((u-2.12)/(rise-2.12))
    f.yaw=slot.yaw+angle*align
    f.bank=-.052*sin(angle)*sin(PI*align)
    f.y=h
    const tau=max(0,u-lift)
    if(route.drift){
      const q=min(1,slide?max(0,u-rise)/slide:tau/route.drift)
      f.x=slot.x+(route.x-slot.x)*ease(q)
      f.bank+=.105*sin(2*PI*q)*Math.sign(route.x-slot.x)
      f.yaw-=.18*sin(PI*q)*Math.sign(route.x-slot.x)
    }
    f.warpTime=max(0,(u-launch)/1.1)
    f.z=slot.z-(slot.z+450)*(tau/run)**2-19000*f.warpTime**4
    f.shade=(1-ease(h/15))**2
    gate.depth=f.z/k
    gate.y=floor+(h+1.25)/k
    gate.outbound=outbound
    gate.crossing=(outbound?1:-1)*(u-cross)
    sample.flight=f
    return sample
  }
}
