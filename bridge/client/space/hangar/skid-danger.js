import {airframe} from './skid-airframes.js'
import {Vector3 as V,Quaternion as Q} from 'three'
import {surfaceProbe} from './skid-contact.js'
import {fittings} from './fittings.js'

const {min,max,sqrt}=Math
const pad=new V(),probe=new V(),tip=new V(),velocity=new V()
const peaks=[.24,.66,1.1,1.53,1.76]

// The cab is tall in front and low at the back. Neither a pedestrian
// nor a flying plate should hit an invisible second storey on the bed.
const cab=[[-2.58,-.76,-1.12,2.32,.10,1.12],[-.12,.10,-1.13,2.26,1.73,1.13]]
function closestBox(face){
  let d=0
  for(let i=0;i<3;i++){
    const p=probe.getComponent(i)
    const v=max(face[i],min(face[i+3],p))
    d+=(v-p)**2
    tip.setComponent(i,v)
  }
  return sqrt(d)
}

function shoes(model){
  return fittings[model][1].map(([x,y,z])=>({x,y,z,
    foot:[x-.73,0,z-1.08,x+.73,0,z+1.08],post:[x-.46,0,z-.4,x+.46,y,z+.4]}))
}

// Frame-addressable hazard field shared by local incident roles and by
// ordinary passengers using the surrounding apron. No view/camera state.
export function dangerField(e,slot,target){
  const {solve}=e,cars=solve.traffic?.cars??[]
  const sides=[
    {model:surfaceProbe(airframe(slot).model),inv:new Q(),feet:shoes(slot.classicModel),id:'inbound'},
    {model:surfaceProbe(target.type),inv:new Q(),feet:shoes(target.classicModel),id:'parked'}
  ]
  const chunks=solve.parts.map(part=>({
    part,p:new V(),q:new Q(),v:new V(),inv:new Q(),radius:part.half.length(),
    face:[...part.half.toArray().map(x=>-x),...part.half.toArray()]
  }))
  const motors=cars.map(c=>({c,inv:new Q()}))
  const timeEnd=max(7,solve.duration,...cars.map(c=>c.frames.length/60),...solve.parts.map(p=>p.duration+p.time))
  let current=-Infinity,suspended=0,active=[]
  const other=new Q()
  function set(t,lift=0){
    const stamp=max(0,min(timeEnd,t))
    if(stamp===current&&lift===suspended)return
    current=stamp
    suspended=lift
    const {a,b}=solve.sample(stamp)
    if(lift)b.p.y+=lift
    for(const [index,side] of sides.entries()){
      const body=side.body=index?b:a
      side.model.set(body)
      side.inv.copy(body.q).invert()
      for(const [i,f] of side.feet.entries()){
        f.foot[1]=f.post[1]=body.short[i]-body.keel
        f.foot[4]=min(f.y,f.foot[1]+.56)
      }
    }
    for(const m of motors){
      m.body=m.c.sample(stamp)
      m.inv.copy(m.body.q).invert()
    }
    active.length=0
    for(const chunk of chunks){
      const p=chunk.part
      if(stamp<p.time||stamp>p.time+p.duration+.42)continue
      p.sample(stamp,chunk.p,chunk.q)
      p.sample(stamp+.008,chunk.v,other)
      chunk.v.sub(chunk.p).multiplyScalar(125)
      chunk.inv.copy(chunk.q).invert()
      active.push(chunk)
    }
  }

  const surface=new V(),axis=new V(),along=new V(),r=new V()
  function check(position,height=1.82,span=.28,range=3,filter){
    let best=range,kind,closing=0,speed=0,mass=0,y=0,source
    function take(body,d,tag,point,which,weight){
      if(d>=best)return
      const b=body.p
      axis.subVectors(pad,point)
      if(axis.lengthSq()<1e-10)axis.subVectors(pad,b).setY(0)
      axis.normalize()
      if(body.w)velocity.crossVectors(body.w,r.subVectors(point,b)).add(body.v)
      else velocity.copy(body.v)
      best=d
      surface.copy(axis)
      along.copy(velocity)
      closing=velocity.dot(axis)
      speed=velocity.length()
      y=pad.y
      kind=tag
      mass=weight
      source=which
    }
    for(const s of sides){
      const b=s.body
      if((filter&&!filter(s.id))||position.distanceToSquared(b.p)>(48+range)**2)continue
      for(const h of peaks){
        pad.copy(position)
        pad.y+=min(height-.085,h)
        const d=s.model.near(pad,max(.001,best+span),tip)
        if(Number.isFinite(d))take(b,d-span,s.id,tip,s.id,1e5)
        if(h>=height-.085)break
      }
      // Check the pad and the telescoping leg separately. A raised
      // shoe can be above a prone worker but still meet a bearer's head.
      for(const h of peaks){
        pad.copy(position)
        pad.y+=min(height-.085,h)
        probe.subVectors(pad,b.p).applyQuaternion(s.inv)
        for(const f of s.feet){
          if(Math.abs(probe.x-f.x)>span+best+.73||Math.abs(probe.z-f.z)>span+best+1.08)continue
          let d=closestBox(f.foot)-span
          if(d<best)take(b,d,'shoe',tip.applyQuaternion(b.q).add(b.p),s.id,1e5)
          d=closestBox(f.post)-span
          if(d<best)take(b,d,'shoe',tip.applyQuaternion(b.q).add(b.p),s.id,1e5)
        }
        if(h>=height-.085)break
      }
    }
    for(const m of motors){
      const b=m.body
      if((filter&&!filter('vehicle'))||position.distanceToSquared(b.p)>(4+range)**2)continue
      for(const h of peaks){
        pad.copy(position)
        pad.y+=min(height-.085,h)
        probe.subVectors(pad,b.p).applyQuaternion(m.inv)
        for(const box of cab){
          const d=closestBox(box)-span
          if(d<best)take(b,d,'vehicle',tip.applyQuaternion(b.q).add(b.p),m.c.index,m.c.mass)
        }
        if(h>=height-.085)break
      }
    }
    if(!filter||filter('debris'))for(const c of active){
      if(position.distanceToSquared(c.p)>(range+c.radius+height)**2)continue
      for(const h of peaks){
        pad.copy(position)
        pad.y+=min(height-.085,h)
        probe.subVectors(pad,c.p).applyQuaternion(c.inv)
        const d=closestBox(c.face)-span
        if(d<best)take(c,d,'debris',tip.applyQuaternion(c.q).add(c.p),c.part.kind,c.part.mass)
        if(h>=height-.085)break
      }
    }
    return kind?{kind,source,normal:surface.clone(),motion:along.clone(),gap:best,y,closing,speed,mass,time:current}:null
  }
  return {set,check,timeEnd}
}
