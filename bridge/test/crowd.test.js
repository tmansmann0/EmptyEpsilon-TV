import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {races,factions} from '../client/peoples/catalog.js'
import {createCrowd} from '../client/space/hangar/crowd.js'

const actions=['walk','idle','guide','carry','haul','repair','inspect','wave','chat','point','applaud',
  'cheer','scan','greet','run','salute','help','negotiate']

function scene(t,capacity=1) {
  const c=createCrowd({capacity})
  t.after(c.dispose)
  function frame(spec){
    assert.ok(c.add(spec))
    assert.equal(c.finish(),1)
    return c.root.children
  }
  return {...c,frame}
}

function snapshot(parts) {
  return parts.map(m=>({
    pose:m.instanceMatrix.array.slice(0,m.count*16),
    color:m.instanceColor.array.slice(0,m.count*3)
  }))
}

test('all species and jobs fit the instanced buffers, culling bounds and triangle budget',t=>{
  const {root,frame}=scene(t)
  assert.equal(root.children.length,4)
  assert.ok(root.children.every(m=>m.isInstancedMesh))
  assert.ok(root.getObjectByName('Contact shadows').material.transparent)
  const v=new T.Vector3(),matrix=new T.Matrix4()
  for(const {id:species} of races)for(const [i,action] of actions.entries()){
    const parts=frame({species,action,time:i*.419,seed:i%2?0xffffffff:202602,faction:factions[i%factions.length].id})
    let triangles=0,top=0
    for(const m of parts){
      assert.ok(m.visible&&m.count>0&&m.count<=m.instanceMatrix.count)
      assert.ok(m.instanceColor.array.every(Number.isFinite))
      triangles+=m.count*m.geometry.index.count/3
      const p=m.geometry.attributes.position
      for(let n=0;n<m.count;n++){
        m.getMatrixAt(n,matrix)
        assert.ok(matrix.determinant()>0,action+' '+m.name)
        for(let j=0;j<p.count;j++){
          v.fromBufferAttribute(p,j).applyMatrix4(matrix)
          assert.ok(m.boundingSphere.containsPoint(v))
          assert.ok(v.y>=-.01,species+' through floor')
          top=Math.max(top,v.y)
        }
      }
    }
    assert.ok(top>1.15&&top<2.8)
    assert.ok(triangles<=300,species+' '+action+' uses '+triangles+' triangles')
  }
})

test('one batch accepts 256 people, reuses storage and clears the previous frame',t=>{
  const {root,add,finish}=scene(t,256)
  const storage=root.children.map(m=>[m.instanceMatrix.array,m.instanceColor.array])
  for(let i=0;i<256;i++)assert.ok(add({
    x:i%16*8+400,y:i%3*2,z:Math.floor(i/16)*8,species:races[i%8].id,
    action:actions[i%actions.length],time:i*.213,seed:i
  }))
  assert.equal(add({species:'human'}),false)
  assert.equal(finish(),256)
  assert.equal(root.getObjectByName('Contact shadows').count,256)
  assert.ok(root.children.every(m=>m.boundingSphere.center.x===460))
  const ranges=root.children.map(m=>{
    const old=[m.instanceMatrix.updateRanges[0],m.instanceColor.updateRanges[0]]
    m.instanceMatrix.clearUpdateRanges()
    m.instanceColor.clearUpdateRanges()
    return old
  })
  assert.equal(finish(),0)
  assert.ok(root.children.every(m=>!m.visible&&m.count===0))
  assert.ok(add({x:-71,z:-3,action:'idle'}))
  assert.equal(finish(),1)
  root.children.forEach((m,i)=>{
    assert.equal(m.instanceMatrix.array,storage[i][0])
    assert.equal(m.instanceColor.array,storage[i][1])
    assert.equal(m.instanceMatrix.updateRanges[0],ranges[i][0])
    assert.equal(m.instanceColor.updateRanges[0],ranges[i][1])
    assert.equal(ranges[i][0].count,m.count*16)
    assert.equal(ranges[i][1].count,m.count*3)
    assert.ok(m.visible)
    assert.equal(m.boundingSphere.center.x,-71)
  })
})

test('seeking is repeatable and a change of posting leaves anatomy and motion intact',t=>{
  const {frame}=scene(t)
  const spec={species:'osari',faction:'navy',action:'wave',seed:0x91affe03,time:31.73}
  const pose=snapshot(frame(spec))
  assert.notDeepEqual(snapshot(frame({...spec,time:32})),pose)
  assert.notDeepEqual(snapshot(frame({...spec,seed:1})),pose)
  assert.deepEqual(snapshot(frame(spec)),pose)
  const other=snapshot(frame({...spec,faction:'kraylor'}))
  assert.deepEqual(other.map(m=>m.pose),pose.map(m=>m.pose))
  assert.notDeepEqual(other[0].color,pose[0].color)
})

test('the repair tool faces local +Z and follows yaw, deck height and body scale',t=>{
  const {frame}=scene(t)
  const spec={species:'human',action:'repair',seed:18,time:2.4}
  const tip=spec=>{
    const parts=frame(spec)
    const kit=parts.find(m=>m.name==='Uniform trim')
    const v=new T.Vector3(),m=new T.Matrix4()
    let best=new T.Vector3(),distance=0
    for(let i=0;i<kit.count;i++){
      kit.getMatrixAt(i,m)
      v.setFromMatrixPosition(m)
      const d=Math.hypot(v.x-(spec.x||0),v.z-(spec.z||0))
      if(d>distance){distance=d;best.copy(v)}
    }
    return best
  }
  const v=tip(spec)
  assert.ok(Math.abs(v.x)<1e-5&&v.z>.76&&v.z<1.03)
  assert.ok(v.y>1&&v.y<1.32)
  const q=tip({...spec,x:27,y:10,z:-31,yaw:Math.PI/2})
  assert.ok(q.distanceTo(new T.Vector3(27+v.z,10+v.y,-31))<1e-5)
})

test('the walker plants one foot at 1.15 m/s and lifts each returning boot',t=>{
  const {frame}=scene(t)
  const last=new Map(),lifted=new Set()
  let planted=0
  for(let i=0;i<90;i++){
    const time=i/60
    const parts=frame({species:'human',action:'walk',seed:94,time,z:time*1.15})
    const kit=parts.find(m=>m.name==='Uniform trim')
    const m=new T.Matrix4()
    let contacts=0
    for(let j=0;j<kit.count;j++){
      kit.getMatrixAt(j,m)
      const a=m.elements
      if(a[13]>.3)continue
      const side=Math.sign(a[12]),height=a[13]-a[5]*.5
      if(height>1e-5){
        last.delete(side)
        if(height>.075)lifted.add(side)
        continue
      }
      contacts++
      if(last.has(side)){
        assert.ok(Math.abs(a[14]-last.get(side))<.0002)
        planted++
      }
      last.set(side,a[14])
    }
    assert.ok(contacts>0)
  }
  assert.equal(lifted.size,2)
  assert.ok(planted>75)
})

test('Ghosts can float on watch and always use both arms for freight',t=>{
  const {frame}=scene(t)
  let floating=0
  const limbCount=(seed,action)=>frame({species:'ghost',seed,action}).find(m=>m.name==='Crew limbs').count
  for(let seed=1;seed<=128;seed++){
    if(limbCount(seed,'idle')<=4)floating++
    assert.ok(limbCount(seed,'carry')>=10)
  }
  assert.ok(floating>80&&floating<110)
})

test('teardown frees instance buffers, shared materials and the contact shadow texture',()=>{
  const {root,add,finish,dispose}=createCrowd()
  new T.Group().add(root)
  const pending=new Set()
  const watch=o=>{
    pending.add(o)
    o.addEventListener('dispose',()=>pending.delete(o))
  }
  for(const m of root.children){
    watch(m)
    watch(m.geometry)
    watch(m.material)
    if(m.material.map)watch(m.material.map)
  }
  dispose()
  dispose()
  assert.equal(pending.size,0)
  assert.equal(root.parent,null)
  assert.equal(add({}),false)
  assert.equal(finish(),0)
})
