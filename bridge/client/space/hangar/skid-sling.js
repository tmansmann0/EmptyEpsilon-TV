import {Vector3 as V,Quaternion,Euler} from 'three'
import {ease,clamp} from './choreography.js'
import {runout} from './turnaround.js'

const {sin,cos,sqrt,atan2,hypot,max,min,ceil,PI}=Math
const up=new V(0,1,0),tick=1/90
const yaw=q=>new Euler().setFromQuaternion(q,'YXZ').y
const level=a=>new Quaternion().setFromAxisAngle(up,a)

// A pair of tugs levitate the weight, then move a sprung sling underneath.
// Solve displacements in the accelerating frame of the lifting pair. The
// same state drives both the hull and the length/angle of the tow beams.
// Store only this short transient. No dependence on frame rate or seeking.
export function slingMotion(mass,duration,command,side=1){
  const rate=sqrt(126000/max(50000,mass))
  const k=3.46*rate,c=k*.566,pendulum=2.11*rate
  const frames=[],pos=new V(),speed=new V(),heading=new V()
  let last=command(0),previous=last.clone(),bank=0,w=0
  const v=new V(),acc=new V()
  for(let i=0;i<=ceil(duration/tick);i++){
    const t=i*tick
    const target=command(t+tick)
    acc.copy(target).add(previous).addScaledVector(last,-2).multiplyScalar(1/tick**2)
    v.copy(target).sub(last).multiplyScalar(1/tick)
    // A cable can pull up but cannot push the payload into the deck.
    const support=max(-9.81,min(8.4,-pos.y*k*k-speed.y*c))
    const sway=pendulum*pendulum
    const ax=-sway*pos.x-1.67*rate*speed.x
    const az=-sway*pos.z-1.67*rate*speed.z
    const torque=side*(support*.029+(i===0?0:heading.y-acc.y)*.005)
    heading.copy(acc)
    w+=tick*(torque-2.33*rate*w-6.17*rate*rate*bank)
    bank+=tick*w
    frames.push({p:pos.clone(),bank,force:9.81+support,ax,az})
    speed.x+=(ax-acc.x)*tick
    speed.y+=(support-acc.y)*tick
    speed.z+=(az-acc.z)*tick
    pos.addScaledVector(speed,tick)
    // The feet carry the unlifted fraction of the load.
    if(target.y+pos.y<0){pos.y=-target.y;speed.y=max(-v.y,speed.y)}
    previous=last;last=target
  }
  return (t,p,q,grip=1)=>{
    const f=clamp(t/(frames.length-1)/tick)*(frames.length-1)
    const left=frames[Math.floor(f)],right=frames[ceil(f)]??left
    const u=f%1
    const lag=left.p.clone().lerp(right.p,u).multiplyScalar(grip)
    const angle=yaw(q),af=sin(angle),ar=cos(angle)
    const longitudinal=lag.x*af+lag.z*ar,sideways=lag.x*ar-lag.z*af
    const roll=(left.bank*(1-u)+right.bank*u)*grip
    // Two pick-up points prevent uncontrolled rotation. The small
    // mismatch at lift-off decays under the roll damper.
    const bank=roll-.057*sideways,pitch=.055*longitudinal
    const canTilt=min(1,max(0,command(t).y+lag.y)/max(.001,24*absAngle(pitch,bank)))
    q.multiply(new Quaternion().setFromEuler(new Euler(pitch*canTilt,0,bank*canTilt,'YXZ')))
    const force=(1-u)*left.force+u*right.force
    const pull=new V((left.ax*(1-u)+right.ax*u)*.61,0,(left.az*(1-u)+right.az*u)*.61)
    pull.multiplyScalar(grip).sub(lag)
    p.add(lag)
    return {p,q,sling:{pull,lag,force,heading:level(angle)}}
  }
}
function absAngle(x,z){return Math.abs(x)+Math.abs(z)}

// A disabled ship is moved clear in stages. Prove that the lift holds,
// take the slack off both sides, climb, then accelerate toward the gate.
// It remains on the line all the way to the off-station recovery lane.
export function outboundTow(slot,body,mass){
  const scale=slot.z>=260?1.3:1
  const stop={x:slot.x,depth:slot.z,keel:body.keel,yaw:slot.yaw,classicModel:slot.classicModel}
  const cruise=runout(stop,7.1,true,scale,slot.lane)
  const start=body.p.clone()
  const clearance=cruise.y+body.keel-start.y
  const weight=sqrt(mass/126000)
  const hoist=3.93,rise=max(8.94,9.43*weight)
  const course=hoist+rise*.54
  const dx=cruise.x-slot.x-start.x
  const sideTime=max(6.18,sqrt(Math.abs(dx)*1.04))
  const dz=slot.z+start.z+486
  const seconds=max(sideTime+1.56,sqrt(2*max(1,dz)/4.91))
  const warp=course+seconds,gate=course+seconds*sqrt(max(0,1-486/dz))
  const end=warp+1.35
  const ready=course+sideTime+1.28
  const command=t=>{
    const u=max(0,(t-course)/seconds)
    const lift=2.14*ease((t-.39)/1.69)+(clearance-2.14)*ease((t-hoist)/rise)
    return new V(dx*ease((t-course)/sideTime),lift,-dz*u*u)
  }
  const flex=slingMotion(mass,ready,command,slot.lane===2?-1:1)
  function sample(t){
    const warpTime=clamp((t-warp)/1.35)
    const p=command(t).add(start)
    if(t>warp)p.z-=22300*warpTime**3
    const yawAngle=yaw(body.q)
    const twist=atan2(-sin(yawAngle),cos(yawAngle))
    const q=body.q.clone().slerp(level(yawAngle),ease((t-2.5)/2.52))
    q.premultiply(level(twist*ease((t-course+1.27)/sideTime)))
    return {...flex(t,p,q,ease((ready-t)/1.23)),keel:body.keel,short:body.short,
      warpTime,crossing:t-gate,gear:1-ease((t-hoist)/3.61)}
  }
  return {end,gate,warp,course,ready,sample}
}
