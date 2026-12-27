import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { withHulls } from './fixtures/hulls.js'
import { fleetResource, mountHull, releaseHulls } from '../client/space/hangar/fleet-model.js'
import { createCargoLaunch } from '../client/space/hangar/cargo-launch.js'

function launch(t,variant,seed=73) {
  return withHulls(async()=>{
    const craft=createCargoLaunch({variant,seed})
    t.after(craft.dispose)
    const model=await craft.ready
    assert.ok(model)
    const paint=model.getObjectByName('Hull').material
    assert.ok(paint.map && paint.normalMap && paint.roughnessMap && paint.metalnessMap && paint.emissiveMap)
    return craft
  })
}
const bounds=root=>new T.Box3().setFromObject(root,true)
const near=(a,b,eps=1e-6)=>assert.ok(Math.abs(a-b)<eps,a+' != '+b)

test('deferred cargo bay setup samples the last command without retaining mutable caller state',async t=>{
  await withHulls(async()=>{
    const live=createCargoLaunch(),idle=createCargoLaunch()
    t.after(live.dispose)
    t.after(idle.dispose)
    const command={open:1,power:.98,alarm:1}
    live.update(3,command)
    command.open=command.power=command.alarm=0
    assert.equal(live.root.children.length,0)
    const [a,b]=await Promise.all([live.ready,idle.ready])
    near(a.getObjectByName('Loading ramp').rotation.x,Math.atan(.25))
    near(b.getObjectByName('Loading ramp').rotation.x,-Math.PI/2)
    for(const name of ['Lift engines','Caution lamps']) {
      const on=a.getObjectByName(name),off=b.getObjectByName(name)
      assert.equal(on.geometry,off.geometry)
      assert.ok(on.material.emissiveIntensity>off.material.emissiveIntensity)
    }
  })
})

test('cargo hull variants fit a common pad and keep the painted ship batched',async t=>{
  const lengths=new Set()
  for(const type of [0,1,2]) {
    const {root}=await launch(t,type)
    const {min,max}=bounds(root)
    assert.ok(min.x>=-3.3 && max.x<=3.3 && min.z>=-10.5 && min.z<=-8.5)
    near(min.y,0)
    near(max.z,0)
    assert.ok(max.y<4.5)
    lengths.add(min.z)
    let draws=0,triangles=0
    root.traverse(o=>{
      if(!o.isMesh)return
      draws++
      const {attributes,index}=o.geometry
      assert.equal(attributes.position.count,attributes.uv.count)
      for(const a of Object.values(attributes))assert.ok(a.array.every(Number.isFinite))
      assert.ok(index.array.every(i=>i<attributes.position.count))
      triangles+=index.count/3
    })
    assert.ok(draws<=6)
    assert.ok(triangles<9200)
  }
  assert.equal(lengths.size,3)
  const {root:a}=await launch(t),{root:b}=await launch(t)
  assert.equal(a.name,b.name)
  assert.equal(a.getObjectByName('Hull').geometry,b.getObjectByName('Hull').geometry)
  assert.deepEqual(a.getObjectByName('Shoulder enamel').material.color,b.getObjectByName('Shoulder enamel').material.color)
  assert.notEqual(a.name,(await launch(t,0,74)).root.name)
})

// Test actual triangle intersections, including thin rails with both end
// points outside the box. Shear space to make the sloped lane horizontal.
function checkClearance(mesh,from,to,slope) {
  const box=new T.Box3(new T.Vector3(-1,.63,from),new T.Vector3(1,2.92,to))
  const {index}=mesh.geometry,tri=new T.Triangle()
  for(let i=0;i<index.count;i+=3) {
    mesh.getVertexPosition(index.getX(i),tri.a)
    mesh.getVertexPosition(index.getX(i+1),tri.b)
    mesh.getVertexPosition(index.getX(i+2),tri.c)
    for(const p of [tri.a,tri.b,tri.c]) {
      p.applyMatrix4(mesh.matrixWorld)
      p.y+=slope*p.z
    }
    assert.ok(!box.intersectsTriangle(tri),mesh.name+' in cargo lane')
  }
}

test('a sealed freight door lowers to a continuous 2 m wide path into a real hold',async t=>{
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,0,-1),0,2)
  for(const type of [0,1,2]) {
    const {root,update}=await launch(t,type,43+type)
    root.updateMatrixWorld()
    const solids=[]
    root.traverse(o=>{if(o.isMesh&&o.material.depthWrite)solids.push(o)})
    ray.ray.direction.set(0,0,-1)
    for(const x of [-.99,0,.99])for(const h of [.65,1.6,2.91]) {
      ray.ray.origin.set(x,h,1)
      assert.ok(ray.intersectObjects(solids,false).length)
    }
    update(10,{open:1})
    const {min,max}=bounds(root)
    near(min.y,0)
    near(max.z,2.4)
    for(const mesh of solids) {
      checkClearance(mesh,-3.3,0,0)
      checkClearance(mesh,0,2.4,.25)
    }
    ray.ray.direction.set(0,-1,0)
    for(const x of [-.999,0,.999])for(const z of [-3.3,-1,-.23,-.001,.001,.65,1.2,1.84,2.399]) {
      ray.ray.origin.set(x,1.42,z)
      const hit=ray.intersectObjects(solids,false)[0]
      assert.ok(hit)
      near(hit.point.y,.62-.25*Math.max(0,z),.01)
    }
  }
})

test('ramp pins stay on both hydraulic axes and playback is independent of frame history',async t=>{
  const {root,update}=await launch(t,0)
  const door=root.getObjectByName('Loading ramp')
  const outer=root.getObjectByName('Cylinder pair'),inner=root.getObjectByName('Ram pair')
  const motor=root.getObjectByName('Lift engines').material
  const beacon=root.getObjectByName('Caution lamps').material
  const dark=motor.emissiveIntensity,idle=beacon.emissiveIntensity
  let previous=-Infinity
  for(let i=0;i<=50;i++) {
    update(i,{open:i/50})
    assert.ok(door.rotation.x>=previous)
    previous=door.rotation.x
    const pin=door.localToWorld(new T.Vector3(1.327,0,.505))
    near(inner.localToWorld(new T.Vector3(1.327,0,0)).distanceTo(pin),0)
    const axis=outer.worldToLocal(pin)
    near(axis.x,1.327)
    near(axis.y,0)
    assert.ok(axis.z>.833 && axis.z<.833+.817)
    const {min,max}=bounds(door)
    assert.ok(min.y>=0 && max.z<=2.48)
  }
  function pose() {
    update(3,{open:.49,power:.79,alarm:1})
    return [door.rotation.x,door.position.z,inner.position.y,motor.emissiveIntensity,beacon.emissiveIntensity]
  }
  const state=pose()
  assert.ok(motor.emissiveIntensity>dark && beacon.emissiveIntensity>idle)
  update(3.5,{power:.79,alarm:1})
  assert.ok(beacon.emissiveIntensity<state[4])
  update(94,{open:2})
  near(door.rotation.x,Math.atan(.25))
  assert.deepEqual(pose(),state)
  update(0)
  near(door.rotation.x,-Math.PI/2)
  near(motor.emissiveIntensity,dark)
  near(beacon.emissiveIntensity,idle)
})

test('removing a cargo launch frees its own meshes but retains the shared plating tile',async t=>{
  const {root,dispose}=await launch(t)
  const parent=new T.Group(),owned=new Set()
  parent.add(root)
  let disposedTile=false
  const tile=root.getObjectByName('Hull').material.map
  const watch=()=>{disposedTile=true}
  tile.addEventListener('dispose',watch)
  root.traverse(o=>{
    if(!o.isMesh)return
    for(const item of [o.geometry,o.material]) {
      if(fleetResource(item))continue
      owned.add(item)
      item.addEventListener('dispose',()=>owned.delete(item))
    }
  })
  dispose()
  tile.removeEventListener('dispose',watch)
  assert.equal(owned.size,0)
  assert.equal(disposedTile,false)
  assert.equal(parent.children.length,0)
})

test('the distant cargo-launch is a single opaque batch in the same pad coordinates',async t=>{
  await withHulls(async()=>{
    const group=new T.Group()
    const scene=await mountHull(group,'cargo-launch-far')
    t.after(()=>releaseHulls(group))
    assert.equal(scene.children.length,1)
    const hull=scene.children[0]
    assert.equal(hull.name,'Hull')
    assert.ok(hull.isMesh&&hull.material.map&&hull.material.emissiveMap)
    assert.ok(!hull.material.transparent&&!hull.isSkinnedMesh)
    assert.ok(hull.geometry.index.count/3<=1050)
    group.updateMatrixWorld()
    assert.ok(hull.matrixWorld.equals(new T.Matrix4()))
    const {min,max}=bounds(hull)
    near(min.y,0,1e-5)
    assert.ok(min.x>=-3.3&&min.z>=-10)
    assert.ok(max.x<=3.3&&max.y<=4.5&&max.z<=2.40001)
  })
})
