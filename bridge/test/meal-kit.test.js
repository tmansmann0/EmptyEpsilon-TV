import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createMealKit } from '../client/space/hangar/meal-kit.js'
import { withHulls } from './fixtures/hulls.js'

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' differs from '+b)
function instance(obj,i=0) {
  const m=new T.Matrix4()
  obj.getMatrixAt(i,m)
  return m
}

test('late arrival serves tilted trays in five draws and keeps the next frame empty',()=>withHulls(async()=>{
  let wake=0
  const kit=createMealKit({capacity:64,wake:()=>wake++})
  kit.begin(10)
  for(let i=0;i<64;i++)assert.equal(kit.put({kind:'tray',x:i,y:1.28,pitch:.132,yaw:1.741,seed:i}),true)
  assert.equal(kit.put({kind:'tray'}),false)
  assert.equal(kit.finish(),64)
  const model=await kit.ready
  assert.equal(wake,1)
  assert.equal(model.children.filter(o=>o.visible).length,5)
  assert.equal(new Set(model.children.map(o=>o.material)).size,1)
  const tray=model.getObjectByName('Tray')
  assert.equal(tray.count,64)
  for(const [name,x,z] of [['Cup',.134,.052],['Plate',-.075,0],['Wrapper',.116,-.074]]){
    const world=instance(model.getObjectByName(name),2)
    const relative=new T.Vector3().setFromMatrixPosition(world).applyMatrix4(instance(tray,2).invert())
    close(relative.x,x)
    close(relative.y,.014)
    close(relative.z,z)
  }
  kit.begin(11)
  kit.finish()
  assert.ok(model.children.every(o=>!o.visible))
  kit.dispose()
}))

test('each dish loses scalloped portions with no floating base or growing edge',()=>withHulls(async()=>{
  const kit=createMealKit({capacity:3})
  const model=await kit.ready
  const food=model.getObjectByName('Portions')
  const g=food.geometry
  const coords=g.attributes.position
  const all=[]
  for(const dish of ['burger','wrap','greens']){
    let last=Infinity
    for(const amount of [1,.8,.6,.4,.2,.04,0]){
      kit.begin(20)
      kit.put({kind:'burger',amount,dish})
      kit.finish()
      assert.equal(food.visible,amount>0)
      if(!amount)continue
      const box=new T.Box3(),v=new T.Vector3()
      for(let i=0;i<g.drawRange.count;i++)box.expandByPoint(v.fromBufferAttribute(coords,g.index.getX(i)))
      close(box.min.y,0)
      assert.ok(box.max.z<last)
      last=box.max.z
      if(amount===1)all.push(g.attributes.uv.getX(0))
    }
  }
  assert.equal(new Set(all).size,3)
  kit.dispose()
}))

test('the bin is open, a sweeper spins without drifting, and missing dishes stay in hand',()=>withHulls(async()=>{
  const kit=createMealKit({capacity:5})
  const model=await kit.ready
  const run=t=>{
    kit.begin(t)
    kit.put({kind:'bin'})
    kit.put({kind:'sweeper',x:1})
    kit.put({kind:'tray',amount:0,cup:false,wrapper:false,x:2})
    kit.put({kind:'tray',empty:true,x:3})
    kit.put({kind:'cup',x:4})
    kit.finish()
    return instance(model.getObjectByName('Brush'))
  }
  const initial=run(13)
  assert.notDeepEqual(run(14),initial)
  assert.deepEqual(run(13),initial)
  assert.equal(model.getObjectByName('Cup').count,1)
  assert.equal(model.getObjectByName('Plate').count,1)
  assert.equal(model.getObjectByName('Wrapper').count,0)
  assert.equal(model.getObjectByName('Portions').visible,false)
  const ray=new T.Raycaster(new T.Vector3(0,2,.041),new T.Vector3(0,-1,0))
  const strikes=ray.intersectObject(model.getObjectByName('Bin'))
  assert.ok(strikes.length)
  assert.ok(strikes[0].point.y<.7)
  kit.dispose()
}))
