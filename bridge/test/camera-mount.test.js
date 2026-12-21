import test from 'node:test'
import assert from 'node:assert/strict'
import {cameraPoint,cameraStations} from '../client/screen-eye.js'
import {screenConfig,screenCamera} from '../client/screens.js'
import {mountPatch,mountAt,mountDrag,coneAngles,currentMount,fieldReading} from '../client/ui/camera-map.js'
import {displayGame} from '../client/space/windows/state.js'
import {launchBlend} from '../client/space/windows/launch.js'
import {projectScene} from '../site/projector/host.js'

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' is not '+b)

test('all eleven on-hull camera mounts work without changing the physical layout or deck elevation',()=>{
  const c=screenConfig({preset:'port-2',eyeUp:37,yaw:7})
  assert.equal(currentMount(c),2)
  for(const [i,s] of cameraStations.entries()){
    const patch=mountAt({x:200+1.32*s.eyeFore,y:110+.65*s.eyeRight},c)
    const config=screenConfig({...c,...patch})
    assert.deepEqual(patch,mountPatch(i,c))
    assert.equal(config.side,s.side)
    assert.equal(config.slot,s.side==='port'?2:0)
    assert.equal(config.preset,c.preset)
    assert.deepEqual(config.bays,c.bays)
    assert.equal(config.eyeUp,c.eyeUp)
    assert.equal(currentMount(config),i)
    assert.equal(config.yaw,0)
  }
  assert.equal(cameraStations.length,11)
  assert.deepEqual(mountAt({x:-3,y:456},c),{eyeFore:-100,eyeRight:100})
  assert.deepEqual(mountDrag({x:211,y:58},{x:202,y:74},c),{eyeFore:-6.8,eyeRight:-75.4})
  assert.equal(fieldReading('eyeRight',-75.4,'%'),'75.4% port')
  assert.equal(fieldReading('pitch',-21,'°'),'21° down')
  assert.equal(fieldReading('eyeUp',15,'%'),'15% above')
  assert.equal(fieldReading('yaw',0,'°'),'0°')
})

test('position follows the current hull and interpolated heading, independently of lens orientation',()=>{
  const hull={collisionBox:[20,8],radius:100,x:31,y:-16,z:2,heading:0}
  const eye=screenCamera({eyeFore:50,eyeRight:-50,eyeUp:50,yaw:105,pitch:-40}).eye
  assert.deepEqual(cameraPoint(hull,eye),{x:29,y:-11,z:4})
  const out={}
  const now=cameraPoint(hull,eye,{x:15,y:6,heading:90},out)
  assert.equal(out,now)
  close(now.x,20); close(now.y,8); close(now.z,4)
  const old=screenCamera({preset:'starboard-triple'})
  assert.deepEqual(old.eye,{eyeFore:0,eyeRight:100,eyeUp:0})
  close(cameraPoint({heading:0,x:0,y:0},old.eye).x,.74)
  const bounded=screenConfig({preset:'viewport',eyeRight:190,eyeFore:-105,eyeUp:NaN})
  assert.equal(bounded.eyeUp,0)
  assert.equal(bounded.eyeFore,-100)
  assert.equal(bounded.eyeRight,100)
  assert.deepEqual(screenConfig(JSON.parse(JSON.stringify(bounded))),bounded)
})

test('the camera diagram previews both the centre and the asymmetric per-screen field of view',()=>{
  assert.deepEqual(coneAngles(screenConfig({preset:'viewport',fov:90})),[-45,0,45])
  const a=coneAngles(screenConfig({preset:'starboard-1'}))
  const b=coneAngles(screenConfig({preset:'starboard-3'}))
  assert.ok(a[1]<90&&b[1]>90)
  close(a[0]+b[2],180)
  close(a[1]+b[1],180)
})

test('relayed fleets use the mounted eye rather than the middle of a large hull',()=>{
  const game={classic:true,player:{id:'p',x:0,y:0,heading:0,collisionBox:[50,20]},projectiles:[],events:[],
    objects:Array.from({length:180},(_,i)=>({id:'n'+i,kind:'ship',x:0,y:i+1}))}
  const from=eyeFore=>projectScene(game,screenConfig({preset:'viewport',eyeFore})).objects
  assert.ok(from(0).some(s=>s.id==='n6'))
  assert.ok(!from(100).some(s=>s.id==='n6'))
  assert.ok(from(100).some(s=>s.id==='n55'))
  assert.equal(game.objects.length,180)
})

test('a paired window looks into empty space until real data arrives, even during calibration',()=>{
  const config=screenConfig()
  for(const test of ['off','grid','identify','alert','damage','repair','panels','repaired']){
    const game=displayGame({game:null,screen:{test,config}},4)
    assert.equal(game.objects.length,0)
    assert.equal(game.player.speed,0)
  }
  const live={player:{x:1,y:2},objects:[{name:'Ship from Lua'}]}
  assert.equal(displayGame({screen:{config,test:'off'},game:live},0),live)
})

test('launch holds only for a short sky load, fades one sky texture, then releases it and stops drawing',()=>{
  const blend=launchBlend(),sky={},camera={}
  let copies=0,disposed=0,draws=0,opacity=0
  const renderer={
    clear(){},getDrawingBufferSize:v=>v.set(1920,1080),
    copyFramebufferToTexture(texture){
      copies++
      assert.equal(texture.image.width,1920)
      texture.addEventListener('dispose',()=>disposed++)
    },
    render(scene,lens){
      assert.equal(lens,camera)
      draws++
      if(scene!==sky)opacity=scene.children[0].material.uniforms.opacity.value
    },
  }
  assert.equal(blend.draw(renderer,camera,.1,false),false)
  blend.capture(renderer,sky,camera)
  assert.equal(draws,1)
  for(let i=0;i<4;i++)blend.draw(renderer,camera,.1,true)
  close(opacity,1)
  for(let i=0;i<4;i++)blend.draw(renderer,camera,.1,false)
  close(opacity,.5)
  for(let i=0;i<6;i++)blend.draw(renderer,camera,.1,false)
  assert.equal(disposed,1)
  const count=draws
  for(let i=0;i<60;i++)assert.equal(blend.draw(renderer,camera,.1,false),false)
  assert.equal(draws,count)
  assert.equal(copies,1)
  blend.capture(renderer,sky,camera)
  for(let i=0;i<15;i++)blend.draw(renderer,camera,.1,true)
  assert.equal(disposed,2)
  blend.capture(renderer,sky,camera)
  blend.clear(); blend.clear()
  assert.equal(disposed,3)
})
