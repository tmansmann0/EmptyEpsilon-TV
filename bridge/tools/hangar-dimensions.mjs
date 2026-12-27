// Measure each visual hull once, so the host can check the tips of wings
// and the placement of the bridge without loading the art into the simulator.
import { readFileSync,readSync,openSync,closeSync,writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import * as T from 'three'
import { models } from '../legacy/catalog-data.js'
import { packs,packEntries } from '../client/classic-data.js'
import { maintenanceStands } from '../client/space/hangar/maintenance-stands.js'
import { hangars } from '../client/hangars.js'
import { weldPath } from '../client/space/hangar/workshop.js'
import { volumes } from './hangars/apron-volumes.mjs'
import { geometryFor } from '../client/classic-model.js'

const root=resolve(import.meta.dirname,'../..')
const table=new Map(),files=[]
for(const file of packs) {
  const header=Buffer.alloc(65536),fd=openSync(resolve(root,'packs',file),'r')
  files.push(fd)
  readSync(fd,header,0,header.length,0)
  for(const [key,value] of packEntries(header,fd))table.set(key,value)
}
// Contact points for the two service bellows and the hydraulic jacks.
// Probe in model space at build time. A browser behind a closed bridge
// window need not load its own textures or raycast a detailed hull.
function fittings(geometry,r) {
  const {min,max}=geometry.boundingBox
  const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({side:T.DoubleSide}))
  const ray=new T.Raycaster(),hits=[]
  const sample=(x,y,z,dx,dy)=>{
    ray.set(ray.ray.origin.set(x,y,z),ray.ray.direction.set(dx,dy,0))
    hits.length=0
    ray.intersectObject(mesh,false,hits)
    const p=hits[0]?.point
    return p?.toArray().map(v=>Math.round(v*10000)/100)
  }
  const mounts=[],feet=[]
  for(const s of [-1,1]) {
    let best,d=Infinity
    for(const h of [.07,-.08,.24,.42,-.31])for(const u of [.36,.52,.24,.67,.15]) {
      const z=u*(s>0?max.z:min.z),y=h*(max.y-min.y)
      const p=sample(s*9,y,z,-s,0)
      if(!p||Math.sign(p[0])!==s)continue
      // Prefer a broad shoulder with a flat seal over a wing tip.
      const offset=Math.min(.04,r*.05)
      let cost=Math.abs(h-.07)*r+Math.abs(u-.42)*r
      for(const dir of [-1,1]){
        const a=sample(s*9,y+dir*offset,z,-s,0),b=sample(s*9,y,z+dir*offset,-s,0)
        cost+=a&&b?(Math.abs(a[0]-p[0])+Math.abs(b[0]-p[0]))/100:r*2
      }
      if(cost<d){best=p;d=cost}
    }
    if(best)mounts.push(best)
  }
  // Seek a stable support under each quadrant. Some twin-boom hulls
  // have no material near the centre line aft of the cockpit. Favour the
  // lower load-bearing nacelles over a hole or a high, thin central spar.
  for(const end of [min.z,max.z])for(const side of [min.x,max.x]) {
    let best,loss=Infinity
    for(const f of [.48,.34,.62,.2,.76,.09,.88])for(const k of [.42,.57,.28,.73,.14,.86,.06,.96]) {
      const p=sample(side*k,-8,end*f,0,1)
      if(!p)continue
      const score=p[1]/100+Math.abs(k-.48)*r*.3+Math.abs(f-.47)*r*.58
      if(score<loss){loss=score;best=p}
    }
    if(best)feet.push(best)
  }
  // The fuel truck reaches 5.2 m. Find real, sheltered service
  // points with room for its chassis, stabilisers and inspection droid.
  const fuel=[]
  const clearance=-min.y*100+1.26
  for(const s of [-1,1]){
    let score=Infinity,best
    for(const u of [.78,.62,.45,.29,.88])for(const v of [.02,.12,-.16,.28,-.31,.47,-.48,.64]){
      const p=sample((s>0?max.x:min.x)*u,-9,v*(v>0?max.z:-min.z),0,1)
      if(!p)continue
      const [x,y,z]=p,top=y+clearance
      if(top<5.44||top>12.9)continue
      const a=x+s*3.55,b=z+s*2.4
      if(feet.some(q=>Math.abs(q[0]-a)<5.76&&Math.abs(q[2]-b)<7.89))continue
      const cost=top+Math.abs(v)*1.2+Math.abs(u-.67)*3.6
      if(cost>=score)continue
      let clear=true
      for(const off of [-3.79,-2,-.5,1.8,4.5])for(const shift of [-6.4,-4.8,-3,-1,0,2.5,4.3,6.4]){
        const base=sample((a+off*s)/100,-9,(b+shift)/100,0,1)
        if(base&&base[1]+clearance<4.19)clear=false
      }
      if(clear){best=p;score=cost}
    }
    if(best)fuel.push(best)
  }
  mesh.material.dispose()
  return fuel.length?[mounts,feet,fuel]:[mounts,feet]
}
const lines=[],supports=[],weld={},sections=[],shapes=new Map(),sourceIndex={}
for(const [id,model] of Object.entries(models)) {
  const render=model.mesh_render
  const key=table.get(render.mesh)
  const data=key?Buffer.alloc(key.end-key.start+1):readFileSync(resolve(root,'resources',render.mesh))
  if(key)readSync(key.archive,data,0,data.length,key.start)
  const g=geometryFor(render,data)
  for(const style of Object.keys(hangars)){
    const [type,x,y,z,yaw]=maintenanceStands(style)[0]
    if(type!==id)continue
    const frame=new T.Group(),mesh=new T.Mesh(g)
    frame.position.set(x,y,z)
    frame.rotation.y=yaw
    frame.scale.setScalar(1/hangars[style].scale)
    const path=weldPath(frame,mesh,-2.04,-1.035)
    if(!path.length)throw Error('Missing repair surface on '+type)
    weld[style]=path.map(p=>[+p.x.toFixed(5),+p.y.toFixed(5)])
    mesh.material.dispose()
  }
  g.computeBoundingBox()
  const {min,max}=g.boundingBox
  const size=model.physics?.size
  const radius=Array.isArray(size)?Math.max(...size)/2:size??0
  if(radius>0 && radius<=180){
    const source=JSON.stringify([render.mesh,render.scale,render.mesh_offset])
    if(!shapes.has(source)){
      shapes.set(source,sections.length)
      sections.push(volumes(g))
    }
    sourceIndex[id]=shapes.get(source)
  }
  const metres=[Math.max(-min.x,max.x),-min.y,max.y,-min.z,max.z].map(n=>Math.ceil(n*1000)/10)
  lines.push('  '+JSON.stringify(id)+': '+JSON.stringify([...metres,radius])+',')
  if(radius>0 && radius<=180) {
    const contacts=fittings(g,radius/100)
    supports.push('  '+JSON.stringify(id)+': '+JSON.stringify(contacts)+',')
  }
  g.dispose()
}
for(const fd of files)closeSync(fd)
writeFileSync(resolve(root,'bridge/server/sim/apron-hulls.js'),[
  '// Generated by tools/hangar-dimensions.mjs. Local hull boxes in decimetres.',
  'const sources='+JSON.stringify(sourceIndex),
  'const shapes=[',...sections.map(s=>'  '+JSON.stringify(s)+','),']',
  'export const portions=id=>shapes[sources[id]]',''
].join('\n'))
writeFileSync(resolve(root,'bridge/server/sim/apron-weld.js'),[
  '// Generated by tools/hangar-dimensions.mjs, ray samples along the actual weld.',
  'export const seam = '+JSON.stringify(weld),''
].join('\n'))
writeFileSync(resolve(root,'bridge/client/hull-extents.js'),[
  '// Generated by node bridge/tools/hangar-dimensions.mjs from the bundled mesh buffers.',
  '// Metres from pivot to wing, keel, roof, nose, tail, plus nominal collider radius.',
  'export const hullExtents = {', ...lines, '}', ''
].join('\n'))
writeFileSync(resolve(root,'bridge/client/space/hangar/fittings.js'),[
  '// Generated with the hull dimensions. Metres from the pivot to each',
  '// service collar, underside jack and fuel port, in X, Y, Z.',
  'export const fittings = {', ...supports, '}', ''
].join('\n'))
