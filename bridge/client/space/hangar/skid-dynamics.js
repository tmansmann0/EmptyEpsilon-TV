import {airframe} from './skid-airframes.js'
import {Vector3 as V,Quaternion as Q,Euler} from 'three'
import {complete} from './skid-work.js'
import {inletLoss} from './skid-lift.js'
import {breakage} from './skid-breakup.js'
import {rigidBody} from './rigid-body.js'
import {hullSize} from '../../hangars.js'
import {fittings} from './fittings.js'
import {shells} from './skid-shells.js'
import {serviceTraffic} from './skid-traffic.js'
import {structures} from './skid-structures.js'
import {contactPair} from './skid-contact.js'
import {unit} from './parking.js'

// Everything after power loss is in metres and seconds in the frame of
// the stand. Advance once on a fixed clock. Cameras may sample in any order.
const {min,max,sqrt}=Math
const g=9.81,dt=1/240,skin=.026,travel=.055
const up=new V(0,1,0),tangent=new V(),arm=new V()
const rel=new V(),p=new V(),n=new V(),direction=new V()

function body(slot,center,rotation,moments,mass,mu){
  const keel=hullSize(slot).keel/unit+1.26
  const feet=fittings[slot.classicModel][1].map(([x,y,z])=>({
    local:new V(x,-keel,z),r:new V(),force:0,slip:0,short:0,length:keel+y,limit:Infinity,drag:mu
  }))
  // Distribute the parked load across the two axles around the actual
  // model pivot. The Adler is not symmetric fore and aft.
  const front=feet[0].local.z,rear=feet[2].local.z
  for(const f of feet)f.load=.5*(f.local.z===front?rear:-front)/(rear-front)
  const q=new Q().setFromEuler(new Euler(...rotation,'YXZ'))
  center.y+=keel
  return {...rigidBody(center,q,moments,mass),keel,mu,feet,retro:[0,0]}
}

function deck(s,step,failures){
  // Each strut has its own spring, damper and unilateral contact. Use a
  // preloaded spring so the nominal rest pose is the everyday parked pose.
  const damping=1.05*sqrt(g/travel)
  for(const foot of s.feet){
    const r=foot.r.copy(foot.local).applyQuaternion(s.q)
    const h=s.p.y+r.y
    foot.slip=0
    foot.force=0
    if(foot.broken||h>travel)continue
    const normal=s.speed(rel,r).y
    const load=max(0,(travel-h)*g/travel-normal*damping)
    if(!foot.failed&&load>foot.limit*g){
      foot.failed=true
      foot.fault={time:step*dt,point:r.clone().add(s.p),motion:rel.clone(),
        index:s.feet.indexOf(foot),closing:-normal}
      failures.push(foot.fault)
      foot.work=0
    }
    if(foot.failed){
      // Once the lock lets go, the cylinder yields plastically. The rod
      // slides into the aircraft under load and cannot spring back out.
      const rate=min(15,max(0,-normal-h*32))
      const lost=min(foot.length-foot.short,dt*rate)
      foot.short+=lost
      foot.local.y+=lost
      foot.force=s.mass*foot.load*min(load,1.28*g)*(1-foot.short/foot.length)
    }else foot.force=s.mass*foot.load*load
  }
  s.v.y-=g*dt
  for(const foot of s.feet)if(foot.force)s.kick(foot.r,up,dt*foot.force)
  // Coulomb friction uses the tangential velocity at the shoe (including
  // yaw). Reverse the iteration order for residual static friction.
  const passes=s.v.lengthSq()<.4?6:1
  for(let j=0;j<passes;j++)for(let i=0;i<s.feet.length;i++){
    const f=s.feet[(step+j)%2?i:s.feet.length-1-i]
    if(!f.force)continue
    s.speed(tangent,f.r).y=0
    const slip=tangent.length()
    if(!j){f.slip=slip;f.budget=f.drag*f.force*dt}
    if(slip<1e-8)continue
    tangent.multiplyScalar(1/slip)
    const impulse=min(f.budget,slip/s.invMass(f.r,tangent))
    f.budget-=impulse
    s.kick(f.r,tangent,-impulse)
    // After a lock gives way the shoe can still support a collapsing
    // cylinder. Shearing the bent mounting requires sustained lateral work.
    if(f.failed&&!f.broken){
      f.work+=impulse*slip
      if(f.work>1.48e6&&f.short>.52){
        f.broken=true
        f.fault.breakage={time:step*dt,point:f.r.clone().add(s.p),q:s.q.clone(),
          motion:s.speed(new V(),f.r),spin:s.w.clone(),work:f.work}
      }
    }
  }
}

// A folded strut puts the real belly, intake or nose on the deck. The
// supporting vertices change as the body pitches across the contact patch.
// Solve for non-penetration at those vertices, not an artificial pitch stop.
const vertical=new V(),inverse=new Q()
function belly(model,s){
  const verts=shells[model].vertices
  const points=[],extent=new V()
  for(let i=0;i<verts.length;i+=3){
    const local=new V().fromArray(verts,i).multiplyScalar(.01)
    extent.max(new V(Math.abs(local.x),Math.abs(local.y),Math.abs(local.z)))
    points.push({local,r:new V(),trace:[]})
  }
  const bearing=[]
  function drag(step,flashes){
    vertical.copy(up).applyQuaternion(inverse.copy(s.q).invert())
    // A tumbling fuselage can put a tip on the floor even with its
    // centre well above the deck. Test the projected bounds first.
    const range=Math.abs(vertical.x)*extent.x+Math.abs(vertical.y)*extent.y+Math.abs(vertical.z)*extent.z
    bearing.length=0
    if(s.p.y>range+.17)return
    for(const f of points){
      const h=s.p.y+vertical.dot(f.local)
      if(h>.17)continue
      f.r.copy(f.local).applyQuaternion(s.q)
      const v=s.speed(rel,f.r).y
      if(h>.019+max(0,-v*dt))continue
      f.speed=Math.hypot(rel.x,rel.z)
      f.target=max(0,(.019-h)*.2/dt,-v>1.5?-v*.16:0)
      f.impulse=0
      f.closing=-v
      f.inv=s.invMass(f.r,up)
      bearing.push(f)
    }
    for(let pass=0;pass<5;pass++){
      for(let i=0;i<bearing.length;i++){
        const f=bearing[(pass+step)%2?i:bearing.length-1-i]
        const j=max(-f.impulse,(f.target-s.speed(rel,f.r).y)/f.inv)
        f.impulse+=j
        s.kick(f.r,up,j)
        if(j<=0)continue
        s.speed(tangent,f.r).y=0
        const slip=tangent.length()
        if(slip<1e-8)continue
        tangent.multiplyScalar(1/slip)
        s.kick(f.r,tangent,-min(.57*j,slip/s.invMass(f.r,tangent)))
      }
    }
    for(const f of bearing)if(f.closing>2.3&&f.impulse>s.mass*.12){
      flashes.push({time:step*dt,point:s.p.clone().add(f.r),normal:up.clone(),
        lost:.5*f.closing*f.impulse,motion:s.speed(new V(),f.r).multiplyScalar(.35)})
    }
    if(step%4===0)for(const f of bearing)if(f.impulse>0&&f.speed>.24){
      f.trace.push({t:step*dt,x:s.p.x+f.r.x,z:s.p.z+f.r.z,pressure:f.impulse/(dt*s.mass*g),
        speed:f.speed,steel:true})
    }
  }
  // Effective area of the exposed hull on each principal plane. The
  // local approach field handles normal traffic. Above its pressure
  // rating the excess load is carried by the airframe.
  const area=new V(extent.y*extent.z,extent.x*extent.z,extent.x*extent.y).multiplyScalar(4*.59)
  const wind=new V()
  function overload(){
    const sq=s.v.lengthSq(),rated=80*80
    if(sq<=rated)return 0
    const v=sqrt(sq)
    wind.copy(s.v).divideScalar(v).applyQuaternion(inverse.copy(s.q).invert())
    const face=Math.abs(area.x*wind.x)+Math.abs(area.y*wind.y)+Math.abs(area.z*wind.z)
    const k=.5*1.18*1.03*face*(sq-rated)/(v*s.mass)
    s.v.multiplyScalar(1/(1+k*dt))
    return k*10/v
  }
  return {drag,overload,grounded:()=>bearing.some(c=>c.impulse>0),tracks:()=>points.filter(f=>f.trace.length).map(f=>f.trace)}
}

// The nozzles are the two forward end caps on the stock scout. They
// fire along its body axis. No feedback from a future collision or a
// desired destination is used. Unequal chamber pressures turn the body.
export const brakePorts=airframe().brakes
function burn(a,brakes,time){
  const {ignition,thrust,bias,seconds}=brakes
  const age=time-ignition
  const valve=max(0,min(1,age/.108,(seconds-age)/.084))
  direction.set(0,0,1).applyQuaternion(a.q)
  const forward=-direction.dot(a.v)
  const pressure=valve*min(1,max(0,forward/8))
  for(let i=0;i<2;i++){
    const fraction=a.port===i?0:pressure*(i?1+bias:1-bias)
    a.retro[i]=fraction
    if(!fraction)continue
    arm.fromArray(airframe(a).brakes[i]).applyQuaternion(a.q)
    a.kick(arm,direction,dt*.5*thrust*fraction)
  }
}

const rb=new V(),other=new V()
function bounce(a,b,contact,time,events,side){
  const {left,right,gap}=contact
  if(gap<1e-7)return
  n.subVectors(left,right).normalize()
  p.addVectors(left,right).multiplyScalar(.5)
  arm.subVectors(p,a.p)
  rb.subVectors(p,b.p)
  a.speed(rel,arm).sub(b.speed(other,rb))
  const closing=-rel.dot(n)
  if(closing<=0||gap>skin+closing*dt)return
  const speed=Math.hypot(a.v.x,a.v.z)
  const before=a.energy()+b.energy()
  const restitution=closing>1.4?(side?.07:.18):0
  const j=(1+restitution)*closing/(a.invMass(arm,n)+b.invMass(rb,n))
  a.kick(arm,n,j);b.kick(rb,n,-j)
  a.speed(rel,arm).sub(b.speed(other,rb))
  tangent.copy(rel).addScaledVector(n,-rel.dot(n))
  const slip=tangent.length()
  if(slip>1e-6){
    tangent.multiplyScalar(1/slip)
    const drag=min(.34*j,slip/(a.invMass(arm,tangent)+b.invMass(rb,tangent)))
    a.kick(arm,tangent,-drag);b.kick(rb,tangent,drag)
  }
  const lost=before-a.energy()-b.energy()
  // A torn retro nozzle can no longer supply thrust on that side.
  if(side!=='b'&&lost>2.5e6&&a.port===undefined){
    for(const [i,port] of airframe(a).brakes.entries()){
      if(direction.fromArray(port).applyQuaternion(a.q).distanceToSquared(arm)<15){
        a.port=i
        a.cutoff=time
      }
    }
  }
  if(j>Math.min(a.mass,b.mass)*.04)events.push({time,point:p.clone(),normal:n.clone(),closing,j,speed,
    ...(side?{building:b.type,side}:{}),
    lost,motion:a.speed(rel,arm).add(b.speed(other,rb)).multiplyScalar(.5).clone()})
}

function frame(s){
  return {model:s.model,retro:s.retro.slice(),p:s.p.clone(),q:s.q.clone(),v:s.v.clone(),w:s.w.clone(),keel:s.keel,
    short:s.feet.map(f=>f.short)}
}
function read(first,last,u){
  return {model:first.model,p:first.p.clone().lerp(last.p,u),q:first.q.clone().slerp(last.q,u),
    v:first.v.clone().lerp(last.v,u),w:first.w.clone().lerp(last.w,u),keel:first.keel,
    retro:first.retro.map((d,i)=>d+(last.retro[i]-d)*u),
    short:first.short.map((d,i)=>d+(last.short[i]-d)*u)}
}

export function* skidSteps(slot,target,{x=0,z=-26,height=4,sink=2,speed,course,slip=0,
  pitch=0,bank=0,spin=0,mu=.5,brake=.64,mass=16700,rollRate=0,pitchRate=0,limits,drag,brakes,parkedMass,maxTime=12,crossing,thruster=0}){
  const failure=thruster?inletLoss(slot,Math.sign(thruster),speed,course,mass):null
  if(failure){
    // Start the solve before the normal flare point, still airborne.
    // Every change in velocity from this point on is force integrated.
    x+=failure.dx;z+=failure.dz
    height=failure.alt;sink=failure.sink
    bank*=.099;rollRate*=.11;pitchRate*=.35;spin*=.5
    Object.assign(failure,{bank,rollRate,pitchRate,spin})
    limits=[34,34,34,34]
    if(brakes)brakes={...brakes,ignition:brakes.ignition+failure.lead}
  }
  const traffic=serviceTraffic(crossing,slot,target)
  const fixtures=structures(slot,target)
  const {model,radius}=airframe(slot)
  const pair=contactPair(model,target.type)
  const a=body(slot,new V(x,height,z),[pitch,Math.PI+course+slip,bank],pair.a,mass,mu)
  const b=body(target,new V(target.x-slot.x,0,target.z-slot.z),[0,target.yaw,0],pair.b,
    parkedMass??(target.type==='WespeScout'?19800:32800),brake)
  a.model=model
  b.model=target.type
  a.v.set(speed*Math.sin(course),-sink,speed*Math.cos(course))
  const attitude=new Q().setFromAxisAngle(up,Math.PI+course+slip)
  a.setSpin(direction.set(pitchRate,0,rollRate).applyQuaternion(attitude).addScaledVector(up,spin))
  for(const [i,f] of a.feet.entries()){
    if(limits)f.limit=limits[i]
    if(drag)f.drag=drag[i]
  }
  const bellyA=belly(model,a),bellyB=belly(target.type,b),failures=[],scrapes=[]
  const frames=[],impacts=[],tracks=[...a.feet,...b.feet].map(()=>[])
  let settled=0,touch=Infinity,compression=0,clearance=Infinity
  // Do not let one separating wing edge hide an approaching intake.
  // Collect independent candidate features and resolve closest first.
  const contacts=[]
  let count=0
  function gather(l,r,gap){
    clearance=min(clearance,gap)
    collect(l,r,gap)
  }
  function collect(l,r,gap){
    if(gap<1e-8)return
    const c=contacts[count]??(contacts[count]={left:new V(),right:new V()})
    c.left.copy(l);c.right.copy(r);c.gap=gap
    count++
  }
  const closest=(u,v)=>u.gap-v.gap
  function structureContact(s,wall,test,side,radius,t){
    if(s.p.distanceToSquared(wall.p)>(radius+44)**2)return
    count=0
    test.query(s,wall,skin+dt*(s.v.length()+radius*s.w.length())+.001,collect)
    if(!count)return
    const active=contacts.slice(0,count).sort(closest)
    for(let pass=0;pass<2;pass++)for(const c of active)bounce(s,wall,c,t,scrapes,side)
  }
  const steps=Math.ceil(min(100,max(1,maxTime))*60)*4
  for(let step=0;step<=steps;step++){
    if(step%4===0)yield
    const t=step*dt
    if(!(step%4))frames.push({a:frame(a),b:frame(b)})
    if(settled>53&&!(step%4)){
      for(const s of Object.values(frames.at(-1))){
        s.v.set(0,0,0)
        s.w.set(0,0,0)
      }
      break
    }
    failure?.kick(a,t,dt)
    if(brakes)burn(a,brakes,t)
    const dragA=bellyA.overload(),dragB=bellyB.overload()
    deck(a,step,failures)
    deck(b,step,failures)
    bellyA.drag(step,scrapes)
    bellyB.drag(step,scrapes)
    if(touch===Infinity&&bellyA.grounded())touch=t
    const motion=a.v.distanceTo(b.v)+radius*a.w.length()+42*b.w.length()
    count=0
    pair.query(a,b,skin+dt*motion+.001,gather)
    if(count){
      const active=contacts.slice(0,count).sort((a,b)=>a.gap-b.gap)
      for(let pass=0;pass<2;pass++)for(const c of active)bounce(a,b,c,t,impacts)
    }
    for(const wall of fixtures){
      structureContact(a,wall,wall.first,'a',max(28,radius),t)
      structureContact(b,wall,wall.second,'b',42,t)
    }
    traffic?.step(a,b,step,dt)
    for(const s of [a,b]){
      for(let i=0;i<s.feet.length;i++){
        const f=s.feet[i]
        if(f.force<=0)continue
        if(s===a&&touch===Infinity)touch=t
        compression=max(compression,-s.p.y-f.r.y)
        if(f.slip<.15||step%4)continue
        const track=tracks[(s===a?0:a.feet.length)+i]
        const x=s.p.x+f.r.x,z=s.p.z+f.r.z
        track.push({t,x,z,pressure:f.force/(s.mass*g),speed:f.slip})
      }
      s.advance(dt,s===a?dragA:dragB)
    }
    if(touch!==Infinity&&a.v.lengthSq()+b.v.lengthSq()<.029&&a.w.lengthSq()+b.w.lengthSq()<.00019)settled++
    else settled=0
  }
  const duration=(frames.length-1)/60
  function sample(time){
    const at=min(frames.length-1,max(0,time*60)),i=Math.floor(at),u=at-i
    const l=frames[i],r=frames[i+1]??l
    return {a:read(l.a,r.a,u),b:read(l.b,r.b,u)}
  }
  tracks.push(...bellyA.tracks(),...bellyB.tracks())
  const solve={model,failure,duration,settled:settled>53,tracks,impacts,clearance,touch,compression,sample,failures,scrapes,
    brokenNozzle:a.port,cutoff:a.cutoff}
  solve.traffic=traffic?.finish(a,b,(frames.length-1)*4,dt)
  solve.parts=yield* breakage(solve,target,slot.seed)
  return solve
}
export function solveSkid(slot,target,initial){
  return complete(skidSteps(slot,target,initial))
}
