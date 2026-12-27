import * as T from 'three'
import { Assembly } from './assembly.js'

const {PI,cos,sin}=Math

// Thin appliqués and inset instrument faces only need their visible plane.
// Keep the exact front position, including the technician's button datum.
export class Hardware extends Assembly {
  face(c,x,y,z,w,h) {
    this.quad(c,[x-w/2,y+h/2,z],[x+w/2,y+h/2,z],[x-w/2,y-h/2,z],[x+w/2,y-h/2,z])
  }
  disc(c,x,y,z,r,n=8) {
    const p=i=>[x+r*cos(i*2*PI/n),y+r*sin(i*2*PI/n),z]
    // Join the two half rims as a single triangle strip.
    const half=n/2
    const a=[],b=[]
    for(let i=0;i<half;i++) {
      a.push(p(i))
      b.push(p(n-1-i))
    }
    this.skin(c,[a,b])
  }
  rod(c,p,q,r,end=r,n=8) {
    super.rod(c,p,q,r,end,Math.max(5,Math.round(n*.7)))
  }
  box(c,x,y,z,w,h,d) {
    // Paired faces keep thin metal tapes visible on both sides.
    if(d<=.26*Math.min(w,h)) {
      this.face(c,x,y,z+d/2,w,h)
      this.face(c,x,y,z-d/2,w,h)
    } else if(h<=.26*Math.min(w,d)) {
      for(const v of [y-h/2,y+h/2])
        this.quad(c,[x-w/2,v,z-d/2],[x+w/2,v,z-d/2],[x-w/2,v,z+d/2],[x+w/2,v,z+d/2])
    } else if(w<=.26*Math.min(d,h)) {
      for(const u of [x-w/2,x+w/2])
        this.quad(c,[u,y-h/2,z-d/2],[u,y-h/2,z+d/2],[u,y+h/2,z-d/2],[u,y+h/2,z+d/2])
    } else super.box(c,x,y,z,w,h,d)
  }
  // The lamps on each deck have the same motion as the surrounding metal.
  // Bake a tiny linear emissive palette on UV1. UV0 still carries plating.
  // A joint table, when supplied, has exactly four indices per vertex.
  buildLit(name,repeat,slots) {
    const deck=this.layers.get('enamel'),light=this.layers.get('light')
    if(!deck||!light)return super.buildFixed(name,repeat)
    const count=deck.positions.length/3
    const pixels=[0,0,0,255],ids=new Map(),uv=new Float32Array(2*(count+light.positions.length/3))
    for(let i=0;i<light.positions.length;i+=3) {
      const rgb=light.colors
      const r=Math.round(rgb[i]*85),g=Math.round(rgb[i+1]*85),b=Math.round(rgb[i+2]*85)
      const key=(r<<16)|(g<<8)|b
      if(!ids.has(key)) {
        ids.set(key,pixels.length/4)
        pixels.push(r,g,b,255)
      }
      uv[(count+i/3)*2]=ids.get(key)
      deck.positions.push(light.positions[i],light.positions[i+1],light.positions[i+2])
      deck.colors.push(0,0,0)
    }
    for(const n of light.indices)deck.indices.push(n+count)
    if(slots)for(const id of slots.get('light'))slots.get('enamel').push(id)
    this.layers.delete('light')
    const result=super.buildFixed(name,repeat)
    const {geometry,material}=result.getObjectByName(name+' / enamel')
    const width=pixels.length/4
    for(let i=0;i<uv.length;i+=2) {
      uv[i]=(uv[i]+.5)/width
      uv[i+1]=.5
    }
    geometry.setAttribute('uv1',new T.BufferAttribute(uv,2))
    const palette=new T.DataTexture(new Uint8Array(pixels),width,1)
    palette.channel=1
    palette.needsUpdate=true
    material.emissiveMap=palette
    material.emissive.setRGB(3,3,3)
    material.addEventListener('dispose',()=>palette.dispose())
    return result
  }
}

// One small falloff texture for every illuminated deck and the welding
// bloom. DataTexture keeps construction independent of a browser canvas.
export function falloff() {
  const n=64,data=new Uint8Array(n*n*4)
  for(let i=0;i<n*n;i++) {
    const r=Math.hypot(i%n-31.5,Math.floor(i/n)-31.5)/32
    data.fill(255,i*4,i*4+3)
    data[4*i+3]=Math.round(255*Math.max(0,1-r)**2.53)
  }
  const map=new T.DataTexture(data,n,n)
  map.magFilter=map.minFilter=T.LinearFilter
  map.userData.local=true
  map.needsUpdate=true
  return map
}
