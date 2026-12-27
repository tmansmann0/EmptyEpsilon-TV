import * as T from 'three'
import {models} from '../../../legacy/catalog-data.js'
import {classicModel,geometryFor} from '../../../client/classic-model.js'
import {hullExtents} from '../../../client/hull-extents.js'
import {hullSize,turnTime} from '../../../client/hangars.js'
import {connections,sockets} from '../../../client/space/hangar/couplings.js'
import {fittings} from '../../../client/space/hangar/fittings.js'
import {disposeAssembly} from '../../../client/space/hangar/assembly.js'
import {moored,ground,descent,unit} from '../../../client/space/hangar/parking.js'
import {groundShadows} from '../../../client/space/hangar/ground-shadows.js'
import {asset} from './library.js'

import {originals,boards,aliases} from './catalog.js'
export {originals,boards,aliases}

const geometries=new Map(),maps=new Map()
async function geometry(render){
  const geo=geometryFor(render,await asset(render.mesh))
  geo.computeBoundingBox()
  return geo
}
async function paint(key,colour){
  if(!key)return null
  if(!maps.has(key))maps.set(key,(async()=>{
    const bytes=await asset(key)
    const blob=new Blob([bytes],{type:/\.png$/i.test(key)?'image/png':'image/jpeg'})
    let img
    try{
      img=await createImageBitmap(blob,{resizeWidth:512,resizeQuality:'high',imageOrientation:'none',premultiplyAlpha:'none'})
    }catch{
      const url=URL.createObjectURL(blob)
      try{img=new Image();img.src=url;await img.decode()}finally{URL.revokeObjectURL(url)}
    }
    const map=new T.Texture(img)
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.flipY=false
    if(colour)map.colorSpace=T.SRGBColorSpace
    map.needsUpdate=true
    return map
  })().catch(e=>{maps.delete(key);throw e}))
  return maps.get(key)
}
// Keep the chart light. The selected ship uses classicModel below with
// all native texture maps at their original resolution, including normals.
export async function originalCard(entry){
  const {model}=entry,render=models[model].mesh_render
  const key=JSON.stringify([render.mesh,render.scale,render.mesh_offset])
  if(!geometries.has(key))geometries.set(key,geometry(render).catch(e=>{geometries.delete(key);throw e}))
  const [g,map,emissiveMap]=await Promise.all([geometries.get(key),
    paint(render.texture,true),paint(render.illumination_texture,true)])
  const material=new T.MeshPhongMaterial({map,emissiveMap,emissive:emissiveMap?0xffffff:0,
    specular:0x1e2129,shininess:33})
  const mesh=new T.Mesh(g,material)
  mesh.scale.setScalar(100)
  const vessel=new T.Group()
  vessel.add(mesh)
  return {...entry,vessel,native:true,bounds:{}}
}
const scale=1.3
export function hullPhotos(entry){
  const {names,model,spec}=entry
  const size=hullSize({classicModel:model}),crown=Math.max(spec.width,spec.length,spec.height)
  const aim=(size.tail-size.nose)*50,mid=(size.roof-size.keel)*50
  const full=1.68*crown,aliases=names.filter(n=>n!==entry.name)
  const kit={
    origin:entry.group,
    whole:{at:0,duration:27,view:[-130,full*.86,mid+full*.423,39,mid,0,aim],
      text:entry.unassigned?'Original model · '+model+' · No assigned template':aliases.length?'Also used by '+aliases.join(' · '):'Original EmptyEpsilon model'},
    story:{at:0,duration:24,view:[33,full*.864,mid+full*.142,41,mid,0,aim],text:models[model].engine_emitter?.length?'Original engine positions · stern view':'Stern view'},
  }
  if(fittings[model]&&size.span<=3.6){
    const y=mid+size.keel*100+3.55
    kit.legs={at:0,duration:12.2,view:[-131,full*.92,y*.45+3,38,y,0,aim],text:'Station jacks and transfer bridges'}
  }
  return kit
}

export function inspectOriginal(entry,room,wake){
  const model=entry.model
  const o={classicModel:model,radius:hullExtents[model][5]*unit}
  const hull=classicModel(o)
  hull.scale.setScalar(100)
  room.add(hull)
  let equipment,jacks,shadows
  const parked=moored(o,scale)/unit
  const floor=ground(scale)/unit
  const ready=hull.userData.ready.then(mesh=>{
    if(!mesh)throw Error('Missing original mesh '+model)
    wake()
  })
  function show(shot,t){
    const docked=shot==='legs'
    for(const emitter of hull.userData.engineEmitter)emitter.visible=shot==='story'
    if(!docked){
      if(equipment)equipment.visible=false
      hull.position.y=0
      const angle=shot==='whole'?t*Math.PI*2/27:.46*Math.sin(t*Math.PI/12)
      const {nose,tail}=hullSize(o)
      const center=(tail-nose)*50
      hull.rotation.y=angle
      hull.position.set(-center*Math.sin(angle),0,center*(1-Math.cos(angle)))
      return 0
    }
    if(!equipment){
      equipment=new T.Group()
      room.add(equipment)
      jacks=connections(equipment,o,scale,undefined,sockets(o,scale),wake)
      shadows=groundShadows(equipment,1,wake)
    }
    const p=t<turnTime+5?{phase:'enter',at:0,align:0,flight:0}:
      {phase:'launch',at:turnTime+5,dockedAt:turnTime}
    const k=descent(p,t)
    equipment.visible=true
    jacks(p,t)
    const h=parked*k-floor
    hull.position.set(0,h,0)
    hull.rotation.y=(1-k)*(p.phase==='enter'?-1:1)*Math.PI*.5
    shadows.hull(o,0,.031,0,hull.rotation.y,1,k*k)
    shadows.finish()
    return h-(parked-floor)
  }
  return {ready,show,dispose(){
    hull.removeFromParent()
    hull.userData.dispose()
    if(equipment){equipment.removeFromParent();disposeAssembly(equipment)}
  }}
}
