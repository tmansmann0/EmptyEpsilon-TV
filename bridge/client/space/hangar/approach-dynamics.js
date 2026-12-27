// All dynamics use metres, kg, seconds and an inertial frame fixed to the
// deck. The service track converts to gate units only at the scene boundary.
import { Euler,Quaternion,Vector3 } from 'three'
import { hullSize } from '../../hangars.js'
import { serviceX } from '../../hangar-traffic.js'
import { clamp,ease } from './choreography.js'

const {max,min,PI}=Math
const vec=(x,y,z)=>new Vector3(x,y,z)
const ramp=(t,a,b)=>ease((t-a)/(b-a))
const step=1/240
export const recoverySeconds=3.75
export const arrestor=[8.554,2.282,1.25]
export const locker={x:9.634,y:1.249,z:4.765}
// Lift-fan exits, in the same local metres as the ferry's fan washes.
export const fans=[[7.891,2.912,-19.88],[13.61,2.912,13.83]]
export const tenderCG=10.9
const cache=new WeakMap()

// Flight masses are estimates. The catalogue specifies sizes, not loading.
// Treat the ship as an ellipsoid with a less dense outer fairing. The ferry
// origin is its landing plane, so the centre of mass is above the origin.
function body(e,ferry=false){
  const {k,sign:s,kind}=e
  const {wing,roof,keel,nose,tail}=hullSize({classicModel:e.model,radius:e.radius})
  const a=ferry?19.575:wing*100,b=ferry?10.9:(roof+keel)*50,c=ferry?29.56:(nose+tail)*50
  const cargo=e.model.startsWith('transport')
  const density=ferry?33:cargo?27+e.freight*20:22+e.freight*6
  const mass=4*PI/3*a*b*c*density
  // Reaction wheels in the guideway oppose cross-lane yaw first. The
  // effective moments include those flywheels until the recovery turn.
  const inertia=vec((b*b+c*c)*3,(a*a+c*c)*22,(a*a+b*b)*5.4).multiplyScalar(mass/5)
  const offset=vec(0,ferry?tenderCG:0,0)
  const local=ferry?e.ferryTip:kind==='catch'?e.roof:e.tip
  const arm=vec(...local).multiplyScalar(1/k).sub(offset)
  // Store moments relative to the attitude *at contact*, when the inbound
  // craft is pointing towards +Z and the tender is pointing towards -Z.
  if(!ferry){arm.x*=-1;arm.z*=-1}
  const x=ferry?e.contact[0]-e.ferryTip[0]:s*e.x
  const y=ferry?e.contact[1]-e.ferryTip[1]:e.y
  const z=ferry?e.contact[2]-e.ferryTip[2]:e.z
  const p=vec(x,y,z).multiplyScalar(1/k).add(offset)
  const velocity=ferry?vec(-s*e.ferryIn,e.ferryClimb,-e.ferrySpeed):vec(s*e.side,e.climb,e.residual/k)
  return {p,velocity,offset,arm,mass,inertia,q:new Quaternion(),spin:vec(),rate:vec(),
    inv:new Quaternion(),increment:new Quaternion(),turn:new Euler(),temp:vec(),r:vec(),v:vec(),
    burn:vec(),control:0,power:0,trim:vec(),maxThrust:(ferry?61:78)*(300000/mass)**.074}
}

function inverseMoment(b,v,out){
  return out.copy(v).applyQuaternion(b.inv).divide(b.inertia).applyQuaternion(b.q)
}
function impactPoint(b){
  const lever=b.arm.clone().applyQuaternion(b.q)
  const velocity=vec().crossVectors(b.rate,lever).add(b.velocity)
  return {lever,point:b.p.clone().add(lever),velocity}
}
function apply(b,arm,impulse){
  b.velocity.addScaledVector(impulse,1/b.mass)
  b.spin.add(vec().crossVectors(arm,impulse))
}
function compliance(b,r,n){
  const torque=vec().crossVectors(r,n)
  return 1/b.mass+torque.dot(inverseMoment(b,torque,vec()))
}

// Normal force is a unilateral spring-damper. A steel wing has a shorter
// compression stroke than the wall's replaceable sandwich pads. Friction
// opposes slip in the tangent plane, limited both by normal load and by the
// impulse needed to bring the sliding surfaces to rest.
function touch(f,a,b,t,dt){
  const A=impactPoint(a),B=b?impactPoint(b):null
  const compression=A.point.clone().sub(B?.point??f.wall).dot(f.normal)
  const relative=A.velocity.clone()
  if(B)relative.sub(B.velocity)
  const closing=relative.dot(f.normal)
  if(compression<-.00001)return
  const effective=1/(compliance(a,A.lever,f.normal)+(b?compliance(b,B.lever,f.normal):0))
  const push=effective*(f.stiffness*max(0,compression)+f.damping*closing)
  if(push<=0){
    f.contactDone=true
    return
  }
  const tangent=relative.addScaledVector(f.normal,-closing)
  const speed=tangent.length()
  tangent.normalize()
  const sliding=compliance(a,A.lever,tangent)+(b?compliance(b,B.lever,tangent):0)
  const shear=min(f.friction*push,speed/(dt*sliding))
  const impulse=f.normal.clone().multiplyScalar(-push*dt)
  impulse.addScaledVector(tangent,-shear*dt)
  apply(a,A.lever,impulse)
  if(b)apply(b,B.lever,impulse.clone().negate())
  f.impulse.add(impulse)
  f.heat+=shear*speed*dt
  f.peak=max(f.peak,push)
  f.work+=max(0,push*closing*dt)
  f.contactEnd=t+dt
  f.pressure=push
  const location=A.point
  if(B)location.lerp(B.point,.5)
  f.rub.push({t,location,velocity:A.velocity,force:push,compression:max(0,compression)})
}

// One tension-only field catches a missed braking burn. It can pull only
// towards the forward gantry, through the measured roof socket. The winch
// unloads as the velocity along its own line drops, without reversing it.
function catchLine(f,b,t,dt){
  const {point,lever,velocity}=impactPoint(b)
  const line=f.head.clone().sub(point).normalize()
  const opening=max(0,-velocity.dot(line))
  const demand=min(f.cap,opening*1.7)*(1-ramp(t,1.08,1.91))
  f.tension=demand*b.mass
  apply(b,lever,line.multiplyScalar(f.tension*dt))
}

// The failed drive coasts until the reserve jets have ignited. Accelerate
// against position error, then bleed the transverse speed off. Neither a
// touch nor a release rewrites a pose. A body keeps both kinds of momentum.
function advance(b,f,t,dt,ferry){
  const {p,velocity:v,q,mass}=b,{sign:s,k,kind}=f.e
  const caught=kind==='catch'
  const spool=ramp(t,f.delay,f.delay+.243)
  const damping=2.74-(mass>1e7?.35:0)
  const x=s*(ferry?9.262:serviceX)/k
  const y=ferry?locker.y/k+b.offset.y:0
  const drive=b.burn
  drive.set((x-p.x)*2.05-damping*v.x,(y-p.y)*2.13-damping*v.y,0)
  if(ferry){
    // The loaded tender coasts clear under its own momentum while it
    // climbs above the faulted craft. Reverse thrust comes after the pass.
    drive.z=-1.47*v.z*ramp(t,.32,.79)
  }else if(caught){
    // Leave room for the run to the short (+X) berth. A heavy catch
    // cannot always wait for the winch to finish before reverse thrust.
    const stopping=max(0,v.z)**2/(2*max(1,f.e.stop/k-p.z))
    drive.z=-max(1.06*v.z*ramp(t,.63,1.67),1.32*stopping)
  }else{
    drive.z=(f.taxiSpeed-v.z)*1.44*ramp(t,.27,.76)
  }
  drive.clampLength(0,b.maxThrust).multiplyScalar(spool)
  b.control=drive.length()/b.maxThrust
  b.velocity.addScaledVector(drive,dt)
  if(ferry){
    // The split fan banks steer below the centre of gravity. A hard
    // climb out produces a bank, reverse longitudinal thrust a nod.
    const r=b.temp.set(0,fans[0][1]-tenderCG,0).applyQuaternion(q)
    b.spin.addScaledVector(r.cross(drive),mass*dt)
  }
  b.p.addScaledVector(v,dt)

  // Evolve world angular momentum, not Euler angles. Torque about the
  // current inertia ellipsoid also makes an off-centre arrestor bank.
  inverseMoment(b,b.spin,b.rate)
  const strength=(caught?3.25:ferry?2.1:2.68)*(300000/mass)**.044
  const error=b.temp.set(q.x,q.y,q.z).multiplyScalar(2*Math.sign(q.w))
  const alpha=error.multiplyScalar(-strength*strength).addScaledVector(b.rate,-1.74*strength)
  alpha.clampLength(0,caught?6.9:3.78).multiplyScalar(spool)
  b.power=alpha.length()
  b.trim.copy(alpha)
  alpha.applyQuaternion(b.inv).multiply(b.inertia).applyQuaternion(q)
  b.spin.addScaledVector(alpha,dt)
  inverseMoment(b,b.spin,b.rate)
  const rate=b.rate.length()
  if(rate>.000001){
    const axis=b.temp.copy(b.rate).divideScalar(rate)
    q.premultiply(b.increment.setFromAxisAngle(axis,rate*dt)).normalize()
    b.inv.copy(q).conjugate()
  }
}

function pose(body){
  const {p,velocity,offset,q,rate,control,power,burn,trim}=body
  const r=body.r.copy(offset).applyQuaternion(q)
  const v=body.v.crossVectors(rate,r).negate().add(velocity)
  const pos=body.temp.subVectors(p,r)
  const attitude=body.turn.setFromQuaternion(q,'YXZ')
  return [pos.x,pos.y,pos.z,v.x,v.y,v.z,attitude.x,attitude.y,attitude.z,
    rate.x,rate.y,rate.z,control,power,burn.x,burn.y,burn.z,trim.x,trim.y,trim.z]
}
function record(f,a,b){
  f.samples.push([pose(a),b?pose(b):null,f.tension,f.pressure,f.heat,f.work])
}

// Solve once per nominated service slot, including when the first sample
// is a backwards seek. Nothing crawls the game clock or the mission RNG.
export function approachSolution(e){
  if(cache.has(e))return cache.get(e)
  const a=body(e),b=e.kind==='graze'?body(e,true):null
  const omega=PI/(b?.00096:(.119+.034*e.freight)*(a.mass/300000)**.069)
  const f={e,samples:[],pulse:[],rub:[],head:vec(arrestor[0]*e.sign,arrestor[1],arrestor[2]).multiplyScalar(1/e.k),
    wall:vec(...e.contact).multiplyScalar(1/e.k),normal:vec(e.sign,0,0),
    stiffness:omega**2,damping:omega*(b?.166:.64),friction:b?.146:.367,
    mass:a.mass,otherMass:b?.mass??0,impulse:vec(),work:0,peak:0,heat:0,
    tension:0,pressure:0,cap:77*(300000/a.mass)**.054,contactEnd:0,
    taxiSpeed:15+e.freight*9,delay:.096+e.delay*.19}
  // The hard tips deflect only millimetres. Resolve their millisecond
  // pressure pulse at finer resolution within the first flight tick.
  record(f,a,b)
  if(b)f.pulse.push(f.samples[0])
  const n=Math.round(recoverySeconds/step)
  for(let i=0;i<n;i++){
    const count=b&&!i?96:1,dt=step/count
    for(let j=0;j<count;j++){
      const t=i*step+j*dt
      f.pressure=0
      if(e.kind==='catch')catchLine(f,a,t,dt)
      else if(!f.contactDone&&t<.4)touch(f,a,b,t,dt)
      advance(a,f,t,dt,false)
      if(b)advance(b,f,t,dt,true)
      if(count>1)f.pulse.push([pose(a),pose(b),0,f.pressure,f.heat,f.work])
    }
    record(f,a,b)
  }
  cache.set(e,f)
  return f
}

export function reaction(f,t){
  const pulse=f.pulse.length&&t<step
  const samples=pulse?f.pulse:f.samples
  const j=clamp(t/(pulse?step:recoverySeconds))*(samples.length-1)
  const first=samples[Math.floor(j)],last=samples[Math.ceil(j)]
  const u=j%1
  const lerp=(a,b)=>a+(b-a)*u
  const sample=i=>{
    if(!first[i])return null
    const [x,y,z,vx,vy,vz,pitch,yaw,roll,wx,wy,wz,control,power,ax,ay,az,tx,ty,tz]=
      first[i].map((v,k)=>lerp(v,last[i][k]))
    return {x,y,z,vx,vy,vz,pitch,yaw,roll,wx,wy,wz,control,power,ax,ay,az,tx,ty,tz}
  }
  return {main:sample(0),other:sample(1),tension:lerp(first[2],last[2]),pressure:lerp(first[3],last[3]),
    heat:lerp(first[4],last[4]),work:lerp(first[5],last[5])}
}
