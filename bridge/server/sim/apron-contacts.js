// Right-handed frame in metres. +X starboard, +Y up, +Z into the hall.
// Preserve asymmetric hull extents. Many EE ships have an aft pivot.
import { Vector3 as V, Euler, Quaternion } from 'three'
import { portions } from './apron-hulls.js'
import { hullExtents } from '../../client/hull-extents.js'
import { hullSize } from '../../client/hangars.js'

const {abs,hypot,PI}=Math
export const rad=PI/180
const right=new V(1,0,0),up=new V(0,1,0),aft=new V(0,0,1)
const axes=[right,up,aft]
export function rotation(yaw,pitch=0,roll=0){
  return new Quaternion().setFromEuler(new Euler(pitch*rad,-yaw*rad,roll*rad,'YXZ'))
}

const trees=new WeakMap()
function hierarchy(cells){
  if(trees.has(cells))return trees.get(cells)
  function split(list){
    const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity]
    for(const cell of list)for(let i=0;i<3;i++){
      low[i]=Math.min(low[i],cell[i])
      high[i]=Math.max(high[i],cell[i+3])
    }
    const size=high.map((n,i)=>(n-low[i])*.05)
    const node={size,offset:high.map((n,i)=>(n+low[i])*.05),radius:hypot(...size)}
    if(list.length>1){
      const axis=size.indexOf(Math.max(...size))
      list.sort((a,b)=>a[axis]+a[axis+3]-b[axis]-b[axis+3])
      const mid=list.length>>1
      node.children=[split(list.slice(0,mid)),split(list.slice(mid))]
    }
    return node
  }
  const tree=split(cells.slice()).children
  trees.set(cells,tree)
  return tree
}

export function hullBox(ship){
  const s=hullSize(ship)
  const sizes=[100*s.wing,50*(s.roof+s.keel),50*(s.nose+s.tail)]
  const cells=portions(ship.classicModel)
  const radius=hullExtents[ship.classicModel]?.[5]
  const scale=ship.radius>0&&radius>0?ship.radius*100/radius:1
  return {
    parts:cells?.length?hierarchy(cells):undefined,scale,
    sizes,offset:new V(0,50*(s.roof-s.keel),50*(s.tail-s.nose)),
    radius:hypot(...sizes),invI:sizes.map((_,i)=>3/Math.max(1,sizes[(i+1)%3]**2+sizes[(i+2)%3]**2)),
  }
}

// Only expand hull portions whose bounds overlap. The index is shared
// across liveries and immutable. Transformed branches live on each pose.
function children(body){
  if(body.expanded)return body.expanded
  const {basis,scale,parts,velocity}=body
  const origin=body.origin??body.p
  return body.expanded=parts.map(part=>{
    const c=origin.clone()
    for(let i=0;i<3;i++)c.addScaledVector(basis[i],part.offset[i]*scale)
    return {basis,scale,c,origin,velocity,radius:part.radius*scale,
      sizes:part.size.map(v=>Math.max(.025,v*scale)),parts:part.children}
  })
}
// A waiting projector needs the supports under the wreck, not the
// neighbour IDs, their objects or the entire station collision index.
// Store centimetres and heading in milliradians, nearest surfaces first.
export function wreckStops(obstacles,p,radius){
  const list=[]
  function visit(b,level) {
    const distance=p.distanceTo(b.c)-b.radius
    if(distance>radius+102)return
    if(b.parts&&level<2){
      for(const child of children(b))visit(child,level+1)
    }else list.push({b,distance})
  }
  for(const b of obstacles){
    if(b.label==='Parked ship'||b.label==='Visitor'||b.label==='Terminal')visit(b,0)
  }
  return list.sort((a,b)=>a.distance-b.distance).slice(0,24).map(({b})=>[
    ...[...b.c.toArray(),...b.sizes].map(x=>Math.round(x*100)),
    Math.round(Math.atan2(b.basis[0].z,b.basis[0].x)*1000)
  ])
}

export function box(label,shape,p,q,velocity=new V()){
  const basis=axes.map(a=>a.clone().applyQuaternion(q))
  return {label,...shape,p,q,basis,velocity,c:shape.offset.clone().applyQuaternion(q).add(p)}
}
export function fixture(label,x,y,z,w,h,d,yaw=0){
  const sizes=[w/2,h/2,d/2]
  return box(label,{sizes,offset:new V(),radius:hypot(...sizes)},new V(x,y,z),rotation(yaw))
}

export function extent(b,n){
  return abs(b.basis[0].dot(n))*b.sizes[0]+abs(b.basis[1].dot(n))*b.sizes[1]+abs(b.basis[2].dot(n))*b.sizes[2]
}
export function clearance(b){
  return {bottom:b.c.y-extent(b,up),top:b.c.y+extent(b,up),left:b.c.x-extent(b,right),
    right:b.c.x+extent(b,right),bow:b.c.z+extent(b,aft),stern:b.c.z-extent(b,aft)}
}

// Centre of the portion of the support feature shared by the two boxes.
// A broadside landing loads the belly, a wing strike applies a long lever.
// Keep the reaction on the moving hull even at the edge of a narrow pier.
function support(b,n,other){
  const p=b.c.clone()
  for(let i=0;i<3;i++){
    const a=b.basis[i],dot=a.dot(n),size=b.sizes[i]
    if(abs(dot)>.027)p.addScaledVector(a,dot<0?size:-size)
    else {
      const span=extent(other,a),offset=other.c.dot(a)-b.c.dot(a)
      const centre=(Math.max(-size,offset-span)+Math.min(size,offset+span))*.5
      p.addScaledVector(a,Math.min(size,Math.max(-size,centre)))
    }
  }
  return p
}

// Separating axes for oriented hulls, including edge/edge contacts.
// Normal points away from the obstacle. Return a new vector for each hit.
export function contact(a,b){
  if(a.c.distanceToSquared(b.c)>(a.radius+b.radius)**2)return
  let depth=Infinity
  const n=new V(),delta=a.c.clone().sub(b.c),cross=new V()
  function overlaps(axis){
    const dot=axis.dot(delta)
    const distance=extent(a,axis)+extent(b,axis)-abs(dot)
    if(distance<=0)return false
    if(distance<depth){
      depth=distance
      n.copy(axis).multiplyScalar(dot<0?-1:1)
    }
    return true
  }
  for(const axis of b.basis)if(!overlaps(axis))return
  for(const axis of a.basis)if(!overlaps(axis))return
  for(const x of a.basis)for(const z of b.basis){
    cross.crossVectors(x,z)
    if(cross.lengthSq()>1e-8 && !overlaps(cross.normalize()))return
  }
  if(a.parts||b.parts){
    let best
    const first=a.parts&&(!b.parts||a.radius>=b.radius)
    for(const part of children(first?a:b)){
      const hit=first?contact(part,b):contact(a,part)
      if(!hit)continue
      if(best&&abs(best.depth-hit.depth)<.012&&best.n.dot(hit.n)>.999){
        const count=(best.count??1)+(hit.count??1)
        best.point.lerp(hit.point,(hit.count??1)/count)
        best.count=count
      }else if(!best||best.depth<hit.depth)best=hit
    }
    if(best)best.obstacle=b
    return best
  }
  return {n,depth,point:support(a,n,b),obstacle:b}
}

// Project at unchanged attitude to measure clearance from the actual
// hull. Use the same axes as contact, including for sloping crossings.
export function freeTravel(a,b,dir,limit){
  const offset=b.c.clone().sub(a.c)
  const span=a.radius+b.radius
  const along=dir.dot(offset)
  if(along< -span || along>limit+span || offset.lengthSq()-along*along>span*span)return limit
  let enter=0,exit=limit
  function clip(axis){
    const rate=dir.dot(axis),d=offset.dot(axis),r=extent(a,axis)+extent(b,axis)
    if(abs(rate)<1e-7)return abs(d)<r
    const t0=(d-r)/rate,t1=(d+r)/rate
    enter=Math.max(enter,Math.min(t0,t1))
    exit=Math.min(exit,Math.max(t0,t1))
    return exit>enter
  }
  for(const axis of b.basis)if(!clip(axis))return limit
  for(const axis of a.basis)if(!clip(axis))return limit
  const cross=new V()
  for(const x of a.basis)for(const z of b.basis){
    cross.crossVectors(x,z)
    if(cross.lengthSq()>1e-8 && !clip(cross.normalize()))return limit
  }
  if(!a.parts&&!b.parts)return enter
  const first=a.parts&&(!b.parts||a.radius>=b.radius)
  let nearest=limit
  for(const part of children(first?a:b)){
    nearest=first?freeTravel(part,b,dir,nearest):freeTravel(a,part,dir,nearest)
    if(nearest===0)break
  }
  return nearest
}

function angularImpulse(body,arm,normal){
  const torque=arm.clone().cross(normal),out=new V()
  for(let i=0;i<3;i++){
    const axis=body.basis[i]
    out.addScaledVector(axis,axis.dot(torque)*body.invI[i])
  }
  return out
}
export function deflect(body,linear,angular,hit){
  const {n,obstacle,point}=hit
  const arm=point.clone().sub(body.c)
  const relative=angular.clone().cross(arm).add(linear).sub(obstacle.velocity)
  const closing=-n.dot(relative)
  if(closing<=0)return
  const spin=angularImpulse(body,arm,n)
  const leverage=1+spin.clone().cross(arm).dot(n)
  const bounce=.15*Math.min(1,closing/18)
  const impulse=closing*(1+bounce)/leverage
  linear.addScaledVector(n,impulse)
  angular.addScaledVector(spin,impulse)
  const slide=relative.addScaledVector(n,closing),speed=slide.length()
  if(speed>.01){
    const tangent=slide.multiplyScalar(-1/speed)
    const twist=angularImpulse(body,arm,tangent)
    const brake=Math.min(impulse*.26,speed/(1+twist.clone().cross(arm).dot(tangent)))
    linear.addScaledVector(tangent,brake)
    angular.addScaledVector(twist,brake)
  }
  return {closing,impulse,speed,energy:closing*closing/leverage}
}
