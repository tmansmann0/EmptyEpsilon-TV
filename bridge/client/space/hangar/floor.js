import * as T from 'three'
import { unit } from './parking.js'
import { offset } from './plan.js'

// Inactive stands have ordinary continuous floor. When a pier arrives, its
// own tiling and working lift replace the cover, with no coplanar faces.
const open=new WeakMap()
export function occupy(stand,group) {
  open.set(stand,group)
}
export function release(stand,group) {
  if(open.get(stand)===group)open.delete(stand)
}

const width=2048/96
export const center=width*.5-1
export function floorGeometry(plan){
  const {scale,platforms}=plan
  const radius=width*.5
  const outer=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>new T.Vector2(x*radius,y*radius))
  // In the unrotated plane positive V looks towards the entrance.
  // Match the outer edges of the five tiled strips in pier.js.
  const holes=platforms.map(site=>[[-15.22,6.19],[15.22,6.19],[15.22,-16.51],[-15.22,-16.51]]
    .map(([u,v])=>{
      const p=offset(site,u,v)
      return new T.Vector2(p.x*unit/scale,center-p.z*unit/scale)
    }))
  const faces=T.ShapeUtils.triangulateShape(outer,holes).flat()
  const points=[...outer,...holes.flat()]
  const position=[],uv=[]
  for(const {x,y} of points) {
    position.push(x,y,0)
    uv.push(.5+x/width,.5+y/width)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(position,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  const normal=new Float32Array(points.length*3)
  for(let i=2;i<normal.length;i+=3)normal[i]=1
  geo.setAttribute('normal',new T.BufferAttribute(normal,3))
  const indices=new Uint16Array(faces.length+holes.length*6)
  indices.set(faces)
  const index=new T.BufferAttribute(indices,1).setUsage(T.DynamicDrawUsage)
  geo.setIndex(index)
  let previous=-1
  function sync(){
    let n=faces.length,dirty=false
    for(let j=0;j<platforms.length;j++) {
      if(open.has(platforms[j]))continue
      const p=4+j*4
      if(indices[n]!==p) {
        dirty=true
        indices[n]=p
        indices[n+1]=indices[n+3]=p+1
        indices[n+2]=indices[n+5]=p+3
        indices[n+4]=p+2
      }
      n+=6
    }
    if(n!==previous){
      geo.setDrawRange(0,n)
      previous=n
    }
    if(dirty){
      index.clearUpdateRanges()
      index.addUpdateRange(faces.length,n-faces.length)
      index.needsUpdate=true
    }
  }
  sync()
  return {geometry:geo,sync}
}
