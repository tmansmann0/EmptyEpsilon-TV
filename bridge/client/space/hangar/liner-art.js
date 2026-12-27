import * as T from 'three'
import { seedOf } from '../../hangar-traffic.js'
import { sides } from './assembly.js'

export function livery(seed) {
  const id=seedOf('line',seed)
  const [line,mark]=[
    ['MERIDIAN',0xff622d],
    ['CENTAUR',0x2ea0ac],
    ['VANTAGE',0xffb53b],
  ][id%3]
  return {line,mark,id,code:String(100+id%900)}
}

export function panel(y,c,x,h,z,w,d) {
  y.quad(c,[x-w/2,h-d/2,z],[x+w/2,h-d/2,z],[x-w/2,h+d/2,z],[x+w/2,h+d/2,z])
}
export function slash(y,c,x,h,z,w,d,lean=.46) {
  const edge=(s,t)=>[x+w*s/2+lean*t*d/2,h+t*d/2,z]
  y.quad(c,edge(-1,-1),edge(1,-1),edge(-1,1),edge(1,1))
}
// Soft occlusion under the keel and machines, light reflected off the
// floor and glazing. No live shadow maps, custom shaders or image assets.
export function reflections() {
  const pos=[],rgb=[],uv=[],indices=[]
  let mesh
  function add(x,h,z,w,d,color,opacity=1,vertical=false) {
    const first=pos.length/3,ink=new T.Color(color)
    for(const v of sides)for(const u of sides) {
      pos.push(x+w*u/2,h+(vertical?d*v/2:0),z+(vertical?0:d*v/2))
      rgb.push(ink.r,ink.g,ink.b,opacity)
      uv.push((u+1)/2,(v+1)/2)
    }
    indices.push(first,first+1,first+2,first+1,first+3,first+2)
    return first
  }
  function place(first,x,h,z,w,d,slope=0) {
    const p=mesh.geometry.attributes.position
    let j=first
    for(const v of sides)for(const u of sides)p.setXYZ(j++,x+w*u/2,Math.max(.035,h-slope*d*v/2),z+d*v/2)
    p.needsUpdate=true
  }
  function build() {
    const pixels=new Uint8Array(64*64*4).fill(255)
    for(let v=0;v<64;v++)for(let u=0;u<64;u++) {
      const r=Math.hypot(u-31.5,v-31.5)/32
      pixels[(v*64+u)*4+3]=Math.round(255*(1-T.MathUtils.smoothstep(r,.079,1))**1.63)
    }
    const map=new T.DataTexture(pixels,64,64)
    map.userData.local=true
    map.magFilter=map.minFilter=T.LinearFilter
    map.needsUpdate=true
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage))
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,4))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(indices)
    mesh=new T.Mesh(g,new T.MeshBasicMaterial({map,side:T.DoubleSide,vertexColors:true,
      depthWrite:false,transparent:true,forceSinglePass:true}))
    mesh.name='Liner · shadows and reflected light'
    mesh.renderOrder=1
    return mesh
  }
  return {add,place,build}
}
