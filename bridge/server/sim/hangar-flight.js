// Unassisted flight. Crossing the opening changes the collision space, not
// the docking state. Helm still flies the actual mission ship at impulse.
import { Euler, Quaternion, Vector3 as V } from 'three'
import { deckCoordinates, deckPoint, hangars, pads, levelOff } from '../../client/hangars.js'
import { seedOf } from '../../client/hangar-traffic.js'
import { isClassicPlayer } from './classic-crews.js'
import { classicEffectiveness } from './classic-systems.js'
import { inTransit, shipSpan } from './hangars.js'
import { normalizeHeading, approach } from './rules.js'
import { box, contact, clearance, deflect, freeTravel, hullBox, rotation, rad, wreckStops } from './apron-contacts.js'
import { apronMap, deckTraffic } from './apron-map.js'

const { abs, min, max, exp, hypot, cos, sin }=Math
const signed=d=>normalizeHeading(d+180)-180
const laneFor=x=>pads.reduce((i,v,j)=>abs(x-v)<abs(x-pads[i])?j:i,0)

export function enterMouth(engine,body,station,at,dt){
  const ship=body.object,host=station.object
  if(!host.hangar || !isClassicPlayer(ship) || host.hangarManualEntry===false ||
    !body.invMass || body.sensor || station.sensor || !engine.state.classic ||
    ship.hangar || ship.classicDestroyed || ship.docked || ship.docking || ship.berth ||
    ship.apronFlight || host.internalDocked || host.classicDestroyed || host.hull<=0 ||
    inTransit(ship) || inTransit(host) || shipSpan(ship)>host.hangarLimit)return false

  const a=(host.heading??0)*rad
  // Never admit a lateral scrape, a jump, a spawn inside the station or
  // an overtaking carrier sweeping up a stationary ship.
  const forward=b=>-sin(a)*b.vx-cos(a)*b.vy
  if(forward(body)<=1e-6 || forward(body)-forward(station)<=1e-6)return false
  const centre={...station,heading:host.heading,hangar:host.hangar}
  const {x,depth}=deckCoordinates(centre,body),k=100*hangars[host.hangar].scale
  if(depth>1e-5 || depth*k < -body.radius*100-.1)return false
  const yaw=normalizeHeading(ship.heading-host.heading)
  const stamp=engine.state.time-dt+at
  const approach=levelOff(ship.apronExit,stamp)
  const y=approach?approach.y*hangars[approach.style].scale/hangars[host.hangar].scale:0
  const pitch=approach?.pitch??0,roll=approach?.roll??0
  const vY=approach?approach.vY*100*hangars[approach.style].scale:0
  const bounds=clearance(box('Hull',hullBox(ship),new V(x*k,y*k,depth*k),rotation(yaw,pitch,roll)))
  if(bounds.left < -10.24*k || bounds.right>10.24*k || bounds.bottom< -2.247*k || bounds.top>2.92*k)return false
  body.entryAt=at
  delete ship.apronExit
  ship.apronFlight={phase:'manual',host:host.id,style:host.hangar,at:stamp,lane:laneFor(x),
    track:seedOf(ship.id,host.id,stamp),x,y,depth,yaw,pitch,roll,thrust:0,lift:0,vY,driftX:0,driftZ:0,spin:[0,0,0],hits:[]}
  ship.destination=null
  delete ship.navigationWarpHold
  engine.log('Manual entry · '+host.name+' · No landing clearance. Helm has control.',ship)
  engine.record('apronEntry',{id:ship.id,host:host.id})
  return true
}

// A moving gate ship has the same timetable and orientation on all TVs.
// Sample velocities from its track, bounded to the present flight. A
// departing ship and a new call at the same stand are not connected.
function movingTraffic(map,at,duration,ships){
  const moving=deckTraffic(map,at,ships)
  const next=new Map(deckTraffic(map,at+duration,ships).map(b=>[b.key,b]))
  for(const b of moving){
    const end=next.get(b.key)
    if(!end || end.label!==b.label || end.c.distanceTo(b.c)>duration*490)continue
    b.velocity.subVectors(end.c,b.c).multiplyScalar(1/duration)
    b.end=end
  }
  return moving
}

function prepare(body,host,map,time,dt){
  const ship=body.object,f=ship.apronFlight
  const {k}=map,elapsed=dt-(body.entryAt??0)
  const p=new V(f.x*k,f.y*k,f.depth*k)
  const target=deckCoordinates(host,body)
  const drift=new V(f.driftX,0,f.driftZ),spin=new V(...f.spin)
  // Capture the velocity supplied by native impulse and manoeuvring once.
  // Following a strike the severed thrust component becomes free momentum.
  const drive=new V(target.x*k-p.x,0,target.depth*k-p.z)
  // World → deck round-off can move a stopped hull by a fraction of a
  // nanometre. Remove it before differentiating, preserving impact drift.
  if(drive.lengthSq()<1e-18)drive.set(0,0,0)
  else drive.multiplyScalar(1/max(elapsed,.00001))
  const control=-signed(ship.heading-host.heading-f.yaw)*rad/max(elapsed,.00001)
  const v=drive.clone().add(drift)
  v.y=f.vY
  const q=rotation(f.yaw,f.pitch,f.roll)
  const effectiveness=Math.max(0,Math.min(1,classicEffectiveness(ship,'maneuvering')))
  const shape=hullBox(ship)
  const item={ship,body,f,shape,p,v,q,drive,spin,control,elapsed,effectiveness,
    start:body.entryAt??0,at:time-dt,contacted:new Set()}
  item.mass=max(1,shape.sizes[0]*shape.sizes[1]*shape.sizes[2])
  f.hits=f.hits.filter(hit=>time-hit.at<4.4)
  return item
}

function integrate(m,step){
  const {f,v,q,p,spin,drive,effectiveness}=m
  const damp=exp(-step*(.37+effectiveness*.42))
  v.x=drive.x+(v.x-drive.x)*damp
  v.z=drive.z+(v.z-drive.z)*damp
  v.y=approach(v.y,f.lift*31*effectiveness,step*(2+10*effectiveness))
  p.addScaledVector(v,step)
  // Damped attitude jets right the hull over time, leaving the pilot's
  // heading target intact. A disabled thruster array is slower to settle.
  const strength=.29+effectiveness*.71
  const up=new V(0,1,0).applyQuaternion(q)
  spin.x-=up.z*strength*4.2*step
  spin.z+=up.x*strength*4.2*step
  spin.multiplyScalar(exp(-strength*step*2.64)).clampLength(0,1.35)
  const omega=spin.clone()
  omega.y+=m.control
  const rate=omega.length()
  if(rate>1e-8)q.premultiply(new Quaternion().setFromAxisAngle(omega.divideScalar(rate),rate*step)).normalize()
  m.collider=box('Ship',m.shape,p,q,v)
}

// Damage callbacks can synchronously remove the primary ship. Preserve
// its pose on the precise substep so the waiting bridge and the wreck
// start at the same location, even with a slow server tick.
function poseOf(m,k,host){
  const {p,q,ship,f}=m,e=new Euler().setFromQuaternion(q,'YXZ')
  const yaw=normalizeHeading(-e.y/rad)
  ship.heading=normalizeHeading(yaw+host.heading)
  Object.assign(ship,deckPoint(host,p.x/k,p.z/k))
  Object.assign(f,{x:p.x/k,y:p.y/k,depth:p.z/k,yaw,pitch:e.x/rad,roll:e.z/rad,lane:laneFor(p.x/k)})
  return yaw
}

function hitRecord(engine,m,host,map,hit,result,t){
  const {ship,f}=m,{n,point,obstacle}=hit
  const {closing,energy,speed}=result
  if(ship.classicDestroyed || ship.hull<=0 || engine.state.outcome)return
  const {k}=map
  const violent=closing>5
  if(violent || speed>6 && closing>.12 && t-(f.hits.at(-1)?.at??-Infinity)>.15){
    const mark={at:t,x:point.x/k,y:point.y/k,z:point.z/k,nx:n.x,ny:n.y,nz:n.z,
      force:min(1,Math.sqrt(energy)/71),slide:min(1,speed/42)}
    f.hits.push(mark)
    if(f.hits.length>4)f.hits.shift()
  }
  // A kiss against the deck is harmless. A hard normal strike deposits
  // kinetic energy in the hull. Sliding speed by itself never deals damage.
  if(!violent || m.contacted.has(obstacle))return
  m.contacted.add(obstacle)
  const where=deckPoint(host,point.x/k,point.z/k)
  const from={id:host.id,...where},to={id:ship.id,...deckPoint(host,m.p.x/k,m.p.z/k)}
  poseOf(m,k,host)
  const systemTarget=abs(n.y)>.5?'maneuvering':'impulse'
  const fraction=max(0,energy-25)/(73**2)
  if(fraction<=0)return
  engine.emit('collision',from,to,{speed:closing/100})
  engine.record('collision',{id:ship.id,with:host.id,speed:closing/100,deck:obstacle.label})
  engine.scenario.onCollision?.(engine,ship.id,host.id,closing/100)
  f.lastHit={at:t,label:obstacle.label,speed:Math.round(closing)}
  const {v,spin}=m
  f.wreck={at:t,vx:v.x,vy:v.y,vz:v.z,wx:spin.x,wy:spin.y+m.control,wz:spin.z,
    stops:wreckStops(map.fixed,m.p,m.shape.radius)}
  engine.damageClassic(ship.id,(ship.classicHullMax??100)*2*fraction,'environment','collision',
    {...from,id:'environment',damageType:'kinetic',systemTarget})
  if(!ship.classicDestroyed && ship.hull>0)delete f.wreck
}

function strike(engine,m,host,map,obstacle,at,other){
  const {p,f,spin,v,ship}=m
  if(ship.classicDestroyed||ship.hull<=0)return
  const hit=contact(m.collider,obstacle)
  if(!hit)return
  // Mass-weighted depenetration for two unassisted pilots. Scenery and
  // scheduled traffic remain kinematic so scripts cannot acquire new NPCs.
  const share=other?other.mass/(m.mass+other.mass):1
  p.addScaledVector(hit.n,(hit.depth+.001)*share)
  const omega=spin.clone()
  omega.y+=m.control
  const result=deflect(m.collider,v,omega,hit)
  if(result){
    if(other){
      v.lerp(m.prior,1-share)
      omega.lerp(spin,1-share)
      result.energy*=share
    }
    spin.copy(omega)
    spin.y-=m.control
    if(result.closing>2){
      ship.throttle=0
      ship.impulseActual=0
      m.drive.set(0,0,0)
      if(abs(hit.n.y)>.3)f.lift=0
    }
    hitRecord(engine,m,host,map,hit,result,at)
  }
  m.collider=box('Ship',m.shape,p,m.q,v)
}

function finish(engine,m,host,map,obstacles){
  const {p,v,drive,spin,ship,body,f}=m
  if(ship.classicDestroyed||ship.hull<=0)return
  const {k}=map
  const yaw=poseOf(m,k,host)
  const bounds=clearance(m.collider)
  const a=host.heading*rad
  const u=(v.x*cos(a)-v.z*sin(a))/100,w=(-v.x*sin(a)-v.z*cos(a))/100
  ship.velocityX=u
  ship.velocityY=w
  ship.speed=u*sin(ship.heading*rad)+w*cos(ship.heading*rad)
  // Wait until both the visible hull and the original collision proxy
  // clear the sill. Egress then resumes native collisions with no snap.
  if(bounds.bow<0 && p.z< -100*body.radius-.002){
    // Give the stabilisers time to level the hull without keeping Helm
    // locked in deck controls or granting immunity outside the hangar.
    const duration=min(21,max(9,Math.sqrt(6*abs(p.y)/12)+abs(v.y)/5))
    ship.apronExit={style:f.style,host:f.host,at:engine.state.time,duration,y:p.y/k,vY:v.y/k,pitch:f.pitch,roll:f.roll}
    delete ship.apronFlight
    engine.record('apronExit',{id:ship.id,host:host.id})
    return
  }
  // Ranges are to the nearest surface on the pilot's actual path.
  const course=new V(sin(yaw*rad),0,-cos(yaw*rad))
  const up=new V(0,1,0),down=new V(0,-1,0)
  let below=Infinity,above=Infinity,ahead=Infinity
  for(const b of obstacles){
    if(b===m.collider)continue
    below=freeTravel(m.collider,b,down,below)
    above=freeTravel(m.collider,b,up,above)
    ahead=freeTravel(m.collider,b,course,ahead)
  }
  Object.assign(f,{outbound:v.z<0,vY:v.y,spin:spin.toArray(),driftX:v.x-drive.x,driftZ:v.z-drive.z,
    thrust:abs(ship.impulseActual??0),altitude:max(0,min(below,bounds.bottom-map.floor)),
    ceiling:max(0,min(above,2.95*k-bounds.top)),ahead:Number.isFinite(ahead)?ahead:null})
}

function run(engine,host,group,bodies,dt){
  const map=apronMap(host),time=engine.state.time
  const pilots=group.map(b=>prepare(b,host,map,time,dt))
  const passes=bodies.filter(b=>b.object.berth?.host===host.id).map(b=>b.object)
  const moving=movingTraffic(map,time-dt,dt,passes)
  const near=map.fixed.filter(b=>pilots.some(m=>m.p.distanceToSquared(b.c)<
    (m.shape.radius+m.shape.offset.length()+m.v.length()*dt+4+b.radius)**2))
  // Fixed upper bound on translation per substep also catches the fastest
  // express crossing. Only run while someone is hand flying in the hall.
  const speed=max(...pilots.map(m=>m.v.length()),...moving.map(b=>b.velocity.length()))
  const steps=Math.ceil(dt*max(90,min(540,speed*1.33))),step=dt/steps
  for(let i=1;i<=steps;i++){
    const at=i*step
    for(const b of moving)if(b.end){
      b.expanded=undefined
      b.c.copy(b.end.c).addScaledVector(b.velocity,at-dt)
      b.p.copy(b.end.p).addScaledVector(b.velocity,at-dt)
      for(let axis=0;axis<3;axis++)b.basis[axis].lerp(b.end.basis[axis],1/(steps-i+1)).normalize()
    }
    for(const m of pilots){
      if(at<=m.start || m.ship.classicDestroyed)continue
      integrate(m,min(step,at-m.start))
      for(const b of near)strike(engine,m,host,map,b,m.at+at)
      for(const b of moving)strike(engine,m,host,map,b,m.at+at)
    }
    for(let a=0;a<pilots.length;a++)for(let b=a+1;b<pilots.length;b++){
      const one=pilots[a],two=pilots[b]
      if(!one.collider || !two.collider || one.ship.classicDestroyed || two.ship.classicDestroyed)continue
      if(one.collider.c.distanceToSquared(two.collider.c)>(one.shape.radius+two.shape.radius)**2)continue
      const start=one.collider
      one.prior=one.v.clone()
      two.prior=two.v.clone()
      start.velocity=one.prior
      strike(engine,one,host,map,two.collider,one.at+at,two)
      strike(engine,two,host,map,start,two.at+at,one)
    }
  }
  const obstacles=[...map.fixed,...moving,...pilots.map(m=>m.collider).filter(Boolean)]
  for(const m of pilots)if(m.collider)finish(engine,m,host,map,obstacles)
}

export function stepApronFlights(engine,bodies,dt,updateSpeed){
  const groups=new Map()
  for(const body of bodies){
    const ship=body.object,f=ship.apronFlight
    if(!f)continue
    const host=engine.getObject(f.host)
    if(!host?.hangar || host.classicDestroyed || host.hull<=0 || host.hangar!==f.style || !body.active){
      delete ship.apronFlight
      continue
    }
    // An explicit Lua placement is authoritative. Do not turn a teleport
    // into an impact or let an old host keep collision immunity afterwards.
    if(!updateSpeed){
      const point=deckPoint(host,f.x,f.depth)
      if(hypot(point.x-body.x,point.y-body.y)>.0001)delete ship.apronFlight
      continue
    }
    if(!groups.has(host))groups.set(host,[])
    groups.get(host).push(body)
  }
  for(const [host,group] of groups)run(engine,host,group,bodies,dt)
}
