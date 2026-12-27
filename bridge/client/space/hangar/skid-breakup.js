import {airframe} from './skid-airframes.js'
import {Vector3 as V,Quaternion as Q,Box3,Matrix4,Triangle} from 'three'
import {ventAt} from './skid-fire.js'
import {rigidBody} from './rigid-body.js'
import {shells} from './skid-shells.js'
import {randomUnit} from '../../hangar-traffic.js'

const {sqrt,min,max,abs}=Math
const gravity=9.81,dt=1/120
const up=new V(0,1,0),velocity=new V(),slip=new V(),offset=new V()
const ceiling=(center,support)=>support.reduce((d,c)=>max(d,-c.r.y),.016)+.016-center.y

// Detached parts are light compared with either hull. They take the
// contact's velocity, then run independent rigid bodies against the deck.
// The hull's impact already paid for the fracture. Do not kick it twice.
function* tumble(part){
  const {p,q,half,mass,time}=part
  const {x,y,z}=half
  const inertia=[y*y+z*z,z*z+x*x,x*x+y*y].map(n=>n/3)
  const chunk=rigidBody(p.clone(),q.clone(),inertia,mass)
  chunk.v.copy(part.v)
  chunk.setSpin(part.omega)
  const nodes=[]
  for(const i of [-x,x])for(const j of [-y,y])for(const k of [-z,z]){
    nodes.push({point:new V(i,j,k),r:new V()})
  }
  const contacts=[],poses=[],strikes=[]
  let rest=0
  for(let tick=0;tick<(part.v.length()>55?28:10)/dt;tick++){
    if(tick%48===0)yield
    contacts.length=0
    for(const c of nodes){
      const r=c.r.copy(c.point).applyQuaternion(chunk.q)
      const gap=chunk.p.y+r.y-.016
      const vy=chunk.speed(velocity,r).y
      if(gap>max(0,-vy*dt)+.001)continue
      c.impulse=0
      c.inv=chunk.invMass(r,up)
      c.target=vy< -1.7?-part.bounce*vy:0
      c.closing=-vy
      contacts.push(c)
    }
    // Project only numerical overlap, never constrain a free-flight pose.
    chunk.p.y+=max(0,ceiling(chunk.p,nodes))
    if(!(tick%2))poses.push({p:chunk.p.clone(),q:chunk.q.clone()})
    if(rest>29&&!(tick%2))break
    chunk.v.y-=gravity*dt
    // Thin alloy has a different area/mass ratio from a steel foot.
    const drag=1/(1+part.drag*chunk.v.length()*dt)
    chunk.v.multiplyScalar(drag)
    for(let pass=0;pass<5;pass++)for(let i=0;i<contacts.length;i++){
      const c=contacts[(tick+pass)%2?i:contacts.length-1-i]
      const j=max(-c.impulse,(c.target-chunk.speed(velocity,c.r).y)/c.inv)
      c.impulse+=j
      chunk.kick(c.r,up,j)
      if(j<=0)continue
      chunk.speed(slip,c.r).y=0
      const speed=slip.length()
      if(speed<1e-6)continue
      slip.divideScalar(speed)
      chunk.kick(c.r,slip,-min(j*part.friction,speed/chunk.invMass(c.r,slip)))
    }
    for(const c of contacts)if(c.closing>1.6&&c.impulse>.68*mass){
      const point=chunk.p.clone().add(c.r)
      strikes.push({time:time+tick*dt,point,motion:chunk.v.clone(),lost:.5*c.closing*c.impulse})
    }
    chunk.advance(dt,part.drag*.82)
    if(contacts.length&&chunk.energy()/mass<.0023)rest++
    else rest=0
  }
  part.strikes=strikes
  part.duration=(poses.length-1)/60
  part.sample=(t,p,q)=>{
    const t0=max(0,min(poses.length-1,(t-time)*60)),k=Math.floor(t0)
    const a=poses[k],b=poses[k+1]??a
    p.copy(a.p).lerp(b.p,t0-k)
    q.copy(a.q).slerp(b.q,t0-k)
    // The corner of a long rotating panel can cross the floor between
    // otherwise valid snapshots. Use the current oriented support height.
    const y=abs(offset.set(x,0,0).applyQuaternion(q).y)+abs(offset.set(0,half.y,0).applyQuaternion(q).y)+
      abs(offset.set(0,0,z).applyQuaternion(q).y)
    p.y=max(p.y,y+.016)
  }
}

// Find the nearest real triangle on the struck side. The final damaged
// skin and the torn piece share one bevelled cutting prism in model space.
function plate(model,body,hit,side,width,shift,prior){
  const inverse=body.q.clone().invert()
  const point=shift??hit.point.clone().sub(body.p).applyQuaternion(inverse)
  const out=hit.normal.clone().applyQuaternion(inverse).multiplyScalar(side==='a'?-1:1)
  const {vertices,faces}=shells[model]
  const tri=new Triangle(),p=new V(),normal=new V(),at=new V(),dir=new V()
  let best=Infinity
  for(let i=0;i<faces.length;i+=3){
    tri.a.fromArray(vertices,3*faces[i]).multiplyScalar(.01)
    tri.b.fromArray(vertices,3*faces[i+1]).multiplyScalar(.01)
    tri.c.fromArray(vertices,3*faces[i+2]).multiplyScalar(.01)
    tri.closestPointToPoint(point,p)
    tri.getNormal(normal)
    const gap=p.distanceToSquared(point)+.056*(1-abs(normal.dot(out)))
    if(gap>=best)continue
    best=gap
    at.copy(p)
    // The contact impulse is a separating direction, not necessarily
    // the exterior of the panel. On a sloping chin or a wing edge it
    // can point into the ship. Keep the winding of the source triangle.
    dir.copy(normal)
  }
  if(best>width*width*1.18||prior.some(c=>c.point.distanceTo(at)<1.17*(width+c.width)))return
  const x=new V().crossVectors(abs(dir.y)>.93?new V(0,0,1):up,dir).normalize()
  const y=new V().crossVectors(dir,x)
  const basis=new Q().setFromRotationMatrix(new Matrix4().makeBasis(x,y,dir))
  const cut={point:at,basis,inverse:basis.clone().invert(),width,side,panels:[]}
  // Shrink the contact box to the part of the prism actually occupied.
  const bounds=new Box3()
  for(let i=0;i<faces.length;i+=3){
    const face=[]
    for(let j=i;j<i+3;j++)face.push(new V().fromArray(vertices,3*faces[j]).multiplyScalar(.01))
    if(!nearCut(cut,face))continue
    const part=splitSkin(cut,face)
    for(const v of part)bounds.expandByPoint(v)
    for(let j=2;j<part.length;j++)cut.panels.push(new Triangle(part[0],part[j-1],part[j]))
  }
  if(bounds.isEmpty())return
  const center=bounds.getCenter(new V())
  const half=bounds.getSize(new V()).multiplyScalar(.5)
  half.z=max(.072,half.z)
  if(half.x<.12||half.y<.12)return
  cut.center=center
  const r=center.clone().applyQuaternion(basis).add(at).applyQuaternion(body.q)
  const q=body.q.clone().multiply(basis)
  const aim=dir.clone().applyQuaternion(body.q)
  const v=new V().crossVectors(body.w,r).add(body.v)
  // The pressure wave releases skin along the tangent of the collision,
  // which leaves the seam clear of the other ship.
  const tangent=new V().crossVectors(aim,up)
  if(tangent.dot(hit.motion)<0)tangent.negate()
  const power=min(1,sqrt(hit.lost/18e6))
  v.lerp(hit.motion,.73).addScaledVector(aim,1.6+2.7*power)
    .addScaledVector(tangent,4.5+6.1*power).addScaledVector(up,2.4+4.2*power)
  const omega=new V().crossVectors(r.clone().normalize(),aim).multiplyScalar(9).add(body.w)
  return {kind:'skin',cut,half,omega,v,q,p:body.p.clone().add(r),
    time:hit.time,mass:31*half.x*half.y,drag:.014,friction:.55,bounce:.29}
}

// Polygon clipping carries optional UVs and normals by the same weights
// as the physical coordinates. Output is in the frame of the fracture.
const box=new Box3()
export function nearCut(cut,face){
  return box.setFromPoints(face).distanceToPoint(cut.point)<1.45*cut.width
}
const planes=[[1,0,0,1],[-1,0,0,1],[0,1,0,.73],[0,-1,0,.73],[0,0,1,.19],[0,0,-1,.155],
  [.8,.84,0,1.14],[-.8,-.76,0,1.09],[.83,-.81,0,1.19],[-.87,.76,0,1.21]]
export function splitSkin(cut,face,emit){
  let polygon=face.map(p=>p.sub(cut.point).applyQuaternion(cut.inverse))
  for(const [x,y,z,d] of planes){
    if(polygon.length<3)return []
    const inside=[],outside=[]
    let a=polygon.at(-1),da=a.x*x+a.y*y+a.z*z-d*cut.width
    for(const b of polygon){
      const db=b.x*x+b.y*y+b.z*z-d*cut.width
      if((db>0)!==(da>0)){
        const u=da/(da-db)
        const v=a.clone().lerp(b,u)
        if(emit){
          v.uv=a.uv.clone().lerp(b.uv,u)
          v.n=a.n.clone().lerp(b.n,u)
        }
        inside.push(v)
        outside.push(v)
      }
      if(db<=0)inside.push(b)
      else outside.push(b)
      a=b;da=db
    }
    if(emit&&outside.length>=3)emit(outside)
    polygon=inside
  }
  return polygon.length>=3?polygon:[]
}

// Estimate damage from the energy dissipated in hull contacts, including
// glancing blows that resolve as several impulses in one solver step.
// No plating is removed by a near pass, a deck scrape or speed alone.
export function strikeDamage(impacts){
  const work=impacts.reduce((total,h)=>total+max(0,h.lost),0)/1e6
  const level=work>=700?5:work>=175?4:work>=60?3:work>=1.2?2:work>0?1:0
  const name=['Clear','Scuff','Loose plating','Split seam','Breach','Structural failure'][level]
  return {level,work,name}
}
function shear(model,side,solve,hits,damage){
  const count=damage.level-1
  if(count<1)return []
  const pieces=[],cuts=[]
  function tryCut(hit,width,shift){
    const part=plate(model,solve.sample(hit.time)[side],hit,side,width,shift,cuts)
    if(!part)return
    pieces.push(part)
    cuts.push(part.cut)
  }
  // Prefer distinct contact points. A single localised strike propagates
  // out along the adjacent skin, never releasing the same piece twice.
  const width=.64+min(4.36,sqrt(damage.work/9))
  for(const hit of hits.slice(0,10)){
    if(hit.lost<1.2e6&&pieces.length)continue
    const local=.64+min(3.1,sqrt(max(0,hit.lost)/9e6))
    tryCut(hit,pieces.length?min(width*.73,local):width)
    if(pieces.length===count)break
  }
  if(pieces.length&&pieces.length<count){
    const c=cuts[0]
    const hit=hits.find(h=>h.time===pieces[0].time)
    for(let i=0;i<12&&pieces.length<count;i++){
      const a=i*2.39996,scale=.58-.075*pieces.length
      const offset=new V(Math.cos(a),Math.sin(a),0).multiplyScalar((1.25+scale*1.22)*width)
      const next=offset.applyQuaternion(c.basis).add(c.point)
      tryCut(hit,width*scale,next)
    }
  }
  return pieces
}

export function* breakage(solve,target,seed){
  const rng={seed},unit=()=>randomUnit(rng),j=()=>2*unit()-1
  const parts=[]
  const strikes=[...solve.impacts].sort((a,b)=>b.lost-a.lost)
  const damage=solve.damage=strikeDamage(strikes)
  parts.push(...shear(airframe(solve).model,'a',solve,strikes,damage),...shear(target.type,'b',solve,strikes,damage))
  parts.sort((a,b)=>a.time-b.time)
  if(solve.failure){
    const {side}=solve.failure
    // The casting is still attached at the instant of the explosion.
    // Select a real surface that survives the later hull cuts so that
    // the soot mark and continuing fire stay on the feed.
    const {vent,normal}=ventAt({parts,model:solve.model},side)
    const a=solve.sample(0).a
    const r=vent.clone().applyQuaternion(a.q)
    const n=normal.clone().applyQuaternion(a.q)
    const motion=new V().crossVectors(a.w,r).add(a.v)
    for(let i=0;i<7;i++){
      const span=.112+.29*unit()
      const half=new V(span,.39*span,.148*span)
      const p=r.clone().add(a.p).addScaledVector(n,.15)
      const v=motion.clone().addScaledVector(n,5.11+7.6*unit())
      v.add(new V(side*unit()*8.1,unit()*3,j()*4).applyQuaternion(a.q))
      parts.push({kind:'chip',time:0,p,v,q:a.q.clone(),omega:new V(j(),j(),j()).multiplyScalar(16),
        half,mass:1740*half.x*half.y*half.z,bounce:.32,drag:.022,friction:.53})
    }
  }
  for(const fault of solve.failures){
    const b=fault.breakage
    if(!b)continue
    const s=fault.index%2?1:-1
    const p=b.point.clone().add(new V(0,.28,0).applyQuaternion(b.q))
    const v=b.motion.clone().multiplyScalar(.62)
    v.y=max(0,b.motion.y)
    v.add(new V(4.2*s,0,0).applyQuaternion(b.q))
    const omega=new V(2.4*j(),1.3*j(),-s*3.6).add(b.spin)
    parts.push({kind:'shoe',index:fault.index,time:b.time,p,q:b.q,v,omega,half:new V(.73,.28,1.08),
      mass:345,bounce:.19,drag:.0025,friction:.77})
  }
  const hits=[...solve.impacts,...solve.scrapes].sort((a,b)=>b.lost-a.lost)
  for(const hit of hits.slice(0,5)){
    const heat=min(1,sqrt(hit.lost/8e6))
    if(heat<.13)continue
    const n=Math.round(heat*7)
    for(let i=0;i<n;i++){
      const r=.084+heat*.32*unit()
      const half=new V(r,.42*r+.24*r*j(),.19*r)
      const v=hit.motion.clone().multiplyScalar(.44+.42*unit())
      v.addScaledVector(hit.normal,-2*j()).add(new V(j()*9,3.22+unit()*6,j()*9))
      const q=new Q().setFromAxisAngle(new V(j(),j(),j()).normalize(),3.14*j())
      parts.push({kind:'chip',time:hit.time,p:hit.point.clone(),v,q,omega:new V(j(),j(),j()).multiplyScalar(24),
        half,mass:1740*half.x*half.y*half.z,bounce:.37,drag:.024,friction:.53})
    }
  }
  for(const part of parts)yield* tumble(part)
  return parts
}
