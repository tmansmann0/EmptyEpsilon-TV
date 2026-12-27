import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { withHulls } from './fixtures/hulls.js'
import { fleetResource, mountHull, releaseHulls } from '../client/space/hangar/fleet-model.js'
import { createLiner } from '../client/space/hangar/liner.js'

const near=(a,b,tol=1e-5)=>assert.ok(Math.abs(a-b)<tol,a+' != '+b)
const bounds=object=>new T.Box3().setFromObject(object,true)
function liner(t,seed=2) {
  return withHulls(async()=>{
    const craft=createLiner({seed})
    t.after(craft.dispose)
    const model=await craft.ready
    assert.ok(model)
    const paint=model.getObjectByName('Hull').material
    assert.ok(paint.map && paint.normalMap && paint.roughnessMap && paint.metalnessMap && paint.emissiveMap)
    return craft
  })
}

test('a late freighter joins mid-transfer with its own paint and interlock lights',async t=>{
  await withHulls(async()=>{
    const first=createLiner({seed:2}),second=createLiner({seed:1})
    t.after(first.dispose)
    t.after(second.dispose)
    first.update(59)
    first.update(59+68)
    assert.equal(first.root.children.length,0)
    const [a,b]=await Promise.all([first.ready,second.ready])
    const mat=(root,id)=>root.getObjectByName(id).material
    near(a.getObjectByName('Four-container pallet').position.y,8.496)
    near(a.getObjectByName('Four-container pallet').position.z,-6.5)
    assert.ok(a.getObjectByName('Rail carrier').position.z>0)
    assert.equal(mat(a,'Hull'),mat(b,'Hull'))
    assert.notEqual(mat(a,'Livery').color.getHex(),mat(b,'Livery').color.getHex())
    assert.notEqual(mat(a,'Crane interlock beacons'),mat(b,'Crane interlock beacons'))
  })
})

test('three shipping lines retain metre-scale clearance and a fixed rendering budget',async t=>{
  const names=new Set()
  for(const seed of [0,1,2]) {
    const {root,update}=await liner(t,seed)
    names.add(root.name.split(' ')[0])
    let draws=0,triangles=0
    root.traverse(o=>{
      if(!o.isMesh)return
      draws++
      const {index,attributes}=o.geometry
      triangles+=index.count/3
      assert.ok(index.array.every(n=>n<attributes.position.count))
      for(const a of Object.values(attributes))assert.ok(a.array.every(Number.isFinite))
    })
    assert.ok(draws<=5 && triangles<24500)
    const volume=new T.Box3()
    for(let i=0;i<=220;i+=7) {
      update(i)
      volume.union(bounds(root))
    }
    const {min,max}=volume
    near(min.y,0)
    assert.ok(min.x>=-90 && max.x<=90 && max.x-min.x>175)
    assert.ok(min.z>=-54 && max.z<=56 && max.y<61)
  }
  assert.equal(names.size,3)
})

test('loading and unloading carry the same pallet on the spreader, tracked bed and interior lift',async t=>{
  // Meridian 274 has a 180 second cycle with a 121 second phase.
  const {root,update}=await liner(t)
  const get=name=>root.getObjectByName(name)
  const sled=get('Rail carrier'),load=get('Four-container pallet')
  const head=get('Twist-lock spreader'),crane=get('Transfer crane')
  const lift=get('Pallet lift rails'),door=get('Ro-ro ramp')
  let previous
  for(let i=0;i<=720;i++) {
    const time=i/4,u=Math.min(time,180-time)
    update(59+time)
    root.updateMatrixWorld()
    const box=bounds(load)
    near(box.max.x-box.min.x,12.64)
    if(previous)assert.ok(previous.distanceTo(load.position)<1.165)
    previous=load.position.clone()
    if(u>=5 && u<=32) {
      near(crane.position.x,load.position.x)
      near(head.position.x,load.position.x)
      near(head.position.y,box.max.y)
    }
    if(u>=32 && u<=56) {
      const anchor=sled.localToWorld(new T.Vector3(0,1.99,0))
      near(anchor.distanceTo(load.position),0)
      near(sled.rotation.x,load.rotation.x)
    }
    if(u>=58) {
      near(box.min.y,bounds(lift).max.y)
      near(load.position.z,-6.5)
    }
    if(sled.position.z<39.6)near(door.rotation.x,Math.PI/2+Math.atan(3.45/18.4))
    assert.ok(bounds(door).min.y>=0 && bounds(sled).min.y>=0)
  }
})

test('the cargo gate opens onto a real floor, with independent stairs and clear passenger walks',async t=>{
  const {root,update}=await liner(t)
  const ray=new T.Raycaster()
  const solids=[]
  root.traverse(o=>{if(o.isMesh && o.material.depthWrite)solids.push(o)})
  function pick(x,h,z,dx,dy,dz) {
    ray.set(new T.Vector3(x,h,z),new T.Vector3(dx,dy,dz))
    return ray.intersectObjects(solids,false)[0]
  }
  update(59)
  root.updateMatrixWorld()
  const {object,face}=pick(0,9,22,0,0,-1)
  const joint=object.geometry.attributes.skinIndex.getX(face.a)
  assert.equal(object.skeleton.bones[joint].name,'Ro-ro ramp')
  update(59+35)
  root.updateMatrixWorld()
  assert.ok(pick(0,10,22,0,0,-1).point.z < -18)
  for(const z of [-3,1,16,18,23,31,35.3]) {
    const hit=pick(0,5,z,0,-1,0)
    near(hit.point.y,3.5-Math.max(0,z-17)*3.45/18.4,.042)
  }
  for(const s of [-1,1]) {
    for(const x of [23,28,36,41,45])near(pick(s*x,8.85,18.4,0,-1,0).point.y,6.6)
    assert.ok(pick(s*23,7.88,18.4,s,0,0)?.distance>22 || !pick(s*23,7.88,18.4,s,0,0))
  }
})

test('liner clock is seekable and disposing one hull leaves the next ship usable',async t=>{
  const a=await liner(t,17),b=await liner(t,17)
  const parent=new T.Group()
  parent.add(a.root,b.root)
  const frame=(craft,time)=>{
    craft.update(time)
    craft.root.updateMatrixWorld()
    return craft.root.children[0].children.map(c=>c.matrixWorld.toArray())
  }
  const expected=frame(a,511.55)
  frame(a,-73)
  frame(a,55.02)
  assert.deepEqual(frame(a,511.55),expected)
  const owned=new Set()
  a.root.traverse(o=>{
    if(!o.isMesh)return
    for(const asset of [o.geometry,o.material,o.material.map]) {
      if(!asset || fleetResource(asset) || asset.isTexture&&!asset.userData.local)continue
      owned.add(asset)
      asset.addEventListener('dispose',()=>owned.delete(asset))
    }
  })
  a.dispose()
  assert.equal(owned.size,0)
  assert.deepEqual(parent.children,[b.root])
  assert.deepEqual(frame(b,511.55),expected)
})

test('the distant liner is a single opaque batch in the same pad coordinates',async t=>{
  await withHulls(async()=>{
    const group=new T.Group()
    const scene=await mountHull(group,'liner-far')
    t.after(()=>releaseHulls(group))
    assert.equal(scene.children.length,1)
    const hull=scene.children[0]
    assert.equal(hull.name,'Hull')
    assert.ok(hull.isMesh&&hull.material.map&&hull.material.emissiveMap)
    assert.ok(!hull.material.transparent&&!hull.isSkinnedMesh)
    assert.ok(hull.geometry.index.count/3<=4000)
    group.updateMatrixWorld()
    assert.ok(hull.matrixWorld.equals(new T.Matrix4()))
    const {min,max}=bounds(hull)
    near(min.y,0,1e-5)
    assert.ok(min.x>=-90&&min.z>=-50)
    assert.ok(max.x<=90&&max.y<=61&&max.z<=54.00001)
  })
})
