import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Vector3} from 'three'
import {withHulls} from './fixtures/hulls.js'
import {createFreightTug} from '../client/space/hangar/freight-tug.js'
import {mountHull} from '../client/space/hangar/fleet-model.js'
import {disposeAssembly} from '../client/space/hangar/assembly.js'

const loaded=(name,body)=>test(name,()=>withHulls(body))
const get=(unit,name)=>unit.root.getObjectByName(name)
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' should be '+b)
const position=object=>object.getWorldPosition(new Vector3())
const measure=object=>new Box3().setFromObject(object,true)

loaded('battery pivot, sole, runner and gripper faces meet the station throughout a transfer',async()=>{
  const unit=createFreightTug()
  unit.root.position.y=.018
  unit.update(1,{active:1,load:1/3,slide:.511})
  assert.ok(await unit.ready)
  const battery=get(unit,'Battery crate'),front=get(unit,'ForwardGrip'),rear=get(unit,'RearGrip')
  near(position(battery).x,.511)
  for(let i=0;i<=48;i++) {
    const slide=5.46*i/48
    unit.update(i*.24,{distance:20,speed:0,active:1,load:1/3,slide})
    unit.root.updateMatrixWorld(true)
    const p=position(battery),box=measure(battery),size=box.getSize(new Vector3())
    near(p.x,slide)
    near(p.z,-1.228)
    near(p.y,.667)
    near(box.min.y,.667)
    near(size.x,1.127)
    near(size.y,.68)
    near(size.z,.968)
    if(slide<=.87){
      for(const [grip,sign] of [[front,1],[rear,-1]]) {
        const pad=grip.localToWorld(new Vector3(0,.422,-sign*.117))
        near(pad.y,1.007)
        near(pad.x,p.x-.387)
        near(pad.z,p.z+sign*.484)
      }
    }
    if(slide>2.03){
      near(position(front).x,-.387)
      assert.ok(front.rotation.x>.4&&rear.rotation.x<-.4)
    }
  }
  unit.update(6,{active:1,load:0,slide:5.46})
  assert.ok(!battery.visible)
  unit.dispose()
})

loaded('two shunters share geometry but keep independent mechanical joints and route phases',async()=>{
  const a=createFreightTug({seed:32}),b=createFreightTug({seed:94})
  await Promise.all([a.ready,b.ready])
  const ma=get(a,'Mechanism'),mb=get(b,'Mechanism')
  assert.ok(ma.isSkinnedMesh&&ma.geometry===mb.geometry&&ma.material===mb.material)
  assert.ok(ma.skeleton!==mb.skeleton&&ma.skeleton.bones.every((v,i)=>v!==mb.skeleton.bones[i]))
  for(const k of ['map','emissiveMap','metalnessMap','normalMap','roughnessMap'])assert.ok(ma.material[k].isTexture)
  const props={distance:21.519,speed:1.28,load:1}
  a.update(17.1,props)
  const snapshot=position(get(a,'Battery crate'))
  near(get(a,'Traction').rotation.x,21.519/.322)
  near(get(b,'Traction').rotation.x,0)
  for(let i=0;i<=25;i++){
    a.update(i*.291,{distance:i*.651,speed:1.5,load:i/25})
    a.root.updateMatrixWorld(true)
    const {min,max}=measure(ma)
    // A twenty-sided .322 m tyre has at most 4 mm between tangents.
    assert.ok(min.y>=-1e-6&&min.y<.0041)
    assert.ok(min.x>-.95&&max.x<.95)
    near(position(get(a,'Hitch')).distanceTo(position(get(a,'Follower'))),.711)
  }
  a.update(17.1,props)
  near(position(get(a,'Battery crate')).distanceTo(snapshot),0)
  let release=0
  ma.geometry.addEventListener('dispose',()=>release++)
  a.dispose()
  a.dispose()
  assert.equal(release,0)
  b.update(3,{active:1,load:1/3,slide:1.5})
  near(position(get(b,'Battery crate')).x,1.5)
  b.dispose()
})

loaded('close and distant tugs stay within their draw and triangle budgets',async()=>{
  const unit=createFreightTug(),root=new Group()
  const [nearby,distant]=await Promise.all([unit.ready,mountHull(root,'freight-tug-far')])
  function cost(scene){
    let draws=0,triangles=0
    scene.traverseVisible(o=>{
      if(!o.isMesh)return
      draws++
      triangles+=o.geometry.index.count/3
    })
    return {draws,triangles}
  }
  for(const [load,count] of [[0,1],[1/3,2],[2/3,3],[1,4]]) {
    unit.update(2,{load})
    assert.equal(cost(nearby).draws,count)
    assert.ok(cost(nearby).triangles<=7500)
  }
  assert.equal(cost(distant).draws,2)
  assert.ok(cost(distant).triangles<=1500)
  const [body,caseMesh]=['Tug','Battery'].map(name=>distant.getObjectByName(name))
  assert.ok(body.parent===distant&&caseMesh.parent===distant&&body.material===caseMesh.material)
  assert.ok(!body.material.transparent&&body.material.map&&body.material.emissiveMap)
  near(body.position.length(),0)
  near(measure(caseMesh).min.y,.649)
  near(caseMesh.position.z,-1.228)
  const size=measure(caseMesh).getSize(new Vector3())
  near(size.x,1.127)
  near(size.y,.68)
  near(size.z,.968)
  disposeAssembly(root)
  unit.dispose()
})
