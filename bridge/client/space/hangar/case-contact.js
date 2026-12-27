import {Vector3 as V} from 'three'
import {rigidBody} from './rigid-body.js'

// Lift-local metres. Half-extents include the reinforced corners, so
// an optics case rolling onto an end has a very different moment arm
// from a mailbag falling flat on its side.
const {abs,min,max,sqrt}=Math
const up=new V(0,1,0)
const axis=new V(),normal=new V(),delta=new V(),point=new V(),other=new V()
const armA=new V(),armB=new V(),speed=new V(),velocity=new V(),tangent=new V()
const fixed=()=>0
export function packageBody(p,q,size,mass){
  const [x,y,z]=size
  const inertia=[(y*y+z*z)/3,(x*x+z*z)/3,(x*x+y*y)/3]
  const body=rigidBody(p,q,inertia,mass||1)
  if(!mass){
    // Powered platform with a prescribed velocity.
    body.kick=body.invMass=fixed
  }
  body.inverse=mass?1/mass:0
  body.axes=[new V(),new V(),new V()]
  body.size=size
  body.radius=sqrt(x*x+y*y+z*z)
  return align(body)
}

export function align(b){
  b.axes[0].set(1,0,0).applyQuaternion(b.q)
  b.axes[1].set(0,1,0).applyQuaternion(b.q)
  b.axes[2].set(0,0,1).applyQuaternion(b.q)
  return b
}

function resolve(a,b,p,n,bounce,friction){
  armA.subVectors(p,a.p)
  a.speed(speed,armA)
  if(b){
    armB.subVectors(p,b.p)
    speed.sub(b.speed(velocity,armB))
  }
  const vn=speed.dot(n)
  if(vn>=0)return
  const inv=a.invMass(armA,n)+(b?b.invMass(armB,n):0)
  const j=-(1+(vn<-.86?bounce:0))*vn/inv
  a.kick(armA,n,j)
  if(b)b.kick(armB,n,-j)
  a.speed(speed,armA)
  if(b)speed.sub(b.speed(velocity,armB))
  tangent.copy(speed).addScaledVector(n,-speed.dot(n))
  const vt=tangent.length()
  if(vt<1e-7)return
  tangent.multiplyScalar(1/vt)
  const jt=min(friction*j,vt/(a.invMass(armA,tangent)+(b?b.invMass(armB,tangent):0)))
  a.kick(armA,tangent,-jt)
  if(b)b.kick(armB,tangent,jt)
}

export function extent(b,n){
  return abs(b.axes[0].dot(n))*b.size[0]+abs(b.axes[1].dot(n))*b.size[1]+abs(b.axes[2].dot(n))*b.size[2]
}
function support(b,n,out,sign){
  out.copy(b.p)
  for(let i=0;i<3;i++){
    const d=n.dot(b.axes[i])*sign
    if(abs(d)>.012)out.addScaledVector(b.axes[i],d>0?b.size[i]:-b.size[i])
  }
}

// Narrow phase on all fifteen separating axes. The two supports
// define a shared contact, including oblique edge-to-edge impacts.
export function separate(a,b){
  delta.subVectors(a.p,b.p)
  if(delta.lengthSq()>(a.radius+b.radius)**2)return
  let depth=Infinity
  for(let i=0;i<15;i++){
    let n
    if(i<3)n=a.axes[i]
    else if(i<6)n=b.axes[i-3]
    else{
      n=axis.crossVectors(a.axes[(i-6)/3|0],b.axes[i%3])
      const length=n.lengthSq()
      if(length<1e-8)continue
      n.multiplyScalar(1/sqrt(length))
    }
    const d=delta.dot(n),overlap=extent(a,n)+extent(b,n)-abs(d)
    if(overlap<=0)return
    if(overlap<depth){
      depth=overlap
      normal.copy(n)
      if(d<0)normal.negate()
    }
  }
  support(a,normal,point,-1)
  support(b,normal,other,1)
  point.lerp(other,.5)
  // Limit tangential offsets to the shared contact patch (in
  // particular when a small corner lands near the end of the bed).
  for(let i=0;i<3;i++){
    const n=a.axes[i],r=a.size[i],d=axis.subVectors(point,a.p).dot(n)
    point.addScaledVector(n,max(-r,min(r,d))-d)
  }
  resolve(a,b,point,normal,.18,.41)
  const shift=.89*max(0,depth-.00018)/(a.inverse+b.inverse)
  a.p.addScaledVector(normal,a.inverse*shift)
  b.p.addScaledVector(normal,-b.inverse*shift)
}

// Resolve every supported vertex, alternating order to avoid biasing
// a flat resting face toward one corner. No artificial upright snap.
export function floorContact(b,height,back){
  const low=b.p.y-extent(b,up)
  if(low>height+.0003)return
  for(let k=0;k<8;k++){
    const bits=back?7-k:k
    point.copy(b.p)
    for(let i=0;i<3;i++)point.addScaledVector(b.axes[i],bits&(1<<i)?b.size[i]:-b.size[i])
    if(point.y<=height+.0003)resolve(b,null,point,up,.19,.57)
  }
  if(low<height)b.p.y+=height-low
}
