import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createStops } from '../client/space/hangar/stops.js'
import { createTerminalBlock } from '../client/space/hangar/terminal-block.js'
import { harbourPlan, offset } from '../client/space/hangar/plan.js'

const near=(a,b,tol=.0001)=>assert.ok(Math.abs(a-b)<tol,a+' != '+b)

function check(root,drawLimit,triangleLimit){
  let draws=0,triangles=0
  root.traverse(o=>{
    if(!o.isMesh)return
    const {attributes:attr,index}=o.geometry
    const count=attr.position.count
    assert.ok(index.array.every(i=>i<count))
    assert.equal(attr.uv.count,count)
    for(const a of Object.values(attr)){
      assert.equal(a.count,count)
      assert.ok(a.array.every(Number.isFinite))
    }
    assert.ok(attr.uv.array.every(v=>v>=0&&v<=1))
    draws++
    triangles+=index.count/3*(o.isInstancedMesh?o.count:1)
  })
  assert.ok(draws>0&&draws<=drawLimit,draws+' draws')
  assert.ok(triangles>0&&triangles<=triangleLimit,triangles+' triangles')
}

function build(t,stops,marks){
  const paths=[],groups=[]
  const staff={
    traveller(slot,name,route){paths.push({slot,name,route})},
    gathering(slot,x,z,n,y){groups.push({slot,x,z,n,y})},
  }
  const scene=createStops({stops},staff,marks)
  t.after(scene.dispose)
  scene.root.updateMatrixWorld()
  return {...scene,paths,groups}
}

test('public stops batch every instance, light and rotating head on both flight lines',t=>{
  for(const style of ['orbital','carrier']){
    const {stops}=harbourPlan(style,2552150947)
    const stamps=[]
    const {root,paths,groups}=build(t,stops,{stamp(...args){stamps.push(args)}})
    check(root,6,690*stops.length)
    assert.equal(stamps.length,stops.length)
    for(const slot of stops){
      const p=offset(slot,0,-.403)
      assert.ok(stamps.some(([type,x,y,z,yaw])=>type==='plinth'&&x===p.x&&y===.015&&z===p.z&&yaw===p.yaw))
      assert.equal(paths.filter(a=>a.slot===slot).length,{gate:6,tower:6,lounge:2,pump:1}[slot.kind])
      assert.equal(groups.filter(a=>a.slot===slot).length,{gate:2,tower:1,lounge:2,pump:1}[slot.kind])
    }
  }
})

test('the independent radar sweeps stay on their masts across arbitrary time jumps',t=>{
  const towers=[0,7,4294967295].map((seed,i)=>({kind:'tower',seed,x:48*i,z:-15*i,yaw:.614*i}))
  const {root,update}=build(t,towers)
  const radar=root.getObjectByName('Radar')
  assert.equal(radar.count,towers.length)
  const m=new T.Matrix4()
  for(const time of [0,187,-14.2,3.67,187]){
    update(time)
    for(const [i,p] of towers.entries()){
      const {x,z}=offset(p,1,-1.624)
      const seed=p.seed%17,angle=time*(.57+seed*.014)+seed
      radar.getMatrixAt(i,m)
      const expected=new T.Matrix4().makeRotationY(angle).setPosition(x,19.25,z)
      m.elements.forEach((v,j)=>near(v,expected.elements[j]))
    }
  }
})

test('both transfer lanes, all 32 stair treads and the tower desks have physical floors',t=>{
  const gate={kind:'gate',x:0,z:0,seed:83,yaw:.91}
  const tower={kind:'tower',x:41,z:14,seed:72,yaw:-.387}
  const {root,paths}=build(t,[gate,tower])
  const ray=new T.Raycaster()
  function floor(slot,x,z,y){
    const point=offset(slot,x,z)
    ray.set(new T.Vector3(point.x,y+.59,point.z),new T.Vector3(0,-1,0))
    const hit=ray.intersectObject(root.getObjectByName(slot.kind+' / enamel'))[0]
    assert.ok(hit,'missing floor under '+[x,y,z])
    near(hit.point.y,y,.089)
  }
  for(const {slot,name,route} of paths){
    if(name==='maintenance')continue
    for(const [x,z,y] of route)floor(slot,x,z,y)
  }
  for(const s of [-1,1]){
    for(let i=0;i<32;i++){
      const u=(i+.5)/32
      floor(gate,-9.838+u*10.299,2.39+s*.637,4.337-u*4.22)
    }
    for(const x of [-10.03,-9.91,-9.85])floor(gate,x,2.39+s*.637,4.337)
  }
})

test('both terminal variants share the reduced glazing, seeded art and moving gate budgets',t=>{
  for(const kind of ['hotel','control'])for(const seed of [0,42,4294967295]){
    const {root,dispose}=createTerminalBlock({seed,kind})
    t.after(dispose)
    // The shared indices include both versions of the café stock.
    // terminal-block.test.js also caps the triangles drawn by each view.
    check(root,7,8300)
    const glass=root.getObjectByName('Terminal · glazing')
    assert.equal(glass.geometry.index.count/6,kind==='hotel'?16:25)
    assert.equal(glass.material.depthWrite,false)
    assert.ok(root.getObjectByName('Terminal · displays and interiors').geometry.index.count>=360)
    assert.equal(root.getObjectByName('Landing gates').count,4)
  }
})
