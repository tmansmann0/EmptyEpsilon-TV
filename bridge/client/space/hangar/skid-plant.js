import {airframe} from './skid-airframes.js'
import {Vector3 as V} from 'three'
import {clamp,ease,mix} from './choreography.js'
import {shells} from './skid-shells.js'

const {abs,sin,cos,min,max,PI,asin}=Math

// All distances here have a corresponding part in apron_jacks.py.
// A fixed pair of 2.63 m beams per stage, finite strokes and load limits.
// The shoe is .22 above the crown pin. Do not scale any of these parts.
export const plant=Object.freeze({stowed:1.46,min:1.72,max:5.04,beam:2.63,
  bottom:.753,cap:.22,radius:.24,draw:2.272,eyeY:.754,eyeZ:1.48,offset:1.36,
  pin:.49,shoeRating:51000})
export function scissor(y){
  const h=(y-plant.bottom-plant.cap)/2
  return {h,angle:asin(h/plant.beam)}
}

// Test the whole corridor, including long triangles that cross the
// edge of a carrier but have no vertices inside it. Work in stand axes.
function apronSurface(body,model,site){
  const {vertices,faces}=shells[model],v=[]
  for(let i=0;i<vertices.length;i+=3){
    const p=new V().fromArray(vertices,i).multiplyScalar(.01).applyQuaternion(body.q)
    p.add(body.p).sub(site.center)
    v.push({x:p.dot(site.right),z:p.dot(site.axis),y:p.y+site.center.y})
  }
  const clip=(poly,key,bound,side)=>{
    let a=poly.at(-1)
    const out=[]
    for(const b of poly){
      const l=(a[key]-bound)*side,h=(b[key]-bound)*side
      if((l<0)!==(h<0)){
        const t=l/(l-h)
        out.push({x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),y:mix(a.y,b.y,t)})
      }
      if(h>=0)out.push(b)
      a=b
    }
    return out
  }
  const low=v.filter(p=>p.y<.061).sort((a,b)=>a.y-b.y)
  const grind=[]
  for(const p of low)if(grind.length<3&&grind.every(s=>Math.hypot(p.x-s.x,p.z-s.z)>.91))grind.push(p)
  function headroom(x,w,z,d){
    let height=Infinity
    for(let k=0;k<faces.length;k+=3){
      const a=v[faces[k]],b=v[faces[k+1]],c=v[faces[k+2]]
      if(min(a.y,b.y,c.y)>min(2,height))continue
      if(min(a.x,b.x,c.x)>x+w||max(a.x,b.x,c.x)<x-w||
         min(a.z,b.z,c.z)>z+d||max(a.z,b.z,c.z)<z-d)continue
      let r=clip([a,b,c],'x',x-w,1)
      r=clip(r,'x',x+w,-1)
      r=clip(r,'z',z-d,1)
      r=clip(r,'z',z+d,-1)
      for(const p of r)height=min(height,p.y)
    }
    return height
  }
  return {headroom,grind}
}

export function survey(site,model,mass,failures){
  const {a,b,supports,axis,right,yaw,angle,center}=site
  const floor=apronSurface(a,airframe(a).model,site)
  const other=apronSurface(b,model,site)
  const clear=(x,w,z,d)=>min(floor.headroom(x,w,z,d),other.headroom(x,w,z,d))
  const reason=[]
  const minY=min(...supports.map(s=>s.point.y))
  const maxY=max(...supports.map(s=>s.point.y))
  const aft=cos(angle-yaw)>.999
  if(!aft)reason.push('Crosswise tow')
  if(minY<plant.min)reason.push('Low side below saddle')
  if(maxY+.04>plant.max)reason.push('High side above stroke')
  if(mass*.34>plant.shoeRating)reason.push('Over lift rating')
  if(failures.length>=3)reason.push('Unstable undercarriage')
  let liftRoom=Infinity,tugRoom=Infinity
  const relays=supports.map(({point:toe,foot},i)=>{
    const sign=i<2?-1:1,d=toe.clone().sub(center)
    const x=d.dot(right),z=d.dot(axis)
    const eye=x-sign*plant.offset
    if(aft){
      liftRoom=min(liftRoom,clear(x+sign*28,29.82,z,1.08))
      if(i%2)tugRoom=min(tugRoom,clear(eye,1.08,z+31,30.44))
    }
    return {index:i,sign,x,z,eye,leading:i%2===1,y:toe.y,foot}
  })
  if(liftRoom<plant.stowed+.065)reason.push('Lift approach obstructed')
  if(tugRoom<1.50)reason.push('Drawbar obstructed')
  return {minY,maxY,liftRoom,tugRoom,reason,relays,grind:floor.grind,beam:!!reason.length}
}

// Smooth acceleration, cruise and braking, measured in metres. A
// stationary interval at each end gives the steering pods time to turn.
export function road(t,start,end,ramp=1.5){
  const duration=end-start
  const a=min(duration*.48,ramp)
  const u=clamp((t-start)/duration)
  const v=duration*min(u,1-u)
  if(v>=a)return (u*duration-a*.5)/(duration-a)
  const d=v*v/(2*a*(duration-a))
  return u<.5?d:1-d
}
const ramp=(t,a,d)=>ease((t-a)/d)

// Each winding tractor carries its own clevis IN the front socket on
// approach. It puts its two cheeks around a fixed eye on a lift, seats
// a real crossbolt, then reverses to pay out wire. Arrival times are per
// machine. The slower of the two interlocks both motors.
export function rigging(check,rollIn,winch){
  let locked=rollIn
  for(const s of check.relays){
    const dock=rollIn+6.71+(s.leading?0:1.34)+(s.sign>0?.78:0)
    const raised=dock+1.22+(s.y-plant.stowed)/.52
    Object.assign(s,{at:dock-15.9,dock,raised})
    locked=max(locked,raised)
    if(!s.leading)continue
    const socket=s.z+plant.eyeZ+plant.draw
    const meet=rollIn+13.78+(s.sign>0?2.51:0)
    const pin=meet+.55,reverse=pin+1.64
    const anchor=reverse+2+(winch-socket)/4.49
    Object.assign(s,{socket,meet,pin,reverse,anchor})
    locked=max(locked,anchor+1.52)
  }
  return locked
}

export function unrig(relays,winch,atLock,meters){
  let release=atLock
  for(const s of relays){
    if(!s.leading)continue
    const wind=atLock+7.63+(s.sign<0?.89:0)
    const unpin=wind+2+(winch-s.socket-meters-.36)/4.46+.73
    const back=unpin+1.61
    Object.assign(s,{wind,unpin,back})
    release=max(release,back+2.8)
  }
  return release
}

export function machines(site,rig){
  const {relays,atLock,atPull,winch,tow,lowered}=rig
  const {point,axis,right}=site
  function trolley(i,t,body,leave){
    const s=relays[i],{sign,dock,at,raised}=s
    const retire=tow?leave-.18:lowered+.51
    const fold=(rig.leveled.p.y+s.foot.y-plant.stowed)/.58+1
    const exit=retire+fold+1.84+.36*i
    const arrive=road(t,at,dock,2.33)
    const depart=road(t,exit,exit+16.7,2.41)
    // Lower the pads before the tractor takes the ship. They stay
    // with the deck even if the hull is already off on its outbound leg.
    const base=s.foot.clone().applyQuaternion(site.flat).add(rig.leveled.p)
    if(!tow)base.y-=.55
    const socket=t>=retire?base:t<rig.atJack?site.supports[i].point:s.foot.clone().applyQuaternion(body.q).add(body.p)
    const grip=road(t,dock+.41,raised,.6)*(1-road(t,retire,retire+fold,.65))
    const dx=(1-arrive)*85+depart*91
    const p=socket.clone().addScaledVector(right,sign*dx).setY(0)
    const y=mix(plant.stowed,socket.y,grip)
    const swivel=ramp(t,dock+.14,1.36)-ramp(t,exit-1.75,1.29)
    const travel=85*arrive+rig.motion(t).x-91*depart
    return {p,y,grip,yaw:site.angle-sign*PI*.5*(1-swivel),travel,arrive,depart,retire,exit}
  }
  function wincher(i,t,body,leave){
    const s=relays[i]
    const {sign,meet,pin,reverse,anchor,socket,wind,unpin,back}=s
    const latch=ramp(t,pin,.89)*(1-ramp(t,unpin,.94))
    const lock=ramp(t,anchor+.21,1.06)*(1-ramp(t,wind-1.43,1.12))
    const join=road(t,meet-17.3,meet-1.44,2.28)
    const inch=ramp(t,meet-1.44,1.44)
    const retreat=road(t,reverse,anchor,1.73)
    const collect=road(t,wind,unpin-2.08,1.54)
    const couple=ramp(t,unpin-2.08,1.51)
    const clear=ramp(t,back,1.36)
    const exit=road(t,back+1.36,back+16,2.37)
    const loaded=rig.motion(t)
    const actual=point(s.z+plant.eyeZ+loaded.x,s.eye,plant.eyeY)
    // The last 36 cm are slow docking travel. The captive socket is
    // never opened while the drum is paying out or carrying tension.
    const roadZ=socket+(1-join)*79+(1-inch)*.36+(winch-socket)*retreat
      -(winch-socket-rig.rope.length-.36)*collect-.36*couple+.36*clear+81*exit
    const tractor=point(roadZ,s.eye)
    const pinAt=tractor.clone().addScaledVector(axis,-plant.draw).setY(plant.eyeY)
    const hook=t>=meet&&t<=back?actual:pinAt
    const gap=max(0,pinAt.clone().sub(hook).dot(axis))
    const head=hook.clone().addScaledVector(axis,.587)
    const fairlead=tractor.clone().addScaledVector(axis,-1.433).setY(plant.eyeY)
    const test=ramp(t,atPull-1.48,.85)*.36
    const taut=max(test,ramp(t,atPull,.82))*(1-ramp(t,atLock+.41,1.05))
    const sag=min(.488,.031*gap)*(1-.958*taut)
    return {latch,lock,tractor,hook,head,fairlead,gap,taut,sag,sign,exit,
      rotation:(roadZ-socket)/plant.radius,payout:gap+8*sag*sag/(3*(gap+.252))}
  }
  return {trolley,wincher}
}
