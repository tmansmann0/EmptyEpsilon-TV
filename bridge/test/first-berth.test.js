import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,PerspectiveCamera} from 'three'
import {sightline} from '../client/space/hangar/sightline.js'
import {assembly,firstBerth} from '../client/space/hangar/opening.js'
import {pierCrew} from '../client/space/hangar/pier-crew.js'

function deferred(){
  let finish,reject
  const ready=new Promise((resolve,no)=>{finish=resolve;reject=no})
  return {finish,reject,ready}
}
test('a settled feed only simplifies props entirely behind the opaque interior of the screen',()=>{
  const ground=new Group()
  for(const aspect of [.5,1.9]){
    const camera=new PerspectiveCamera(60,aspect,.01,100)
    camera.updateMatrixWorld()
    const view=sightline()
    view.set(ground,camera)
    const full=view.sample(0,0,-10,.3)
    camera.userData.cover={width:.8,height:.8,center:.5}
    view.set(ground,camera)
    assert.ok(view.sample(0,0,-10,.3)<full*.1)
    const edge=7.8/camera.projectionMatrix.elements[0]
    assert.equal(view.sample(edge,0,-10,.3),full)
    assert.equal(view.sample(edge*.76,0,-10,3),full)
    camera.userData.cover=null
    view.set(ground,camera)
    assert.equal(view.sample(0,0,-10,.3),full)
  }
})

test('the first picture waits for nested loads, deduplicates promises and tolerates a broken model',async()=>{
  const load=assembly(),scene=new Group(),parent=new Group(),child=new Group()
  const a=deferred(),b=deferred(),sky=deferred()
  scene.add(parent)
  scene.userData.skyReady=sky.ready
  parent.userData.ready=a.ready
  a.ready.then(()=>{parent.add(child);child.userData.ready=b.ready})
  assert.equal(load.inspect(scene),'models')
  assert.equal(load.inspect(scene),'models')
  assert.equal(load.pending,2)
  a.finish()
  await a.ready
  assert.equal(load.inspect(scene),'models')
  assert.equal(load.pending,2)
  b.reject(new Error('offline'))
  sky.finish()
  await sky.ready
  child.userData.buildingCrew=true
  assert.equal(load.inspect(scene),'crew')
  child.userData.buildingCrew=false
  assert.equal(load.inspect(scene),null)
})

const start={selected:'docked'}
const parked={...start,game:{player:{hull:10,berth:{phase:'parked'}}}}
function opener(){
  const events=[]
  const open=firstBerth(()=>{
    events.push('reserve')
    return ()=>events.push('release')
  },()=>({update:s=>events.push(s),remove:()=>events.push('remove')}))
  return {open,events}
}
test('only a docked start preloads fixtures, and every lens is primed before reveal',()=>{
  const {open,events}=opener()
  const scene=new Group()
  open.sync({selected:'other'},false,0)
  open.sync({game:{player:{hull:1}}},true,1)
  assert.deepEqual(events,[])
  open.sync(start,false,100)
  open.sync(start,false,110)
  open.sync(parked,true,200)
  const lenses=[]
  const prime=n=>{lenses.push(n);return n<7}
  for(let n=0;n<8;n++){
    open.sync(parked,false,210+n)
    assert.equal(open.advance(scene,prime),n<7)
  }
  assert.deepEqual(lenses,[0,1,2,3,4,5,6,7])
  assert.equal(open.active,false)
  assert.equal(events.filter(e=>e==='reserve').length,1)
  assert.deepEqual(events.slice(-2),['remove','release'])
  open.stop()
  assert.equal(events.filter(e=>e==='release').length,1)
})

test('camera warmup catches a second upload wave before the bow clears its crew flag',()=>{
  const {open}=opener()
  const scene=new Group(),calls=[]
  open.sync(parked,true,0)
  for(let i=0;i<4;i++){
    scene.userData.buildingCrew=false
    open.advance(scene,n=>{
      calls.push(n)
      scene.userData.buildingCrew=n===0&&i<2
      return n<1
    })
  }
  assert.deepEqual(calls,[0,0,0,1])
  assert.equal(open.active,false)
})

test('launch, destruction, mission reset or a stalled connection cannot hold the display',()=>{
  for(const end of [start,{game:{player:{hull:10,berth:{phase:'leave'}}}},
    {game:{player:{hull:0,berth:{phase:'parked'}}}},null]){
    const {open}=opener()
    const scene=new Group()
    scene.userData.ready=deferred().ready
    open.sync(parked,true,150)
    assert.equal(open.advance(scene,()=>assert.fail()),true)
    assert.equal(open.waiting(200),true)
    if(end)open.sync(end,false,300)
    assert.equal(open.waiting(end?301:20151),false)
    assert.equal(open.active,false)
  }
})

test('a character on a translated pier keeps the correct inverse bind after each shadow pass',()=>{
  const root=new Group()
  const staff=pierCrew(root,true)
  const actor=staff.hire({species:'kraylor',role:'inspect',seed:26,faction:'independent'})
  root.add(actor.root)
  root.position.set(-162.82,-1.8,478.1)
  root.scale.setScalar(.01)
  root.rotation.y=1.2
  try{
    for(const t of [0,1,2]){
      staff.begin(null,{stamp(){}})
      actor.root.position.set(4.36+t*.5,0,-7.1)
      actor.update(t,'walk')
      staff.finish()
      root.updateMatrixWorld(true)
      let skins=0
      actor.root.traverseVisible(o=>{
        if(!o.isSkinnedMesh)return
        skins++
        assert.deepEqual(o.bindMatrixInverse.elements,o.matrixWorld.clone().invert().elements)
      })
      assert.ok(skins>=2)
    }
  }finally{actor.dispose();staff.dispose()}
})
