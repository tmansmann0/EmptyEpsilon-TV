import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { withHulls } from './fixtures/hulls.js'
import { fleetResource, mountHull, releaseHulls } from '../client/space/hangar/fleet-model.js'
import { createSalvager } from '../client/space/hangar/salvager.js'

const near=(a,b,tol=1e-5)=>assert.ok(Math.abs(a-b)<tol,a+' != '+b)
const bounds=o=>new T.Box3().setFromObject(o,true)
const point=(o,x,h,z)=>o.localToWorld(new T.Vector3(x,h,z))
function build(t,seed=0) {
  return withHulls(async()=>{
    const ship=createSalvager({seed})
    t.after(ship.dispose)
    const model=await ship.ready
    assert.ok(model)
    const paint=model.getObjectByName('Hull').material
    assert.ok(paint.map && paint.normalMap && paint.roughnessMap && paint.metalnessMap && paint.emissiveMap)
    return ship
  })
}

test('recovering a late model keeps the current skiff and shutter positions',async t=>{
  await withHulls(async()=>{
    const live=createSalvager(),departed=createSalvager()
    t.after(live.dispose)
    live.update(-78)
    live.update(54*121/114-78)
    assert.equal(live.root.children.length,0)
    departed.dispose()
    assert.equal(await departed.ready,null)
    assert.equal(departed.root.children.length,0)
    const model=await live.ready
    near(model.getObjectByName('Recovery skiff').position.z,16.724)
    near(model.getObjectByName('Recovery skiff').position.y,0)
    const door=model.getObjectByName('Roll-away shutter')
    assert.equal(door.count,16)
    assert.ok(bounds(door).min.y>14.9)
  })
})

test('salvage fleet fits the marked pads through its entire working cycle',async t=>{
  const names=new Set()
  for(const seed of [0,1,2]) {
    const {root,update}=await build(t,seed)
    names.add(root.name.split(' ')[0])
    let draws=0,triangles=0
    root.traverse(o=>{
      if(!o.isMesh)return
      draws++
      const {attributes,index}=o.geometry
      for(const a of Object.values(attributes))assert.ok(a.array.every(Number.isFinite))
      assert.ok(index.array.every(n=>n<attributes.position.count))
      triangles+=index.count/3*(o.isInstancedMesh?o.count:1)
    })
    assert.ok(draws<=4 && triangles<15000)
    const swept=new T.Box3()
    for(let i=0;i<=132;i+=2) {
      update(i)
      swept.union(bounds(root))
    }
    const {min,max}=swept
    near(min.y,0)
    assert.ok(max.y<=27 && min.z>=-29 && max.z<=29)
    assert.ok(max.z-min.z>=46 && max.z-min.z<=57)
    assert.ok(min.x>=-22 && max.x<=22)
  }
  assert.equal(names.size,3)
})

test('both davits stay pinned, lift the same four eyes and clear the shutter on the return trip',async t=>{
  // Diver 233 has a 121 second cycle offset by 78 seconds.
  const {root,update}=await build(t)
  const get=name=>root.getObjectByName(name)
  const shoulder=get('Shoulder booms'),arm=get('Outer booms'),head=get('Levelling head')
  const falls=get('Lift falls'),frame=get('Magnetic lifting frame'),skiff=get('Recovery skiff')
  const gate=get('Roll-away shutter')
  let previous
  for(let j=0;j<=456;j++) {
    const phase=j/4,u=Math.min(phase,114-phase)
    update(phase*121/114-78)
    root.updateMatrixWorld()
    const shoe=point(skiff,0,0,0)
    if(previous)assert.ok(previous.distanceTo(shoe)<.351)
    previous=shoe
    assert.ok(shoe.y>=0 && falls.scale.y>0)
    near(shoe.z,0)
    if(u<=12.26)near(shoe.y,2.4)
    if(u>=40.61) {
      near(shoe.y,0)
      near(shoe.x,16.724)
    }
    for(const sign of [-1,1]) {
      const x=4.593*sign
      near(point(shoulder,x,0,8.25).distanceTo(point(arm,x,0,0)),0)
      near(point(arm,x,0,8.25).distanceTo(point(head,x,0,0)),0)
      for(const s of [-1,1]) {
        const a=2.41*sign,b=1.389*s
        near(point(falls,a,1,b).distanceTo(point(head,a,-.389,b)),0)
        near(point(falls,a,0,b).distanceTo(point(frame,a,.515,b)),0)
        if(u>=11.15 && u<=41.52)near(point(skiff,a,3.087,b).distanceTo(point(frame,a,0,b)),0)
      }
    }
    const top=Math.max(bounds(arm).max.y,bounds(shoulder).max.y)
    assert.ok(top<14.9)
    if(u>=7)assert.ok(bounds(gate).min.y>top)
    if(u>=53)near(bounds(get('Scan mast')).max.y,4.293)
    if(u>=55.15)near(bounds(head).max.x,9.644)
  }
})

test('the shutter rolls out of the opening while the boarding route stays unobstructed',async t=>{
  const {root,update}=await build(t)
  const solids=[],ray=new T.Raycaster()
  root.traverse(o=>{if(o.isMesh && o.material.depthWrite)solids.push(o)})
  function hit(x,y,z,dx,dy,dz) {
    ray.set(new T.Vector3(x,y,z),new T.Vector3(dx,dy,dz))
    return ray.intersectObjects(solids,false)[0]
  }
  for(const phase of [0,24,54]) {
    update(phase*121/114-78)
    root.updateMatrixWorld()
    if(phase===0)assert.equal(hit(12,4.5,0,-1,0,0).object.name,'Roll-away shutter')
    if(phase===54)assert.ok(hit(12,4.5,0,-1,0,0).point.x< -5.5)
    for(const z of [-14,-13,-12]) {
      for(const x of [3.6,5.38,7.57,8.1,10.6,12,15.3,17.36]) {
        const h=2.4-Math.max(0,x-7.6)*2.361/9.8
        near(hit(x,h+2.3,z,0,-1,0).point.y,h,.018)
      }
    }
    for(const x of [19.9,20.7,21.5]) {
      for(const h of [.05,.85,1.5,2.3])assert.equal(hit(x,h,-22,0,0,1),undefined)
    }
  }
})

test('instant seeking restores every moving mesh, including the scanner and shutter',async t=>{
  const a=await build(t),b=await build(t)
  const parent=new T.Group()
  parent.add(a.root,b.root)
  function pose(ship,time) {
    ship.update(time)
    ship.root.updateMatrixWorld()
    const state=[]
    ship.root.traverse(o=>{
      if(!o.isMesh&&!o.isBone)return
      state.push(...o.matrixWorld.toArray())
      if(o.isInstancedMesh)state.push(...o.instanceMatrix.array)
      const p=o.geometry.attributes.position
      if(p.usage===T.DynamicDrawUsage)state.push(...p.array)
    })
    return state
  }
  const before=pose(a,-77.6)
  pose(a,54*121/114-78)
  pose(a,378.9)
  assert.deepEqual(before,pose(a,-77.6))
  const owned=new Set()
  a.root.traverse(o=>{
    if(!o.isMesh)return
    for(const item of [o.geometry,o.material,o.material.map,o]) {
      if(!item || fleetResource(item) || (item.isTexture && !item.userData.local) || (item.isMesh && !item.isInstancedMesh))continue
      owned.add(item)
      item.addEventListener('dispose',()=>owned.delete(item))
    }
  })
  a.dispose()
  assert.equal(owned.size,0)
  assert.equal(a.root.parent,null)
  assert.equal(b.root.parent,parent)
  assert.deepEqual(before,pose(b,-77.6))
})

test('the distant salvager is a single opaque batch in the same pad coordinates',async t=>{
  await withHulls(async()=>{
    const group=new T.Group()
    const scene=await mountHull(group,'salvager-far')
    t.after(()=>releaseHulls(group))
    assert.equal(scene.children.length,1)
    const hull=scene.children[0]
    assert.equal(hull.name,'Hull')
    assert.ok(hull.isMesh&&hull.material.map&&hull.material.emissiveMap)
    assert.ok(!hull.material.transparent&&!hull.isSkinnedMesh)
    assert.ok(hull.geometry.index.count/3<=2200)
    group.updateMatrixWorld()
    assert.ok(hull.matrixWorld.equals(new T.Matrix4()))
    const {min,max}=bounds(hull)
    near(min.y,0,1e-5)
    assert.ok(min.x>=-16.8&&min.z>=-27.7)
    assert.ok(max.x<=19.3&&max.y<=26&&max.z<=27.00001)
  })
})
