import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Matrix4,Raycaster,Vector3} from 'three'
import {withHulls} from './fixtures/hulls.js'
import {disposeAssembly} from '../client/space/hangar/assembly.js'
import {DESK_CONTROLS,createRoadConsoles} from '../client/space/hangar/road-console.js'
import {roadside} from '../client/space/hangar/roadside.js'

const base={x:71,y:.067,z:-19,yaw:1.27}
const poses=[-1,1].map(side=>({side,base}))
const m=new Matrix4(),down=new Vector3(0,-1,0)

test('departing during a shoulder load never attaches late workstations',()=>withHulls(async()=>{
  let requests=0
  const root=new Group()
  const {ready}=createRoadConsoles(root,poses,()=>requests++)
  disposeAssembly(root)
  await ready
  assert.equal(requests,0)
  assert.equal(root.children[0].children.length,0)
}))

test('both shoulder stations put real keys at each contact in the road frame',()=>withHulls(async()=>{
  const group=new Group()
  const desks=createRoadConsoles(group,poses)
  await desks.ready
  group.updateMatrixWorld()
  let material
  for(const [side,name] of [[-1,'Diagnostic'],[1,'Scanner']]){
    const desk=group.getObjectByName('Roadside · '+name)
    assert.equal(desk.count,1)
    assert.ok(desk.geometry.index.count<=3*750)
    const {map,normalMap,emissiveMap,metalnessMap,roughnessMap}=desk.material
    assert.ok(map&&normalMap&&emissiveMap&&metalnessMap&&roughnessMap)
    material??=desk.material
    assert.equal(desk.material,material)
    desk.getMatrixAt(0,m)
    assert.ok(m.determinant()>.999)
    const world=new Matrix4().makeRotationY(base.yaw).setPosition(base.x,base.y,base.z)
    for(const p of DESK_CONTROLS){
      const hand=new Vector3(side*4.55+p.x,p.y,p.z).applyMatrix4(world)
      const ray=new Raycaster(hand.clone().addScaledVector(down,-.21),down)
      const [hit]=ray.intersectObject(desk,false)
      assert.ok(hit&&hit.point.distanceTo(hand)<.0001)
    }
    desk.geometry.computeBoundingBox()
    const {min,max}=desk.geometry.boundingBox
    assert.ok(Math.abs(min.y)<.0001&&max.y<1.613&&min.x>-.78&&max.x<.78)
    const v=desk.geometry.attributes.position
    for(let j=0;j<v.count;j++)if(v.getY(j)<.82)assert.ok(v.getZ(j)>.35)
  }
  const far=group.getObjectByName('Roadside · Distant')
  assert.ok(far.geometry.index.count<=3*36&&far.material===material)
  desks.update({sample:()=>4})
  assert.equal(far.count,2)
  const version=far.instanceMatrix.version
  desks.update({sample:()=>2})
  assert.equal(far.instanceMatrix.version,version)
  desks.update({sample:()=>0})
  group.traverseVisible(o=>assert.ok(!o.isMesh))
  disposeAssembly(group)
}))

test('dispatch reuses a single shoulder and omits the scanner for volunteer-only posts',()=>withHulls(async()=>{
  for(const paired of [true,false]){
    const root=new Group(),jobs=[{base,at:10,volunteer:123},{base,at:10,volunteer:paired?0:322}]
    const service=roadside({root,traffic:{trains:[],incidents:jobs}})
    await service.ready
    service.update(0)
    assert.equal(root.getObjectByName('Roadside · Diagnostic').count,1)
    assert.equal(root.getObjectByName('Roadside · Scanner').count,+paired)
    service.dispose()
    assert.equal(root.children.length,0)
  }
}))
