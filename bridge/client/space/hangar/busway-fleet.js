import * as T from 'three'
import {Assembly,paint,sides,steel,silver,black,white,gold,red} from './assembly.js'
import {plating} from '../models/plating.js'
import {mountHull} from './fleet-model.js'

const unit=new T.Vector3()

// Bake the low-contrast underbody shading into the same batch as the
// windows and lights. Each vehicle class needs just one instanced draw,
// with no separate texture, animated light or material per passenger.
export function streetGeometry(y,textured=false) {
  const xyz=[],rgb=[],index=[]
  let matte=0
  for(const key of ['enamel','light']) {
    const layer=y.layers.get(key)
    if(!layer)continue
    const first=xyz.length/3
    for(const n of layer.positions)xyz.push(n)
    for(const c of layer.colors)rgb.push(c)
    for(const i of layer.indices)index.push(i+first)
    if(key==='enamel')matte=xyz.length/3
  }
  const geometry=new T.BufferGeometry()
  geometry.setIndex(index)
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geometry.computeVertexNormals()
  const normal=geometry.getAttribute('normal')
  const uv=textured?new Float32Array(2*xyz.length/3):null
  for(let i=0;i<matte;i++) {
    unit.fromBufferAttribute(normal,i)
    const shade=.57+.37*unit.y+.184*Math.abs(unit.x)+.068*unit.z
    const k=shade*(textured?.982+.157*Math.min(1,xyz[3*i+1]):1)
    for(let j=3*i;j<3*i+3;j++)rgb[j]*=k
    if(uv) {
      uv[2*i]=(Math.abs(unit.x)>.69?xyz[3*i+2]:xyz[3*i])/7.7
      uv[2*i+1]=(Math.abs(unit.y)>.69?xyz[3*i+2]:xyz[3*i+1])/7.7
    }
  }
  if(uv) {
    uv.fill(.251,2*matte)
    geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geometry.deleteAttribute('normal')
  return geometry
}

export const doorCentres=[-.897,1.691]

// The rider's step has its own unscaled transform. Borrow the tractor
// finish once for the entire batch and retain the original textured
// step if the fleet fails to load. disposeAssembly releases the lease.
export function finishRunningBoard(steps) {
  return mountHull(steps,'road-fleet',source=>{
    source.removeFromParent()
    const g=steps.geometry,index=g.index.array
    const {position:p,uv}=g.attributes
    g.computeVertexNormals()
    // Yard.skin writes disconnected contiguous islands for the flat
    // sheets, tube walls and caps. Orient trim along each island's span.
    const box=new T.Box3(),point=new T.Vector3()
    let last=-1
    for(let i=0;i<index.length;){
      const first=last+1
      do {
        last=Math.max(last,index[i],index[i+1],index[i+2])
        i+=3
      }while(i<index.length&&index[i]<=last)
      box.makeEmpty()
      for(let j=first;j<=last;j++)box.expandByPoint(point.fromBufferAttribute(p,j))
      const lo=box.min.toArray(),span=box.getSize(point).toArray()
      const [u,v]=[0,1,2].sort((a,b)=>span[b]-span[a])
      // Pixel coordinates in road_fleet_paint.py, inside the gutters.
      const deck=span[0]>1&&span[2]>1
      const tube=span[1]>1
      const [x,y,w,h]=deck?[1608,1544,240,240]:
        tube?[328,1432,304,96]:lo[2]>1.89?[328,1240,304,48]:
        span[u]<.17?[328,1368,304,48]:[328,1304,304,48]
      for(let j=first;j<=last;j++){
        const a=(p.getComponent(j,u)-lo[u])/span[u]
        let b=(p.getComponent(j,v)-lo[v])/span[v]
        if(tube)b=.77*b+.23*(p.getX(j)-lo[0])/span[0]
        uv.setXY(j,(x+w*a)/2048,(y+h*(deck||v!==1?b:1-b))/2048)
      }
    }
    uv.needsUpdate=true
    steps.material.dispose()
    steps.material=source.getObjectByName('tractor').material
  })
}

// Headless geometry and a last-resort silhouette if a browser cannot
// retrieve road-fleet.glb. Never allocated during a normal crossing.
function fallback(y,kind) {
  if(kind==='axle') {
    for(const s of sides){
      y.rod(black,[0,0,s*.892],[0,0,s*1.102],1,1,8)
      y.rod(silver,[0,0,s*1.102],[0,0,s*1.13],.54,.54,6)
    }
    return
  }
  if(kind==='leaf'){
    y.box(steel,0,1.44,0,.638,2.58,.072)
    y.box(black,0,1.83,.044,.57,1.4,.034)
    return
  }
  const bus=kind==='bus'||kind==='shuttle'
  const van=kind==='trailer',bot=kind==='courier'
  const [length,half,floor,roof]=bus?[11.8,1.489,.39,3.34]:
    van?[7.45,1.252,.48,3.21]:bot?[2.98,.54,.127,1.04]:[4.78,1.191,.34,2.893]
  const h=(roof-floor)*.5,b=length*.5
  const inset=bot?.18:.32
  const paintwork=paint(0xe2e6de)
  if(kind==='shuttle'){
    y.box(paintwork,0,.213,0,length,.16,half*2)
    y.box(paintwork,0,roof-.277,0,length,.554,half*2)
    y.box(steel,0,1.5,-half,length,2.62,.06)
    let edge=-b
    for(const x of [...doorCentres,b+.64]){
      y.box(paintwork,(x-.64+edge)*.5,1.496,half,x-.64-edge,2.6,.048)
      edge=x+.64
    }
    for(const s of sides)y.box(steel,s*(b-.04),1.518,0,.08,2.7,2*half)
  }else{
    y.hull(paintwork,[[-b,half-inset,h*.93],[-b+inset,half,h],
      [b-inset,half,h],[b,half-inset,h*.93]].map(r=>[...r,floor+h]),
      .29,8,(u,v,x)=>[x,v,u])
  }
  if(!van) {
    y.box(black,b,floor+h*1.39,0,.035,h*.76,(half-inset)*1.93)
    if(bus)for(const s of sides)y.box(black,0,2.29,s*(half+.014),length-.68,1.13,.024)
  }
  for(const s of sides)for(const end of sides)
    y.box(end===1?white:red,end*b,floor+h*.432,(half-inset)*s*.64,.06,.166,half*.36)
  y.box(gold,0,floor+h*.395,half+.018,length-.64,.107,.025)
}
const shared=new Map()

export function fleetBatch(kind,count) {
  let record=shared.get(kind)
  if(!record) {
    const y=new Assembly()
    fallback(y,kind)
    const textured=kind!=='axle'
    record={geometry:streetGeometry(y,textured),material:new T.MeshBasicMaterial({
      vertexColors:true,side:T.DoubleSide,map:textured?plating():null,
    }),users:0}
    shared.set(kind,record)
  }
  record.users++
  const mesh=new T.InstancedMesh(record.geometry,record.material,count)
  mesh.name='Busway '+kind
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.addEventListener('dispose',function release() {
    mesh.removeEventListener('dispose',release)
    if(--record.users===0) {
      record.geometry.dispose()
      record.material.dispose()
      shared.delete(kind)
    }
  })
  return mesh
}
