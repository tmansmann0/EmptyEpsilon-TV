import {parked} from './overhaul-assets.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createOverhaul,overhaulPaint} from '../client/space/hangar/overhaul.js'
import {seam} from '../client/space/hangar/overhaul-hull.js'
import {withHulls} from './fixtures/hulls.js'
import {fleetResource} from '../client/space/hangar/fleet-model.js'

const close=(a,b,eps=.0001)=>assert.ok(Math.abs(a-b)<eps,a+' ≠ '+b)
async function vessel(t,seed=0) {
  const ship=await withHulls(async()=>{
    const ship=createOverhaul({seed})
    assert.ok(await ship.ready)
    return ship
  })
  t.after(ship.dispose)
  return {...ship,part:name=>ship.root.getObjectByName(name)}
}

test('fleet tender fits a 156 metre berth, including its service rig, at both seed extremes',async t=>{
  for(const seed of [0,0xffffffff]) {
    const {root}=await vessel(t,seed)
    const {min,max}=new T.Box3().setFromObject(root,true)
    assert.ok(min.x>=-78 && max.x<=78 && max.x-min.x>150)
    assert.ok(min.z>=-49 && max.z<52 && max.y<55)
    close(min.y,0)
    let draws=0,triangles=0
    root.traverse(o=>{
      if(!o.isMesh)return
      const g=o.geometry
      triangles+=(g.index??g.attributes.position).count/3*(o.instanceMatrix?.count??1)
      draws++
      for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite))
    })
    assert.ok(draws<=12 && triangles<=34000)
  }
})

test('both jaws stay on the drive pin and each welding flash touches the actual turbine casing',async t=>{
  const {root,part,update}=await vessel(t,432654281)
  const torch=part('Electrode tip'),brace=part('Mooring pin centre'),arc=part('Weld and work lights').geometry.attributes
  const fixed=part('Meridian')
  const ray=new T.Raycaster(),p=new T.Vector3(),q=new T.Vector3()
  let contacts=0,clear=0
  for(let i=0;i<160;i++) {
    update(i*.247)
    root.updateMatrixWorld(true)
    torch.getWorldPosition(p)
    brace.getWorldPosition(q)
    close(q.x,59.8)
    close(q.y,17)
    close(q.z,26.83)
    close(Math.hypot(p.x-seam.x,p.y-seam.y),seam.r)
    if(p.z>seam.z+1)clear++
    if(arc.color.getZ(0)<1e-5)continue
    // First quad is the actual plume. It stays centred on the electrode
    // with a small Z bias to illuminate the surface above the contact.
    close(.5*(arc.position.getX(0)+arc.position.getX(3)),p.x)
    close(.5*(arc.position.getY(0)+arc.position.getY(3)),p.y)
    assert.ok(arc.position.getZ(0)>p.z&&arc.position.getZ(0)<p.z+.5)
    close(p.z,seam.z)
    if(contacts++%11===0) {
      ray.ray.origin.copy(p).z+=2
      ray.ray.direction.set(0,0,-1)
      close(ray.intersectObject(fixed)[0].point.distanceTo(p),0)
    }
  }
  assert.ok(contacts>75 && clear>10)
})

test('the launch clears both doors and the two crew levels have reachable controls',async t=>{
  const {root,part,update}=await vessel(t)
  const craft=part('Pinnace transfer table')
  const left=part('Forward blast leaf'),right=part('Aft blast leaf')
  const elevator=part('Gallery personnel lift')
  const mesh=part('Tender and service decks')
  const ray=new T.Raycaster()
  root.updateMatrixWorld(true)
  for(const [x,h,z] of [[-28,10,22.3],[-19,28,22.3],[-52.6,0,27.98]]) {
    ray.ray.origin.set(x,h+1.15,z+.93)
    ray.ray.direction.set(0,0,-1)
    close(ray.intersectObject(mesh)[0].distance,.93)
    if(h===0)continue
    ray.ray.origin.set(x,h+1,24.6)
    ray.ray.direction.set(0,-1,0)
    close(ray.intersectObject(mesh)[0].point.y,h,.048)
  }
  let open=false,shut=false,low=false,high=false
  for(let i=0;i<240;i++) {
    update(i*.25)
    const b=new T.Box3().setFromObject(craft,true)
    assert.ok(b.max.z<22.5)
    if(b.max.z>15.4) {
      assert.ok(new T.Box3().setFromObject(left,true).max.x<b.min.x)
      assert.ok(new T.Box3().setFromObject(right,true).min.x>b.max.x)
    }
    open||=b.max.z>22
    shut||=left.position.x===right.position.x
    low||=elevator.position.y===10
    high||=elevator.position.y===28
  }
  assert.ok(open && shut && low && high)
})

test('seeking restores the launch, robot, sparks and cooling bead on another display',async t=>{
  const a=await vessel(t,0xffffffff),b=await vessel(t,0xffffffff)
  const sample=(ship,time)=>{
    ship.update(time)
    ship.root.updateMatrixWorld(true)
    const data=[]
    ship.root.traverse(o=>data.push(o.visible,o.matrixWorld.toArray()))
    const spray=ship.part('Spatter')
    data.push(spray.instanceMatrix.array.slice(0,spray.count*16))
    data.push(ship.part('Weld and work lights').geometry.attributes.position.array.slice())
    return data
  }
  const start=sample(a,4.27)
  assert.notDeepEqual(sample(a,51.4),start)
  assert.deepEqual(sample(a,4.27),start)
  assert.deepEqual(sample(b,4.27),start)
})

test('teardown releases the welder skeleton, local light map and spatter instances',async t=>{
  const {root,dispose}=await vessel(t)
  new T.Group().add(root)
  const pending=new Set()
  const listen=asset=>{
    if(fleetResource(asset))return
    pending.add(asset)
    asset.addEventListener('dispose',()=>pending.delete(asset))
  }
  root.traverse(o=>{
    if(!o.isMesh)return
    listen(o.geometry)
    listen(o.material)
    if(o.material.map?.userData.local)listen(o.material.map)
    if(o.isInstancedMesh)listen(o)
  })
  const skeleton=root.getObjectByName('Rivet shell').skeleton
  skeleton.computeBoneTexture()
  listen(skeleton.boneTexture)
  dispose()
  assert.equal(root.parent,null)
  assert.equal(pending.size,0)
})

test('the packed flight hardware follows the tender while its paint and moving pivots stay independent',async t=>{
  const a=await vessel(t),b=await vessel(t,1)
  for(const [node,parent] of [['Aft','Aft blast leaf'],['Forward','Forward blast leaf'],
    ['Pinnace','Pinnace transfer table'],['Turbine','Exposed turbine impeller']]) {
    const part=a.part(node)
    assert.ok(part.isMesh&&fleetResource(part.geometry))
    assert.equal(part.parent.name,parent)
    close(part.position.length(),0)
    assert.equal(part.geometry,b.part(node).geometry)
  }
  const x=a.part('MeridianTrim').material,y=b.part('MeridianTrim').material
  assert.ok(x.map&&x.normalMap&&x.roughnessMap&&x.metalnessMap&&x.emissiveMap)
  assert.equal(x.map,y.map)
  assert.notEqual(x,y)
  assert.ok(!x.color.equals(y.color))
})

test('parked fleet tender has the same registered bearing, livery and flight galleries',async t=>{
  const paint=overhaulPaint(2)
  const {root,bounds:{min,max}}=await parked(t,'overhaul',['Equipment',...Object.keys(paint)],4000)
  assert.ok(min.x>=-78&&max.x<=78&&max.x-min.x>150)
  assert.ok(min.z>=-49&&max.z<52&&max.y>53&&max.y<55)
  const near=await vessel(t,2)
  assert.equal(near.part('MeridianTrim').material.color.getHex(),paint.Livery)
  const ray=new T.Raycaster(new T.Vector3(27,23,42),new T.Vector3(0,0,-1))
  close(ray.intersectObject(root)[0].point.z,26.14)
  for(const level of [10,28]){
    ray.set(new T.Vector3(-24,level+1,24),new T.Vector3(0,-1,0))
    close(ray.intersectObject(root)[0].point.y,level)
  }
})
