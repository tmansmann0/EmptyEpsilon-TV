import * as T from 'three'
import {lineZ,shoulderX,shoulderY,arm,forearm,welderPose} from './maintenance-stands.js'
import { Assembly, paint, sides, safety, gold, silver, dark, ice, white, black, steel, voidPanel } from './assembly.js'

const {sin,cos,PI}=Math
const {lerp,smoothstep}=T.MathUtils
const honey=paint(0xffae29),oxide=paint(0xad461c),insulation=paint(0x25404e)

function pivot(y,r) {
  y.rod(black,[0,0,-r*.94],[0,0,r*.94],r,r,24)
  for(const s of sides){
    const v=(h,c,n,m=n)=>y.rod(c,[0,0,h[0]*s],[0,0,h[1]*s],n*r,m*r,24)
    v([r*.74,r*.99],oxide,.953,.91)
    v([r,r*1.09],honey,.9,.86)
    v([r*1.1,r*1.16],steel,.702,.686)
    v([r*1.17,r*1.2],black,.57)
    v([r*1.21,r*1.25],silver,.396)
    v([r*1.26,r*1.29],ice,.219)
    for(let j=0;j<8;j++) {
      const x=cos(j*PI/4)*r*.777,h=sin(j*PI/4)*r*.777
      y.rod(black,[x,h,r*1.07*s],[x,h,r*1.12*s],r*.051)
    }
  }
}

function segment(len,r,name) {
  const y=new Assembly()
  y.hull(honey,[[0,r*.79,r*.65],[.27,r*.92,r*.68],[len*.67,r*.63,r*.59],[len,r*.44,r*.51]],
    .41,10,(x,h,z)=>[z,h,x])
  y.box(black,len*.55,0,0,len*.59,r*.514,r*1.33)
  for(const s of sides) {
    for(let i=0;i<8;i++)y.box(i%3?dark:steel,len*.325+.086*i,0,s*r*.666,.048,.132,.023)
    y.rod(silver,[.18,r*.738,r*.45*s],[len,-r*.04,r*.45*s],.031)
    y.rod(oxide,[.14,r*.76,r*.45*s],[.78,r*.439,r*.45*s],.067)
    for(let j=0;j<8;j++) {
      const cable=i=>[i*len/8,-r*(.79+.413*sin(i*PI/8)-i/43),s*r*.396]
      y.rod(insulation,cable(j),cable(j+1),.048,.048,6)
    }
    y.box(white,len*.716,.043,r*.68*s,.122,.038,.018)
  }
  pivot(y,r)
  return y.buildFixed(name,1.21)
}

function tool() {
  const y=new Assembly()
  pivot(y,.178)
  y.box(dark,0,-.214,0,.222,.377,.235)
  y.rod(honey,[0,-.19,0],[0,-.361,0],.18,.15,12)
  y.rod(black,[0,-.362,0],[0,-.535,0],.122,.044,10)
  y.rod(silver,[0,-.51,0],[0,-.612,0],.036,.012,10)
  for(let i=0;i<6;i++){
    const h=-.38-.017*i
    y.rod(i===1?ice:steel,[0,h,0],[0,h-.01,0],.135-.011*i,.135-.011*i,12)
  }
  for(const s of sides) {
    y.rod(steel,[.155*s,-.21,0],[.23*s,-.401,0],.036)
    y.rod(oxide,[.23*s,-.401,0],[.161*s,-.496,0],.043,.026)
    y.rod(ice,[.161*s,-.496,0],[.14*s,-.522,0],.021)
  }
  return y.buildFixed('Arc torch',.74)
}

// Probe physical contact points once after the mesh resolves. Work in the
// dry dock's local frame, independent of the carrier's heading and speed.
export function hullContacts(model,mesh,points,up=false) {
  model.updateMatrix()
  mesh.updateMatrix()
  const matrix=new T.Matrix4().multiplyMatrices(model.matrix,mesh.matrix)
  const inverse=matrix.clone().invert()
  const path=[]
  const cast=new T.Raycaster(),hits=[]
  const surface=new T.Mesh(mesh.geometry,new T.MeshBasicMaterial({side:T.DoubleSide}))
  for(const [x,z] of points) {
    cast.ray.origin.set(x,up?-2.4:2.4,z)
    cast.ray.direction.set(0,up?1:-1,0)
    cast.ray.applyMatrix4(inverse)
    hits.length=0
    cast.intersectObject(surface,false,hits)
    if(hits.length)path.push(hits[0].point.applyMatrix4(matrix))
  }
  surface.material.dispose()
  return path
}

export function weldPath(model,mesh,x0,x1) {
  return hullContacts(model,mesh,Array.from({length:65},(_,j)=>[lerp(x0,x1,j/64),lineZ]))
}

// Trace the torch with an absolute clock, including the earlier point
// where each individual spark left the hull. No frame-history dependency.
export function weldPoint(seam,t,point) {
  const u=(1-cos(t*PI/6))*.5
  const i=(seam.length-1)*u,j=Math.floor(i)
  return point.copy(seam[j]).lerp(seam[Math.min(seam.length-1,j+1)],i-j)
}

function arc(root,glow,scale) {
  const spark=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({
    color:0xffffff,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
  }),64)
  spark.name='Weld spatter'
  spark.count=0
  spark.frustumCulled=false
  spark.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const hot=new T.Color(0xfff0b2).multiplyScalar(3),cool=new T.Color(0xff4f08)
  const debris=Array.from({length:64},(_,i)=>{
    const angle=i*2.39996,energy=.46+.22*cos(i*4.1)
    return {x:energy*sin(angle),y:.27+.265*sin(i*2.1)+.3,z:energy*cos(angle)-.377,
      offset:(i*.6180339)%1,life:.46+.22*cos(4.14*i)}
  })
  const sprite=new T.Sprite(new T.SpriteMaterial({color:0x66dbff,map:glow,depthWrite:false,transparent:true,
    blending:T.AdditiveBlending,toneMapped:false}))
  const star=new T.Sprite(sprite.material.clone())
  sprite.visible=star.visible=false
  star.material.color.set(0xa7ecff)
  const flash=new T.PointLight(0x77dcff,0,3*scale,2)
  root.add(spark,sprite,star,flash)
  const temp=new T.Object3D(),color=new T.Color(),axis=new T.Vector3(0,1,0),dir=new T.Vector3()
  const power=t=>{
    const cycle=(t+24)%6
    if(cycle>4.56||cycle>2.26&&cycle<2.57)return 0
    return (.76+.14*sin(76*t)+.1*cos(35*t))*(1-smoothstep(cycle,4.39,4.56))*smoothstep(cycle,0,.18)
  }
  return (t,pos,seam)=>{
    const intensity=power(t)
    sprite.visible=star.visible=intensity>0
    sprite.position.copy(pos)
    sprite.position.y+=.036
    sprite.scale.setScalar(1.62*intensity)
    sprite.material.opacity=intensity
    star.position.copy(sprite.position)
    star.scale.set(2.53*intensity,.171*intensity,1)
    flash.position.copy(pos)
    flash.position.y+=.173
    flash.intensity=2.48*intensity*scale**2
    let count=0
    for(const {x,y,z,offset,life} of debris) {
      const u=(t/life+offset)%1,dt=u*life
      if(!power(t-dt))continue
      const p=weldPoint(seam,t-dt,temp.position)
      p.set(p.x+x*dt,p.y+.024+dt*(y-2.437*dt),p.z+z*dt)
      dir.set(x,y-4.874*dt,z)
      temp.scale.set(.009,.017+.021*dir.length(),.009).multiplyScalar(1-.847*u)
      temp.quaternion.setFromUnitVectors(axis,dir.normalize())
      temp.updateMatrix()
      spark.setMatrixAt(count,temp.matrix)
      spark.setColorAt(count++,color.copy(hot).lerp(cool,Math.sqrt(u)).multiplyScalar(1-u))
    }
    spark.count=count
    spark.instanceMatrix.needsUpdate=true
    if(spark.instanceColor)spark.instanceColor.needsUpdate=true
  }
}

// A two-link manipulator follows the measured surface. The torch retracts
// between beads while the shoulder and elbow solve to the same wrist.
export function workshop(y,root,ship,glow,scale) {
  const x=shoulderX,z=lineZ
  y.rod(black,[x,-2.246,z],[x,-1.82,z],.927,.793,20)
  y.rod(steel,[x,-1.82,z],[x,-1.65,z],.774,.57,20)
  y.rod(oxide,[x,-1.65,z],[x,-.83,z],.548,.49,12)
  y.rod(black,[x,-.91,z],[x,-.766,z],.51,.51,20)
  y.rod(honey,[x,-.767,z],[x,-.39,z],.49,.353,12)
  for(let i=0;i<14;i++) {
    const dx=cos(i*PI/7),dz=sin(i*PI/7)
    y.rod(i%2?dark:steel,[x+.58*dx,-1.731,z+.58*dz],[x+.449*dx,-.857,z+.449*dz],.064)
    y.box(gold,x+.773*dx,-1.896,z+.773*dz,.055,.118,.055)
  }
  const upper=segment(arm,.377,'Shoulder'),lower=segment(forearm,.287,'Elbow'),torch=tool()
  upper.position.set(x,shoulderY,z)
  root.add(upper,lower,torch)
  const sparks=arc(root,glow,scale)
  let seam=[]
  ship.userData.ready.then(mesh=>{
    if(mesh)seam=weldPath(ship,mesh,-2.04,-1.035)
  })
  const target=new T.Vector3()
  return t=>{
    if(seam.length)weldPoint(seam,t,target)
    else target.set(-1.67,.452,z)
    const pose=welderPose(t,target)
    upper.rotation.z=pose.tilt
    lower.position.set(pose.elbowX,pose.elbowY,z)
    lower.rotation.z=pose.reach
    torch.position.set(pose.x,pose.y,z)
    if(seam.length)sparks(t,target,seam)
  }
}
