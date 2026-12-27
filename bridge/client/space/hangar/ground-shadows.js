import * as T from 'three'
import { hullExtents } from '../../hull-extents.js'
import { shadowIndex,shadowRect,shadowSize } from './shadow-data.js'

// All silhouettes live on one shared coverage map. The colour, opacity and
// local transform are independent of the GLB detail level and visibility.
// Dynamic and static groups share the texture across camera rigs.
let atlas,users=0
const [W,H]=shadowSize
function acquire(wake){
  if(!atlas) {
    atlas=typeof document==='undefined'?new T.Texture():
      new T.TextureLoader().load('/assets/hangar/grounding.png',()=>wake?.())
    atlas.flipY=false
    atlas.anisotropy=4
    atlas.name='Apron ambient occlusion'
  }
  users++
  return atlas
}
function release(){
  if(--users===0){
    atlas.dispose()
    atlas=null
  }
}

export function groundShadows(parent,capacity,wake){
  const positions=new T.BufferAttribute(new Float32Array(capacity*12),3)
  const uv=new T.BufferAttribute(new Float32Array(capacity*8),2)
  const colors=new T.BufferAttribute(new Uint8Array(capacity*16).fill(255),4,true)
  if(capacity>1)for(const attr of [positions,uv,colors])attr.setUsage(T.DynamicDrawUsage)
  const geometry=new T.BufferGeometry(),indices=[]
  for(let i=0;i<4*capacity;i+=4)indices.push(i,i+1,i+2,i+2,i+1,i+3)
  geometry.setIndex(indices)
  geometry.setAttribute('position',positions)
  geometry.setAttribute('uv',uv)
  geometry.setAttribute('color',colors)
  const material=new T.MeshBasicMaterial({color:0x020611,alphaMap:acquire(wake),transparent:true,
    depthWrite:false,vertexColors:true,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
  material.addEventListener('dispose',function dispose(){
    material.removeEventListener('dispose',dispose)
    release()
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.frustumCulled=false
  mesh.visible=false
  mesh.name='Apron shadows'
  mesh.renderOrder=-2
  parent.add(mesh)
  let count=0
  function stamp(id,x,y,z,yaw=0,sx=1,sz=sx,opacity=1,pitch=0){
    if(opacity<=0||count>=capacity)return
    const index=shadowIndex[id]
    if(index===undefined)return
    const [ox,oz,w,d,u,v,a,b]=shadowRect[index]
    const c=Math.cos(yaw),s=Math.sin(yaw),up=Math.sin(pitch),along=Math.cos(pitch)
    const alpha=Math.min(255,Math.round(opacity*255))
    let n=count++*4
    for(let r=0;r<2;r++)for(let k=0;k<2;k++,n++){
      const X=(ox+w*r)*sx,Z=(oz+d*k)*sz
      positions.setXYZ(n,x+c*along*X+s*Z,y+up*X,z-s*along*X+c*Z)
      uv.setXY(n,(u+r*a)/W,(v+k*b)/H)
      colors.array[4*n+3]=alpha
    }
  }
  function hull(ship,x,y,z,yaw,scale=1,opacity=1) {
    const id=ship.classicModel
    const size=hullExtents[id]
    if(!size)return
    const factor=ship.radius?100*ship.radius/size[5]:1
    stamp(id,x,y,z,yaw,scale*factor,scale*factor,opacity)
  }
  function finish(){
    mesh.visible=count>0
    geometry.setDrawRange(0,6*count)
    if(count){
      for(const attr of [positions,uv,colors]){
        attr.clearUpdateRanges()
        attr.addUpdateRange(0,4*count*attr.itemSize)
        attr.needsUpdate=true
      }
    }
    count=0
  }
  function mark(x,y,z,w,d=w,yaw=0) {
    stamp('pool',x,y+.021,z,yaw,w*.69,d*.69,.72)
  }
  return {stamp,hull,finish,mark}
}
