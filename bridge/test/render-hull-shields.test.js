import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {shieldPalette} from '../client/combat-styles.js'
import {impactOption,registerShieldGPU,transitionOption} from '../client/space/impact-options.js'
import {createModel,disposeModels} from '../client/space/models.js'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} != ${b}`)

test('a batched station keeps its opening and a strike stays on the same facing through a turn',()=>{
  const target={id:'ring',x:5,y:2,heading:180,collisionRadius:20,shields:100}
  const game={player:{},objects:[target]}
  const shot={to:target,from:{x:5,y:0},heading:90,absorbed:10,shieldCharge:.04}
  const proxy={visible:false,geometry:new T.TorusGeometry(1,.18,8,32).toNonIndexed(),
    position:new T.Vector3(5,0,-2),quaternion:new T.Quaternion(),scale:new T.Vector3(2,2,2)}
  const contacts=new Map([[target.id,{mesh:proxy}]])
  const group=new T.Group()
  const update=impactOption(group,shot,game,false,false,'lattice')
  update(0,game.player,contacts)
  assert.equal(group.children.length,0)
  proxy.visible=true
  update(.1,game.player,contacts)
  assert.equal(group.children.length,1)
  const [skin]=group.children
  const {side,hit,baseColor}=skin.material.uniforms
  near(side.value.x,1)
  assert.ok(hit.value.x>.45)
  assert.equal(baseColor.value.getHex(),shieldPalette('lattice',shot.shieldCharge).base)
  const ray=new T.Raycaster(new T.Vector3(0,0,2),new T.Vector3(0,0,-1))
  assert.equal(ray.intersectObject(skin).length,0)
  ray.ray.origin.x=1
  assert.ok(ray.intersectObject(skin).length>0)
  const original=hit.value.clone()
  proxy.quaternion.setFromAxisAngle(new T.Vector3(0,1,0),-Math.PI)
  proxy.position.z=3
  update(.4,game.player,contacts)
  assert.deepEqual(group.position,proxy.position)
  assert.ok(group.quaternion.equals(proxy.quaternion))
  assert.deepEqual(group.scale,proxy.scale)
  assert.deepEqual(hit.value,original)
  proxy.geometry.dispose()
  skin.material.dispose()
})

test('bank strikes and up/down sweeps share one skin per detail level, excluding engine sprites',()=>{
  const player={id:'legacy-2',shields:80,classicShieldMax:[25,25,25,25],classicShieldLevels:[25,5,25,25]}
  const own=createModel('epsilon'),other=createModel('epsilon')
  const bounds=new T.Box3().setFromObject(own)
  own.rotation.set(0,-1.1,.14,'YXZ')
  const exhaust=new T.Sprite()
  exhaust.position.z=8
  own.add(exhaust)
  const shot={to:player,shieldIndex:1,absorbed:9}
  const group=new T.Group()
  const update=impactOption(group,shot,{player},false,true,'mottled')
  update(.1,player,null,null,0,own)
  const {geometry,material}=group.children[0]
  const {baseColor,phase,energy,side}=material.uniforms
  near(side.value.x,1)
  assert.equal(baseColor.value.getHex(),shieldPalette('mottled',.2).base)
  assert.ok(group.quaternion.equals(own.quaternion))
  assert.ok(geometry.boundingBox.containsBox(bounds))
  assert.ok(geometry.boundingBox.max.z<.65)
  const frozen=phase.value,peak=energy.value
  update(.6,player,null,null,0,own)
  assert.equal(phase.value,frozen)
  assert.ok(energy.value<peak)
  assert.equal(transitionOption(group,player,'ion',false,false,true),undefined)
  const skins=new Set([geometry])
  for (const shieldsUp of [true,false]) for (const low of [false,true]) {
    const toggle=new T.Group()
    const draw=transitionOption(toggle,{...player,shieldChangedAt:0,shieldsUp},'ion',low,false,true)
    draw(.25,player,null,null,0,other)
    const [mesh]=toggle.children
    assert.equal(Math.sign(mesh.material.uniforms.sweep.value.x),shieldsUp?1:-1)
    if (low) assert.ok(mesh.geometry.index.count<geometry.index.count)
    else assert.equal(mesh.geometry,geometry)
    skins.add(mesh.geometry)
    draw(1,player,null,null,0,other)
    assert.equal(toggle.visible,false)
    mesh.material.dispose()
  }
  assert.equal(skins.size,2)
  let disposed=0
  for (const skin of skins) skin.addEventListener('dispose',()=>disposed++)
  material.dispose()
  exhaust.material.dispose()
  assert.equal(disposed,0)
  disposeModels()
  assert.equal(disposed,skins.size)
})

test('WebGPU keeps the shared hull and leaves the FSR motion attachment to the renderer',async()=>{
  const GPU=await import('three/webgpu')
  registerShieldGPU(GPU)
  const camera=new T.PerspectiveCamera()
  const player={id:'player'}, own=new T.Mesh(new T.BoxGeometry())
  for (const style of ['ion','lattice','mottled']) {
    const group=new T.Group()
    const draw=impactOption(group,{to:player,absorbed:10},{player},false,false,style)
    camera.coordinateSystem=T.WebGLCoordinateSystem
    draw(.1,player,null,camera,0,own)
    const {geometry}=group.children[0]
    camera.coordinateSystem=T.WebGPUCoordinateSystem
    draw(.2,player,null,camera,0,own)
    assert.equal(group.children.length,1)
    const [mesh]=group.children
    assert.equal(mesh.geometry,geometry)
    assert.ok(mesh.material.colorNode)
    assert.equal(mesh.material.fragmentNode,null)
    assert.equal(mesh.material.depthWrite,false)
    mesh.material.dispose()
  }
  own.geometry.dispose()
  own.material.dispose()
})
