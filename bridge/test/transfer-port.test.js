import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { withHulls } from './fixtures/hulls.js'
import { createTransferPort } from '../client/space/hangar/transfer-port.js'
import { lanePlan,transferPoints,dispatch } from '../client/space/hangar/causeway.js'

const near=(a,b,tol=1e-5)=>assert.ok(Math.abs(a-b)<tol,a+' != '+b)
const bounds=o=>new T.Box3().setFromObject(o,true)
const route=lanePlan(['bow','port','aft','starboard'].map((side,i)=>({side,r:60,yaw:i*Math.PI/2})))
const stops=transferPoints(route,[{x:-44,z:0},{x:44,z:0}])
const drive=dispatch({seed:73,robots:['tug']},route,stops)
const tug=t=>drive(t).find(r=>r.id===0)
const departure=tug(0)
const transferTime=side=>(stops.find(s=>s.side===side).at-departure.distance)/departure.speed
const shaft=(rolls,index)=>{
  const m=new T.Matrix4()
  rolls.getMatrixAt(index,m)
  return m
}

test('both ship sockets share one textured vault, keep separate motion and retire cleanly',async t=>{
  await withHulls(async()=>{
    const a=createTransferPort({side:1}),b=createTransferPort({side:-1})
    t.after(a.dispose)
    t.after(b.dispose)
    a.update(0,{active:.4})
    const state={active:1,slide:3.06,load:1/3}
    a.update(1,state)
    state.slide=0
    const [right,left]=await Promise.all([a.ready,b.ready])
    assert.ok(right.getObjectByName('Fuel')&&!right.getObjectByName('Boarding'))
    assert.ok(left.getObjectByName('Boarding')&&!left.getObjectByName('Fuel'))
    const one=right.getObjectByName('Hull'),two=left.getObjectByName('Hull')
    assert.equal(one.material,two.material)
    assert.equal(one.geometry,two.geometry)
    for(const key of ['map','normalMap','metalnessMap','roughnessMap','emissiveMap'])
      assert.ok(one.material[key]?.isTexture)
    near(right.getObjectByName('JawR').position.x,3.06)
    near(left.getObjectByName('JawR').position.x,5.46)
    const drum=right.getObjectByName('Drums')
    let released=false,disposed=false
    drum.addEventListener('dispose',()=>{released=true})
    one.geometry.addEventListener('dispose',()=>{disposed=true})
    a.dispose()
    assert.ok(released&&!disposed)
    b.update(3,{active:1,slide:3.06})
    near(left.getObjectByName('JawR').position.x,3.06)
  })
})

test('receiver stays inside its berth and extends only to the cart clearance',async t=>{
  await withHulls(async()=>{
    for(const side of [-1,1]){
      const station=createTransferPort({side})
      t.after(station.dispose)
      const model=await station.ready
      let draws=0,tris=0
      model.traverse(o=>{
        if(!o.isMesh)return
        draws++
        const {attributes,index}=o.geometry
        tris+=index.count/3*(o.count??1)
        assert.ok(index.array.every(v=>v<attributes.position.count))
        for(const attr of Object.values(attributes))assert.ok(attr.array.every(Number.isFinite))
      })
      assert.ok(draws<=6&&tris<=9000)
      for(let j=0;j<=30;j++){
        station.update(j,{active:j/30,slide:0})
        const {min,max}=bounds(model)
        near(min.y,0)
        assert.ok(min.z>=-2.1&&max.z<=2.1&&max.x<=6.53)
        assert.ok(min.x>=.73499)
        if(j===0)near(min.x,1.83)
        if(j===30)near(min.x,.735)
        const inside=model.getObjectByName('Inside')
        const outside=model.getObjectByName('Outside')
        const mid=o=>o.localToWorld(new T.Vector3(.372,0,0))
        near(mid(inside).distanceTo(mid(outside)),0)
        const bridge=model.getObjectByName('Bridge')
        near(outside.localToWorld(new T.Vector3(.744,0,0)).y,.464+bridge.position.y)
        if(bridge.position.x>0)near(bridge.position.y,-.245)
      }
    }
  })
})

// Test actual glTF triangles. The rotating drums are checked separately
// against their invariant swept radius rather than a rotating box.
function caseClearance(model) {
  const solids=[],box=new T.Box3(),tri=new T.Triangle(),world=new T.Box3()
  model.traverse(o=>{
    if(o.isBone||o.isMesh&&!o.isInstancedMesh&&!o.isSkinnedMesh&&o.material.depthWrite) {
      o.geometry.computeBoundingBox()
      solids.push(o)
    }
  })
  return slide=>{
    box.min.set(slide-.5634,.6671,-.4839)
    box.max.set(slide+.5634,1.3469,.4839)
    for(const o of solids){
      const {boundingBox,attributes,index}=o.geometry
      if(!world.copy(boundingBox).applyMatrix4(o.matrixWorld).intersectsBox(box))continue
      for(let i=0;i<index.count;i+=3){
        tri.setFromAttributeAndIndices(attributes.position,index.getX(i),index.getX(i+1),index.getX(i+2))
        for(const p of [tri.a,tri.b,tri.c])p.applyMatrix4(o.matrixWorld)
        if(box.intersectsTriangle(tri))assert.fail(o.name+' intersects pack at '+slide)
      }
    }
  }
}

test('dispatch drives both transfers on level rollers with a real hatch and positive jaw contact',async t=>{
  await withHulls(async()=>{
    for(const side of [-1,1]){
      const station=createTransferPort({side})
      t.after(station.dispose)
      const model=await station.ready
      const at=transferTime(side),clear=caseClearance(model)
      const get=name=>model.getObjectByName(name)
      const drums=get('Drums'),jaw=get('JawR'),door=get('DoorR')
      assert.equal(drums.count,31)
      for(let n=-240;n<=240;n++) {
        const now=at+n/48,job=tug(now)
        station.update(now,job)
        station.root.updateMatrixWorld()
        if(job.load===0&&job.slide===5.46)near(door.position.z,0)
        if(job.slide>0&&job.slide<5.46) {
          near(job.speed,0)
          clear(job.slide)
          for(const i of [0,6,7,21,30]) {
            const m=shaft(drums,i)
            near(m.elements[12],.819+i*.17)
            near(m.elements[13]+5.46/(22*Math.PI),.667)
            near(m.elements[0],Math.cos(i*.47-job.slide*22*Math.PI/5.46))
          }
          if(job.slide>=2.921){
            near(jaw.position.x,job.slide)
            near(bounds(jaw).min.z,.484)
            near(bounds(get('JawL')).max.z,-.484)
          }
          if(job.slide>3.55&&job.slide<4.72)near(door.position.z,.844)
        }
      }
      station.update(0)
      station.root.updateMatrixWorld()
      const ray=new T.Raycaster()
      for(const z of [-.467,-.107,.107,.467]){
        ray.set(new T.Vector3(2.4,1.004,z),new T.Vector3(1,0,0))
        const hit=ray.intersectObject(get('Handling equipment'))[0]
        assert.ok(hit&&hit.point.x<4.17)
        const id=hit.object.geometry.attributes.skinIndex.getX(hit.face.a)
        assert.match(hit.object.skeleton.bones[id].name,/^Door/)
      }
      const pose=(time,state)=>{
        station.update(time,state)
        station.root.updateMatrixWorld()
        return [Array.from(drums.instanceMatrix.array),...model.children.map(c=>c.matrixWorld.toArray())]
      }
      const want=pose(at,tug(at))
      pose(at+5,tug(at+5))
      assert.deepEqual(pose(900,tug(at)),want)
    }
  })
})

test('distant station keeps its working door and the same leveller with one opaque paint batch',async t=>{
  await withHulls(async()=>{
    const a=createTransferPort({side:1}),b=createTransferPort({side:1,lod:true})
    t.after(a.dispose)
    t.after(b.dispose)
    const [nearby,far]=await Promise.all([a.ready,b.ready])
    const paints=new Set()
    let triangles=0,meshes=0
    far.traverse(o=>{
      if(!o.isMesh)return
      assert.ok(o.material.map&&!o.material.transparent)
      paints.add(o.material)
      triangles+=o.geometry.index.count/3
      meshes++
    })
    assert.ok(meshes<=3&&triangles<500)
    assert.equal(paints.size,1)
    const first=nearby.getObjectByName('Bridge'),second=far.getObjectByName('Bridge')
    const hatch=far.getObjectByName('Door')
    const clear=caseClearance(far)
    for(let i=-120;i<=120;i++) {
      const time=transferTime(1)+i/24
      const job=tug(time)
      a.update(time,job)
      b.update(time,job)
      far.updateMatrixWorld()
      near(first.position.distanceTo(second.position),0)
      if(job.slide>0&&job.slide<5.46)clear(job.slide)
      if(job.slide>3.6&&job.slide<4.6)assert.ok(bounds(hatch).min.y>1.35)
      if(job.slide===5.46)near(hatch.position.y,0)
    }
  })
})
