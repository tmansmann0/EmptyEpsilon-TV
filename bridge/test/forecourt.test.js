import {test} from 'node:test'
import {withHulls} from './fixtures/hulls.js'
import {parked} from './overhaul-assets.js'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createForecourt,forecourtSocket} from '../client/space/hangar/forecourt.js'

const item=(f,name)=>f.root.getObjectByName(name)
const pos=(f,name)=>item(f,name).getWorldPosition(new T.Vector3())
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`)
const end=(f,name,length)=>item(f,name).localToWorld(new T.Vector3(0,0,length))
const meshes=f=>{
  const result=[]
  f.root.traverse(o=>{if(o.isMesh)result.push(o)})
  return result
}

async function truck(t,seed=0) {
  const f=await withHulls(async()=>{
    const vehicle=createForecourt({seed})
    assert.ok(await vehicle.ready)
    return vehicle
  })
  t.after(f.dispose)
  return f
}

test('one opaque batch stays on the deck and inside the service bay throughout a transfer',async t=>{
  const f=await truck(t,13),parts=meshes(f)
  assert.equal(parts.length,1)
  assert.ok(parts[0].isSkinnedMesh)
  assert.ok(parts.reduce((n,m)=>n+m.geometry.index.count/3,0)<2000)
  for(const m of parts) {
    const {attributes,index}=m.geometry
    assert.ok(!m.material.transparent)
    for(const a of Object.values(attributes))assert.ok(a.array.every(Number.isFinite))
    assert.ok(index.array.every(i=>i<attributes.position.count))
  }
  const bounds=new T.Box3()
  for(let i=0;i<90;i++) {
    f.update(i/3)
    f.root.updateMatrixWorld()
    const box=new T.Box3().setFromObject(f.root,true)
    bounds.union(box)
    assert.ok(box.min.y>=-1e-5&&box.min.y<.008)
  }
  near(bounds.max.y,5.2)
  assert.ok(bounds.min.x>=-8&&bounds.max.x<=8)
  assert.ok(bounds.min.z>=-4.5&&bounds.max.z<=4.5)
  f.dispose()
})

test('both fixed-length arms, the reel and the socket stay connected under load and while folding',async t=>{
  const f=await truck(t,31)
  const target=new T.Vector3(...forecourtSocket),range=new T.Box3()
  let flowing=0
  for(let i=0;i<300;i++) {
    f.update(i/10)
    const socket=pos(f,'Socket'),coupling=pos(f,'Coupling')
    range.expandByPoint(socket)
    near(end(f,'Shoulder',2.127).distanceTo(pos(f,'Elbow')),0)
    near(end(f,'Elbow',2.148).distanceTo(coupling),0)
    near(end(f,'Line 13',1).distanceTo(coupling.add(new T.Vector3(.558,0,0))),0)
    for(let k=0;k<13;k++)near(end(f,'Line '+k,1).distanceTo(pos(f,'Line '+(k+1))),0)
    if(item(f,'Valve').scale.y>.5) {
      near(socket.distanceTo(target),0)
      assert.ok([0,1,2].some(j=>item(f,'Flow '+j).scale.x>.5))
      flowing++
    }
  }
  assert.ok(flowing>140&&flowing<170)
  assert.ok(range.min.y<2.78&&range.max.z-range.min.z>.38)
  f.dispose()
})

test('reader travels on its wheels and only mates with the two pressure ports when stopped',async t=>{
  const f=await truck(t)
  const stops=new Set()
  for(let i=0;i<301;i++) {
    f.update(i*.1)
    const x=pos(f,'Meter reader').x
    near(item(f,'Skate 1').rotation.z,-x/.221)
    near(item(f,'Drive bogie 1 0').rotation.x,item(f,'Tanker').position.z/.562)
    if(item(f,'Probe').scale.z>.76) {
      const point=end(f,'Probe',-1)
      assert.ok(Math.abs(point.x)<1e-6||Math.abs(point.x-4.452)<1e-6)
      assert.ok(point.y>1.055&&point.y<=1.066001)
      assert.ok(point.z>=2.65999&&point.z<2.674)
      stops.add(Math.round(point.x))
    }
  }
  assert.deepEqual(stops,new Set([0,4]))
  f.dispose()
})

test('absolute time, seed, caller transforms and shared plating survive independent vehicles and seeks',async t=>{
  const a=await truck(t,87),b=await truck(t,87),c=await truck(t,4)
  const parent=new T.Group()
  parent.add(a.root,b.root,c.root)
  const pose=(f,t)=>{
    f.update(t)
    const bones=item(f,'Fuel service').skeleton.bones
    return bones.map(o=>{o.updateMatrix();return o.matrix.toArray()})
  }
  const initial=pose(a,-3.42)
  assert.deepEqual(pose(b,-3.42),initial)
  assert.notDeepEqual(pose(c,-3.42),initial)
  a.root.position.set(53,1.2,-19)
  a.root.rotation.y=2.77
  a.root.scale.setScalar(.01)
  parent.updateMatrixWorld()
  const placement=a.root.matrixWorld.clone()
  assert.notDeepEqual(pose(a,720.52),initial)
  assert.deepEqual(pose(a,-3.42),initial)
  parent.updateMatrixWorld()
  assert.ok(placement.equals(a.root.matrixWorld))
  let parts=0,texture=0
  for(const m of meshes(a))for(const part of [m.geometry,m.material])part.addEventListener('dispose',()=>parts++)
  const coating=item(a,'Fuel service').material.map
  assert.equal(coating,item(b,'Fuel service').material.map)
  coating.addEventListener('dispose',()=>texture++)
  a.dispose()
  a.dispose()
  assert.equal(parts,2)
  assert.equal(texture,0)
  assert.deepEqual(pose(b,-3.42),initial)
  b.dispose()
  c.dispose()
  assert.equal(parent.children.length,0)
})

test('the same lip seats at the pressure riser on the skinned truck and the distant tanker',async t=>{
  const f=await truck(t)
  const mesh=item(f,'Fuel service')
  for(const name of ['map','normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap'])
    assert.ok(mesh.material[name]?.isTexture,name)
  const {root,bounds}=await parked(t,'forecourt',['TankerParked'],299)
  const [x,h,z]=forecourtSocket
  near(bounds.max.y,h)
  const ray=new T.Raycaster(new T.Vector3(x,h+1,z),new T.Vector3(0,-1,0))
  f.update(10)
  f.root.updateMatrixWorld(true)
  for(const o of [root,f.root])near(ray.intersectObject(o)[0].distance,1)
})

test('the visible probe mates with both pressure ports after binding the Blender parts',async t=>{
  const f=await truck(t)
  const mesh=item(f,'Fuel service')
  const {position,skinIndex}=mesh.geometry.attributes
  const probe=item(f,'Probe'),body=item(f,'Tanker')
  const point=new T.Vector3()
  for(const [time,x] of [[10,0],[18,4.452]]) {
    f.update(time)
    f.root.updateMatrixWorld(true)
    const tip=end(f,'Probe',-1)
    near(tip.x,x)
    const ring=new T.Box3()
    for(let i=0;i<position.count;i++) {
      if(skinIndex.getX(i)!==probe.slot||position.getZ(i)>-.999)continue
      ring.expandByPoint(mesh.getVertexPosition(i,point))
    }
    near(ring.getCenter(point).distanceTo(tip),0)
    const ray=new T.Raycaster(new T.Vector3(x,1.066,3.1),new T.Vector3(0,0,-1))
    const hit=ray.intersectObject(mesh).find(h=>skinIndex.getX(h.face.a)===body.slot)
    near(hit.point.distanceTo(tip),0)
  }
})
