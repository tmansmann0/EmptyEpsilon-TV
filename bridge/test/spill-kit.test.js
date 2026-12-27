import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Matrix4,Triangle,Vector3} from 'three'
import {withHulls} from './fixtures/hulls.js'
import {createSpillKit,spillStops,spillCratePose} from '../client/space/hangar/spill-kit.js'

const close=(a,b)=>assert.ok(Math.abs(a-b)<2e-6,`${a} should be ${b}`)
const get=(kit,name)=>kit.root.getObjectByName(name)
const matrix=new Matrix4(),p=new Vector3()
function world(o,i=0){
  if(!o.isInstancedMesh)return matrix.copy(o.matrixWorld)
  o.getMatrixAt(i,matrix)
  return matrix.premultiply(o.matrixWorld)
}
function floor(o,i){
  const a=o.geometry.attributes.position,m=world(o,i)
  let h=Infinity
  for(let j=0;j<a.count;j++)h=Math.min(h,p.fromBufferAttribute(a,j).applyMatrix4(m).y)
  return h
}
function state(kit){
  const result=[]
  kit.root.updateMatrixWorld()
  kit.root.traverse(o=>{
    if(!o.isMesh)return
    result.push(o.name,o.visible,...o.matrixWorld.elements)
    if(o.isInstancedMesh)result.push(...o.instanceMatrix.array)
    if(o.name==='Alarm')result.push(o.material.emissiveIntensity)
  })
  return result
}

test('spill contacts are absolute, including the wait, handover to the forks and re-locking',()=>{
  const out={}
  for(const [i,{x,z,start,bed}] of spillStops.entries()){
    for(const t of [-35,-.01,0,start+5.65,30,199]){
      assert.equal(spillCratePose(i,t,out),out)
      close(out.x,bed);close(out.y,1.15);close(out.z,.48)
    }
    for(const t of [3,14,16.25,18.99,start]){
      spillCratePose(i,t,out)
      close(out.x,x);close(out.y,.29);close(out.z,z)
    }
    spillCratePose(i,start+.85,out)
    close(out.x,x);close(out.y,1.17);close(out.z,z)
    spillCratePose(i,start+4.35,out)
    close(out.x,bed);close(out.y,1.15);close(out.z,1.45)
    let previous=spillCratePose(i,0)
    for(let f=1;f<=30*120;f++){
      const now=spillCratePose(i,f/120)
      const bottom=now.y-.29*Math.abs(Math.cos(now.roll))-.32*Math.abs(Math.sin(now.roll))
      assert.ok(bottom>=-1e-7)
      assert.ok(Math.hypot(now.x-previous.x,now.y-previous.y,now.z-previous.z)<.058)
      assert.ok(Math.abs(now.roll-previous.roll)<.133)
      previous=now
    }
  }
})

test('offline hauler preserves the caller transform and handles arbitrary signed wheel travel',async()=>{
  const parent=new Group(),kit=createSpillKit({seed:72})
  parent.add(kit.root)
  kit.root.position.set(-1.27,.063,4.18)
  kit.root.rotation.y=.661
  assert.equal(await kit.ready,null)
  kit.update(-2,12)
  const forward=world(get(kit,'Axle'),0).clone()
  kit.update(-2,-12)
  assert.ok(!forward.equals(world(get(kit,'Axle'),0)))
  kit.update(27.141)
  const expected=state(kit)
  for(const t of [-1,1.33,5,16.2,14.71,28.34,6])kit.update(t)
  kit.update(27.141)
  assert.deepEqual(state(kit),expected)
  assert.deepEqual(kit.root.position.toArray(),[-1.27,.063,4.18])
  close(kit.root.rotation.y,.661)
  kit.dispose()
  kit.dispose()
  assert.equal(parent.children.length,0)
})

test('packed hauler lands on the side tyres and braces against the apron throughout the lift',()=>withHulls(async()=>{
  const kit=createSpillKit()
  kit.update(15.925)
  assert.ok(await kit.ready)
  const wheels=get(kit,'Axle'),shoes=get(kit,'Pad'),ram=get(kit,'Hydraulic'),body=get(kit,'Hauler')
  assert.ok(shoes.visible&&ram.visible)
  const surface=body.material
  assert.ok(surface.map&&surface.normalMap&&surface.roughnessMap&&surface.emissiveMap)
  let faces=0
  kit.root.traverse(o=>{
    if(!o.isMesh||o.name==='Apron shadows')return
    faces+=o.geometry.index.count*(o.count??1)/3
    if(o.name!=='Alarm')assert.equal(o.material,surface)
  })
  assert.ok(faces<=2600)
  const bounds=new Box3().setFromBufferAttribute(body.geometry.attributes.position)
  close(bounds.min.x,-2.5);close(bounds.max.x,2.5)
  for(let n=0;n<=190;n++){
    const t=n<=75?n/50:14+(n-75)*.035
    kit.update(t,t*3.23-14)
    kit.root.updateMatrixWorld()
    for(let i=0;i<3;i++)close(floor(wheels,i),0)
    assert.ok(floor(body)>=0)
    if(shoes.visible)for(let i=0;i<2;i++){
      assert.ok(floor(shoes,i)>=-1e-6&&floor(ram,i)>=-1e-6)
      if(t>=14.46&&t<=17.5){
        close(floor(shoes,i),0)
        const sole=new Vector3().setFromMatrixPosition(world(shoes,i))
        close(sole.x,i?2.274:-2.32);close(sole.z,1.693)
        const mount=new Vector3(sole.x,.693,.914).applyMatrix4(body.matrixWorld)
        close(mount.distanceTo(new Vector3(0,1,0).applyMatrix4(world(ram,i))),0)
      }
    }
  }
  kit.dispose()
}))

async function checkClearance(){
  const kit=createSpillKit()
  await kit.ready
  const boxes=get(kit,'Freight'),forks=get(kit,'Fork')
  const cargo=new Box3().setFromCenterAndSize(new Vector3(),new Vector3(.706,.576,.636))
  const inverse=new Matrix4(),tri=new Triangle()
  const parts=[get(kit,'Hauler'),get(kit,'Alarm'),get(kit,'Lock'),forks,boxes]
  for(let n=0;n<=150;n++){
    const t=n<=80?n*.02:18+(n-80)*.173
    kit.update(t)
    kit.root.updateMatrixWorld()
    for(let i=0;i<3;i++){
      const pose=spillCratePose(i,t),m=world(boxes,i)
      close(m.elements[12],pose.x);close(m.elements[13],pose.y);close(m.elements[14],pose.z)
      inverse.copy(m).invert()
      assert.ok(floor(boxes,i)>=-1e-6)
      for(const node of parts){
        const {index,attributes:{position}}=node.geometry
        for(let k=0;k<(node.count??1);k++){
          if(node===boxes&&k===i)continue
          const local=world(node,k).premultiply(inverse)
          for(let j=0;j<index.count;j+=3){
            tri.a.fromBufferAttribute(position,index.getX(j)).applyMatrix4(local)
            tri.b.fromBufferAttribute(position,index.getX(j+1)).applyMatrix4(local)
            tri.c.fromBufferAttribute(position,index.getX(j+2)).applyMatrix4(local)
            if(cargo.intersectsTriangle(tri))assert.fail('Crate '+i+' overlaps '+node.name+' at '+t)
          }
        }
      }
    }
  }
  kit.dispose()
}

test('crate corners clear the cab, forks and one another with two millimetres of contact tolerance',
  ()=>withHulls(checkClearance))
test('offline geometry preserves the same case clearance and floor contacts',checkClearance)

test('shared meshes keep independent flash timing, survive seeks during loading and release cleanly',()=>withHulls(async()=>{
  const a=createSpillKit({seed:2}),b=createSpillKit({seed:17})
  a.update(16.75,-.75)
  b.update(31.7)
  await Promise.all([a.ready,b.ready])
  assert.equal(get(a,'Hauler').geometry,get(b,'Hauler').geometry)
  assert.notEqual(get(a,'Alarm').material,get(b,'Alarm').material)
  const expected=state(a),before=state(b)
  a.update(31.7)
  a.update(16.75,-.75)
  assert.deepEqual(state(a),expected)
  a.dispose()
  assert.deepEqual(state(b),before)
  b.dispose()
  const c=createSpillKit()
  c.dispose()
  await c.ready
  c.update(4)
}))
