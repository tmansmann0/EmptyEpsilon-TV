import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Matrix4,Raycaster,Vector3} from 'three'
import {withHulls} from './fixtures/hulls.js'
import {mountHull,releaseHulls} from '../client/space/hangar/fleet-model.js'

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} should be ${b}`)
const bounds=o=>new Box3().setFromObject(o,true)
const triangles=o=>o.geometry.index.count/3

function shoe(name,check){
  test(name,()=>withHulls(async()=>{
    const depot=new Group()
    try {
      const model=await mountHull(depot,'landing-shoe')
      assert.ok(model)
      const parts=Object.fromEntries(model.children.map(o=>[o.name,o]))
      check(model,parts)
    } finally {releaseHulls(depot)}
  }))
}

shoe('jack supports one shared opaque PBR batch with direct metre pivots at both detail levels',(scene,{Foot,Piston,Seat,Low})=>{
  assert.deepEqual(scene.children.map(o=>o.name).sort(),['Foot','Low','Piston','Seat'])
  const surface=Foot.material
  assert.ok(!surface.transparent&&surface.map&&surface.roughnessMap&&surface.metalnessMap&&surface.normalMap&&surface.emissiveMap)
  for(const o of scene.children){
    assert.ok(o.isMesh&&o.matrix.equals(new Matrix4())&&!o.isSkinnedMesh)
    assert.equal(o.material,surface)
    const g=o.geometry
    assert.deepEqual(Object.keys(g.attributes).sort(),['normal','position','uv'])
    assert.ok(g.attributes.uv.array.every(u=>u>=0&&u<=1))
    assert.ok(g.index.array.every(i=>i<g.attributes.position.count))
  }
  assert.ok(triangles(Foot)+triangles(Piston)+triangles(Seat)<100)
  assert.ok(triangles(Low)<=34)
  for(const [part,x,lo,hi,z] of [[Foot,.73,0,.56,1.075],[Seat,.53,-.22,0,.595],[Low,.73,0,1,1.075]]){
    const box=bounds(part)
    close(box.min.x,-x)
    close(box.max.x,x)
    close(box.min.y,lo)
    close(box.max.y,hi)
    close(box.min.z,-z)
    close(box.max.z,z)
  }
  const tube=Piston.geometry.attributes.position
  let radius=0
  for(let i=0;i<tube.count;i++)radius=Math.max(radius,Math.hypot(tube.getX(i),tube.getZ(i)))
  close(radius,.46)
  close(bounds(Piston).min.y,0)
  close(bounds(Piston).max.y,1)
})

shoe('landing pad and ram touch deck and keel throughout the full stroke',(_,{Foot,Piston,Seat,Low})=>{
  function contact(part,from,direction){
    const ray=new Raycaster(new Vector3(.017,from,.023),new Vector3(0,direction,0))
    return ray.intersectObject(part)[0].point.y
  }
  for(const travel of [.30,.47,1.09,2.43,6.88,12]){
    const tip=.78+travel
    Piston.position.y=.56
    Piston.scale.y=travel
    Seat.position.y=tip
    Low.scale.y=tip
    for(const o of [Foot,Piston,Seat,Low])o.updateMatrixWorld()
    close(contact(Foot,-1,1),0)
    close(contact(Foot,tip+1,-1),contact(Piston,-1,1))
    close(contact(Piston,tip+1,-1),contact(Seat,-1,1))
    close(contact(Seat,tip+1,-1),tip)
    close(contact(Low,-1,1),0)
    close(contact(Low,tip+1,-1),tip)
  }
})
