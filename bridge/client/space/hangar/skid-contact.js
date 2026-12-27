import {Vector3,Triangle,Box3,Quaternion} from 'three'
import {shells} from './skid-shells.js'

// The two moving bodies share a tree even for different coloured versions
// of the same hull. Only points on candidate faces are transformed. The
// cache belongs to a solve, never to a display or a particular camera.
const cache=new Map()
const {min,max,sqrt,abs}=Math
function build(model){
  if(cache.has(model))return cache.get(model)
  const {vertices,faces,inertia}=typeof model==='string'?shells[model]:model
  const pts=[],list=[]
  for(let i=0;i<vertices.length;i+=3)pts.push(new Vector3().fromArray(vertices,i).multiplyScalar(.01))
  for(let i=0;i<faces.length;i+=3){
    const a=faces[i],b=faces[i+1],c=faces[i+2]
    const mid=pts[a].clone().add(pts[b]).add(pts[c]).multiplyScalar(1/3)
    list.push({a,b,c,mid})
  }
  let index=0
  function node(rows){
    const box=new Box3()
    for(const {a,b,c} of rows)box.expandByPoint(pts[a]).expandByPoint(pts[b]).expandByPoint(pts[c])
    const center=box.getCenter(new Vector3()),size=box.getSize(new Vector3()).multiplyScalar(.5)
    const piece={center,size,index:index++}
    if(rows.length===1)return {...piece,rows}
    const k=size.x>size.y&&size.x>size.z?'x':size.z>size.y?'z':'y'
    rows.sort((a,b)=>a.mid[k]-b.mid[k])
    const n=rows.length>>1
    piece.left=node(rows.slice(0,n))
    piece.right=node(rows.slice(n))
    return piece
  }
  const data={tree:node(list),pts,inertia,count:index}
  cache.set(model,data)
  return data
}

// The service lane, foot crews and loose equipment all query the same
// hull triangles as the ship pair. Bring the probe into the BVH's local
// space, so a wing with air below it never acts like a solid wall.
export function surfaceProbe(model){
  const {tree,pts}=build(model)
  const at=new Vector3(),closest=new Vector3(),p=new Vector3(),tri=new Triangle()
  let state,best
  function visit(node){
    const c=node.center,s=node.size
    const dx=max(0,abs(at.x-c.x)-s.x),dy=max(0,abs(at.y-c.y)-s.y),dz=max(0,abs(at.z-c.z)-s.z)
    if(dx*dx+dy*dy+dz*dz>=best)return
    if(!node.rows){visit(node.left);visit(node.right);return}
    const {a,b,c:i}=node.rows[0]
    tri.set(pts[a],pts[b],pts[i]).closestPointToPoint(at,p)
    const d=at.distanceToSquared(p)
    if(d<best){best=d;closest.copy(p)}
  }
  const inverse=new Quaternion()
  return {set(body){
    state=body
    inverse.copy(body.q).invert()
  },near(position,radius,out){
    at.copy(position).sub(state.p).applyQuaternion(inverse)
    best=radius*radius
    visit(tree)
    if(best>=radius*radius)return Infinity
    out.copy(closest).applyQuaternion(state.q).add(state.p)
    return sqrt(best)
  }}
}

function collider(model){
  const {tree,pts,count,inertia}=build(model)
  const bounds=Array.from({length:count},()=>({p:new Vector3(),h:new Vector3()}))
  const points=pts.map(()=>new Vector3())
  let pose,tick=0
  const x=new Vector3(),y=new Vector3(),z=new Vector3()
  function orient(state){
    pose=state
    tick++
    x.set(1,0,0).applyQuaternion(pose.q)
    y.set(0,1,0).applyQuaternion(pose.q)
    z.set(0,0,1).applyQuaternion(pose.q)
  }
  function vertex(i){
    const point=points[i]
    if(point.tick!==tick){
      point.copy(pts[i]).applyQuaternion(pose.q).add(pose.p)
      point.tick=tick
    }
    return point
  }
  function box(node){
    const b=bounds[node.index]
    if(b.tick!==tick){
      const a=node.size
      b.p.copy(node.center).applyQuaternion(pose.q).add(pose.p)
      b.h.set(Math.abs(x.x)*a.x+Math.abs(y.x)*a.y+Math.abs(z.x)*a.z,
        Math.abs(x.y)*a.x+Math.abs(y.y)*a.y+Math.abs(z.y)*a.z,
        Math.abs(x.z)*a.x+Math.abs(y.z)*a.y+Math.abs(z.z)*a.z)
      b.tick=tick
    }
    return b
  }
  return {tree,vertex,orient,box,inertia}
}

const clamp=u=>min(1,max(0,u))
const sub=new Vector3(),ab=new Vector3(),cd=new Vector3()
const first=new Vector3(),second=new Vector3(),tmp=new Vector3()
const faceA=new Triangle(),faceB=new Triangle()

// Closest points on two closed triangles are a vertex and a face, or
// two edges. Include the latter so long, thin, swept wings cannot pass
// through one another between adjacent vertices.
export function contactPair(firstName,secondName){
  const a=collider(firstName),b=collider(secondName)
  let best,limit,collect
  const out={left:new Vector3(),right:new Vector3(),gap:0}
  function candidate(l,r){
    const d=l.distanceToSquared(r)
    if(d>=best)return
    best=d
    if(!collect)limit=sqrt(d)
    out.left.copy(l)
    out.right.copy(r)
  }
  function edges(u,v,w,k){
    ab.subVectors(v,u);cd.subVectors(k,w);sub.subVectors(u,w)
    const x=ab.lengthSq(),y=cd.lengthSq(),z=ab.dot(cd)
    if(x<1e-9||y<1e-9)return
    const i=sub.dot(ab),j=sub.dot(cd),den=x*y-z*z
    if(den<1e-10)return
    const s=clamp((z*j-i*y)/den),t=(s*z+j)/y
    // Endpoints are covered by the vertex-face tests.
    if(s===0||s===1||t<=0||t>=1)return
    first.copy(u).addScaledVector(ab,s);second.copy(w).addScaledVector(cd,t)
    candidate(first,second)
  }
  // AABB overlap is extremely loose on the long tapered fuselage
  // panels. Reject triangle pairs entirely outside the other face slab.
  function outside(A,B,C,D,E,F){
    ab.subVectors(B,A);cd.subVectors(C,A)
    first.crossVectors(ab,cd)
    const k=first.dot(A),m=limit*first.length()
    const u=first.dot(D)-k
    if(abs(u)<=m)return false
    if(u>m)return first.dot(E)-k>m&&first.dot(F)-k>m
    return first.dot(E)-k< -m&&first.dot(F)-k< -m
  }
  function tri(l,r){
    const A=a.vertex(l.a),B=a.vertex(l.b),C=a.vertex(l.c)
    const D=b.vertex(r.a),E=b.vertex(r.b),F=b.vertex(r.c)
    if(outside(A,B,C,D,E,F)||outside(D,E,F,A,B,C))return
    if(collect)best=limit*limit
    faceA.set(A,B,C)
    faceB.set(D,E,F)
    candidate(A,faceB.closestPointToPoint(A,tmp))
    candidate(B,faceB.closestPointToPoint(B,tmp))
    candidate(C,faceB.closestPointToPoint(C,tmp))
    candidate(faceA.closestPointToPoint(D,tmp),D)
    candidate(faceA.closestPointToPoint(E,tmp),E)
    candidate(faceA.closestPointToPoint(F,tmp),F)
    edges(A,B,D,E);edges(A,B,E,F);edges(A,B,F,D)
    edges(B,C,D,E);edges(B,C,E,F);edges(B,C,F,D)
    edges(C,A,D,E);edges(C,A,E,F);edges(C,A,F,D)
    if(collect&&best<limit*limit)collect(out.left,out.right,sqrt(best))
  }
  function visit(l,r){
    const i=a.box(l),j=b.box(r)
    if(Math.abs(i.p.x-j.p.x)>i.h.x+j.h.x+limit||
      Math.abs(i.p.z-j.p.z)>i.h.z+j.h.z+limit||
      Math.abs(i.p.y-j.p.y)>i.h.y+j.h.y+limit)return
    if(l.rows&&r.rows){
      for(const u of l.rows)for(const v of r.rows)tri(u,v)
    }else if(r.rows||!l.rows&&l.size.lengthSq()>r.size.lengthSq()){
      visit(l.left,r);visit(l.right,r)
    }else{
      visit(l,r.left);visit(l,r.right)
    }
  }
  return {a:a.inertia,b:b.inertia,query(one,two,range,onContact){
    collect=onContact
    a.orient(one);b.orient(two)
    limit=range;best=range*range
    visit(a.tree,b.tree)
    if(limit>=range)return null
    out.gap=limit
    return out
  }}
}
