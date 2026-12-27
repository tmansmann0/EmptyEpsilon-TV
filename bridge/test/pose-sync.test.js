import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { syncSkins } from '../client/space/hangar/pose-sync.js'
import { createInspector } from '../client/space/hangar/inspector.js'
import { withHulls } from './fixtures/hulls.js'

test('each service model uploads the current pose on a second render within the same display frame',()=>withHulls(async()=>{
  const gpu={isWebGPURenderer:true,info:{frame:1,calls:1}}
  const m=new T.Matrix4()
  for(const kind of ['lens','fork','repair']){
    const bot=createInspector({kind,seed:18})
    const model=await bot.ready
    const mesh=model.children.find(o=>o.isSkinnedMesh)
    const rig=mesh.skeleton
    bot.root.updateMatrixWorld()
    mesh.onBeforeRender(gpu)
    rig.update() // First render is supplied by Three's skinning node.
    const first=rig.boneMatrices.slice()
    rig.previousBoneMatrices=first.slice()
    for(const [at,power] of [[1,1],[.12,.7],[.2,.3],[3,0]]){
      gpu.info.calls++
      bot.update(at,power)
      bot.root.rotation.y=at
      bot.root.updateMatrixWorld()
      mesh.onBeforeRender(gpu)
      assert.notDeepEqual(rig.boneMatrices,first)
      for(const [i,bone] of rig.bones.entries()){
        const transform=m.multiplyMatrices(bone.matrixWorld,rig.boneInverses[i])
        assert.deepEqual(rig.boneMatrices.slice(i*16,i*16+16),Float32Array.from(transform.elements))
      }
      assert.deepEqual(rig.previousBoneMatrices,first)
    }
    bot.dispose()
  }
}))

test('shared surfaces update once, existing callbacks run, and WebGL keeps its own upload path',()=>{
  let uploads=0,callbacks=0
  const skeleton={update(){uploads++}}
  const a=new T.SkinnedMesh(),b=new T.SkinnedMesh()
  a.skeleton=b.skeleton=skeleton
  b.onBeforeRender=function(){assert.equal(this,b);callbacks++}
  for(const o of [a,b,a,b])syncSkins(o)
  for(const o of [a,b])o.onBeforeRender({isWebGLRenderer:true})
  assert.equal(uploads,0)
  for(const [frame,calls,expected] of [[4,17,0],[4,18,1],[4,19,2],[5,20,2],[5,21,3]]){
    for(const o of [a,b])o.onBeforeRender({isWebGPURenderer:true,info:{frame,calls}})
    assert.equal(uploads,expected)
  }
  assert.equal(callbacks,6)
})
