import {counterPose} from './counter.js'
// Positions are metres on the service deck, with +Z toward the observer.
// A track is a function of station time. No frame counters or completion
// callbacks: a projector which joins during a handoff sees the same parcel.
const {atan2,hypot,max,min}=Math
const gait={stroll:.72,walk:1.15,hurry:1.65,run:2.8}
export const clamp=t=>max(0,min(t,1))
export const ease=t=>(t=clamp(t),t*t*(3-2*t))
export const mix=(a,b,t)=>a+(b-a)*t
export const towards=(x,z)=>atan2(x,z)
export const face=(a,b)=>atan2(b[0]-a[0],b[1]-a[1])
export const delta=(a,b)=>atan2(Math.sin(b-a),Math.cos(b-a))

function locate(list,t) {
  let lo=0,hi=list.length
  while(lo+1<hi) {
    const mid=(lo+hi)>>1
    if(list[mid].at<=t)lo=mid
    else hi=mid
  }
  return lo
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
  function append(d,x,z,yaw,y,action,ramp) {
    if(d<.0001)return path
    const step=hypot(last.x-x,last.z-z,last.y-y)
    const next={at,end:at+d,x,z,y,yaw,action,ramp,distance:last.distance+step}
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
      const turn=ease(dt/min(.48,span||1))
      out.x=mix(a.x,b.x,f)
      out.z=mix(a.z,b.z,f)
      out.y=mix(a.y,b.y,f)
      out.yaw=a.yaw+delta(a.yaw,b.yaw)*turn
      out.distance=mix(a.distance,b.distance,f)
      out.speed=b.ramp?(b.distance-a.distance)/(span-b.ramp)*clamp(min(dt,span-dt)/b.ramp):0
      // The walk and the loaded walk are authored at 1.15 m/s. Sample by
      // distance so the feet don't skip a step at a corner or on a ramp.
      out.seconds=b.ramp?out.distance/(gait[b.action]??1.15):max(0,dt)
      out.fromTime=a.ramp?a.distance/(gait[a.action]??1.15):max(0,t-a.at)
      out.action=b.action
      out.from=a.action
      out.blend=b.ramp&&a.action===b.action?1:ease(dt/min(.32,span||1))
      out.counter=out.turnStep=null
      if(b.counter)counterPose(out,b.counter,b.ramp?f:clamp(dt/span))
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
