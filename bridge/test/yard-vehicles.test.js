import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createYardVehicle} from '../client/space/hangar/yard-vehicles.js'

const kinds=['ladder','freight','rescue','courier']
const meshes=actor=>actor.root.children.filter(o=>o.isMesh)
const at=(actor,name)=>actor.root.getObjectByName(name)
const position=(actor,name)=>at(actor,name).getWorldPosition(new T.Vector3())
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-6,actual+' vs '+expected)

test('yard vehicles use two opaque draws and stay inside their 1.9 m lanes',()=>{
  for(const kind of kinds) {
    const actor=createYardVehicle(kind,{seed:173})
    const skins=meshes(actor)
    assert.equal(skins.length,2)
    assert.ok(skins.every(m=>m.isSkinnedMesh && m.skeleton===skins[0].skeleton && !m.material.transparent))
    assert.ok(skins.reduce((n,m)=>n+m.geometry.index.count/3,0)<10000)
    for(const mesh of skins) {
      const {attributes,index}=mesh.geometry
      assert.ok(index.array.every(i=>i<attributes.position.count))
      for(const a of Object.values(attributes))assert.ok(a.array.every(Number.isFinite))
    }
    const full=new T.Box3()
    for(let i=0;i<60;i++) {
      actor.update(i*.173,{distance:i*.132,speed:1.47,active:i%4?1:0,load:i%3?0:1})
      const box=new T.Box3().setFromObject(actor.root,true)
      full.union(box)
      assert.ok(box.min.x>=-.95 && box.max.x<=.95,kind+' lane')
      if(kind==='ladder')near(box.min.y,0)
      // A 24-sided tread deviates from its contact circle by up to 2.65 mm.
      else if(kind==='freight')assert.ok(box.min.y>=-1e-6 && box.min.y<.00265)
      else assert.ok(box.min.y>.1,kind+' hover clearance')
      assert.ok(box.max.y<2.6)
    }
    const length=full.max.z-full.min.z
    if(kind==='ladder')assert.ok(length>=4.98&&length<=5.12)
    else assert.ok(length>=1.5&&length<=4)
    actor.dispose()
  }
})

test('ladder clamps stay locked on four separate rungs, with grounded walkers and a kicking passenger',()=>{
  const a=createYardVehicle('ladder')
  const ladder=at(a,'Ladder')
  const grips=[['Lead clamp',1.75],['Rear clamp',-1.75],['Locked clamp 1',-.25],['Locked clamp -1',.25]]
  const travel=new T.Box3()
  for(let i=0;i<127;i++) {
    a.update(i/29,{distance:i*.05,speed:1.45,active:1})
    a.root.updateMatrixWorld()
    for(const [name,z] of grips) {
      const p=ladder.worldToLocal(position(a,name))
      near(p.x,0)
      near(p.z,z)
      assert.ok(p.y>.1&&p.y<.69)
    }
    for(const name of ['Lead','Rear']) {
      const l=position(a,name+' foot -1'),r=position(a,name+' foot 1')
      near(Math.min(l.y,r.y),.0985)
    }
    travel.expandByPoint(position(a,'Flailing foot 1'))
  }
  assert.ok(travel.min.y>.21 && travel.max.x-travel.min.x>.46)
  // Moving the origin exactly cancels the planted foot's backstroke.
  a.update(0,{distance:.09,speed:.55})
  const first=position(a,'Lead foot -1')
  a.root.position.z=.36
  a.update(.36/.55,{distance:.45,speed:.55})
  near(position(a,'Lead foot -1').distanceTo(first),0)
  a.dispose()
})

test('freight has a double-pivot hitch, independently driven wheels and removable cargo',()=>{
  const a=createYardVehicle('freight')
  const hitch=at(a,'Hitch'),plate=at(a,'Power pallet')
  const wheels=at(a,'Traction 1')
  const snap=plate.quaternion.clone()
  for(const [load,count] of [[0,0],[.2,1],[.6,2],[1,3]]) {
    a.update(load*3,{speed:.75,distance:4,load})
    const items=['Battery crate','Cylinder 1','Cylinder -1']
    assert.equal(items.filter(n=>at(a,n).scale.x).length,count)
    near(wheels.rotation.x,4/.309)
    near(plate.getWorldPosition(new T.Vector3()).distanceTo(hitch.getWorldPosition(new T.Vector3())),.761)
  }
  assert.ok(plate.quaternion.angleTo(snap)>.001)
  a.dispose()
})

test('rescue exposes the live nozzle for spray effects and the courier releases its parcel',()=>{
  const rescue=createYardVehicle('rescue'),courier=createYardVehicle('courier')
  assert.ok(rescue.nozzle.isObject3D)
  assert.equal(courier.nozzle,undefined)
  const start=position(rescue,'Nozzle')
  rescue.update(1.16,{active:1})
  assert.ok(position(rescue,'Nozzle').distanceTo(start)>.1)
  assert.ok(rescue.nozzle.getWorldDirection(new T.Vector3()).z>.92)
  assert.equal(at(rescue,'Pressurized ring').scale.x,1)
  rescue.update(1.16,{active:0})
  assert.equal(at(rescue,'Pressurized ring').scale.x,0)
  courier.update(2.1,{load:0,active:1})
  assert.equal(at(courier,'Delivery').scale.x,0)
  assert.ok(at(courier,'Pincer 1').rotation.z>.32)
  courier.update(2.1)
  assert.equal(at(courier,'Delivery').scale.x,1)
  near(at(courier,'Pincer 1').rotation.z,0)
  rescue.dispose()
  courier.dispose()
})

test('absolute clock seeks keep the caller transform and cleanup releases each draw once',()=>{
  for(const kind of kinds) {
    const parent=new T.Group(),a=createYardVehicle(kind,{seed:73})
    parent.add(a.root)
    a.root.position.set(-2,3,9)
    a.root.rotation.y=.9
    a.root.scale.setScalar(.01)
    parent.updateMatrixWorld()
    const world=a.root.matrixWorld.clone()
    const bones=meshes(a)[0].skeleton.bones
    const pose=()=>{
      a.update(2.12,{distance:8.2,speed:.9,active:.87,load:.5})
      parent.updateMatrixWorld()
      assert.ok(world.equals(a.root.matrixWorld))
      return bones.map(b=>b.matrixWorld.toArray())
    }
    const initial=pose()
    a.update(51,{load:0})
    assert.deepEqual(pose(),initial)
    let releases=0
    for(const mesh of meshes(a))for(const item of [mesh.geometry,mesh.material]) {
      item.addEventListener('dispose',()=>releases++)
    }
    a.dispose()
    a.dispose()
    assert.equal(releases,4)
    assert.equal(parent.children.length,0)
  }
})
