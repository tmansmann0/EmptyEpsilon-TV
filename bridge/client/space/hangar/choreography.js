import {counterPose} from './counter.js'
// Positions are metres on the service deck, with +Z toward the observer.
// A track is a function of station time. No frame counters or completion
// callbacks: a projector which joins during a handoff sees the same parcel.
const {atan2,hypot,max,min}=Math
const gait={stroll:.72,walk:1.15,hurry:1.65,run:2.8,haul:1.15,serve:1.15,push:1.15}
export const strideTime=(name,metres)=>metres/(gait[name]??1.15)
export const clamp=t=>max(0,min(t,1))
export const ease=t=>(t=clamp(t),t*t*(3-2*t))
export const mix=(a,b,t)=>a+(b-a)*t
export const towards=(x,z)=>atan2(x,z)
export const face=(a,b)=>atan2(b[0]-a[0],b[1]-a[1])
export const delta=(a,b)=>atan2(Math.sin(b-a),Math.cos(b-a))

// Approximate vertical travel of the hips and the reach of the arms
// (metres). A nod can give way quickly, lowering a case or getting off
// the deck takes longer. These describe clips, never individual rigs.
const drop={stoop:.49,kneel:.51,lean:.08,perch:.42,eat:.42,lounge:.79,crossleg:.79}
const reach={point:.72,inspect:.49,scan:.53,chat:.41,shrug:.57,hug:.69,laugh:.48,
  cheer:1.12,guide:1.07,wave:1.04,greet:.95,applaud:1.44,camera:.92,selfie:.94,
  repair:.62,drink:.69,show:.56,stoop:.54,stretch:.34,pose:.66,panic:.93}
const loaded=new Set(['haul','carry','push','serve','tray'])

// Sample either side of the cut from the same station clock. Callers
// can seek into the middle of a gesture without having rendered it yet.
export function transition(p,from,fromTime,elapsed,span,angle=0,speed=0){
  const to=p.action
  p.from=from
  p.fromTime=fromTime
  if(elapsed>=1.12||!from||!(span>0)){
    p.blend=1
    return
  }
  const height=Math.abs((drop[from]??0)-(drop[to]??0))
  const arm=max(reach[from]??0,reach[to]??0)
  const weight=(loaded.has(from)||loaded.has(to)) ? .101 : 0
  const turn=min(.16,.079*Math.abs(angle))
  const pace=max(speed,gait[to]??0,gait[from]??0)
  // On takeoff, cover at most the first part of one stride in the
  // blend. A heavy load still has to get its feet moving on time.
  const gaitLimit=pace?max(.19,.49/pace):1.12
  const length=.271+height*.72+arm*.28+weight+turn
  p.blend=ease(elapsed/min(span,max(gaitLimit,height*.79),length))
}

export function turningTime(angle,stepping=false){
  return stepping?.15+.214*Math.abs(angle):.2+.335*Math.abs(angle)
}

function locate(list,t) {
  let lo=0,hi=list.length
  while(lo+1<hi) {
    const mid=(lo+hi)>>1
    if(list[mid].at<=t)lo=mid
    else hi=mid
  }
  return lo
}

// Timed cues for staff who stay at their posts. Keep the actor's own
// clock running through the seam, even for a shift interrupted by a guest.
export function routine(cues,period){
  const list=[]
  for(const [at,action] of cues){
    if(list.at(-1)?.action!==action)list.push({at,action})
  }
  if(period&&list.length>1&&list[0].action===list.at(-1).action)list.shift()
  for(let i=0;i<list.length;i++){
    const cue=list[i],before=list[i-1]??(period?list.at(-1):cue)
    cue.from=before.action
    cue.before=cue.at-before.at+(i===0&&period?period:0)
    cue.span=(list[i+1]?.at??(period?list[0].at+period:Infinity))-cue.at
  }
  return (body,t)=>{
    if(period)t-=Math.floor((t-list[0].at)/period)*period
    const cue=list[locate(list,t)],age=t-cue.at
    body.action=cue.action
    const before=gestureTime(cue.from,cue.before+age,body.time)
    body.time=gestureTime(cue.action,age,body.time)
    transition(body,cue.from,before,age,cue.span)
    return body
  }
}

// These clips start from rest. Starting them on station time would
// skip their wind-up and cut directly to the overhead part of a clap.
export function gestureTime(action,age,clock){
  return action==='applaud'||action==='cheer'||action==='greet'||action==='wave'?age:clock
}

// Short acceleration ramps keep a long walk at a steady stride. Turns
// happen at the beginning of a walk and ease into the next piece of work.
function stride(t,d,ramp) {
  if(t<=0)return 0
  if(t>=d)return 1
  const u=min(t,d-t)
  if(u<ramp) {
    const end=u*u/(2*ramp*(d-ramp))
    return t<d/2?end:1-end
  }
  return (t-ramp*.5)/(d-ramp)
}

export function movement(home,role='idle') {
  const [x,z,yaw=0,y=0]=home
  const pieces=[]
  let at=0,last={x,z,y,yaw,action:role,at:0,end:0,distance:0}
  const start=last
  function append(d,x,z,yaw,y,action,ramp,timed=false) {
    if(d<.0001)return path
    const step=hypot(last.x-x,last.z-z,last.y-y)
    const next={at,end:at+d,x,z,y,yaw,action,ramp,distance:last.distance+step}
    // A long stationary pivot can start during a preceding pause. Keep
    // the destination, contact cues and time spent on the next job fixed.
    if(!timed&&!last.ramp&&!last.counter&&last.action==='idle'&&last.end-last.at>1.3&&
      !ramp&&!drop[action]&&Math.abs(delta(last.yaw,yaw))>1.48)
      next.lead=min(.56,(last.end-last.at)*.38)
    at=next.end
    pieces.push(next)
    last=next
    return path
  }
  const path={
    pieces,home,start,
    get at(){return at},get end(){return last},
    hold(d,action='idle',heading=last.yaw) {
      const a=Array.isArray(heading)?face([last.x,last.z],heading):heading
      return append(d,last.x,last.z,a,last.y,action,0)
    },
    // An explicitly timed pivot has its own foot contacts and heading
    // sampler. Anticipating it here would start the turn twice.
    timedTurn(d,action,heading){
      return append(d,last.x,last.z,heading,last.y,action,0,true)
    },
    until(t,action,heading){return path.hold(t-at,action,heading)},
    go(x,z,action='walk',speed=action==='run'?2.8:1.15,y=0) {
      const dx=x-last.x,dz=z-last.z,len=hypot(dx,dz,last.y-y)
      if(len<.001)return path
      const yaw=atan2(dx,dz),dt=len/speed
      const ramp=min(dt*.5,action==='run'?.135:.188)
      return append(dt+ramp,x,z,yaw,y,action,ramp)
    },
    back(action='walk') {
      return path.go(x,z,action,undefined,y).hold(.6,role,yaw)
    },
    pose(t,out={}) {
      const i=locate(pieces,t),b=pieces[i]??start,a=pieces[i-1]??start
      const dt=t-b.at,span=b.end-b.at
      const f=b.ramp?stride(dt,span,b.ramp):1
      const next=pieces[i+1]
      const ahead=next?.lead&&t>=b.end-next.lead
      const current=ahead?b:a,target=ahead?next:b
      const angle=delta(current.yaw,target.yaw)
      const lead=target.lead??0
      const duration=target.end-target.at+lead-(ahead?0:(next?.lead??0))
      const pivot=clamp((t-target.at+lead)/min(turningTime(angle,!!target.ramp),duration||1))
      out.x=mix(a.x,b.x,f)
      out.z=mix(a.z,b.z,f)
      out.y=mix(a.y,b.y,f)
      out.yaw=current.yaw+angle*ease(pivot)
      out.distance=mix(a.distance,b.distance,f)
      out.speed=b.ramp?(b.distance-a.distance)/(span-b.ramp)*clamp(min(dt,span-dt)/b.ramp):0
      // The walk and the loaded walk are authored at 1.15 m/s. Sample by
      // distance so the feet don't skip a step at a corner or on a ramp.
      out.seconds=b.ramp?strideTime(b.action,out.distance):max(0,dt)
      out.action=b.action
      const before=a.ramp?strideTime(a.action,out.distance):max(0,t-a.at)
      const speed=b.ramp?(b.distance-a.distance)/(span-b.ramp):0
      transition(out,a.action,before,dt,span,ahead?0:angle,speed)
      if(b.ramp&&a.ramp&&a.action===b.action)out.blend=1
      out.counter=out.turnStep=null
      if(b.counter)counterPose(out,b.counter,b.ramp?f:clamp(dt/span))
      else if(!b.ramp&&pivot<1&&Math.abs(angle)>.48&&!drop[b.action]&&!drop[a.action])
        out.turnStep={angle,progress:pivot,footfalls:max(2,Math.ceil(Math.abs(angle)/.71)),
          // A loaded walk can end with the feet nearly a stride apart.
          // Give the last boot time to come in before planting the pivot.
          settle:current.ramp?min(.52,.2/min(turningTime(angle,false),duration)):.12}
      return out
    },
  }
  return path
}

export function cue(value=0) {
  const keys=[{at:-1,value}]
  const channel={
    keys,
    set(at,value,duration=0) {
      const from=channel.at(at)
      while(keys.length>1 && keys.at(-1).at>=at)keys.pop()
      if(duration>0)keys.push({at,value:from})
      keys.push({at:at+duration,value,fade:duration>0})
      return channel
    },
    pulse(at,duration,fade=.45,level=1) {
      return channel.set(at,level,fade).set(at+duration,0,fade)
    },
    at(t) {
      const i=locate(keys,t),a=keys[i],b=keys[i+1]
      return b?.fade?mix(a.value,b.value,ease((t-a.at)/(b.at-a.at))):a.value
    },
  }
  return channel
}

export function join(...actors) {
  const at=max(...actors.map(a=>a.at))
  for(const actor of actors)actor.until(at)
  return at
}

// Wait for both approaches to finish. The palms meet 1.45 s into the
// exchange even if the actors covered different distances or changed pace.
export function exchange(giver,receiver,seconds) {
  const at=join(giver,receiver)
  giver.hold(seconds,'handoff',[receiver.end.x,receiver.end.z])
  receiver.hold(seconds,'receive',[giver.end.x,giver.end.z])
  return at
}

// One turntable job and two independent, overlapping errands. Joining
// timelines explicitly prevents a tool arriving before its operator.
export function sheet(job,crew) {
  const cast={},lights={},events=[]
  return {
    job,crew,cast,lights,events,
    actor(id,home,role){return cast[id]=movement(home,role)},
    light(name){return lights[name]??=cue()},
    mark(name,at,who){events.push({name,at,who})},
    read(name,t){return lights[name]?.at(t)??0},
  }
}
