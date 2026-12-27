import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {mountHull} from '../client/space/hangar/fleet-model.js'
import {disposeAssembly} from '../client/space/hangar/assembly.js'
import {withHulls} from './fixtures/hulls.js'
import {createFerry,ferryEntrance} from '../client/space/hangar/ferry.js'

const get=(ship,name)=>ship.root.getObjectByName(name)
const loaded=(title,check)=>test(title,()=>withHulls(check))
const draws=ship=>{
  const meshes=[]
  ship.root.traverse(o=>{if(o.isMesh)meshes.push(o)})
  return meshes
}

loaded('ready applies the latest in-flight pose and never reattaches to a released root',async()=>{
  const early=createFerry(),active=createFerry()
  active.update(13.3,{gear:0,thrust:.92,open:0})
  const mounted=early.root.children.length
  early.dispose()
  assert.equal(Boolean(await early.ready),mounted>0)
  assert.equal(early.root.children.length,mounted)
  assert.ok(await active.ready)
  assert.ok(!get(active,'Gear').visible)
  assert.ok(!get(active,'Ferry sill').visible)
  assert.ok(get(active,'Ferry main plume / light').visible)
  active.dispose()
})

loaded('ferry fits the hall through landing, deployment and full power',async()=>{
  const ship=createFerry({seed:1926})
  const model=await ship.ready
  assert.ok(model&&model.parent===ship.root)
  const hull=get(ship,'Airframe')
  for(const key of ['map','normalMap','roughnessMap','metalnessMap','emissiveMap'])
    assert.ok(hull.material[key]?.isTexture,key)
  assert.ok(hull.geometry.hasAttribute('uv'))
  const meshes=draws(ship)
  assert.equal(meshes.length,6)
  assert.equal(get(ship,'Mechanism').skeleton.bones.length,7)
  let triangles=0
  for(const {geometry,material,count=1} of meshes) {
    assert.ok(geometry.index.array.every(index=>index<geometry.attributes.position.count))
    assert.ok(!material.isShaderMaterial)
    for(const attr of Object.values(geometry.attributes))assert.ok(attr.array.every(Number.isFinite))
    triangles+=count*geometry.index.count/3
  }
  assert.ok(triangles<19000)
  for(let i=0;i<=60;i++) {
    const phase=i/60
    ship.update(phase*13.12,{open:phase,gear:phase,thrust:1,alarm:phase})
    const {min,max}=new T.Box3().setFromObject(ship.root,true)
    assert.ok(min.y>=-1e-5&&max.y<25)
    assert.ok(min.x>=-20&&max.x<=20)
    assert.ok(min.z>=-34&&max.z<=34)
    if(i===60)assert.ok(Math.abs(min.y)<1e-5)
  }
  const frame=new T.Box3().setFromObject(get(ship,'Airframe'),true)
  assert.ok(frame.max.z-frame.min.z>=52&&frame.max.z-frame.min.z<=65)
  ship.dispose()
})

loaded('starboard path meets the deployed ramp and clears people and cargo on both sides',async()=>{
  const ship=createFerry()
  await ship.ready
  assert.deepEqual(ship.entrance,ferryEntrance)
  assert.deepEqual(ship.entrance,[[19,0,-5],[9,3.2,-5],[2,3.2,-5]])
  const ray=new T.Raycaster()
  const down=new T.Vector3(0,-1,0)
  const testHull=open=>{
    ship.update(2,{open,gear:1})
    ship.root.updateMatrixWorld()
    const solid=[]
    ship.root.traverseVisible(o=>{if(o.isMesh&&!o.material.transparent)solid.push(o)})
    return solid
  }
  const closed=testHull(0)
  for(const z of [-6,-4]) {
    ray.set(new T.Vector3(17,4.55,z),new T.Vector3(-1,0,0))
    const {object,face}=ray.intersectObjects(closed,false)[0]
    assert.ok(object.isSkinnedMesh)
    const joint=object.geometry.attributes.skinIndex.getX(face.a)
    assert.equal(object.skeleton.bones[joint].name,z<-5?'DoorFore':'DoorAft')
  }
  const aboard=testHull(1)
  for(const offset of [-1.88,0,1.88]) {
    for(let i=0;i<2;i++) {
      const start=new T.Vector3(...ferryEntrance[i])
      const end=new T.Vector3(...ferryEntrance[i+1])
      for(let j=0;j<=21;j++) {
        const p=start.clone().lerp(end,j/21)
        ray.set(new T.Vector3(p.x,p.y+3,p.z+offset),down)
        const [hit]=ray.intersectObjects(aboard,false)
        assert.ok(hit,'missing floor at '+p.x)
        assert.ok(Math.abs(hit.point.y-p.y)<.026,'blocked path at '+p.x)
      }
    }
  }
  ship.dispose()
})

loaded('doors clear the extending platform and the gear, lift jets and alarms work independently',async()=>{
  const ship=createFerry()
  await ship.ready
  const ramp=get(ship,'Ramp'),sill=get(ship,'Ferry sill'),rails=get(ship,'Rails')
  const pads=get(ship,'Gear'),exhaust=get(ship,'Ferry main plume / light')
  const fan=get(ship,'FanPort'),opposite=get(ship,'FanStarboard')
  const light=get(ship,'Beacon').material
  const first=light.emissiveIntensity,fanPose=fan.rotation.z
  assert.ok(!exhaust.visible&&!sill.visible&&pads.visible)
  ship.update(1.1,{open:.5,alarm:1})
  assert.ok(light.emissiveIntensity>first&&!exhaust.visible)
  assert.ok(sill.visible&&!rails.visible&&ramp.position.x<0)
  assert.ok(get(ship,'DoorAft').position.z>-1.9)
  assert.ok(get(ship,'DoorFore').position.z<-8.1)
  ship.update(1.8,{open:1})
  assert.ok(rails.visible&&sill.rotation.z<-.3)
  assert.equal(pads.position.y,0)
  ship.update(3,{gear:.5,thrust:.37})
  assert.ok(pads.position.y>1&&pads.position.y<2)
  const partial=exhaust.scale.z
  ship.update(3,{gear:0,thrust:1})
  assert.ok(!pads.visible&&!sill.visible)
  assert.ok(exhaust.visible&&exhaust.scale.z>partial)
  assert.ok(get(ship,'Ferry lift jets / light').visible)
  assert.notEqual(fan.rotation.z,fanPose)
  assert.equal(fan.rotation.z,-opposite.rotation.z)
  ship.dispose()
})

loaded('seeded ferries seek exactly, preserve caller transforms and release only their own resources',async()=>{
  const parent=new T.Group()
  const ships=[15,15,16].map(seed=>createFerry({seed}))
  const [a,b,c]=ships
  await Promise.all(ships.map(ship=>ship.ready))
  const paint=ship=>get(ship,'Livery').material.color.getHex()
  assert.deepEqual(paint(a),paint(b))
  assert.notDeepEqual(paint(a),paint(c))
  parent.add(...ships.map(ship=>ship.root))
  a.root.position.set(1,-12,8)
  a.root.rotation.y=1.5
  a.root.scale.setScalar(.01)
  parent.updateMatrixWorld()
  const transform=a.root.matrixWorld.clone()
  const state=()=>{
    a.update(3.73,{open:.81,gear:.5,thrust:.83,alarm:.375})
    parent.updateMatrixWorld()
    assert.ok(a.root.matrixWorld.equals(transform))
    return draws(a).map(m=>[m.matrixWorld.toArray(),m.visible,m.material.color.r,m.material.opacity,
      m.material.emissiveIntensity])
  }
  const before=state()
  a.update(54,{open:1,gear:0,thrust:1,alarm:1})
  assert.deepEqual(before,state())
  const gear=get(a,'Mechanism'),secondGear=get(b,'Mechanism')
  assert.ok(gear.geometry===secondGear.geometry&&gear.skeleton!==secondGear.skeleton)
  assert.ok(gear.skeleton.bones.every((joint,i)=>joint!==secondGear.skeleton.bones[i]))
  const hull=get(a,'Airframe'),other=get(b,'Airframe')
  assert.equal(hull.geometry,other.geometry)
  assert.equal(hull.material,other.material)
  const stripe=get(a,'Livery'),light=get(a,'Beacon')
  for(const node of [stripe,light]){
    assert.notEqual(node.material,get(b,node.name).material)
    assert.equal(node.geometry,get(b,node.name).geometry)
  }
  let freed=0
  const release=()=>freed++
  const owned=[stripe.material,light.material]
  for(const effect of draws(a).filter(m=>m.material.transparent))
    owned.push(effect.material,effect.geometry)
  const shared=[hull.material,hull.geometry,hull.material.map,stripe.geometry,light.geometry]
  for(const part of [...owned,...shared])part.addEventListener('dispose',release)
  a.dispose()
  a.dispose()
  assert.equal(freed,owned.length)
  assert.equal(parent.children.length,2)
  b.update(12,{open:1})
  b.dispose()
  c.dispose()
  assert.equal(freed,owned.length)
  for(const item of shared)item.removeEventListener('dispose',release)
})

test('headless schedules retain the public entrance with no procedural hull',async()=>{
  const ship=createFerry()
  ship.update(126,{open:1})
  assert.ok(await ship.ready===null)
  assert.equal(ship.entrance,ferryEntrance)
  assert.equal(draws(ship).length,0)
  ship.dispose()
})


loaded('the distant parked ferry keeps the airlock and same continuous boarding slope in one opaque mesh',async()=>{
  const root=new T.Group()
  const model=await mountHull(root,'ferry-far')
  assert.equal(model.children.length,1)
  const vessel=model.getObjectByName('Airframe')
  assert.ok(vessel.isMesh&&!vessel.material.transparent&&vessel.material.map&&vessel.material.emissiveMap)
  assert.ok(vessel.geometry.index.count/3<4000&&vessel.position.length()<1e-6)
  root.updateMatrixWorld()
  const box=new T.Box3().setFromObject(root,true)
  assert.ok(box.max.x<20&&box.min.x>-20&&box.min.z>-34&&box.max.z<34)
  assert.ok(Math.abs(box.min.y)<1e-5&&box.max.y<25)
  const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0)
  for(const offset of [-1.88,0,1.88]){
    for(let leg=0;leg<2;leg++) {
      const a=new T.Vector3(...ferryEntrance[leg]),b=new T.Vector3(...ferryEntrance[leg+1])
      for(let i=0;i<=20;i++){
        const step=a.clone().lerp(b,i/20)
        ray.set(new T.Vector3(step.x,step.y+2.5,step.z+offset),down)
        const contact=ray.intersectObject(vessel)[0]
        assert.ok(contact&&Math.abs(contact.point.y-step.y)<.025,'bad ground at '+step.x)
      }
    }
  }
  disposeAssembly(root)
})
