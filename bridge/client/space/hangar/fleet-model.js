import { InterleavedBuffer,InterleavedBufferAttribute } from 'three'
import { preparePaint } from '../paint-upload.js'
import {syncSkins} from './pose-sync.js'

// The same Blender asset can be berthed several times in a hall, and
// rendered by multiple windows. Own its GPU resources once. Each set of
// moving doors, cranes and landing gear gets its own transform hierarchy.
const fleet=new Map()
const attachments=new WeakMap()
const shared=new WeakSet()
const sheets=new Map(),pooled=new WeakSet()
export function fleetResource(item){return shared.has(item)}

// Six exports refer to the same five JPEGs. Share both the in-flight
// decode and the Three texture so each WebGL context uploads each sheet
// once. The final asset to retire releases the image, in any order.
function borrowSheets(loader) {
  const leased=new Map()
  loader.register(parser=>({
    name:'HangarSheets',
    loadTexture(index) {
      const {images,textures,samplers}=parser.json
      const {source,sampler}=textures[index]
      const file=images[source]?.uri
      if(!file||!/^(?:dockyard-(?:radiance|normal|pigment|surface)|shop-craft-far)\.jpg$/.test(file))return null
      const key=file+'|'+JSON.stringify(samplers?.[sampler])
      let item=sheets.get(key)
      if(!item) {
        const ready=parser.loadTexture(index).then(map=>{
          if(map)pooled.add(map)
          return map
        })
        item={ready,users:0}
        sheets.set(key,item)
      }
      if(!leased.has(key)){
        leased.set(key,item)
        item.users++
      }
      return item.ready
    },
  }))
  return ()=>{
    for(const [key,item] of leased)if(!--item.users){
      sheets.delete(key)
      item.ready.then(map=>{
        map?.dispose()
        map?.image?.close?.()
      },()=>{})
    }
    leased.clear()
  }
}

function resources(scene){
  const resources=new Set(),images=new Set()
  scene.traverse(node=>{
    if(node.geometry)resources.add(node.geometry)
    if(!node.material)return
    const materials=Array.isArray(node.material)?node.material:[node.material]
    for(const material of materials){
      preparePaint(material)
      resources.add(material)
      for(const value of Object.values(material))if(value?.isTexture){
        if(pooled.has(value)){shared.add(value);continue}
        resources.add(value)
        if(value.image?.close)images.add(value.image)
      }
    }
  })
  for(const value of resources)shared.add(value)
  return ()=>{
    for(const value of resources)value.dispose()
    for(const image of images)image.close()
  }
}

async function importHull(name){
  const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js')
  const loader=new GLTFLoader()
  const release=borrowSheets(loader)
  let scene
  try {
    const source=await loader.loadAsync('/assets/hangar/'+name+'.glb')
    scene=source.scene
  } catch(error) {
    release()
    throw error
  }
  // The WebGPU main window and WebGL projection share these geometries.
  // WebGPU widens loose u8/u16 attributes to u32 in place. That makes
  // WebGL bind the indices as integers to a float vec4 on the next view.
  // Four joint ids already form a complete aligned vertex stream. Give
  // Three its explicit byte stride and keep the original bytes in both.
  scene.traverse(node=>{
    const joints=node.geometry?.attributes.skinIndex
    if(!joints || joints.isInterleavedBufferAttribute || joints.itemSize!==4)return
    const stream=new InterleavedBuffer(joints.array,4)
    node.geometry.setAttribute('skinIndex',new InterleavedBufferAttribute(stream,4,0,joints.normalized))
  })
  const dispose=resources(scene)
  return {scene,dispose(){dispose();release()}}
}

function acquire(name) {
  let record=fleet.get(name)
  if(!record){
    record={users:0,asset:importHull(name),timer:null}
    fleet.set(name,record)
    record.asset.then(source=>{record.loaded=source},error=>{
      if(fleet.get(name)===record)fleet.delete(name)
      console.warn('Could not load hangar model '+name,error)
    })
  }
  clearTimeout(record.timer)
  record.users++
  return record
}

// Prime the common hangar components while a docked start is selected.
// These are ordinary leases on the same parsed scenes used by mountHull.
// No clones, unattached animation rigs, or duplicate texture decodes.
export function reserveHulls(names,parallel=4){
  const owner={},held=[]
  attachments.set(owner,held)
  let cursor=0
  async function next(){
    while(attachments.has(owner)&&cursor<names.length){
      const name=names[cursor++]
      const record=acquire(name)
      held.push({name,record})
      try {await record.asset} catch { /* acquire reports unavailable art */ }
    }
  }
  for(let i=0;i<parallel;i++)void next()
  return ()=>releaseHulls(owner)
}

// Called once per mounting parent during the normal assembly teardown.
// A late fetch must never attach to a hall already left by the player.
export function releaseHulls(parent){
  const held=attachments.get(parent)
  if(!held)return
  attachments.delete(parent)
  for(const {name,record} of held)if(--record.users===0){
    record.timer=setTimeout(()=>{
      if(fleet.get(name)===record)fleet.delete(name)
      record.asset.then(asset=>asset.dispose(),()=>{})
    },8000)
    record.timer.unref?.()
  }
}

export function mountHull(parent,name,setup){
  const promise=attach(parent,name,setup)
  const previous=parent.userData.ready
  parent.userData.ready=previous?Promise.all([previous,promise]):promise
  return promise
}

async function attach(parent,name,setup){
  if(typeof self==='undefined')return null
  if(!/^[a-z][a-z0-9-]*$/.test(name))throw new Error('Invalid hangar model name')
  let held=attachments.get(parent)
  if(!held)attachments.set(parent,held=[])
  const record=acquire(name)
  held.push({name,record})
  // A lift bringing up another copy can be drawn on that exact frame.
  const source=record.loaded || await record.asset.catch(()=>null)
  if(!source||held!==attachments.get(parent))return null
  const model=source.scene.clone(true)
  parent.add(model)
  setup?.(model)
  model.traverse(syncSkins)
  return model
}
