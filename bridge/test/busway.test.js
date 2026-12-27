import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createBusway} from '../client/space/hangar/busway.js'

const batch=(road,kind)=>road.root.getObjectByName('Busway '+kind)
const convoys=road=>['tractor','bus','courier'].reduce((n,kind)=>n+(batch(road,kind)?.count??0),0)
const moving=road=>road.root.children.filter(o=>o.isInstancedMesh)

test('busy roads and both portal approaches stay in bounds in six draws or fewer',()=>{
  const matrix=new T.Matrix4(),bound=new T.Box3()
  for(const length of [55,161,650]) {
    const road=createBusway({length,seed:73})
    assert.ok(road.root.children.length<=6)
    const fixed=new T.Box3().setFromObject(batch(road,'carriageway'))
    assert.ok(fixed.max.y<.3&&fixed.min.y< -4)
    assert.ok(fixed.min.z>=-5&&fixed.max.z<=5)
    for(const m of road.root.children) {
      m.geometry.computeBoundingBox()
      assert.ok(m.geometry.index.array.every(i=>i<m.geometry.attributes.position.count))
      assert.ok(!m.material.transparent)
    }
    for(let i=0;i<61;i++) {
      road.update(i*1.339)
      for(const m of moving(road))for(let j=0;j<m.count;j++) {
        m.getMatrixAt(j,matrix)
        bound.copy(m.geometry.boundingBox).applyMatrix4(matrix)
        assert.ok(bound.min.x>=-.001&&bound.max.x<=length+.001)
        assert.ok(bound.min.z>=-5&&bound.max.z<=5)
        assert.ok(bound.max.y<4.001)
      }
    }
    road.dispose()
  }
})

test('density controls two-way dispatch and disabling robots leaves public transport running',()=>{
  const make=(density,robots)=>createBusway({length:650,seed:847,density,robots})
  const busy=make(1),sparse=make(.3),noBots=make(.3,[]),empty=make(0)
  const spacing=2*650/convoys(sparse)
  assert.ok(spacing>25&&spacing<30)
  assert.ok(convoys(busy)>1.6*convoys(sparse))
  assert.equal(convoys(empty),0)
  assert.ok(batch(sparse,'courier'))
  assert.ok(!batch(noBots,'courier'))
  assert.ok(batch(noBots,'bus').count>0&&batch(noBots,'trailer').count>0)
  const centres=[[],[]],m=new T.Matrix4()
  for(const name of ['bus','tractor','courier']) {
    const mesh=batch(sparse,name)
    for(let i=0;i<mesh.count;i++) {
      mesh.getMatrixAt(i,m)
      centres[Number(m.elements[14]>0)].push(m.elements[12])
    }
  }
  for(const lane of centres) {
    lane.sort((a,b)=>a-b)
    const gaps=lane.slice(1).map((x,i)=>x-lane[i])
    assert.ok(Math.max(...gaps)>35 && Math.min(...gaps)<16)
  }
  for(const road of [busy,sparse,noBots,empty])road.dispose()
})

test('opposing lanes advance smoothly without overtaking and trailers follow their own grade',()=>{
  const road=createBusway({length:200,seed:311})
  const lengths={bus:11.97,tractor:4.82,trailer:7.558,courier:3}
  const m=new T.Matrix4(),last=new Map(),signs=new Set()
  let descent=false,ascent=false
  for(let t=0;t<14;t+=.125) {
    road.update(t)
    const lanes=[[],[]]
    for(const [kind,size] of Object.entries(lengths)) {
      const fleet=batch(road,kind)
      for(let i=0;i<fleet.count;i++) {
        fleet.getMatrixAt(i,m)
        const {0:dx,1:pitch,12:x,13:y,14:z}=m.elements
        if(kind==='trailer') {
          descent||=pitch<-.073
          ascent||=pitch>.073
        }
        if(y<.045)continue
        const key=kind+i,previous=last.get(key)
        if(previous!==undefined&&Math.abs(previous-x)<2) {
          assert.ok((x-previous)*Math.sign(z)>.4)
          signs.add(Math.sign(z))
        }
        last.set(key,x)
        const half=Math.abs(dx)*size/2
        lanes[Number(z>0)].push({start:x-half,end:x+half})
      }
    }
    for(const lane of lanes) {
      lane.sort((a,b)=>a.start-b.start)
      for(let i=1;i<lane.length;i++)assert.ok(lane[i].start>lane[i-1].end+.18)
    }
  }
  assert.ok(descent&&ascent&&signs.size===2)
  road.dispose()
})

test('clock seeks are deterministic, and disposal respects other roads using the same fleet',()=>{
  const a=createBusway({length:165,seed:131}),b=createBusway({length:165,seed:131})
  const parent=new T.Group()
  parent.add(a.root,b.root)
  a.root.position.set(25,2,-7)
  a.root.rotation.y=-.49
  a.root.scale.setScalar(.01)
  parent.updateMatrixWorld()
  const transform=a.root.matrixWorld.clone()
  const pose=(road,t)=>{
    road.update(t)
    return moving(road).map(m=>m.instanceMatrix.array.slice())
  }
  const initial=pose(a,176.58)
  assert.notDeepEqual(pose(a,49),initial)
  assert.deepEqual(pose(a,176.58),initial)
  assert.deepEqual(pose(b,176.58),initial)
  parent.updateMatrixWorld()
  assert.ok(transform.equals(a.root.matrixWorld))
  const buses=batch(a,'bus')
  assert.equal(buses.geometry,batch(b,'bus').geometry)
  assert.equal(buses.material,batch(b,'bus').material)
  let released=0
  buses.geometry.addEventListener('dispose',()=>released++)
  buses.material.addEventListener('dispose',()=>released++)
  a.dispose()
  a.dispose()
  assert.equal(released,0)
  assert.deepEqual(pose(b,176.58),initial)
  b.dispose()
  assert.equal(released,2)
  assert.equal(parent.children.length,0)
})

test('covered endpoints hide all descending vehicles behind a sealed return on an uncut deck',()=>{
  const m=new T.Matrix4(),bounds=new T.Box3()
  for(const length of [55,75,650]) {
    const road=createBusway({length,seed:'Stand '+length,covered:true})
    const portal=batch(road,'portals')
    assert.ok(road.root.children.length<=7)
    assert.equal(portal.count,2)
    assert.ok(!portal.material.transparent)
    assert.ok(portal.material.map&&portal.geometry.attributes.uv)
    bounds.setFromObject(portal)
    assert.ok(bounds.min.x>=0&&bounds.max.x<=length)
    assert.ok(bounds.min.z>=-6.5&&bounds.max.z<=6.5)
    assert.ok(bounds.max.y<8)
    const returns=[]
    for(const d of [-1,1]) {
      const ray=new T.Raycaster(new T.Vector3(length*.5,0,0),new T.Vector3(d,0,0))
      for(const h of [.07,2,3.99])for(const z of [-4,-2.28,0,2.28,4]) {
        ray.ray.origin.set(length*.5,h,z)
        const hit=ray.intersectObject(portal)[0]
        assert.ok(hit)
        returns.push(length*.5-hit.distance)
      }
    }
    const back=returns[0]
    assert.ok(returns.every(x=>Math.abs(x-back)<.001))
    bounds.setFromObject(batch(road,'carriageway'))
    assert.ok(bounds.min.x>0&&bounds.min.x<back)
    assert.ok(bounds.max.x<length&&bounds.max.x>length-back)
    let hidden=0,visible=0
    const cars=moving(road).filter(o=>o!==portal&&o!==batch(road,'axle'))
    for(const c of cars)c.geometry.computeBoundingBox()
    for(let i=0;i<81;i++){
      road.update(i*.379)
      for(const c of cars)for(let j=0;j<c.count;j++) {
        c.getMatrixAt(j,m)
        bounds.copy(c.geometry.boundingBox).applyMatrix4(m)
        if(m.elements[13]<.04599||!m.elements[0]) {
          assert.ok(bounds.max.x<back||bounds.min.x>length-back)
          hidden++
        } else visible++
      }
    }
    assert.ok(hidden>0&&visible>0)
    const lights=portal.geometry.attributes.color
    assert.ok(lights.array.every(Number.isFinite))
    const now=lights.array.slice()
    road.update(-7.32)
    assert.notDeepEqual(lights.array,now)
    assert.equal(lights.updateRanges.length,1)
    assert.ok(lights.updateRanges[0].count<lights.array.length*.05)
    road.update(80*.379)
    assert.deepEqual(lights.array,now)
    let released=0
    for(const part of [portal,portal.geometry,portal.material])part.addEventListener('dispose',()=>released++)
    road.dispose()
    road.dispose()
    assert.equal(released,3)
  }
})
