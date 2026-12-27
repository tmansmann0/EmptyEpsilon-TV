import * as T from 'three'
import {Assembly,paint} from './assembly.js'
import {ease} from './choreography.js'

export const sides=[-1,1],tau=Math.PI*2
export const up=(t,a,b)=>ease((t-a)/(b-a))
export const hold=(t,a,b,c,d)=>up(t,a,b)-up(t,c,d)
export const cycle=x=>x-Math.floor(x)
export const bone=paint(0xefe2c8),ink=paint(0x142133),alloy=paint(0x899eae),
  iron=paint(0x384654),saffron=paint(0xffb336),teal=paint(0x328477),bronze=paint(0xb87e48)
export const mint=0x7affa5,aqua=0x5defff,azure=0x3686ff,white=0xe4fffb,
  amber=0xffb343,coral=0xff5620,lilac=0xbcb0ff

// All member transforms are in metres. Build once from opaque enamel and
// give every identical tool in one bay the same indexed geometry.
export function tool(parent,name,draw,repeat=0){
  const y=new Assembly()
  draw(y)
  const mesh=y.buildFixed(name,2.23).children[0]
  const item=repeat?new T.InstancedMesh(mesh.geometry,mesh.material,repeat):mesh
  item.name=name
  item.frustumCulled=!repeat
  if(repeat)item.instanceMatrix.setUsage(T.DynamicDrawUsage)
  parent.add(item)
  return item
}

export function mover(){
  const pose=new T.Object3D(),along=new T.Vector3(),Z=new T.Vector3(0,0,1)
  return {
    pose,
    set(batch,i,x,y,z,scale=1){
      pose.position.set(x,y,z)
      pose.scale.setScalar(scale)
      pose.updateMatrix()
      batch.setMatrixAt(i,pose.matrix)
    },
    join(batch,i,x,y,z,a,b,c){
      along.set(a-x,b-y,c-z)
      pose.position.set(x,y,z)
      pose.scale.set(1,1,along.length())
      pose.quaternion.setFromUnitVectors(Z,along.normalize())
      pose.updateMatrix()
      batch.setMatrixAt(i,pose.matrix)
    },
  }
}

// A single draw carries moving hot particles, pencil beams and optics.
// Three intersecting soft wedges avoid camera-dependent sprites and keep
// their true depth on WebGPU as well as the bridge's WebGL projection.
function rayShape(){
  const pos=[],col=[],faces=[]
  for(let axis=0;axis<2;axis++){
    const k=pos.length/3
    for(const dx of [-1,0,1])for(const z of [-.5,.5]){
      pos.push(axis?0:dx,axis?dx:0,z)
      col.push(1,1,1,dx===0?.73:0)
    }
    for(let i=k;i<k+4;i+=2)faces.push(i,i+1,i+2,i+1,i+2,i+3)
  }
  const k=pos.length/3
  pos.push(0,0,0)
  col.push(1,1,1,.67)
  for(let i=0;i<4;i++){
    pos.push(Math.sin(i*tau/4),Math.cos(i*tau/4),0)
    col.push(1,1,1,0)
    faces.push(k,k+i+1,k+(i+1)%4+1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(col,4))
  g.setIndex(faces)
  return g
}

export function signals(parent,name,limit){
  const mat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
    blending:T.AdditiveBlending,vertexColors:true,toneMapped:false,forceSinglePass:true})
  const mesh=new T.InstancedMesh(rayShape(),mat,limit)
  const m=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),tint=new T.Color()
  const size=new T.Vector3(),Z=new T.Vector3(0,0,1),direction=new T.Vector3()
  mesh.name=name
  mesh.count=0
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.setColorAt(0,tint)
  mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  parent.add(mesh)
  function add(rgb,level){
    if(mesh.count>=limit)throw new RangeError(name+' signal capacity')
    mesh.setMatrixAt(mesh.count,m)
    mesh.setColorAt(mesh.count++,tint.setHex(rgb).multiplyScalar(level))
  }
  return {
    begin(){mesh.count=0},
    dot(x,y,z,r,rgb,level=1){
      if(r<1e-4||level<.0001)return
      m.makeScale(r,r,r*1.34).setPosition(x,y,z)
      add(rgb,level)
    },
    line(x,y,z,a,b,c,r,rgb,level=1){
      if(r<1e-4||level<.0001)return
      direction.set(a-x,b-y,c-z)
      const len=direction.length()
      if(len<1e-5)return
      p.set((x+a)*.5,(y+b)*.5,(z+c)*.5)
      q.setFromUnitVectors(Z,direction.multiplyScalar(1/len))
      m.compose(p,q,size.set(r,r,len*1.02))
      add(rgb,level)
    },
    end(){
      mesh.visible=mesh.count>0
      if(!mesh.visible)return
      mesh.instanceColor.needsUpdate=true
      mesh.instanceMatrix.needsUpdate=true
    },
  }
}
