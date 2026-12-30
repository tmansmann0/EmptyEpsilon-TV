import assert from 'node:assert/strict'
import test from 'node:test'
import { createTube } from '../client/space/crt.js'
import { projectionSpill } from '../client/space/projection-spill.js'

function rig(t,holdWindow=false) {
  const sky=[]
  const original=globalThis.document
  globalThis.document={createElement:()=>({getContext:()=>({drawImage:(...args)=>sky.push(args)})})}
  t.after(()=>{
    if (original===undefined) delete globalThis.document
    else globalThis.document=original
  })
  const meshes=[createTube({}).mesh,createTube({}).mesh]
  const light=projectionSpill(meshes,holdWindow)
  const prior={}
  let target=prior
  const passes=[]
  const renderer={
    getRenderTarget:()=>target,
    setRenderTarget:next=>{target=next},
    render(scene) {
      assert.equal(target.texture,light.uniforms.uProjection.value)
      assert.deepEqual([target.width,target.height],[256,144])
      assert.equal(target.texture.generateMipmaps,true)
      assert.equal(target.depthBuffer,false)
      assert.equal(scene.children.length,meshes.length)
      for (const [i,quad] of scene.children.entries()) {
        assert.equal(quad.material,meshes[i].material)
        assert.equal(quad.geometry,meshes[i].geometry)
        assert.equal(quad.material.uniforms.metering.value,true)
      }
      passes.push(scene.children.filter(q=>q.visible).map(q=>q.renderOrder))
    }
  }
  const bow={}
  function draw(ms,phase,id='hail',key) {
    light.update(renderer,bow,ms,false,{phase,id},key)
    assert.equal(renderer.getRenderTarget(),prior)
    for (const m of meshes) assert.equal(m.material.uniforms.metering.value,false)
  }
  return {light,draw,bow,sky,renderer,meshes,passes,prior}
}

test('handheld trim retains one sky sample while moving feeds still render',t=>{
  const {draw,sky,passes,light}=rig(t,true)
  draw(0,0,'','deck')
  draw(133,0,'','deck')
  draw(900,0,'','deck')
  assert.equal(sky.length,1)
  draw(920,0,'','flight')
  draw(1100,.3,'hail','flight')
  draw(1250,.7,'hail','flight')
  assert.equal(passes.length,2)
  assert.equal(sky.length,2)
  draw(1300,1,'hail','flight')
  draw(1350,.8,'hail','flight')
  assert.equal(sky.length,3)
  light.reset()
  draw(1400,0,'','flight')
  assert.equal(sky.length,4)
})

test('edge light uses both actual phosphor passes on the switch frame, even below the sky sampling interval',t=>{
  const {draw,sky,meshes,passes}=rig(t)
  const [a,b]=meshes
  a.visible=true
  draw(0,1)
  a.renderOrder=-.5
  b.visible=true
  draw(16,1,'tactical')
  a.renderOrder=-1
  b.renderOrder=-.5
  draw(32,1,'hail')
  b.visible=false
  draw(132,1)
  assert.deepEqual(passes,[[-1],[-.5,-1],[-1,-.5],[-1]])
  assert.equal(sky.length,0)
})

test('the moving mask reads the bow again as soon as it uncovers the window',t=>{
  const {draw,sky,bow,passes,light}=rig(t)
  const {uProjecting,uFull}=light.uniforms
  draw(0,0,'')
  draw(5,0,'')
  assert.equal(passes.length,0)
  assert.equal(uProjecting.value,false)
  draw(15,.75)
  assert.equal(uFull.value,false)
  assert.equal(uProjecting.value,true)
  draw(30,1)
  assert.equal(uFull.value,true)
  assert.deepEqual(sky,[[bow,0,0,64,36]])
  draw(45,.95)
  assert.equal(uFull.value,false)
  assert.equal(sky.length,2)
  draw(60,0,'')
  assert.equal(uProjecting.value,false)
  assert.equal(passes.length,3)
  light.reset()
  draw(65,0,'')
  assert.equal(sky.length,3)
})

test('a failed light pass always returns the main renderer and its materials to display mode',t=>{
  const {draw,renderer,prior,meshes}=rig(t)
  renderer.render=()=>{throw new Error('render interrupted')}
  assert.throws(()=>draw(0,1),/render interrupted/)
  assert.equal(renderer.getRenderTarget(),prior)
  for (const mesh of meshes) assert.equal(mesh.material.uniforms.metering.value,false)
})
