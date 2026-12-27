import * as T from 'three'
import { Yard, paint, glow, sides } from '../models/yard.js'
import { plating } from '../models/plating.js'
import { fleetResource,releaseHulls } from './fleet-model.js'

export { paint, glow, sides }
export const steel=paint(0x586779), voidPanel=paint(0x101823), dark=paint(0x233044), black=paint(0x080d15)
export const silver=paint(0x94a6b8), ceramic=paint(0xcaccc6), safety=paint(0xec7b28)
export const gold=glow(0xff9d38,2.3), ice=glow(0x86e7ff,2.5), white=glow(0xe5f6ff,2.8)
export const red=glow(0xff4423,2.2), blue=glow(0x37a8fa,1.7), mint=glow(0x42ffbb,2.4)
const ink = 0x101824

// Reuse the shipyard tessellator in physical coordinates. One batch per
// finish, including the thousands of lights in the habitat ring.
export class Assembly extends Yard {
  halos=[]
  quad(c,a,b,d,e) { this.skin(c,[[a,b],[d,e]]) }
  // Eight-sided pressure hatch, looking down the lane from outside.
  rim(c,w,h,y,z,border,depth,corner=.42) {
    const path=(u,v,k,d)=>[[-u+k,v+y,d],[u-k,v+y,d],[u,v+y-k,d],[u,-v+y+k,d],
      [u-k,-v+y,d],[-u+k,-v+y,d],[-u,-v+y+k,d],[-u,v+y-k,d]]
    const outer=(d)=>path(w+border,h+border,corner+.47*border,d)
    const inside=(d)=>path(w,h,corner,d)
    const bevel=Math.min(border*.22,depth*.28)
    const lip=(d)=>path(w+.75*border,h+.75*border,corner+.4*border,d)
    this.skin(c,[inside(z),lip(z),outer(z+bevel),outer(z+depth-bevel),lip(z+depth),inside(z+depth),inside(z)],true)
  }
  halo(x,y,z,w,h,color=0x6fdcff,intensity=.45,plane='xy') {
    this.halos.push({x,y,z,w,h,color,intensity,plane})
  }
  // Small deep-set windows, with a discontinuous occupancy pattern.
  windows(x,y,z,w,n,lit=white,height=.048,side=-1) {
    this.box(black,x,y,z,w,height*2.4,.032)
    for(let i=0;i<n;i++) {
      const mood=Math.sin(i*45.31+y*10+z)
      if(mood<-.68) continue
      const u=x+(i-(n-1)/2)*w/n,r=w/n*.315,h=height*.5,v=z+side*.0185
      this.quad(mood<-.55?gold:lit,[u-r,y-h,v],[u+r,y-h,v],[u-r,y+h,v],[u+r,y+h,v])
    }
  }
  buildFixed(name,repeat=4) {
    const group=new T.Group()
    group.name=name
    for(const [key,{positions,colors,indices}] of this.layers) {
      const lit=key==='light'
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
      g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
      g.setIndex(indices)
      g.computeVertexNormals()
      if(!lit) {
        const uv=new Float32Array(positions.length/3*2)
        const n=g.attributes.normal
        for(let i=0,j=0;i<positions.length;i+=3,j++) {
          const x=positions[i],y=positions[i+1],z=positions[i+2]
          const a=Math.abs(n.getX(j)),b=Math.abs(n.getY(j))
          uv[j*2]=(a>.68?z:x)/repeat
          uv[j*2+1]=(b>.68?z:y)/repeat
        }
        g.setAttribute('uv',new T.BufferAttribute(uv,2))
      }
      const mat=lit?new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}):
        new T.MeshPhongMaterial({map:plating(),vertexColors:true,specular:0x282c34,shininess:36,side:T.DoubleSide})
      const mesh=new T.Mesh(g,mat)
      mesh.name=name+' / '+key
      group.add(mesh)
    }
    if(this.halos.length)group.add(halos(this.halos))
    return group
  }
}

export function pixels(w,h,draw) {
  const surface=document.createElement('canvas')
  surface.width=w
  surface.height=h
  draw(surface.getContext('2d'),w,h)
  const texture=new T.CanvasTexture(surface)
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=4
  texture.userData.local=true
  return texture
}

// A single batch of oriented pools of light. They lie on the hull and deck,
// so the falloff and occlusion still hold from a side window or chase view.
function halos(items) {
  const g=new T.BufferGeometry(),positions=[],colors=[],uv=[],index=[]
  for(const {x,y,z,w,h,color,intensity,plane} of items) {
    const p=positions.length/3,c=new T.Color(color).multiplyScalar(intensity).toArray()
    for(const v of sides)for(const u of sides) {
      const a=w*u/2,b=h*v/2
      positions.push(x+(plane==='yz'?0:a),y+(plane==='xz'?0:b),z+(plane==='yz'?a:plane==='xz'?b:0))
      uv.push((u+1)/2,(v+1)/2)
      colors.push(...c)
    }
    index.push(p,p+1,p+2,p+1,p+3,p+2)
  }
  g.setIndex(index)
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  const map=pixels(128,128,c=>{
    const gradient=c.createRadialGradient(64,64,0,64,64,64)
    for(const [x,a] of [[0,1],[.08,.82],[.27,.41],[.65,.085],[1,0]])gradient.addColorStop(x,'rgba(255,255,255,'+a+')')
    c.fillStyle=gradient
    c.fillRect(0,0,128,128)
  })
  const m=new T.MeshBasicMaterial({vertexColors:true,map,side:T.DoubleSide,depthWrite:false,
    transparent:true,blending:T.AdditiveBlending,forceSinglePass:true})
  const mesh=new T.Mesh(g,m)
  mesh.renderOrder=1
  return mesh
}

// Painted signage is baked once. The same UV map works on WebGL and WebGPU.
export function plate(parent,map,x,y,z,w,h,angle=0) {
  const material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false})
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),material)
  mesh.position.set(x,y,z)
  mesh.rotation.y=angle
  parent.add(mesh)
  return mesh
}

export function sign(text,accent='#f8b144') {
  return pixels(1024,128,(c,w,h)=>{
    c.fillStyle='#'+ink.toString(16)
    c.fillRect(0,0,w,h)
    c.fillStyle=accent
    for(const x of [16,54,92,888,926,964]) {
      c.beginPath()
      c.moveTo(x,104)
      c.lineTo(x+19,104)
      c.lineTo(x+43,24)
      c.lineTo(x+24,24)
      c.fill()
    }
    c.textAlign='center'
    c.fillStyle='#d4e5ed'
    c.font='bold 82px monospace'
    c.fillText(text,w*.5,95,697)
  })
}

export function disposeAssembly(root) {
  const maps=new Set(),materials=new Set(),geometries=new Set()
  root.traverse(o=>{
    releaseHulls(o)
    if(o.geometry&&!o.isSprite&&!fleetResource(o.geometry))geometries.add(o.geometry)
    if(o.isInstancedMesh)o.dispose()
    if(!o.material)return
    for(const m of Array.isArray(o.material)?o.material:[o.material]){
      if(!fleetResource(m))materials.add(m)
    }
  })
  for(const m of materials) {
    for(const map of [m.map,m.bumpMap,m.aoMap,m.specularMap])if(map?.userData.local)maps.add(map)
    m.dispose()
  }
  for(const m of maps)m.dispose()
  for(const g of geometries)g.dispose()
  root.removeFromParent()
}
