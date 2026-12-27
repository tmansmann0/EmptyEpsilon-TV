// Visual aftermath only. The authoritative contact and loss of the
// mission ship have already happened on the server. Distances in metres.
import {Vector3 as V,Quaternion as Q,Euler,Box3} from 'three'
import {randomUnit} from '../../hangar-traffic.js'
import {rigidBody} from './rigid-body.js'

const {min,max,abs,exp,PI}=Math
const step=1/90
const directions=[]
for(const x of [-1,0,1])for(const y of [-1,0,1])for(const z of [-1,0,1]){
  if(x||y||z)directions.push(new V(x,y,z))
}

// The native mesh is a triangle soup. Split on a few oblique seams
// through the fuselage and the two nacelles. Every triangle retains
// its original normal, paint, texture coordinates and scale.
function separate(geometry,ratio){
  const pos=geometry.attributes.position,indices=geometry.index
  const vertices=Array.from({length:pos.count},(_,i)=>new V().fromBufferAttribute(pos,i).multiplyScalar(ratio))
  const bounds=new Box3().setFromPoints(vertices),size=bounds.getSize(new V())
  const groups=new Map(),mid=new V()
  for(let i=0;i<(indices?.count??pos.count);i+=3){
    const a=indices?indices.getX(i):i,b=indices?indices.getX(i+1):i+1,c=indices?indices.getX(i+2):i+2
    mid.copy(vertices[a]).add(vertices[b]).add(vertices[c]).multiplyScalar(1/3).sub(bounds.min)
    const x=mid.x/max(.01,size.x)-.5,y=mid.y/max(.01,size.y)-.5,z=mid.z/max(.01,size.z)
    const pod=abs(x)>.213+.09*(z-.5)-.036*y
    const key=pod?(x<0?0:2)+(z-.14*y>.52?1:0):z+.34*x<.22?4:z-.21*x+.12*y<.68?5:z<.842+.16*x?6:7
    if(!groups.has(key))groups.set(key,[])
    groups.get(key).push(a,b,c)
  }
  const pieces=[]
  for(const [key,index] of groups){
    const bounds=new Box3()
    for(const i of index)bounds.expandByPoint(vertices[i])
    const center=bounds.getCenter(new V()),dim=bounds.getSize(new V())
    const support=new Set()
    for(const dir of directions){
      let best=-Infinity,which
      for(const i of index){
        const d=vertices[i].dot(dir)
        if(d>best){best=d;which=i}
      }
      support.add(which)
    }
    const nodes=Array.from(support,i=>vertices[i].clone().sub(center))
    const {x,y,z}=dim
    const moments=[y*y+z*z,z*z+x*x,x*x+y*y].map(s=>max(.18,s/12))
    const mass=max(.08,x*y*z)**.72
    pieces.push({key,index,center,nodes,moments,mass,dim})
  }
  return {pieces,size}
}

function walls(k,hit){
  const list=[
    [0,1,0,-2.247*k+.09],[0,-1,0,-2.51*k],[0,0,-1,-18.692*k],
    [-1,0,0,-10.06*k],[1,0,0,-10.06*k]
  ].map(([x,y,z,d])=>({n:new V(x,y,z),d}))
  if(hit){
    const n=new V(hit.nx,hit.ny,hit.nz).normalize(),p=new V(hit.x,hit.y,hit.z).multiplyScalar(k)
    if(n.lengthSq()>.9&&!list.some(b=>n.dot(b.n)>.999&&abs(p.dot(n)-b.d)<.25))
      list.push({n,d:n.dot(p),fixture:true})
  }
  return list
}

// Resolve the support points of each piece against the floor and the
// surface struck. Replays advance on demand in fixed steps. Seeking
// backwards samples recorded states without rewinding the game.
function evolve(part,body,planes,events,stops){
  const {nodes,mass}=part
  const velocity=new V(),slip=new V(),delta=new V()
  const reach=part.dim.length()*.5+1
  const bounds=planes.map(({n,d,fixture})=>{
    if(fixture){
      // A sloped fairing may already overhang the impact plane. Don't
      // move the whole section just to fit its new contact proxy.
      for(const node of nodes)d=min(d,velocity.copy(node).applyQuaternion(body.q).add(body.p).dot(n))
    }
    return {n,d}
  })
  const poses=[],contacts=[],offsets=nodes.map(()=>new V())
  let rest=0
  const save=()=>poses.push({p:body.p.clone(),q:body.q.clone()})
  save()
  function advance(){
    const time=(poses.length-1)*step
    body.v.y-=9.81*step
    body.v.multiplyScalar(exp(-.026*step))
    contacts.length=0
    for(let i=0;i<nodes.length;i++)offsets[i].copy(nodes[i]).applyQuaternion(body.q)
    for(const {n,d} of bounds){
      const distance=body.p.dot(n)-d
      let overlap=0
      for(const r of offsets){
        const gap=distance+r.dot(n)
        overlap=max(overlap,-gap)
        const rate=body.speed(velocity,r).dot(n)
        if(gap>.002+max(0,-rate*step))continue
        contacts.push({n,r,inv:body.invMass(r,n),target:rate< -3?-.115*rate:0,impulse:0,rate})
      }
      if(overlap>0)body.p.addScaledVector(n,overlap)
    }
    // A fractured panel can land on a neighbour, then slide off it.
    // Resolve against the local parts of parked hulls, not just their
    // maximum height. A clear under-wing passage stays open.
    for(const box of stops){
      if(body.p.distanceToSquared(box.p)>(reach+box.radius)**2)continue
      let depth=0,push
      for(const r of offsets){
        delta.addVectors(body.p,r).sub(box.p)
        let gap=-Infinity,n
        for(let i=0;i<3;i++){
          const d=delta.dot(box.normals[i]),g=abs(d)-box.half[i]
          if(g>gap){gap=g;n=box.normals[d<0?i+3:i]}
        }
        if(gap>1.6)continue
        const rate=body.speed(velocity,r).dot(n)
        if(gap>.002+max(0,-rate*step))continue
        if(-gap>depth){depth=-gap;push=n}
        contacts.push({n,r,inv:body.invMass(r,n),target:rate< -3?-.094*rate:0,impulse:0,rate})
      }
      if(push)body.p.addScaledVector(push,min(.12,depth))
    }
    for(let j=0;j<5;j++)for(let i=0;i<contacts.length;i++){
      const c=contacts[j&1?contacts.length-1-i:i],{r,n}=c
      const f=max(-c.impulse,(c.target-body.speed(velocity,r).dot(n))/c.inv)
      c.impulse+=f
      body.kick(r,n,f)
      if(f<=0)continue
      body.speed(slip,r)
      slip.addScaledVector(n,-slip.dot(n))
      const speed=slip.length()
      if(speed<.0001)continue
      slip.multiplyScalar(1/speed)
      body.kick(r,slip,-min(.53*f,speed/body.invMass(r,slip)))
    }
    let worst
    for(const c of contacts){
      if(c.rate< -3&&c.impulse>mass*1.2&&(!worst||c.impulse>worst.impulse))worst=c
    }
    if(worst)events.push({time,point:body.p.clone().add(worst.r),normal:worst.n,speed:-worst.rate})
    body.advance(step,.074)
    rest=contacts.length&&body.energy()/mass<.01?rest+1:0
    save()
  }
  part.sample=(age,p,q)=>{
    const frame=max(0,min(age,16))/step
    while(poses.length-1<frame&&rest<36)advance()
    const i=min(poses.length-1,Math.floor(frame)),a=poses[i],b=poses[i+1]??a
    p.copy(a.p).lerp(b.p,frame-i)
    q.copy(a.q).slerp(b.q,frame-i)
  }
}

export function fracture(geometry,ratio,pass,k){
  const {pieces,size}=separate(geometry,ratio)
  const hit=pass.hits?.at(-1),planes=walls(k,hit)
  const {at,vx,vy,vz,wx,wy,wz}=pass.wreck
  const stops=(pass.wreck.stops??[]).map(row=>{
    const c=Math.cos(row[6]/1000),s=Math.sin(row[6]/1000)
    const half=row.slice(3,6).map(v=>v/100)
    return {p:new V().fromArray(row).multiplyScalar(.01),half,radius:Math.hypot(...half),
      normals:[new V(c,0,s),new V(0,1,0),new V(-s,0,c),new V(-c,0,-s),new V(0,-1,0),new V(s,0,-c)]}
  })
  const raw=new V(vx,vy,vz),angular=new V(wx,wy,wz).clampLength(0,1.5)
  const center=new V(pass.x,pass.y,pass.depth).multiplyScalar(k)
  const q=new Q().setFromEuler(new Euler(pass.pitch*PI/180,-pass.yaw*PI/180,pass.roll*PI/180,'YXZ'))
  const rng={seed:Math.floor(at*10000)>>>0},j=()=>randomUnit(rng)*2-1
  const speed=min(20,4+.073*size.length())*(.47+.53*(hit?.force??.5))
  const events=[],average=new V()
  let total=0
  for(const part of pieces){
    const offset=part.center.clone().applyQuaternion(q)
    part.p=center.clone().add(offset)
    part.v=new V().crossVectors(angular,offset).addScaledVector(offset.clone().normalize(),speed*(.87+.3*j()))
    part.v.addScaledVector(new V(j(),j()*.72,j()),speed*.42)
    total+=part.mass
    average.addScaledVector(part.v,part.mass)
  }
  // Internal separation impulses cancel in the centre-of-mass frame.
  average.multiplyScalar(1/max(.001,total))
  for(const part of pieces){
    const body=rigidBody(part.p.clone(),q.clone(),part.moments,part.mass)
    body.v.copy(part.v).sub(average).add(raw)
    const spin=min(1.75,speed/max(1,part.dim.length()))
    body.setSpin(angular.clone().addScaledVector(new V(j(),j(),j()),spin))
    part.v.copy(body.v)
    evolve(part,body,planes,events,stops)
  }
  return {pieces,events,center,size}
}
