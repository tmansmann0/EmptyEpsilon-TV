import * as T from 'three'
import {handheldDeck} from './space/mobile-graphics.js'
import { models } from '../legacy/catalog-data.js'
import { asset,meshVertices } from './classic-data.js'
import { applyNativeLight } from './space/native-light.js'
import { preparePaint } from './space/paint-upload.js'

// All contacts of a given type share mesh buffers and texture objects. Keep
// uploads bounded even when a mission creates an entire fleet in init().
const cache=new Map(), textures=new Map(), queue=[]
let active=0
function schedule(work) {
  return new Promise((resolve,reject)=>{
    const start=()=>{
      ++active
      work().then(resolve,reject).finally(()=>{--active; queue.shift()?.()})
    }
    if (active<6) start()
    else queue.push(start)
  })
}
function resource(table,key,load,dispose) {
  let record=table.get(key)
  if (!record) {
    record={refs:0,ready:load(),timer:null}
    table.set(key,record)
    record.ready.catch(()=>{if(table.get(key)===record)table.delete(key)})
  }
  clearTimeout(record.timer)
  ++record.refs
  return {
    ready:record.ready,
    release(){
      if (--record.refs!==0) return
      // Do not immediately evict a ship which just left the sensor horizon.
      record.timer=setTimeout(()=>{
        if (table.get(key)===record) table.delete(key)
        record.ready.then(dispose,()=>{})
      },table===cache?8000:0)
    }
  }
}
// Some legacy pack entries have .jpg names but contain PNGs. Use their
// actual dimensions and let the decoder scale them before the WebView
// retains a bitmap for every hull, normal, specular and lighting map.
export function packBitmapOptions(bytes,handheld,limit=512) {
  const options={imageOrientation:'none',premultiplyAlpha:'none',colorSpaceConversion:'none'}
  if(handheld && bytes.byteLength>=24) {
    const data=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
    if(data.getUint32(0)===0x89504e47 && data.getUint32(12)===0x49484452) {
      const w=data.getUint32(16),h=data.getUint32(20),size=Math.max(w,h)
      if(w && h && size>limit) {
        options.resizeWidth=Math.max(1,Math.round(limit*w/size))
        options.resizeHeight=Math.max(1,Math.round(limit*h/size))
        options.resizeQuality='high'
      }
    }
  }
  return options
}

async function decodedTexture(name,color) {
  const bytes=await asset(name)
  const blob=new Blob([bytes],{type:name.toLowerCase().endsWith('.png')?'image/png':'image/jpeg'})
  let image
  if (typeof createImageBitmap==='function') {
    const limit=color && typeof __ANDROID_BUILD__!=='undefined' && __ANDROID_BUILD__?768:512
    try {image=await createImageBitmap(blob,packBitmapOptions(bytes,handheldDeck,limit))}
    catch { /* Fall back to the native image decoder on early WebKit. */ }
  }
  if (!image) {
    const url=URL.createObjectURL(blob)
    try {
      image=new Image()
      image.src=url
      await image.decode()
    } finally {URL.revokeObjectURL(url)}
  }
  const t=new T.Texture(image)
  t.name=name
  t.flipY=false
  t.wrapS=t.wrapT=T.RepeatWrapping
  if (color) t.colorSpace=T.SRGBColorSpace
  t.needsUpdate=true
  return t
}
function texture(name,color) {
  if (!name) return null
  return resource(textures,name+'-'+color,()=>schedule(()=>decodedTexture(name,color)),
    t=>{t.dispose(); t.image.close?.()})
}
export function geometryFor(render,bytes) {
  // The native mesh faces -X, Z is up, and vertices are clockwise. Convert
  // handedness once and bake the native translation-before-scale transform.
  const buffer=meshVertices(render.mesh,bytes), n=buffer.length/8
  const position=new Float32Array(n*3), normal=new Float32Array(n*3), uv=new Float32Array(n*2)
  const scale=render.scale??1, [x,y,z]=render.mesh_offset||[0,0,0]
  for (let i=0;i<n;i++) {
    const j=i*8,p=i*3
    position[p]=-(buffer[j+1]*scale+y)/100
    position[p+1]=(buffer[j+2]*scale+z)/100
    position[p+2]=(buffer[j]*scale+x)/100
    normal[p]=-buffer[j+4]
    normal[p+1]=buffer[j+5]
    normal[p+2]=buffer[j+3]
    uv[i*2]=buffer[j+6]
    uv[i*2+1]=buffer[j+7]
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(position,3))
  g.setAttribute('normal',new T.BufferAttribute(normal,3))
  g.setAttribute('uv',new T.BufferAttribute(uv,2))
  g.computeBoundingSphere()
  return g
}
async function create(render) {
  // Queue each hull and its maps together, including on range-only hosts.
  const vertices=schedule(()=>asset(render.mesh))
  const refs=[texture(render.texture,true),texture(render.specular_texture,false),
    texture(render.normal_texture,false),texture(render.illumination_texture,true)]
  let geometry
  const release=()=>{geometry?.dispose(); for (const t of refs) t?.release()}
  try {
    const [bytes,map,specularMap,normalMap,emissiveMap]=await Promise.all([vertices,...refs.map(t=>t?.ready??null)])
    geometry=geometryFor(render,bytes)
    const material=applyNativeLight(new T.MeshPhongMaterial({
      map,specularMap,normalMap,emissiveMap,emissive:emissiveMap?0xffffff:0,
      specular:specularMap?0x787878:0x141414,shininess:35,
    }))
    preparePaint(material)
    return {geometry,material,dispose(){material.dispose(); release()}}
  } catch (error) {release(); throw error}
}

let flareMap
function exhaust(definition) {
  if (!flareMap) {
    const size=64,data=new Uint8Array(size*size*4)
    for (let i=0;i<size*size;i++) {
      const r=Math.hypot(i%size-31.5,Math.floor(i/size)-31.5)/32
      const alpha=Math.max(0,1-r)**3
      data.set([255,255,255,Math.round(alpha*255)],i*4)
    }
    flareMap=new T.DataTexture(data,size,size)
    flareMap.magFilter=T.LinearFilter
    flareMap.needsUpdate=true
  }
  const {color,position:[x,y,z],scale}=definition
  const material=new T.SpriteMaterial({map:flareMap,color:new T.Color(...color),blending:T.AdditiveBlending,
    opacity:.44,transparent:true,depthWrite:false,toneMapped:false})
  const sprite=new T.Sprite(material)
  sprite.position.set(y/100,z/100,-x/100)
  sprite.userData.baseScale=scale*.044
  sprite.scale.setScalar(sprite.userData.baseScale)
  return sprite
}
function vesselResource(name) {
  return resource(cache,name,()=>create(models[name].mesh_render),entry=>entry.dispose())
}

// A single look-ahead per lane. The next scheduled ship and its paint
// share the ordinary model cache without creating an invisible ship.
export function nextVessel() {
  let key,held
  return name=>{
    if(name!==key){
      held?.release()
      key=name
      held=name&&Object.hasOwn(models,name)?vesselResource(name):null
      held?.ready.catch(()=>{})
    }
    return held?.ready
  }
}

export function classicModel(o) {
  if (!Object.hasOwn(models,o.classicModel)) return null
  const model=models[o.classicModel]
  const group=new T.Group()
  group.name=o.classicModel
  const originalSize=model.physics?.size
  const radius=Array.isArray(originalSize)?Math.max(...originalSize)/200:originalSize/100
  if (radius>0 && o.radius>0) group.scale.setScalar(o.radius/radius)
  const emitters=group.userData.engineEmitter=(model.engine_emitter||[]).map(exhaust)
  const ref=vesselResource(o.classicModel)
  let disposed=false
  group.userData.ready=ref.ready.then(({geometry,material})=>{
    if (disposed) return null
    const mesh=new T.Mesh(geometry,material)
    group.add(mesh,...emitters)
    return mesh
  },error=>{
    if (!disposed) console.error('Cannot load model',o.classicModel,error)
    return null
  })
  group.userData.dispose=()=>{
    if (disposed) return
    disposed=true
    for (const sprite of emitters) sprite.material.dispose()
    ref.release()
  }
  return group
}
