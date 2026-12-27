import {separationXZ} from './footways.js'
import {offset} from './plan.js'
import {delta,ease,mix} from './choreography.js'
import {trolleyLane,loadingMark} from './freight-lanes.js'

const {atan2,sin,cos,min,max,PI,abs}=Math
const blend=(a,b,f)=>({x:mix(a.x,b.x,f),z:mix(a.z,b.z,f)})

// Straight runs and tangent bends. Sample by metres, including the
// extra steps taken by a person on the outside of a curve. This also
// keeps the travel phase stable after a seek or a projector handoff.
export function drive(points,trail){
  const knots=[]
  let length=0,feet=0,progress=0,prev
  function add(p,yaw){
    const q={x:p.x-trail*sin(yaw),z:p.z-trail*cos(yaw)}
    if(prev){
      const step=separationXZ(q,prev),run=separationXZ(p,knots.at(-1))
      progress+=max(step,run)
      length+=run
      feet+=step
    }
    knots.push({...p,yaw,length,feet,progress})
    prev=q
  }
  const angle=(a,b)=>atan2(b.x-a.x,b.z-a.z)
  add(points[0],angle(points[0],points[1]))
  for(let i=1;i<points.length-1;i++){
    const p=points[i-1],m=points[i],q=points[i+1]
    const a=separationXZ(p,m),b=separationXZ(m,q)
    const radius=min(2.863,a*.474,b*.474)
    if(radius<.001)continue
    const entry=blend(m,p,radius/a),out=blend(m,q,radius/b)
    add(entry,angle(p,m))
    for(let j=1;j<=32;j++){
      const f=j/32,u=blend(entry,m,f),v=blend(m,out,f)
      add(blend(u,v,f),angle(u,v))
    }
  }
  add(points.at(-1),angle(points.at(-2),points.at(-1)))
  return {length,feet,progress,pose(out,time,duration,rise){
    const dt=max(0,min(duration,time)),d=min(dt,duration-dt)
    const speed=progress/(duration-rise)
    const short=d<rise?d*d*.5/rise:d-rise*.5
    const distance=dt>duration*.5?progress-short*speed:short*speed
    let lo=0,hi=knots.length-1
    while(hi>lo+1){
      const n=(lo+hi)>>1
      if(knots[n].progress<distance)lo=n
      else hi=n
    }
    const a=knots[lo],b=knots[hi],span=max(1e-8,b.progress-a.progress)
    const u=(distance-a.progress)/span
    out.x=mix(a.x,b.x,u)
    out.z=mix(a.z,b.z,u)
    out.yaw=a.yaw+delta(a.yaw,b.yaw)*u
    out.speed=min(1,d/rise)*speed
    out.turn=delta(a.yaw,b.yaw)*out.speed/span
    out.speed*=(b.feet-a.feet)/span
    out.distance=mix(a.feet,b.feet,u)
  }}
}

// An operator can turn the lift on its induction pads, but has to walk
// around the handle. Count that arc in the same absolute stride clock.
export function turnLift(out,point,yaw,sign,trail,t,period){
  const u=max(0,min(1,t/period))
  out.x=point.x
  out.z=point.z
  out.yaw=yaw+sign*PI*ease(u)
  out.turn=sign*PI*6*u*(1-u)/period
  out.speed=trail*abs(out.turn)
  out.distance=trail*PI*ease(u)
}

const stand=(p,sign)=>offset(p.base,p.s*trolleyLane,sign*loadingMark)

// Plan both directions independently. Stops on the return have their
// own gaps even if the outward leg went through without a wait.
export function rightOfWay(job,home,begin,traffic,orders,impact){
  const {lane,reverse,from,to,sa,sb,seed}=job
  const pace=home?1.266+(seed%6)*.022:1.022+.033*((seed>>>5)%6)-job.count*.019
  const via=reverse!==home?lane.via.slice().reverse():lane.via
  const a=stand(from.pad,sa),b=stand(to.pad,sb)
  const points=[home?b:a,...via,home?a:b]
  const pieces=[],events=[]
  let t=begin,foot=0
  const trail=job.trail
  function move(list,speed,rise){
    const line=drive(list,trail)
    const duration=line.progress/speed+rise
    pieces.push({line,at:t,foot,duration,rise})
    t+=duration
    foot+=line.feet
  }
  let next=[points[0]]
  for(let i=1;i<points.length;i++){
    const p=points[i]
    next.push(p)
    if(p.crossing==null)continue
    const q=points[++i]
    if(p.crossing!==q?.crossing||!traffic)return
    const at=p.crossing
    const wait=blend(p,q,.258),clear=blend(p,q,.816)
    const yaw=atan2(q.x-p.x,q.z-p.z)
    const sign=cos(yaw-p.yaw)>0?1:-1
    const duration=separationXZ(wait,clear)/1.526+.83
    move([...next,wait],pace,1.1)
    if(impact&&impact.at===at&&abs(impact.start-t)<.01){
      // Walk back to exactly this stop after restowing the cases. The
      // old gap has gone and the incident may have backed up traffic.
      pieces.push({at:t,wait:{point:wait,yaw,start:t,cross:impact.end,foot,sign}})
      t=impact.end
    }
    const gap=traffic.passage(at,t+.86,(seed+i+(home?1:0))%3!==0,{duration,orders,margin:2.76})
    if(!gap)return
    const pass=gap.pass>t+1.4&&gap.pass<gap.cross-1.7?gap.pass:undefined
    const event={at,point:wait,sign,yaw,foot,start:t,cross:gap.cross,end:gap.cross+duration,
      pass,driver:gap.driver,speed:gap.speed}
    events.push(event)
    pieces.push({at:t,wait:event})
    t=gap.cross
    move([wait,clear],1.526,.83)
    next=[clear,q]
  }
  move(next,pace,1.3)
  return {end:t,events,impact,feet:foot,pose(cart,clock){
    let i=pieces.length-1
    while(i>0&&clock<pieces[i].at)i--
    const {wait,line,at,foot,duration,rise}=pieces[i]
    if(!wait){
      line.pose(cart,clock-at,duration,rise)
      cart.distance+=foot
      return
    }
    const {point,yaw,start,cross,sign,pass,speed}=wait
    const elapsed=clock-start,left=cross-clock
    const dt=clock-pass
    const look=ease(elapsed/.46)*ease(left/.5)
    const jump=pass?ease((dt+1.05)/.78)*ease((.7-dt)/.97):0
    // One cautious step and one quicker step back. Keep the signed
    // stride phase on the reverse step so the shoes still move.
    const advance=dt<-.51
    const u=pass?max(0,min(1,advance?(dt+1.38)/.87:(.26-dt)/.77)):0
    const nudge=.82*ease(u)
    cart.x=point.x+sin(yaw)*nudge
    cart.z=point.z+cos(yaw)*nudge
    cart.yaw=yaw
    cart.distance=wait.foot+nudge
    cart.speed=.82*6*u*(1-u)/(advance?.87:.77)
    cart.turn=0
    const check=-.69+.44*sin(elapsed*1.58)
    cart.road={look:look*sign*mix(check,jump?atan2(speed*dt,3.19):0,jump),
      startle:jump,age:jump?dt:0}
  }}
}
