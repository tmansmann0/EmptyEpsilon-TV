import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { withHulls } from './fixtures/hulls.js'
import { disposeAssembly } from '../client/space/hangar/assembly.js'
import { pier } from '../client/space/hangar/pier.js'
import { stores } from '../client/space/hangar/stores.js'
import { sheet } from '../client/space/hangar/choreography.js'
import { bench,freight } from '../client/space/hangar/freight.js'

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' != '+b)
const bounds=object=>new T.Box3().setFromObject(object,true)
async function build(t){
  const root=new T.Group()
  t.after(()=>disposeAssembly(root))
  await withHulls(async()=>{
    pier(root,0x5285ae,0,'port',[])
    await root.userData.ready
  })
  root.updateMatrixWorld()
  return root
}

test('the locker and conveyor share one draw and the same hardware across bays',async t=>{
  const a=await build(t),b=await build(t)
  const first=a.getObjectByName('Intake'),second=b.getObjectByName('Intake')
  assert.equal(a.getObjectByName('Pier equipment'),undefined)
  assert.notEqual(first,second)
  assert.equal(first.geometry,second.geometry)
  assert.equal(first.material,second.material)
  const {map,emissiveMap,normalMap,roughnessMap,metalnessMap,transparent}=first.material
  assert.ok(map&&emissiveMap&&normalMap&&roughnessMap&&metalnessMap&&!transparent)
  const {index,attributes}=first.geometry
  assert.ok(index.count/3<=500)
  assert.ok(attributes.uv.array.every(v=>v>0&&v<1))
  const {min,max}=bounds(first)
  close(min.y,0)
  assert.ok(min.x>.69&&min.z> -5.6&&max.x<3.60&&max.y<2.725&&max.z<1.21)
  // The pickup lip, grip recess and reader face the mechanic.
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,0,-1))
  function face(y){
    ray.ray.origin.set(1.62,y,-3.95)
    return ray.intersectObject(first)[0].point.z
  }
  close(face(.93),-4.746)
  assert.ok(face(1.13)<face(.93)-.2)
  assert.ok(face(1.66)>face(1.13))
})

function impound(){
  const script=sheet({name:'impound',up:true,choose:list=>list[0]}, {})
  const chief=script.actor('chief',[-.65,1.37,-Math.PI/2])
  const mate=script.actor('mate',[-10.88,.59,Math.PI/2])
  script.actor('officer',[10.95,-5.1,0],'inspect')
  freight(script,chief,mate)
  return script
}

function equipment(root){
  // Halos use a radial canvas gradient. Only their position matters here.
  const saved=globalThis.document
  const ctx={createRadialGradient(){return {addColorStop(){}}},fillRect(){}}
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  try{return stores(root)}
  finally{
    if(saved===undefined)delete globalThis.document
    else globalThis.document=saved
  }
}

test('an impound opens the shutter before transfer, keeps the crate on the rollers and seals again',async t=>{
  const root=await build(t),lane=root.getObjectByName('Intake')
  const hardware=equipment(root),script=impound()
  const parcel=root.getObjectByName('Tracking seal'),door=root.getObjectByName('Bonded stores')
  const {index,attributes:{position}}=lane.geometry,faces=[]
  for(let i=0;i<index.count;i+=3){
    const tri=new T.Triangle()
    tri.setFromAttributeAndIndices(position,index.getX(i),index.getX(i+1),index.getX(i+2))
    for(const p of [tri.a,tri.b,tri.c])p.applyMatrix4(lane.matrixWorld)
    faces.push(tri)
  }
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
  const start=script.events.find(e=>e.name==='detained').at
  function sample(dt){
    hardware.update({script,local:start+dt},{})
    root.updateMatrixWorld()
    const gate=bounds(door)
    assert.ok(gate.max.y<2.717&&gate.min.y>1.08)
    assert.ok(!faces.some(f=>gate.intersectsTriangle(f)),'shutter clipped the housing')
    if(!parcel.visible)return gate
    const box=bounds(parcel)
    assert.ok(!gate.intersectsBox(box),'shutter hit the parcel')
    assert.ok(!faces.some(f=>box.clone().expandByScalar(-.0001).intersectsTriangle(f)))
    for(const dx of [-.171,.171]){
      ray.ray.origin.set(bench[0]+dx,1.52,parcel.position.z)
      close(ray.intersectObject(lane)[0].point.y,box.min.y)
    }
    return gate
  }
  const closed=sample(-.01)
  close(closed.min.y,1.0835)
  close(parcel.position.z,bench[1]-.032)
  for(let i=0;i<=250;i++)sample(i*.05)
  const open=sample(9.259)
  assert.ok(open.min.y>bounds(parcel).max.y+.19)
  assert.ok(bounds(parcel).max.z<open.min.z)
  assert.deepEqual(sample(13),closed)
  assert.deepEqual(sample(9.259),open)
})
