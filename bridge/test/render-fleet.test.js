import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {fleet} from '../client/space/fleet.js'

test('1,000 original ships share four hull draws and a single engine pass, including auxiliary views',async ()=>{
  const scene=new T.Scene()
  const eye=new T.PerspectiveCamera(60,16/9,.1,700)
  let acquired=0, released=0
  const renderer=fleet(scene,eye,()=>{
    const group=new T.Group()
    const engine=new T.Sprite(new T.SpriteMaterial())
    engine.position.z=.5
    engine.userData.baseScale=2
    group.userData.engineEmitter=[engine]
    group.userData.ready=Promise.resolve(new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial()))
    group.userData.dispose=()=>released++
    acquired++
    return group
  })
  const contacts=Array.from({length:1000},(_,i)=>({tick:{current:{id:i,classicModel:'ship'+(i%4),radius:i>499 ? 2 : 1}}}))
  const point=new T.Vector3()
  const draw=(time,near)=>{
    for(const c of contacts) renderer.draw(c,point.set(c.tick.current.id,0,0),90,2,time,near)
    renderer.commit(time)
  }
  draw(1,true)
  await Promise.resolve()
  draw(2,true)
  assert.equal(acquired,4)
  assert.equal(scene.children.length,5)
  const hulls=scene.children.filter(o=>o.count===250)
  assert.equal(hulls.length,4)
  const engines=scene.children.find(o=>o.count===1000)
  const matrix=new T.Matrix4()
  engines.getMatrixAt(999,matrix)
  assert.equal(matrix.elements[12],998)
  hulls[3].getMatrixAt(249,matrix)
  assert.equal(matrix.elements[12],999)
  assert.equal(matrix.elements[8],-2)
  assert.equal(contacts[999].mesh.position.x,999)
  draw(3,false)
  assert.equal(engines.visible,false)
  renderer.commit(4)
  assert.ok(hulls.every(o=>!o.visible))
  renderer.commit(9)
  assert.equal(released,4)
  assert.equal(scene.children.length,1)
})

test('leaving a mission while decoding a hull cannot add it to the next scene',async ()=>{
  const scene=new T.Scene(), camera=new T.PerspectiveCamera()
  let resolve
  const renderer=fleet(scene,camera,()=>({scale:new T.Vector3(1,1,1),userData:{
    ready:new Promise(complete=>{resolve=complete}),dispose(){}
  }}))
  renderer.draw({tick:{current:{classicModel:'ship'}}},new T.Vector3(),0,1,1,true)
  renderer.commit()
  resolve(new T.Mesh())
  await Promise.resolve()
  renderer.commit(2)
  assert.equal(scene.children.length,0)
})
