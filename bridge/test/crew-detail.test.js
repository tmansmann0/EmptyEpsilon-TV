import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createDeckActor} from '../client/space/cast/deck/index.js'
import {races} from '../client/peoples/catalog.js'
import {sightline} from '../client/space/hangar/sightline.js'
import {crewDetail,rigPixels,fullPixels} from '../client/space/hangar/crew-detail.js'
import {apronDetail} from '../client/space/hangar/apron-detail.js'
import {population} from '../client/space/hangar/passengers.js'

test('the physical target, FOV and porthole crop determine crew detail in metres',()=>{
  const root=new T.Group(),camera=new T.PerspectiveCamera(60,16/9,.1,500)
  root.scale.setScalar(.05)
  camera.updateMatrixWorld()
  const lens=sightline().set(root,camera)
  const ref=lens.sample(0,0,-100,1)
  assert.ok(ref<fullPixels&&ref*2>=fullPixels)
  for(const h of [540,1080,2160]){
    camera.userData.outputHeight=h
    lens.set(root,camera)
    assert.equal(lens.projected(0,0,-100,1),ref*h/1080)
    assert.equal(lens.sample(0,0,-100,1),ref)
    assert.equal(lens.projected(0,0,20,1),0)
  }
  camera.setViewOffset(3840,2160,960,540,1920,1080)
  lens.set(root,camera)
  assert.equal(lens.projected(0,0,-100,1),ref*4)
})

test('both ranges use the original skin, material and animation on every race',()=>{
  for(const {id:species} of races){
    const actor=createDeckActor({species,form:'full',outfit:'off-duty',seed:555})
    const meshes=[]
    actor.root.traverse(m=>{
      if(m.isSkinnedMesh)meshes.push({m,original:m.geometry.index.array.slice(),
        bones:m.skeleton,skin:m.material,vertex:m.geometry.attributes.position})
    })
    const lod=crewDetail(actor.root)
    assert.ok(meshes.length>=2)
    actor.update(.37,'walk')
    actor.root.updateWorldMatrix(true,true)
    const hand=actor.root.getObjectByName('Handoff')
    const held=hand.matrixWorld.clone()
    let medium=0,full=0
    for(const {m,original,bones,skin,vertex} of meshes){
      const g=m.geometry
      const index=g.index
      lod(rigPixels)
      const {start,count}=g.drawRange
      medium+=Math.min(count,g.index.count)
      assert.ok(count>0)
      for(let n=start;n<Math.min(g.index.count,start+count);n+=3){
        const [a,b,c]=index.array.subarray(n,n+3)
        if(start!==0)assert.ok(a!==b&&b!==c&&c!==a)
        assert.ok(a<vertex.count&&b<vertex.count&&c<vertex.count)
      }
      lod(fullPixels)
      full+=original.length
      assert.equal(g.drawRange.start,0)
      assert.equal(Math.min(g.index.count,g.drawRange.count),original.length)
      assert.deepEqual(g.index.array.subarray(0,original.length),original)
      assert.equal(g.index,index)
      assert.equal(m.material,skin)
      assert.equal(m.skeleton,bones)
      assert.equal(g.attributes.position,vertex)
    }
    assert.ok(medium<full*.72,species+' '+medium+'/'+full)
    assert.ok(hand.matrixWorld.equals(held))
    actor.update(.73,'walk')
    actor.root.updateWorldMatrix(true,true)
    assert.ok(!hand.matrixWorld.equals(held))
    actor.dispose()
  }
})

test('a busy stop keeps everyone in the foreground, across views and after a seek',()=>{
  const root=new T.Group(),team=apronDetail(root)
  const rows=root.getObjectByName('Nearby deckhands')
  const entries=Array.from({length:15},(_,i)=>({x:i-7,y:0,z:0,seed:i,species:'human',
    role:'guest',outfit:'jacket',yaw:0,action:'dance',time:1.32}))
  const waiting=[]
  const crowd={add(p){waiting.push(p)}}
  function sample(size){
    waiting.length=0
    team.begin()
    for(const p of entries)team.offer(p,size)
    team.finish(crowd)
  }
  for(let i=0;i<9;i++)sample(18)
  assert.equal(waiting.length,0)
  const original=rows.children.slice()
  assert.equal(original.length,entries.length)
  assert.ok(original.every(r=>r.visible&&r.userData.outfit==='jacket'))
  sample(2)
  assert.ok(original.every(r=>!r.visible))
  sample(7)
  for(const [i,r] of original.entries()){
    assert.equal(rows.children[i],r)
    assert.equal(r.visible,true)
    assert.ok(r.children.some(m=>m.geometry?.drawRange.start>0))
  }
  sample(100)
  assert.ok(original.every(r=>r.children.every(m=>!m.geometry?.drawRange.start)))
  team.dispose()
  assert.equal(root.children.length,0)
})

test('three disjoint portholes can warm more than the idle cache and release the old view',t=>{
  const root=new T.Group(),team=apronDetail(root)
  t.after(team.dispose)
  const rows=root.getObjectByName('Nearby deckhands')
  let cold=0
  const fallback={add(){cold++}}
  function lens(l){
    team.begin()
    for(let i=0;i<33;i++)team.offer({x:i,y:0,z:0,yaw:0,seed:l*33+i,
      species:'ghost',form:'floating',action:'idle',time:.4},20)
    team.finish(fallback)
  }
  for(let i=0;i<17;i++)for(let l=0;l<3;l++)lens(l)
  cold=0
  for(let l=0;l<3;l++)lens(l)
  assert.equal(cold,0)
  assert.equal(rows.children.length,99)
  for(let i=0;i<3;i++)lens(2)
  assert.equal(rows.children.length,96)
})

test('no detail module until a visible actor qualifies, including the first actor at 4K',async()=>{
  const line=population({seed:721,species:['human']},8)
  line.scheduled({sample(p){Object.assign(p,{seed:31,species:'human',action:'walk',time:.5,x:0,y:0,z:0,yaw:0})}})
  line.update(1,()=>rigPixels-.01)
  assert.equal(line.root.userData.ready,undefined)
  line.update(2,()=>rigPixels)
  await line.root.userData.ready
  line.update(3,()=>rigPixels)
  assert.equal(line.root.getObjectByName('Nearby deckhands').children.length,1)
  line.dispose()
})
