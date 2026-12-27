import {parked} from './overhaul-assets.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createShopCraft } from '../client/space/hangar/shop-craft.js'
import { withHulls } from './fixtures/hulls.js'
import { fleetResource } from '../client/space/hangar/fleet-model.js'

const close=(value,expected,epsilon=1e-5)=>assert.ok(Math.abs(value-expected)<epsilon,value+' ≠ '+expected)
const bounds=o=>new T.Box3().setFromObject(o,true)
async function craft(t,options) {
  const ship=await withHulls(async()=>{
    const ship=createShopCraft(options)
    assert.ok(await ship.ready)
    return ship
  })
  t.after(ship.dispose)
  return {...ship,part:name=>ship.root.getObjectByName(name)}
}
function surface(root,x,h) {
  root.updateMatrixWorld(true)
  const ray=new T.Raycaster(new T.Vector3(x,h,3),new T.Vector3(0,0,-1))
  return ray.intersectObject(root,true).find(hit=>!hit.object.material.transparent)
}

test('both workshop airframes fit the same bench, with independent skins and a fixed draw budget',async t=>{
  const spans=[]
  for(const variant of ['courier','interceptor']) {
    const {root,part}=await craft(t,{seed:73,variant})
    const {min,max}=bounds(part('Airframe'))
    assert.ok(min.x>=-6.25 && max.x<=6.25 && min.z>=-6 && max.z<=.0001)
    close(min.y,0)
    assert.ok(max.y<=4)
    spans.push(max.x-min.x)
    let meshes=0,triangles=0
    root.traverse(o=>{
      if(!o.isMesh)return
      meshes++
      triangles+=o.geometry.index.count/3
      assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
      assert.ok(o.geometry.attributes.normal.array.every(Number.isFinite))
    })
    assert.ok(meshes<=15&&triangles<=15500)
    assert.ok(bounds(root).max.y<=6.8)
  }
  assert.notEqual(spans[0],spans[1])
})

test('the bifold shutter exposes the tool socket and leaves room for the mechanic',async t=>{
  const {root,update,part}=await craft(t)
  assert.match(surface(root,0,1.15).object.name,/shutter/)
  for(let i=0;i<=20;i++) {
    update(i,{open:i/20})
    const door=bounds(part('Upper shutter'))
    assert.ok(door.max.z<.81)
  }
  assert.ok(bounds(part('Upper shutter')).min.y>bounds(part('Exchange engine / enamel')).max.y)
  const socket=surface(root,0,1.15)
  assert.match(socket.object.name,/Exchange engine/)
  close(socket.point.z,-.066)
  for(const x of [-1.972,1.972])assert.ok(Math.abs(surface(root,x,1.22).point.z)<.05)
  update(22,{open:1,lift:1})
  assert.ok(surface(root,0,1.15).point.z<-.96)
  update(0)
  assert.match(surface(root,0,1.15).object.name,/shutter/)
})

test('the engine rolls out on supported rails before its four cables take the load',async t=>{
  const {part,update}=await craft(t,{variant:1})
  const motor=part('Exchange engine'),shoes=part('Lifting shoes'),cables=part('Lifting cables')
  const rails=part('Extraction rails'),trolley=part('Bridge trolley')
  for(let i=0;i<=100;i++) {
    const lift=i/100
    update(i,{open:1,lift})
    const line=bounds(cables)
    close(line.max.y,6.442)
    close(line.min.y,shoes.position.y+.166)
    close(shoes.position.z,trolley.position.z)
    if(lift<=.46) {
      close(motor.position.y,1.15)
      close(motor.position.z,rails.position.z-.59)
      assert.ok(bounds(rails).min.z<-.5)
    } else {
      close(motor.position.z,1.54)
      close(shoes.position.y,motor.position.y+.59)
      close(shoes.position.x,motor.position.x)
      close(shoes.position.z,motor.position.z)
      close(cables.position.x,shoes.position.x)
      close(cables.position.z,shoes.position.z)
    }
  }
  close(motor.position.y,5.5)
  close(rails.position.z,0)
  assert.ok(bounds(shoes).max.y<bounds(trolley).min.y)
  for(const x of [-.91,.91])for(const z of [-.271,.271]) {
    const ray=new T.Raycaster(new T.Vector3(x,7,motor.position.z+z),new T.Vector3(0,-1,0))
    for(const o of [cables,shoes,motor]) {
      o.updateMatrixWorld(true)
      assert.ok(ray.intersectObject(o,true).length,o.name+' misses a lifting pin')
    }
  }
})

test('the ejected panel clears the operator and comes to rest beside the hull',async t=>{
  const {part,root,update}=await craft(t)
  const panel=part('Upper shutter')
  for(let i=0;i<=50;i++) {
    update(i,{blown:i/50})
    const box=bounds(panel)
    assert.ok(box.min.y>=0)
    assert.ok(box.min.x>.38 || box.min.y>1.88 || box.max.z<.74)
  }
  const {min,max}=bounds(panel)
  assert.ok(min.x>2.1 && min.z>=0 && max.y<.071)
  assert.match(surface(root,0,1.15).object.name,/Exchange engine/)
})

test('a parked craft has no fire beacons and its powered instruments seek independently of damage',async t=>{
  const {part,update,root}=await craft(t)
  const pose={open:1,lift:.62,power:.74,alarm:.93}
  const read=()=>{
    const sample=[]
    root.updateMatrixWorld(true)
    root.traverse(o=>{
      if(o.isMesh)sample.push([o.matrixWorld.toArray(),o.material.color.toArray(),o.material.opacity,o.material.visible])
    })
    sample.push(color.array.slice(),part('Light spill').geometry.attributes.color.array.slice())
    return sample
  }
  const power=part('Plasma windings').children[0].material
  const {position,color}=part('Service bay / light').geometry.attributes
  for(let i=0;i<position.count;i++)assert.ok(position.getY(i)<2.35)
  update(11.36,pose)
  const before=read()
  assert.ok(power.color.r>.5 && part('Light spill').visible)
  update(11.36,{...pose,alarm:0})
  assert.deepEqual(read(),before)
  const rotor=part('Impeller').rotation.z
  update(11.56,pose)
  assert.notEqual(part('Impeller').rotation.z,rotor)
  update(24,{blown:.73})
  close(power.color.r,0)
  assert.ok(!part('Light spill').visible)
  update(11.36,pose)
  assert.deepEqual(read(),before)
})

test('disposal detaches the whole bench and keeps the shared plating texture alive',async t=>{
  const {root,dispose}=await craft(t)
  new T.Group().add(root)
  const pending=new Set()
  root.traverse(o=>{
    if(!o.isMesh)return
    for(const resource of [o.geometry,o.material]) {
      if(fleetResource(resource))continue
      pending.add(resource)
      resource.addEventListener('dispose',()=>pending.delete(resource))
    }
  })
  const map=root.getObjectByName('CourierHull').material.map
  const onDispose=()=>assert.fail('shared plating released')
  map.addEventListener('dispose',onDispose)
  try { dispose() } finally { map.removeEventListener('dispose',onDispose) }
  assert.equal(root.parent,null)
  assert.equal(pending.size,0)
})

test('the Blender hulls share packed maps while ignition and hinges move per bench',async t=>{
  const a=await craft(t),b=await craft(t)
  const body=a.part('CourierHull')
  assert.ok(body&&a.part('CourierGlass')&&!a.part('InterceptorHull'))
  assert.equal(body.geometry,b.part('CourierHull').geometry)
  for(const key of ['map','aoMap','normalMap','roughnessMap','metalnessMap','emissiveMap'])
    assert.ok(body.material[key]?.isTexture,key)
  const first=a.part('CourierDrive').material,second=b.part('CourierDrive').material
  assert.notEqual(first,second)
  a.update(1,{power:1,open:1})
  assert.ok(first.emissiveIntensity>2)
  assert.equal(second.emissiveIntensity,0)
  assert.equal(b.part('Lower shutter').rotation.x,0)
  assert.ok(a.part('Lower shutter').rotation.x>2.8)
})

test('the packed cartridge has four real pickup faces and docks at the same tool datum in both variants',async t=>{
  const a=await craft(t,{variant:'courier'}),b=await craft(t,{variant:'interceptor'})
  const shell='Exchange engine / enamel',lamps='Plasma windings / light',fan='Impeller / enamel'
  for(const label of [shell,lamps,fan,'Slide']) {
    assert.ok(fleetResource(a.part(label).geometry),label)
    assert.equal(a.part(label).geometry,b.part(label).geometry)
  }
  assert.notEqual(a.part(lamps).material,b.part(lamps).material)
  for(const ship of [a,b]) {
    const {part,update,root}=ship
    update(17,{open:1,power:1})
    close(surface(root,0,1.15).point.z,-.066)
    assert.ok(part(lamps).material.emissiveIntensity>2)
    for(const lift of [.459,.731,1]) {
      update(18,{open:1,lift})
      root.updateMatrixWorld(true)
      const shoe=part('Lifting shoes').position
      if(lift===.459) {
        const down=new T.Vector3(0,-1,0)
        for(const x of [-.91,.91]) {
          const probe=new T.Raycaster(new T.Vector3(x,1,shoe.z),down)
          const [rail]=probe.intersectObject(part('Slide'))
          assert.ok(rail)
          close(rail.point.y,bounds(part(shell)).min.y,.001)
        }
      }
      for(const x of [-.91,.91])for(const z of [-.271,.271]) {
        const ray=new T.Raycaster(new T.Vector3(x,7,shoe.z+z),new T.Vector3(0,-1,0))
        const [pin]=ray.intersectObject(part(shell))
        assert.ok(pin)
        close(pin.point.y,shoe.y)
      }
    }
    close(part(lamps).material.emissiveIntensity,0)
  }
})

test('a late workshop model adopts the hoist pose and live coils immediately',async t=>{
  await withHulls(async()=>{
    const ship=createShopCraft({seed:0xffffffff})
    t.after(ship.dispose)
    ship.update(4.33,{open:1,lift:1,power:.9})
    assert.ok(await ship.ready)
    const get=n=>ship.root.getObjectByName(n)
    const fan=get('Impeller / enamel'),point=new T.Vector3()
    fan.getWorldPosition(point)
    close(point.y,5.5)
    close(point.z,1.54)
    close(fan.parent.rotation.z,-4.76*4.33)
    assert.ok(get('Plasma windings / light').material.emissiveIntensity>1.9)
    assert.ok(get('Lower shutter').rotation.x>2.8)
  })
})

test('both distant workshops include a shut hatch and the hoist over the service datum',async t=>{
  for(const [file,label] of [['shop-craft','CourierParked'],['shop-craft-interceptor','InterceptorParked']]) {
    const {root,bounds:{max,min}}=await parked(t,file,[label],1200)
    assert.ok(min.x>=-6.25&&max.x<=6.25&&min.z>=-6&&max.z<2.4)
    close(max.y,6.795)
    close(surface(root,0,1.15).point.z,.005)
  }
})
