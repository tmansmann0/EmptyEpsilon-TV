import {airframe} from './skid-airframes.js'
import {Vector3 as V,Quaternion as Q,Euler} from 'three'
import {seedOf,randomUnit} from '../../hangar-traffic.js'
import {hullSize} from '../../hangars.js'
import {floor,unit} from './parking.js'
import {runout} from './turnaround.js'
import {musterStart} from './skid-shift.js'
import {crossingPlan} from './skid-traffic.js'
import {skidSteps} from './skid-dynamics.js'
import {recoverySteps} from './skid-recovery.js'
import {crossingCrew,emergencySteps} from './skid-emergency.js'
import {prepareDispatch} from './skid-dispatch.js'
import {serviceOrder} from './skid-service.js'

const {PI,abs,sin,cos,min,max}=Math
const lossAge=6.85,lead=13.7
const limit=t=>min(1,max(0,t))
const ease=t=>limit(t)**2*(3-2*limit(t))
const turn=(a,b,t)=>a+Math.atan2(sin(b-a),cos(b-a))*ease(t)
const hermite=(a,da,b,db,h,u)=>a+(b-a)*ease(u)+h*u*(1-u)*(da*(1-u)-db*u)
const yawOf=q=>new Euler().setFromQuaternion(q,'YXZ').y
const rotation=(pitch,yaw,roll)=>new Q().setFromEuler(new Euler(pitch,yaw,roll,'YXZ'))

// Survey the two open fan-shaped runoffs. Only use them if the expected
// neighbour is actually assigned. A vacancy or a different plan is never
// filled with an invisible crash target. Neither lane traverses a player bay.
export function skidNeighbours(plan,traffic){
  const pairs=new Map()
  if(traffic?.mode!=='transit'||traffic.limit<60)return pairs
  for(const slot of plan.ships){
    if(slot.type!=='express'||slot.lane===1)continue
    const port=slot.lane===2
    const model=port?'WespeScout':'AdlerLongRangeScout'
    const neighbour=plan.ships.find(o=>o.type===model&&
      abs(o.x-slot.x-(port?-56:54))<3&&abs(o.z-slot.z-(port?49:38))<(port?6:2)&&
      abs(o.yaw-(port?38:160)*PI/180)<.01)
    if(neighbour)pairs.set(slot,neighbour)
  }
  return pairs
}

// Scatter initial conditions, not outcomes. A little less braking or a
// different yaw rate on the same inbound run can use up all the clearance.
export function lossConditions(slot,target,key){
  const rng={seed:key},u=()=>randomUnit(rng),j=()=>2*u()-1
  const port=slot.lane===2,compact=slot.z<260
  const fault=(key>>>14)%5,roll=(key&1)?1:-1
  // A late cutout in the open hall can leave the approach jets on.
  // Keep extreme stress-test speeds confined to the isolated replay.
  const hot=!compact&&(key&7)===6
  // A healthy locked undercarriage also gets slower near misses.
  const overrun=fault===1?0:compact?2.2:3.1
  const speed=(compact?47:port?68:65.8)+(compact?2.35:4.6)*j()+overrun+(hot?9+((key>>>18)&3):0)
  const thruster=((key&7)===1||hot)?((key>>>8)&1?1:-1):0
  const bank=roll*(.07+.094*u()),pitch=.046*j()
  // Load state changes both inertia and the number of hand lines.
  const load=(key>>>9)%9
  const {extraMass,engineScale}=airframe(slot)
  const mass=extraMass+(load===0||load===7?92300:load===2||load===6?109000:load===8?146500:126000)+4900*j()
  // An overrun in the orbital hall has more than a hundred metres
  // of apron. The carrier's short strip uses a smaller approach speed.
  // The direction is the course at failure, not a line to a hit point.
  const origin=compact?(port?[-26,-33,-21]:[-6,-33,38]):
    port?[-32,-119,-10]:[-50,-73,43]
  const rated=34,weak=4.3+2.7*u()
  const limits=[
    [weak,weak,rated,rated],
    [rated,rated,rated,rated],
    roll>0?[weak,rated,weak,rated]:[rated,weak,rated,weak],
    [weak,weak,weak,weak],
    [weak,weak,rated,rated]
  ][fault]
  const jets={ignition:(compact?.14:.38)+.085*j(),thrust:engineScale*(compact?1890000:1520000)+40000*j(),
    bias:.12*j(),seconds:3.25}
  // Even at the stop the deceleration governor caps jet acceleration
  // on a lightly laden scout. The same motor at a full freighter's
  // setting would otherwise put a light ship down far short of the apron.
  const limit=compact?15.4:12.25
  jets.thrust=min(jets.thrust,limit*mass)
  return {x:origin[0]+.9*j(),z:origin[1]+1.5*j(),height:(compact?6.7:9)+.88*j(),
    speed,thruster,course:(origin[2]+1.71*j())*PI/180,sink:9.2+2.07*j(),
    bank,pitch,slip:.082*j(),spin:.092*j(),rollRate:roll*(.041+.08*u()),
    pitchRate:fault===2?.03:-.087+.043*j(),maxTime:hot||thruster||extraMass?34:20,limits,mu:.65+.027*j(),
    crossing:crossingPlan(slot,key),parkedMass:port?162000:332000,brake:.79+.045*j(),mass,brakes:jets}
}

// Times in this module are relative to a lane's timetable. GM bookings
// go over the wire in mission seconds, so all projectors see the same run.
export function runway(timetable,turn){
  const {schedule,total}=timetable,n=schedule.length
  const start=i=>Math.floor(i/n)*total+schedule[i%n].start
  const at=start(turn)-lossAge
  const windows=Array.from({length:9},(_,j)=>{
    const i=turn+j+1
    return start(i)+schedule[i%n].stay-at
  })
  return {at,windows}
}

export function skidWatch(slot,target,traffic,timetable,options){
  const {schedule,total}=timetable
  const staffed=options?.hands!==0&&crossingCrew(options?.crew)
  // The last party must be clear before the next one leaves the door.
  const changeover=staffed?musterStart-2:-38
  // At most one failure per eighty scheduled turns on each affected
  // lane. Keep up to nine following departures clear for a recovery.
  function incident(round,peek=false){
    const key=seedOf(traffic.seed,round,slot.seed,'brake circuit')
    // Even departures cycle the paint but preserve this stand’s airframe
    // and its landing gear through an incident and the subsequent tow.
    const first=((round+slot.lane/2+(traffic.seed&1))&1)?42:2
    const i=first+2*((key>>>6)%16)
    const at=round*total+schedule[i].start-lossAge
    if(peek)return at
    const windows=schedule.slice(i+1,i+10).map(next=>round*total+next.start+next.stay-at)
    const leave=windows.at(-1)
    const initial=lossConditions(slot,target,key)
    const event={key,at,i,leave,windows,initial,round}
    event.steps=planArrival(event)
    return event
  }
  const shift=slot.seed%93-traffic.at
  let booking,scheduled
  function directed(t){
    const cue=traffic.events?.find(e=>e.lane===slot.lane&&e.start<=t-shift&&t-shift<e.until)
    if(!cue)return
    if(booking?.at!==cue.at||booking.key!==cue.key||booking.start!==cue.start){
      const {key,turn}=cue,{at,windows}=runway(timetable,turn)
      const initial=lossConditions(slot,target,key)
      // Do not materialize a crossing party halfway across the runway.
      if(cue.start>cue.at+musterStart)initial.crossing=null
      scheduled={key,at,i:(turn-turn%2)%schedule.length,leave:windows.at(-1),windows,initial,
        round:Math.floor(turn/schedule.length),deadline:cue.until+shift}
      scheduled.steps=planArrival(scheduled)
      booking=cue
    }
    return scheduled
  }
  function replaced(e){
    return !e.deadline&&traffic.events?.some(c=>c.lane===slot.lane&&c.replaces===e.round)
  }
  // Called only when the GM is booking another arrival after an existing
  // accident. Wait for the actual medevac and workshop to clear the lane.
  function releaseAt(round){
    const e=incident(round)
    prepare(e)
    return max(e.until,e.at+responseEnd(e))
  }
  function responseEnd(e){
    return max(e.leave+42,e.emergency?.shiftEnd??0,e.response?.dispatch?.finish??0,e.leave+(e.service?.finish??0))
  }
  let current,previous
  function select(index){
    if(current?.round!==index){
      const candidate=previous?.round===index?previous:null
      previous=current?.round===index-1?current:null
      current=candidate??incident(index)
    }
    return current
  }
  function* planArrival(event){
    event.solve=yield* skidSteps(slot,target,event.initial)
    yield
    event.response=yield* recoverySteps(event,slot,target,options)
    yield
    yield* emergencySteps(event,slot,target,options)
    const {at,windows}=event
    const extra=max(0,(event.response.flight?.end??0)-timetable.flight)
    event.leave=min(event.leave-extra,event.response.ready+1.85)
    const reserved=windows.find(t=>t>=event.leave+extra)??windows.at(-1)
    event.until=at+reserved+timetable.flight
    yield
    event.service=serviceOrder(event,slot,target,{...options,
      budget:(event.deadline??incident(event.round+1,true)+changeover)-at-event.leave})
    yield
    prepareDispatch(event)
  }
  function prepare(event,warmAt){
    if(!event.steps)return
    // The staff and ship sample this same clock. Spend the time budget
    // only once. Each yield leaves all simulation state in the iterator.
    const warm=warmAt!==undefined
    if(warm&&abs(event.warmed-warmAt)<1e-7)return
    event.warmed=warmAt
    const deadline=warm?performance.now()+1.25:Infinity
    do{
      if(event.steps.next().done){event.steps=null;return}
    }while(!warm||performance.now()<deadline)
  }
  function read(t){
    const e=directed(t)??select(Math.floor(t/total)),age=t-e.at
    if(replaced(e)||age< -53||age>e.leave+(e.response?.flight?.end??timetable.flight))return
    // Spread the narrow phase over idle frames before the final approach.
    // Seeking directly to contact or reconnecting catches up in one call.
    prepare(e,age< -7?t:undefined)
    if(age<lossAge-lead||age>e.leave+(e.response?.flight?.end??timetable.flight))return
    return {...e,age}
  }
  // A long service order belongs to the neighbour alone. Keep the
  // express timetable free, even across a shift boundary or reconnect.
  function ongoing(t){
    const index=Math.floor(t/total)
    let e=directed(t)??select(index)
    if(t<e.at){
      if(e.deadline)return
      if(t>e.at+changeover||index<1)return
      if(!previous){
        if(t-incident(index-1,true)>total*2)return
        previous=incident(index-1)
      }
      e=previous
    }
    const age=t-e.at
    if(replaced(e)||age<0||age>total*2||!e.solve&&age<32)return
    prepare(e)
    if(age<e.leave||age>responseEnd(e))return
    return {...e,age}
  }
  // The ground crew can come on duty before a solver is needed.
  // This must not take a flying slot away from normal traffic.
  function muster(t){
    if(!staffed)return
    const e=directed(t)??select(Math.floor(t/total)),age=t-e.at
    if(!replaced(e)&&age>=musterStart&&age<0&&e.initial.crossing)return {initial:e.initial,age,key:e.key}
  }
  function closed(t){
    const e=directed(t)??current
    return !!e&&!replaced(e)&&t>e.at+e.leave+(e.response?.flight?.end??timetable.flight)&&t<e.until
  }
  return {read,incident,ongoing,muster,closed,releaseAt}
}

function asPose(body,slot){
  const {p,q,keel}=body
  const base=new V(0,-keel,0).applyQuaternion(q).add(p)
  const shade=1-ease((p.y-keel)/23)
  return {x:base.x+slot.x,y:base.y,z:base.z,q,yaw:yawOf(q),
    gear:1,thrust:0,warpTime:0,shade,short:body.short}
}

// Join the standard traffic route at its actual speed. Only the powered
// portion is steered. At flameout position, attitude, linear and angular
// velocity hand over to the six degree of freedom solve.
function approach(event,slot,stop,scale){
  const {age,initial}=event,h=lead-lossAge,u=limit(1+age/h)
  const show=a=>runout(stop,a,false,scale,slot.lane)
  const pose=show(lead),ds=.001,first=show(lead-ds)
  const launch=event.solve.sample(0).a,at=launch.p,v=launch.v
  const x=hermite(pose.x-slot.x,(first.x-pose.x)/ds,at.x,v.x,h,u)
  const z=hermite(pose.z,(first.z-pose.z)/ds,at.z,v.z,h,u)
  // Hold a little extra height over the carrier's short outer row while
  // the pilot still has lift. The final sink rate at loss is unchanged.
  const high=slot.z<260?3.3*ease((u-.39)/.44)*ease(-age/1.02):0
  const y=hermite(pose.y+stop.keel,0,at.y,v.y,h,u)+high
  const trim=ease((u-.63)/.37)
  const vx=(6*u*(1-u)/h)*(at.x-pose.x+slot.x)+v.x*(3*u*u-2*u)
  const vz=(6*u*(1-u)/h)*(at.z-pose.z)+(first.z-pose.z)/ds*(3*u*u-4*u+1)+v.z*(3*u*u-2*u)
  const drift=Math.atan2(vx,vz)
  const rates=event.solve.failure??initial
  const yaw=PI+drift+(initial.course+initial.slip+age*rates.spin-drift)*trim
  const pitch=-.129*sin(u*PI)**2+trim*(initial.pitch+age*rates.pitchRate)
  const bank=trim*(rates.bank+age*rates.rollRate)+.17*sin(u*PI*2)*sin(u*PI)
  const body={q:rotation(pitch,yaw,bank),p:new V(x,y,z),keel:stop.keel}
  const out=asPose(body,slot),gate=pose.gate
  gate.x=(slot.x+x)*unit/scale
  gate.y=floor+y*unit/scale
  gate.depth=(stop.depth+z)*unit/scale
  out.gate=gate
  out.gear=ease((u-.57)/.32)
  out.thrust=(1-.7*trim)*(1-ease((u-.94)/.06))
  return out
}

// After the hold, lift straight up clear of the other wing before
// turning. Rejoin the next outbound flight above the occupied stands.
function depart(body,t,slot,stop,scale){
  const show=a=>runout(stop,a,true,scale,slot.lane)
  const end=7.65
  if(t>=end)return show(t)
  const target=show(end),ds=.001,after=show(end+ds)
  const start=body.p,u=limit((t-.62)/(end-.62)),v=limit((t-2.54)/(end-2.54))
  const z=hermite(start.z,0,target.z,(after.z-target.z)/ds,end-2.54,v)
  const p=new V(start.x+(target.x-slot.x-start.x)*ease(v),
    start.y+(target.y+stop.keel-start.y)*ease(u),z)
  const yaw=turn(yawOf(body.q),0,v)
  const q=body.q.clone().slerp(rotation(0,yaw,-.105*sin(v*PI)**2),ease(u*3))
  const out=asPose({q,p,keel:stop.keel,short:body.short},slot)
  out.gear=1-ease((t-1.7)/1.61)
  out.thrust=ease(t/1.75)
  return out
}

function towPose(flight,t,slot,stop,scale){
  const body=flight.sample(t),pose=asPose(body,slot)
  const {warpTime,gear,sling,crossing}=body
  pose.gear=gear
  pose.sling=sling
  pose.warpTime=warpTime
  pose.stretch=1+warpTime**3*13
  pose.gate={x:pose.x*unit/scale,y:floor+body.p.y*unit/scale,depth:(stop.depth+pose.z)*unit/scale,
    radius:.26,outbound:true,crossing,classicModel:stop.classicModel}
  return pose
}

export function incidentPose(event,slot,target,stop,scale){
  const {age,leave,solve}=event
  const {a,b}=event.response?.sample(age)??solve.sample(age)
  const off=age-leave
  const active=age<0?approach(event,slot,stop,scale):
    off>0&&event.response?.flight?towPose(event.response.flight,off,slot,stop,scale):
    off>0?depart(a,off,slot,stop,scale):asPose(a,slot)
  if(event.response?.tow&&off>=0)active.thrust=0
  if(event.service&&off>4){
    Object.assign(b,event.service.tow.pose(off))
  }else if(solve.impacts.length&&off>4){
    // The second pilot can only re-seat after the disabled ship clears.
    const u=ease((off-5.3)/4.1)
    b.p.lerp(new V(target.x-slot.x,b.keel,target.z-slot.z),u)
    b.p.y+=.91*ease((off-4)/1.43)*(1-ease((off-9.4)/1.78))
    b.q.slerp(rotation(0,target.yaw,0),u)
  }
  if(solve.parts)for(const piece of solve.parts){
    if(piece.kind!=='shoe'||piece.time>age)continue
    const replacement=event.response?.rig?.jobs.find(j=>j.index===piece.index)
    if(!replacement||age<replacement.finish)active.broken=(active.broken||0)|(1<<piece.index)
  }
  const parked=asPose(b,slot)
  parked.gear=1
  return {active,parked}
}
