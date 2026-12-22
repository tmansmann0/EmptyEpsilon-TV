import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { beamTransform, ordnance } from '../client/space/ordnance.js'
import { shieldPalette } from '../client/combat-styles.js'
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

test('both explosion styles share the event clock, lifetime and footprint across mission engines',()=>{
  for (const classic of [true,false]) for (const explosionStyle of ['combustion','plasma']) {
    const scene=new T.Scene(),fx=ordnance(scene,camera(),null)
    const e={type:'explosion',explosionStyle,id:1,time:1,duration:3,size:17,x:25,y:4}
    const g={classic,time:1,player:{id:'player'},objects:[],events:[e]}
    fx.sync(g)
    const draw=t=>fx.draw(g,t,g.player,new Map(),null,false,false)
    draw(1.6)
    const [group]=scene.children
    assert.deepEqual(group.position.toArray(),[25,0,-4])
    assert.equal(group.scale.x,17)
    assert.equal(group.children.length,explosionStyle==='plasma'?3:2)
    for(const part of group.children) {
      assert.ok(part.isMesh && !part.isPoints)
      near(part.material.uniforms.age.value,.2)
    }
    draw(3.88)
    near(group.children[0].material.uniforms.age.value,.96)
    draw(4)
    assert.ok(!scene.children.includes(group))
    // A replay seek back to the start must make the same blast visible again.
    fx.sync({...g,time:.7})
    fx.sync(g)
    draw(1.6)
    assert.equal(scene.children.length,1)
    fx.sync(null)
    assert.equal(scene.children.length,0)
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
  const own=new T.Mesh(new T.BoxGeometry(1,1,3))
  own.position.set(p.x,0,-p.y)
  const mesh=own.clone()
  mesh.position.set(first.x,0,-first.y)
  const contacts = new Map([[first.id,{tick:track(null,first,1),mesh}]])
  effects.sync(game)
  effects.draw(game,1,p,contacts,own,false,true)
  const [starboard,hull] = scene.children
  assert.equal(scene.children.length,2)
  near(starboard.position.x,11)
  near(starboard.position.z,-4)
  const uniforms=starboard.children[0].material.uniforms
  near(uniforms.side.value.x,1)
  assert.equal(uniforms.baseColor.value.getHex(),shieldPalette('mottled',.8).base)
  assert.equal(starboard.children[0].geometry,hull.children[0].geometry)
  near(hull.position.x,9)
  near(hull.position.z,-10)
})

test('loss keeps the internal camera clear while another ship sees the chosen plasma blast',t=>{
  t.mock.method(T.TextureLoader.prototype,'load',()=>new T.Texture())
  const player={id:'legacy-2',x:1,y:2,radius:.4,heading:90,hull:0}
  const other={id:'legacy-3',x:8,y:2}
  const events=[
    {type:'impact',id:1,time:1,from:other,to:player,absorbed:3},
    {type:'destroy',id:2,time:1,from:other,to:player,explosionStyle:'plasma'},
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
  assert.equal(observer[0].children.filter(m=>m.isMesh).length,3)
  assert.ok(observer[0].children.every(m=>!m.isPoints))
})

test('story missions suppress just the onboard lethal flash, preserving other ships’ effects',()=>{
  const scene=new T.Scene(),render=storyEffects(scene,null)
  const player={x:1,y:2,id:'player'}, target={x:5,y:6,id:'target'}
  const events=['impact','destroy','destroy'].map((type,i)=>({
    type,id:i+1,time:1,from:target,to:i===2?target:player
  }))
  const g={player,events,time:1,shipLoss:{id:2,at:1}}
  render(g,1.2)
  assert.equal(scene.children.length,0)
  const fx=ordnance(scene,camera(),null)
  fx.sync(g)
  fx.draw(g,1.2,player,new Map(),null,false,true)
  assert.equal(scene.children.length,1)
  assert.equal(scene.children[0].position.x,target.x)
})


test('raising and dropping a shield replaces the sweep and retains the correct palette',()=>{
  const scene=new T.Scene(),fx=ordnance(scene,camera(),null)
  const own=new T.Mesh(new T.BoxGeometry(2,2,5))
  const player={id:'ship-1',shields:90,shieldStyle:'ion',shieldsUp:true,shieldChangedAt:2}
  const g={time:2.25,player,objects:[],events:[]}
  function draw(t) {
    g.time=t
    fx.sync(g)
    fx.draw(g,t,player,new Map(),own,false,false)
    return scene.children[0]?.children[0]?.material.uniforms
  }
  const up=draw(2.25)
  assert.ok(up.sweep.value.x>0)
  assert.equal(draw(2.32),up)
  player.shieldsUp=false
  player.shieldChangedAt=2.4
  const down=draw(2.66)
  assert.equal(scene.children.length,1)
  assert.ok(down.sweep.value.x<0)
  assert.equal(draw(2.99).baseColor.value.getHex(),shieldPalette('ion',.9,.59).base)
  assert.equal(draw(3.72),undefined)
  assert.equal(scene.children.length,0)
})
