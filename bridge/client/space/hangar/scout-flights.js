import {seedOf} from '../../hangar-traffic.js'
import {hullSize,pads} from '../../hangars.js'
import {transferRoutes} from './transfer-routes.js'
import {unit,floor} from './parking.js'
import {refuellingPoint} from './refuel.js'
import {parkedFighter} from './neighbours.js'
import {warpWake} from './warp-wake.js'

const {abs,atan2,sin,cos,PI,sqrt,hypot,min,max}=Math
const ease=x=>(x=min(1,max(0,x)),x*x*(3-2*x))
const delta=(from,to)=>atan2(sin(to-from),cos(to-from))
const eligible=new Set(['WespeScout','AdlerLongRangeScout','LindwurmFighter'])

// Find actual launch corridors, in metres. Scouts cruise one storey
// above the express and below the cab lanes. Nothing retracts from a
// refuelling socket, a maintenance berth or a reserve crash stand.
export function scoutRoutes(plan,traffic,cabs,reserved,robots,connections=transferRoutes(plan,traffic)){
  const lanes=new Map(),k=plan.scale/unit
  if(traffic?.mode!=='transit'||traffic.limit<60)return lanes
  const priority=s=>s.tag?.[1]==='dock'?0:s.tag?.[1]==='rim'?2:1
  const candidates=plan.ships.filter(s=>eligible.has(s.type)&&!reserved.has(s))
    .sort((a,b)=>priority(a)-priority(b)||a.seed-b.seed)
  const shafts=plan.visitors.concat(...connections.keys())
  const express=plan.ships.filter(s=>s.type==='express')
  for(const s of candidates){
    if(robots&&s.seed%7<2&&refuellingPoint(s))continue
    const hull=hullSize(s),wing=hull.wing/unit
    const sweep=hypot(wing,max(hull.nose,hull.tail)/unit)
    if(hull.span>traffic.limit*unit||abs(s.x)+sweep>7.42*k||s.z<sweep+12)continue
    // Check the full turning circle on either end as well as the
    // straight flight. No early bank over another vehicle's lift.
    if([...lanes].some(([b,r])=>abs(b.x-s.x)<max(wing+r.sweep,sweep+r.wing)+5))continue
    if([...cabs.keys()].some(b=>b.z<s.z+sweep+6&&abs(b.x-s.x)<wing+8))continue
    if(shafts.some(b=>b.z<s.z+sweep+b.d&&abs(b.x-s.x)<wing+b.w+5))continue
    if(express.some(b=>s.z<b.z+sweep+34&&abs(s.x-pads[b.lane]*k)<sweep+abs(b.x-pads[b.lane]*k)+26))continue
    const lane=s.x< -2.3*k?1:s.x>2.3*k?2:0
    const height=k*.90
    const lift=6.9+sweep*.056
    const burn=sqrt((s.z+568)/(6.45+s.seed%19*.076))
    const crossing=lift+burn*sqrt(s.z/(s.z+568))
    lanes.set(s,{k,sweep,wing,lift,height,burn,crossing,lane})
  }
  return lanes
}

// At either end a short vertical rise clears equipment before the
// gear folds. Square-law travel includes velocity through the membrane.
// The exchange takes place beyond the warp flash, never on the apron.
export function scoutTrip(slot,route,traffic){
  const {k,lift,height,burn,crossing}=route
  const flight=lift+burn,warp=1.26,leg=flight+warp,orders=[]
  let period=0
  for(let i=0;i<48;i++){
    const a=seedOf(slot.seed,traffic.seed,'patrol',i)
    const dwell=traffic.stay[0]+(traffic.stay[1]-traffic.stay[0])*(a&65535)/65536
    const gap=traffic.gap[0]+(traffic.gap[1]-traffic.gap[0])*(a>>>16)/65536
    const stay=47+dwell*(2+a%5)
    const back=stay+leg*2+gap*2.5
    orders.push({at:period,stay,back})
    period+=back
  }
  const offset=slot.seed%Math.floor(period)
  const keel=hullSize(slot).keel/unit+1.26
  const gate={x:slot.x/k,radius:.26,classicModel:slot.classicModel}
  const sample={x:slot.x}
  let last
  return t=>{
    if(t===last)return sample
    last=t
    const now=((t-traffic.at+offset)%period+period)%period
    let i=orders.length-1
    while(i>0&&orders[i].at>now)i--
    const {at,back,stay}=orders[i]
    const elapsed=now-at
    const outgoing=elapsed-stay,returning=back-elapsed
    const age=max(0,min(outgoing,returning))
    sample.grounded=outgoing<0
    sample.elapsed=elapsed
    sample.remaining=-outgoing
    sample.returning=returning
    sample.visible=age<leg
    const up=ease(age/lift),align=ease((age-lift*.41)/(.59*lift))
    const outbound=outgoing<=returning
    const angle=delta(slot.yaw,outbound?0:PI)
    const u=max(0,age-lift)
    const warpTime=max(0,min(1,(age-flight)/warp))
    sample.y=up*height
    sample.z=-(slot.z+568)*(u/burn)**2-18700*warpTime**4
    sample.yaw=slot.yaw+angle*align
    sample.bank=-sin(align*PI)*.055*angle/PI
    sample.gear=1-ease((age-.67)/1.81)
    sample.shade=(1-ease(sample.y/43))**2
    sample.thrust=ease((age+.57-min(elapsed,max(0,-outgoing)))/2.53)
    sample.warpTime=warpTime
    gate.outbound=outbound
    gate.crossing=(age-crossing)*(outbound?1:-1)
    gate.depth=(slot.z+sample.z)/k
    gate.y=floor+(sample.y+keel)/k
    sample.gate=sample.grounded||!sample.visible?null:gate
    return sample
  }
}

export function scoutStand(root,slot,route,traffic,staff,wake){
  const ship=parkedFighter(slot,wake)
  root.add(ship.root)
  const read=scoutTrip(slot,route,traffic)
  let flash
  // Two ground staff walk the edges of the stand, then clear the shoes
  // for release. They stay by the line until a hull has settled again.
  for(const s of [-1,1]){
    const x=s*(route.wing+1.64),z=s*slot.d*.57
    const check=staff.traveller(slot,'clearance'+s,[
      [x,z,0,3,'scan',-s*PI/2],[x,z-s*6.18,0,4,'inspect',-s*PI/2],
      [x,z-s*11.2,0,3,s<0?'point':'scan',-s*PI/2]
    ],0,1.15)
    const {sample,period}=check
    check.sample=(p,t)=>{
      const ship=read(t)
      if(ship.grounded&&ship.elapsed>=5&&ship.elapsed<5+period)return sample(p,ship.elapsed-5)
      sample(p,1)
      p.turnStep=null
      p.yaw=slot.yaw-s*PI/2
      const near=ship.remaining<3.4&&ship.remaining> -4||ship.returning<5
      const age=ship.elapsed
      p.action=near?'guide':ship.grounded&&age<3?'salute':
        ['scan','idle','inspect','idle','point','idle'][Math.floor((age+slot.seed%13+s*3+6)/6)%6]
      p.time=t
      return p
    }
  }
  return {slot:{...slot,lane:route.lane},craft:{update(t,marks){
    const pose=read(t)
    ship.root.visible=pose.visible
    if(pose.visible)ship.step(pose,marks)
    if(pose.visible&&pose.warpTime>0){
      flash??=warpWake(root)
      flash.update(pose.warpTime,pose.x,pose.y+ship.keel,-568,slot.z+pose.z,112)
    }else if(flash)flash.root.visible=false
    return pose.gate
  },dispose(){flash?.dispose();ship.dispose()}}}
}
