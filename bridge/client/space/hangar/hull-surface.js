import * as T from 'three'
import { preparePaint } from '../paint-upload.js'
import { hullSize,hullTiles } from './hull-sheet.js'

// The carrier and the rotating port share the same finish. Its image
// coordinates have their origin at the top left, including tangent +V.
let current
async function sheet(file) {
  const url='/assets/hangar/hull-'+file
  let map
  if(typeof createImageBitmap==='function') {
    const response=await fetch(url)
    if(!response.ok)throw new Error('Missing hangar sheet '+file)
    const image=await createImageBitmap(await response.blob(),{colorSpaceConversion:'none'})
    map=new T.Texture(image)
  }else map=await new T.TextureLoader().loadAsync(url)
  map.name='Dock • '+file
  if(file!=='normal.jpg')map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  map.flipY=false
  map.needsUpdate=true
  return map
}

export function dockFinish() {
  const material=new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true,
    color:0x748598,specular:0x303942,shininess:32})
  if(typeof document==='undefined')return {material}
  if(!current) {
    const maps=['coat.jpg','normal.jpg','light.png'].map(sheet)
    current={maps,users:0,ready:Promise.all(maps).catch(error=>{
      console.warn('Dock paint unavailable',error)
    })}
  }
  const lease=current
  lease.users++
  let released=false
  function release() {
    released=true
    material.removeEventListener('dispose',release)
    if(--lease.users)return
    current=undefined
    for(const promise of lease.maps)promise.then(map=>{
      map.dispose()
      map.image?.close?.()
    },()=>{})
  }
  material.addEventListener('dispose',release)
  const ready=lease.ready.then(maps=>{
    if(released||!maps)return null
    const [map,normalMap,emissiveMap]=maps
    Object.assign(material,{map,normalMap,emissiveMap})
    material.color.setHex(0xffffff)
    material.normalScale.setScalar(.72)
    material.emissive.setRGB(1.72,1.72,1.72)
    material.needsUpdate=true
    preparePaint(material)
    return material
  })
  return {material,ready}
}

const [width,height]=hullSize
const rgb=new T.Color()
const {cos,sin,PI}=Math
export const porcelain=0xffffff, nickel=0xc6d1d8,steel=0x889bad,iron=0x556576,blue=0x406e8f
export const ochre=0xffa64f

// Clockwise around the aperture as seen on approach, looking along +Z.
// A shared section profile keeps the chamfers of adjacent plates aligned.
export function outline(x,y,z,w,h,r) {
  return [[x+w-r,y+h,z],[x-w+r,y+h,z],[x-w,y+h-r,z],[x-w,y-h+r,z],
    [x-w+r,y-h,z],[x+w-r,y-h,z],[x+w,y-h+r,z],[x+w,y+h-r,z]]
}

// The model is indexed once on construction. Each metal strip has its own
// UV island. A curved strip shares normals along its run, not across lips.
export class Cladding {
  positions=[]
  colors=[]
  coords=[]
  triangles=[]
  vertex(p,tile,u,v) {
    const [x,y,w,h]=hullTiles[tile]
    this.positions.push(...p)
    this.colors.push(rgb.r,rgb.g,rgb.b)
    this.coords.push((x+w*u)/width,(y+h*v)/height)
  }
  strip(tile,columns,tint=porcelain) {
    rgb.setHex(tint)
    for(let i=0;i<columns.length;i++){
      const k=this.positions.length/3,u=i/(columns.length-1)
      this.vertex(columns[i][0],tile,u,0)
      this.vertex(columns[i][1],tile,u,1)
      if(i)this.triangles.push(k-2,k-1,k,k-1,k+1,k)
    }
  }
  quad(tile,a,b,c,d,tint) {
    this.strip(tile,[[a,c],[b,d]],tint)
  }
  // A front-facing trim sheet on a clipped rectangular or circular panel.
  cap(tile,points,tint=porcelain) {
    rgb.setHex(tint)
    const start=this.positions.length/3
    let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity
    for(const [x,y] of points){
      l=Math.min(l,x); r=Math.max(r,x)
      b=Math.min(b,y); t=Math.max(t,y)
    }
    for(const p of points)this.vertex(p,tile,(r-p[0])/(r-l),(t-p[1])/(t-b))
    for(let i=1;i<points.length-1;i++)this.triangles.push(start,start+i+1,start+i)
  }
  // A bevelled radial clamp uses the local cross section as UV space.
  radialCap(points,section) {
    rgb.setHex(nickel)
    const start=this.positions.length/3
    for(let i=0;i<points.length;i++){
      const [r,z]=section[i]
      this.vertex(points[i],'beam',(z-7.352)/7.853,(r-14.68)/3.8)
    }
    for(let i=1;i<points.length-1;i++)this.triangles.push(start,start+i+1,start+i)
  }
  // Each edge of the section is its own panel. Longitudinal plates
  // have their long edge aligned down the ship rather than across it.
  join(a,b,tile,tint=porcelain,along=false) {
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length
      const paint=Array.isArray(tile)?tile[i]:tile
      if(!paint)continue
      const tone=Array.isArray(tint)?tint[i]:tint
      // Keep the longer plate axis along the long side. This matters
      // especially at the tall faces of the nacelles and the jambs.
      const longitudinal=along&&(i%4!==2||Math.abs(a[i][1]-a[j][1])<1.14*Math.abs(a[i][2]-b[i][2]))
      if(longitudinal)this.quad(paint,a[i],b[i],a[j],b[j],tone)
      else this.quad(paint,a[i],a[j],b[i],b[j],tone)
    }
  }
  // Loft only the visible skin. The last section is generally buried
  // in the main pressure vessel, so no rear bulkhead is built by default.
  shell(x,y,rows,face,tint=porcelain,end) {
    let prior
    for(const [z,w,h,r,tile='edge',tone=tint,along=false] of rows){
      const row=outline(x,y,z,w,h,r)
      if(prior)this.join(prior,row,tile,tone,along)
      else if(face)this.cap(face,row,tint)
      prior=row
    }
    if(end)this.cap(end,prior,tint)
  }
  // A swept rail or strut with optional end faces. Closed roundels
  // facing the ship axis use the planar UVs of the end texture.
  spar(a,b,r1,r2,tile,tint=porcelain,n=6,end) {
    const axis=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize()
    const rotate=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),axis)
    const pairs=[]
    for(let i=0;i<=n;i++){
      const angle=i/n*2*PI
      const d=new T.Vector3(cos(angle),sin(angle),0).applyQuaternion(rotate)
      pairs.push([a,b].map(([x,y,z],j)=>{
        const r=j?r2:r1
        return [x+d.x*r,y+d.y*r,z+d.z*r]
      }))
    }
    this.strip(tile,pairs,tint)
    if(end){
      rgb.setHex(porcelain)
      const k=this.positions.length/3
      for(let i=0;i<n;i++){
        const angle=i/n*2*PI
        this.vertex(pairs[i][1],end,.5+.5*cos(angle),.5-.5*sin(angle))
      }
      for(let i=1;i<n-1;i++)this.triangles.push(k,k+i,k+i+1)
    }
  }
  mesh(name,material){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.coords,2))
    g.setIndex(this.triangles)
    g.computeVertexNormals()
    const mesh=new T.Mesh(g,material)
    mesh.name=name
    return mesh
  }
}
