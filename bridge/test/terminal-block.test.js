import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createTerminalBlock } from '../client/space/hangar/terminal-block.js'

const kinds=['control','hotel']
const near=(a,b,tol=1e-5)=>assert.ok(Math.abs(a-b)<tol,a+' != '+b)
function build(t,kind,seed=42) {
  const block=createTerminalBlock({kind,seed})
  t.after(block.dispose)
  return block
}

test('both terminal types stay within their lot, including the rotating roof equipment',t=>{
  for(const kind of kinds) {
    const {root,update}=build(t,kind)
    let draws=0,triangles=0
    root.traverse(o=>{
      if(!o.isMesh)return
      draws++
      const {attributes,index}=o.geometry
      triangles+=index.count/3*(o.isInstancedMesh?o.count:1)
      assert.ok(index.array.every(n=>n<attributes.position.count))
      for(const a of Object.values(attributes))assert.ok(a.array.every(Number.isFinite))
    })
    assert.ok(draws<=8 && triangles<=10000)
    const volume=new T.Box3()
    for(let j=0;j<=60;j++) {
      update(j/2)
      volume.union(new T.Box3().setFromObject(root,true))
    }
    const {min,max}=volume
    assert.ok(min.x>=-31 && max.x<=31 && max.x-min.x>=60)
    assert.ok(min.z>=-18 && max.z<=0)
    near(min.y,0)
    assert.ok(max.y>16 && max.y<=22)
    assert.ok(root.getObjectByName(kind==='control'?'Approach radar':'Orrery'))
  }
})

test('the promenade and upper walk give passing crew 2.3 m of clearance',t=>{
  const ray=new T.Raycaster()
  for(const kind of kinds) {
    const {root}=build(t,kind)
    root.updateMatrixWorld()
    const solids=[]
    root.traverse(o=>{if(o.isMesh && o.material.depthWrite)solids.push(o)})
    function hit(x,h,z,dx,dy,dz) {
      ray.set(new T.Vector3(x,h,z),new T.Vector3(dx,dy,dz))
      return ray.intersectObjects(solids,false)[0]
    }
    for(const z of [-2.43,-1.7,-.97]) {
      for(const h of [0,4.6]) {
        for(const y of [.05,1.12,2.3]) {
          const obstacle=hit(-27,h+y,z,1,0,0)
          assert.ok(!obstacle || obstacle.distance>54)
        }
      }
      for(let x=-26;x<=26;x+=2)near(hit(x,6.89,z,0,-1,0).point.y,4.6)
    }
    for(const side of [-1,1]) {
      for(let i=0;i<25;i++) {
        const rise=hit(28.55*side,6,-4.05-(i+.5)*.327,0,-1,0)
        near(rise.point.y,4.6*(1-i/25))
      }
    }
  }
})

test('Orbit Roast and Daybreak have stocked recesses behind a clear service aisle',t=>{
  const ray=new T.Raycaster()
  // A right end unit and an inner left unit with the guest passage.
  for(const seed of [2,0]) {
    const {root,dispose,stockX:x,selectStock}=createTerminalBlock({kind:'hotel',seed,guestDoor:()=>0})
    t.after(dispose)
    root.updateMatrixWorld()
    const stock=root.getObjectByName('Terminal · displays and interiors')
    const walls=root.getObjectByName('Terminal structure / enamel')
    for(const z of [-6.25,-7.5])for(const h of [.35,1.27,2.15]) {
      ray.set(new T.Vector3(x-3.2,h,z),new T.Vector3(1,0,0))
      const hit=ray.intersectObjects([walls,stock])[0]
      assert.ok(!hit || hit.distance>6.4)
    }
    // A ray moving along the middle shelf should alternately see the
    // curved bodies and the back of the cabinet through the gaps.
    function scan(side) {
      const labels=[]
      let overBottle=false
      for(let j=0;j<55;j++) {
        ray.set(new T.Vector3(x+side*(1.96+.028*j),1.718,-6.3),new T.Vector3(0,0,-1))
        const hit=ray.intersectObject(stock)[0]
        assert.ok(hit && hit.point.z>-9 && hit.point.z<-8)
        const bottle=hit.point.z>-8.6
        // Column and row of the glass/ceramic wrap in the shop atlas.
        if(bottle&&!overBottle)labels.push([Math.floor((2048*hit.uv.x-213)/76),Math.floor((1-hit.uv.y)*8)])
        overBottle=bottle
      }
      return labels
    }
    for(const side of [-1,1]) {
      const labels=scan(side)
      assert.ok(labels.length>=4)
      selectStock(false)
      assert.deepEqual(scan(side),labels)
      selectStock()
    }
  }
})

test('projectors alternate shelf detail on the same two terminal buffers',t=>{
  for(const kind of kinds){
    const {root,selectStock}=build(t,kind)
    const parts=['Terminal · displays and interiors','Terminal structure / enamel'].map(name=>
      root.getObjectByName(name).geometry)
    const buffers=parts.map(g=>g.index)
    const ranges=()=>parts.map(g=>({...g.drawRange}))
    const near=ranges()
    selectStock(false)
    const far=ranges()
    assert.ok(far.every((r,i)=>r.count<near[i].count))
    const triangles=()=>{
      let total=0
      root.traverse(({geometry:g,count,isMesh})=>{
        if(isMesh)total+=Math.min(g.index.count,g.drawRange.count)/3*(count??1)
      })
      return total
    }
    assert.ok(triangles()<=4400)
    for(const close of [true,false,true,false,undefined]){
      selectStock(close)
      assert.deepEqual(ranges(),close===false?far:near)
      parts.forEach((g,i)=>assert.equal(g.index,buffers[i]))
    }
    assert.ok(triangles()<=8000)
  }
})

test('the lift levels before either set of landing gates can open',t=>{
  const {root,update}=build(t,'hotel',15)
  const car=root.getObjectByName('Passenger lift')
  const gates=root.getObjectByName('Landing gates')
  const served=new Set()
  const p=new T.Matrix4()
  let previous
  for(let i=0;i<900;i++) {
    update(i/20)
    const h=car.position.y
    assert.ok(h>=0 && h<=4.6)
    if(previous!==undefined)assert.ok(Math.abs(previous-h)<.075)
    previous=h
    for(let floor=0;floor<2;floor++) {
      gates.getMatrixAt(floor*2,p)
      const left=p.elements[12]
      gates.getMatrixAt(floor*2+1,p)
      near(p.elements[12],-left)
      near(p.elements[13],floor*4.6)
      if(left< -1.175)near(h,floor*4.6)
      if(left< -2.25)served.add(floor)
    }
  }
  assert.equal(served.size,2)
})

test('seeded signs and motions survive time jumps and disposal of a neighbouring block',t=>{
  const a=build(t,'hotel',123),b=build(t,'hotel',123),c=build(t,'hotel',456)
  const uv=block=>block.root.getObjectByName('Terminal · displays and interiors').geometry.attributes.uv.array
  assert.deepEqual(uv(a),uv(b))
  assert.notDeepEqual(uv(a),uv(c))
  function pose({root,update},seconds) {
    update(seconds)
    root.updateMatrixWorld()
    return root.children.flatMap(o=>o.isInstancedMesh?Array.from(o.instanceMatrix.array):o.matrixWorld.toArray())
  }
  const first=pose(a,513.112)
  pose(a,-74.32)
  pose(a,2.9)
  assert.deepEqual(first,pose(a,513.112))
  const parent=new T.Group()
  parent.add(a.root,b.root)
  const disposed=new Set()
  a.root.traverse(o=>{
    if(!o.isMesh)return
    for(const item of [o.material,o.geometry,o.material.map,o]) {
      if(!item || (item.isTexture && !item.userData.local) || (item.isMesh && !item.isInstancedMesh))continue
      disposed.add(item)
      item.addEventListener('dispose',()=>disposed.delete(item))
    }
  })
  a.dispose()
  assert.equal(disposed.size,0)
  assert.deepEqual(parent.children,[b.root])
  assert.deepEqual(first,pose(b,513.112))
})
