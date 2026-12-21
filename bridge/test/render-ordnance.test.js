import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { beamTransform, explosionScale, ordnance } from '../client/space/ordnance.js'
import { track } from '../client/space/flight.js'
import { effects as storyEffects } from '../client/space/effects.js'

const near = (a,b) => assert.ok(Math.abs(a-b)<1e-5,`${a} != ${b}`)
const vec = (...xyz) => new T.Vector3(...xyz)
function camera() {
  const camera = new T.PerspectiveCamera(60,16/9,.1,700)
  camera.position.z = 2
  camera.updateMatrixWorld()
  return camera
}

test('beam quad keeps both endpoints in place at grazing angles and head on',()=>{
  const mesh = new T.Object3D(), view = camera(), a = vec()
  for (const b of [vec(0,0,-5),vec(4,.5,-7),vec(0,3,0),vec(1,0,0)]) {
    beamTransform(mesh,a,b,view,.08)
    mesh.updateMatrix()
    near(mesh.quaternion.length(),1)
    near(vec(0,-.5,0).applyMatrix4(mesh.matrix).distanceTo(a),0)
    near(vec(0,.5,0).applyMatrix4(mesh.matrix).distanceTo(b),0)
    near(vec(1,0,0).applyQuaternion(mesh.quaternion).dot(b),0)
  }
  beamTransform(mesh,a,a,view,.08)
  assert.equal(mesh.visible,false)
})

test('beams follow the moving emitter and the hit point on the target surface',t=>{
  t.mock.method(T.TextureLoader.prototype,'load',()=>new T.Texture())
  const scene = new T.Scene(), effects = ordnance(scene,camera(),null)
  const player = {x:2,y:3,heading:90}
  const ship = {x:8,y:3,id:'target'}
  const hit = {x:7,y:3,id:ship.id}, muzzle = {x:3,y:3,id:'player'}
  const e = {id:1,type:'fire',time:1,weapon:'beam',offset:[100,0,12],duration:.5,from:muzzle,to:hit,tx:hit.x,ty:hit.y}
  const game = {classic:true,player,time:1,objects:[ship],projectiles:[],events:[e]}
  const contact = {tick:track(null,ship,1)}
  const contacts = new Map([[ship.id,contact]])
  effects.sync(game)
  const render = time=>effects.draw(game,time,player,contacts,null,false,true,time-.1)
  render(1)
  const [bolt,ring] = scene.children[0].children
  near(ring.position.x,7)
  near(bolt.position.x,5)
  near(bolt.position.y,.06)
  contact.tick = track(contact.tick,{...ship,x:9},1.1)
  player.heading = 0
  render(1.15)
  near(ring.position.x,7.5)
  near(bolt.position.x,4.75)
  near(bolt.position.z,-3.5)
  render(1.51)
  assert.equal(scene.children.length,0)
})

test('a large volley uses one draw, interpolates, and clears on stop even at the same tick',()=>{
  const scene = new T.Scene(), effects = ordnance(scene,camera(),null)
  const volley = Array.from({length:135},(_,id)=>({id,x:id*.1,y:15,type:id%2?'nuke':'hvli'}))
  const game = {classic:true,events:[],projectiles:volley,time:2}
  effects.sync(game)
  game.time = 2.1
  game.projectiles = volley.map(o=>({...o,y:15.2}))
  effects.sync(game)
  const render = ()=>effects.draw(game,2.15,{},new Map(),null,false,true,2.05)
  render()
  assert.equal(scene.children.length,1)
  const batch = scene.children[0]
  assert.equal(batch.count,volley.length)
  const m = new T.Matrix4()
  batch.getMatrixAt(134,m)
  near(m.elements[12],13.4)
  near(m.elements[14],-15.1)
  game.projectiles = volley.slice(0,1)
  effects.sync(game)
  render()
  assert.equal(batch.count,1)
  effects.sync(null)
  assert.equal(batch.visible,false)
})

test('thermal and electric blast expansion curves meet at the 0.4s transition',()=>{
  for (const [electrical,peak,end] of [[true,.8,1],[false,1,1.3]]) {
    near(explosionScale(0,electrical),0)
    near(explosionScale(.2-1e-8,electrical),peak)
    near(explosionScale(.2,electrical),peak)
    near(explosionScale(1,electrical),end)
  }
})

test('switching ships treats the first player as a contact, including shield facing and bank hits',t=>{
  t.mock.method(T.TextureLoader.prototype,'load',()=>new T.Texture())
  const scene = new T.Scene(), effects = ordnance(scene,camera(),null)
  const p = {id:'legacy-2',x:11,y:4,heading:90,classicShieldMax:[30,30,30,30],classicShieldLevels:[30,24,30,30]}
  const first = {id:'player',x:9,y:10,heading:180,shields:50}
  const shot = {type:'impact',time:1,shieldIndex:1,to:p,absorbed:3}
  const game = {time:1,classic:true,player:p,objects:[first],events:[
    {...shot,id:1},{...shot,id:2},{...shot,id:3,to:first,shieldIndex:0}
  ]}
  const contacts = new Map([[first.id,{tick:track(null,first,1)}]])
  effects.sync(game)
  effects.draw(game,1,p,contacts,null,false,true)
  const [starboard,hull] = scene.children
  assert.equal(scene.children.length,2)
  near(starboard.position.x,11)
  near(starboard.position.z,-4)
  near(starboard.children[0].material.opacity,.8)
  near(starboard.rotation.y,0)
  near(hull.position.x,9)
  near(hull.position.z,-10)
})

test('loss keeps the internal camera clear while another ship sees the ring, globe and fragments',t=>{
  t.mock.method(T.TextureLoader.prototype,'load',()=>new T.Texture())
  const player={id:'legacy-2',x:1,y:2,radius:.4,heading:90,hull:0}
  const other={id:'legacy-3',x:8,y:2}
  const events=[
    {type:'impact',id:1,time:1,from:other,to:player,absorbed:3},
    {type:'destroy',id:2,time:1,from:other,to:player},
    {type:'explosion',weapon:'homing',id:3,time:1,from:other,to:{id:'missile',x:1.4,y:2},size:1},
    {type:'explosion',weapon:'reactor',id:4,time:1,from:player,to:player,size:10},
    {type:'destroy',id:5,time:1,from:player,to:other}
  ]
  function visible(p,events,shipLoss) {
    const scene=new T.Scene(),fx=ordnance(scene,camera(),null)
    const g={classic:true,time:1,player:p,shipLoss,events,objects:[],projectiles:[]}
    fx.sync(g)
    fx.draw(g,1.4,p,new Map(),null,false,false)
    return scene.children.filter(o=>o.isGroup)
  }
  const groups=visible(player,events,{id:2,at:1})
  assert.equal(groups.length,1)
  assert.equal(groups[0].position.x,other.x)
  const observer=visible(other,[events[1]])
  assert.equal(observer.length,1)
  assert.equal(observer[0].position.x,player.x)
  assert.equal(observer[0].children.filter(m=>m.isMesh).length,2)
  assert.ok(observer[0].children.some(m=>m.isPoints))
})

test('story missions suppress just the onboard lethal flash, preserving other ships’ effects',()=>{
  const scene=new T.Scene(),render=storyEffects(scene,null)
  const player={x:1,y:2,id:'player'}, target={x:5,y:6,id:'target'}
  const events=['impact','destroy','destroy'].map((type,i)=>({
    type,id:i+1,time:1,from:target,to:i===2?target:player
  }))
  render({player,events,time:1,shipLoss:{id:2,at:1}},1.2)
  assert.equal(scene.children.length,1)
  assert.equal(scene.children[0].position.x,target.x)
})
