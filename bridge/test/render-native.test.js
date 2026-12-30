import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {Engine} from '../server/engine.js'
import {createLegacyScenario} from '../legacy/index.js'
import {missionEffects} from '../client/mission-effects.js'
import {sectorSky,skyAt} from '../client/space/skybox.js'
import {changedObserver,liveHull,targetCamera,viewYaw,flightCamera,fleetClock,sample,track} from '../client/space/flight.js'
import {driveEffects} from '../client/space/drive-effects.js'
import {screenCamera} from '../client/screens.js'
import {atmosphereHalo} from '../client/space/scenery.js'
import {planetLayers,planetMesh} from '../client/space/planet-mesh.js'
import {tv} from '../client/ui/tv.js'

const scenario = () => new Engine(createLegacyScenario({filename:'scenario_render.lua', source:`
function init()
    local p = PlayerSpaceship():setTemplate('Atlantis'):setFaction('Human Navy'):setPosition(0,0):setHeading(90)
    local t = CpuShip():setTemplate('Phobos T3'):setFaction('Human Navy'):setPosition(900,-1000):orderIdle()
    Planet():setPosition(0,-16000):setPlanetCloudRadius(1700):setPlanetRadius(2000)
        :setDistanceFromMovementPlane(-400):setPlanetSurfaceTexture('planets/planet-earth.png')
        :setPlanetCloudTexture('planets/clouds-1.png'):setPlanetAtmosphereTexture('planets/atmosphere.png')
        :setPlanetAtmosphereColor(.2,.33,1):setAxialRotationTime(12)
    Zone():setPoints(-2500,2500,2500,2500,2500,-3000,-2500,-3000)
        :setLocalSkybox('green',5000):setLocalSkybox('purple')
    BeamEffect():setSource(p,110,-54,3):setTarget(t,5,12,-8):setDuration(3)
        :setTexture('texture/beam_blue.png'):setRing(false)
    ExplosionEffect():setPosition(180,-1000):setSize(130):setOnRadar(true)
    ElectricExplosionEffect():setPosition(-500,-700):setSize(100)
    setBanner('Odyssey <approaching>')
    globalMessage('Mission & report', 2)
end
function update(delta) end
`}))

test('native globe triangles face outward and share unit normals and local texture coordinates at all detail levels',()=>{
  for (const level of [3,4,5]) {
    const mesh=planetMesh(level)
    const {position,normal,uv}=mesh.attributes
    assert.equal(position.count,24*4**level)
    const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
    for(let i=0;i<position.count;i+=3) {
      a.fromBufferAttribute(position,i)
      b.fromBufferAttribute(position,i+1)
      c.fromBufferAttribute(position,i+2)
      assert.ok(b.sub(a).cross(c.sub(a)).dot(a)>0)
      assert.ok(Math.abs(a.lengthSq()-1)<1e-6)
      assert.equal(normal.getX(i),a.x)
      assert.ok(uv.getY(i)>=0 && uv.getY(i)<=1)
      const longitudes=[uv.getX(i),uv.getX(i+1),uv.getX(i+2)]
      assert.ok(Math.max(...longitudes)-Math.min(...longitudes)<=.25)
    }
    mesh.dispose()
  }
})

test('a camera jump retains the last complete sky until all six new faces are decoded',async()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera()
  const pending=[]
  let released=0
  const sky=sectorSky(scene,camera,path=>new Promise(resolve=>pending.push(()=>resolve({path,close(){released++}}))))
  async function flush(n) {
    for(const finish of pending.splice(0,n))finish()
    await new Promise(resolve=>setImmediate(resolve))
  }
  const game={classic:true,skybox:'default',objects:[]}
  sky(game)
  await flush(6)
  sky(game)
  const {globalSky,localSky}=scene.children[0].material.uniforms
  const first=globalSky.value
  assert.equal(first.images.length,6)
  game.objects.push({localSkybox:'green',points:[{x:-1,y:-1},{x:1,y:-1},{x:0,y:2}]})
  sky(game)
  await flush(5)
  sky(game)
  assert.equal(globalSky.value,first)
  assert.equal(localSky.value,first)
  await flush(1)
  sky(game)
  assert.ok(globalSky.value.images.every(image=>image.path.startsWith('skybox/green/')))
  sky({classic:true,skybox:'purple',objects:[]})
  sky(null)
  await flush(6)
  assert.equal(globalSky.value,null)
  assert.equal(released,18)
})

test('the atmospheric rim follows each off-axis camera and fades to zero at the edge',()=>{
  const parent=new T.Group(),rim=atmosphereHalo(null,new T.Color(),20,24)
  parent.add(rim)
  parent.position.set(13,-4,8)
  parent.rotation.y=.6
  const camera=new T.PerspectiveCamera()
  for(const offset of [[0,0,0],[120,40,-30],[-18,0,-20]]){
    const ray=new T.Vector3(...offset)
    camera.position.copy(parent.position).add(ray)
    rim.onBeforeRender(null,null,camera)
    const distance=ray.length()
    if(!distance){assert.equal(rim.material.opacity,0);continue}
    assert.ok(rim.material.opacity>0)
    assert.ok(rim.getWorldDirection(new T.Vector3()).dot(ray.normalize())>.99999)
    assert.ok(Math.abs(rim.scale.x-24/Math.sqrt(1-(20/distance)**2))<1e-6)
  }
  const colors=rim.geometry.attributes.color
  assert.equal(colors.getW(0),1)
  assert.ok(colors.getW(colors.count-1)<1e-6)
  rim.geometry.dispose()
  rim.material.dispose()
})

test('surface and cloud layers switch detail together and adjacent planets share their buffers',()=>{
  const a=planetLayers(),b=planetLayers()
  const surface=a.layer(null,20),cloud=a.layer(null,21),moon=b.layer(null,3)
  assert.equal(surface.geometry,moon.geometry)
  const far=moon.geometry
  a.detail(20,150**2)
  assert.equal(surface.geometry,cloud.geometry)
  assert.notEqual(surface.geometry,far)
  a.detail(20,220**2)
  assert.equal(surface.geometry,far)
  let disposed=0
  far.addEventListener('dispose',()=>disposed++)
  a.dispose()
  assert.equal(disposed,0)
  b.dispose()
  assert.equal(disposed,1)
})

test('target view holds last coordinates for three simulation seconds and clears on ship change',()=>{
  const yaw=targetCamera(),p={x:0,y:0,heading:0}
  const game={classic:true,objects:[],view:'target',time:10}
  assert.equal(yaw(game,p,{x:10,y:0}),90)
  game.time=12.9
  assert.equal(yaw(game,{...p,y:-10}),45)
  game.time=13
  assert.equal(yaw(game,p),0)
  yaw(game,p,{x:10,y:0})
  yaw()
  assert.equal(yaw(game,p),0)
})

test('each classic window shares the main view bearing with the native eye height and offset',()=>{
  const eye=new T.PerspectiveCamera(60,16/9,.1,700),rig=flightCamera(eye)
  const windowRig=flightCamera(eye,true)
  const player={id:'pilot-2',heading:27,turn:0,x:7,y:-15,radius:2.4}
  const hull=new T.Group()
  for (const [preset,view] of [['viewport','front'],['port-triple','left'],['starboard-triple','right'],['aft-pair','rear']]) {
    const yaw=viewYaw({player,view})
    assert.equal(screenCamera({preset}).yaw,yaw)
    const angle=T.MathUtils.degToRad(player.heading+yaw)
    rig.update(player,null,0,0,yaw,0,0,1/60,false,player.radius)
    const direction=new T.Vector3(Math.sin(angle),0,-Math.cos(angle))
    const expected=new T.Vector3(player.x,.1*player.radius,-player.y).addScaledVector(direction,player.radius)
    assert.ok(eye.getWorldDirection(new T.Vector3()).distanceTo(direction)<1e-6)
    assert.ok(eye.position.distanceTo(expected)<1e-6)
    windowRig.update(player,null,0,0,yaw,0,0,1/60,false,player.radius)
    expected.x+=.01
    expected.y=0
    assert.ok(eye.position.distanceTo(expected)<1e-6)
    rig.update(player,hull,2*player.radius,0,yaw,0,0,1/60,false,player.radius)
    const center=hull.position.clone().project(eye)
    const horizon=hull.position.clone().addScaledVector(direction,1e6).project(eye)
    assert.ok(Math.abs(center.x)<1e-6 && center.y>-.55 && center.y<-.3)
    assert.ok((1-horizon.y)/2>.35 && (1-horizon.y)/2<.4)
  }
})

test('observer changes reset the camera while a destroyed ship holds the boom without a hull',()=>{
  const player={id:'pilot-2',classicModel:'Atlantis',hull:40}
  const running={player}
  const destroyed={player:{...player,hull:0}}
  const wait={player:{...player},classicWaiting:true}
  assert.equal(liveHull(running),true)
  assert.equal(liveHull(destroyed),false)
  assert.equal(liveHull(wait),false)
  assert.equal(changedObserver(running,destroyed),false)
  assert.equal(changedObserver(destroyed,running),true)
  assert.equal(changedObserver(wait,running),true)
  assert.equal(changedObserver(running,{player:{...player,id:'player'}}),true)
  assert.equal(changedObserver(running,{player:{...player,classicModel:'Player Cruiser'}}),true)
})

test('a relay can interpolate 2 Hz fleet updates without slowing the 30 Hz camera clock',()=>{
  const fleet=fleetClock()
  let tick,x
  for(let i=0;i<240;i++) {
    const t=i/30
    if(i%15===0) {
      fleet.receive(t)
      tick=track(tick,{x:2*t,y:0,heading:90,speed:2},t,.95)
    }
    const at=fleet.sample(t-.135,1/30)
    assert.ok(at<=tick.time)
    const next=sample(tick,at,{}).x
    if(i>75)assert.ok(Math.abs(30*(next-x)-2)<.1)
    x=next
  }
  assert.equal(fleet.sample(Infinity,1/30),Infinity)
  fleet.receive(1)
  assert.equal(fleet.sample(.9,1/30),.9)
  fleet.receive(undefined)
  assert.equal(fleet.sample(2.1,1/30),2.1)
})

test('warp and jump distortion share one bank center and idle views pay no framebuffer copies',()=>{
  const domElement={width:1920,height:1080}
  let copies=0,uniforms
  const effects=driveEffects({domElement,copyFramebufferToTexture(buffer) {
    assert.deepEqual([buffer.image.width,buffer.image.height],[domElement.width,domElement.height])
    copies++
  },render(quad) {uniforms=quad.material.uniforms}})
  effects.draw({warp:true,warpLevel:0},1)
  effects.draw({jumpDelay:2},1)
  assert.equal(copies,0)
  for(let n=1;n<=3;n++) {
    const {crop}=screenCamera({preset:'starboard-'+n})
    effects.draw({warpLevel:4},2,crop)
    assert.equal(uniforms.warp.value,.04)
    assert.deepEqual(uniforms.windowCrop.value.toArray(),[crop.left,1-crop.top-crop.ratio,crop.ratio])
  }
  const original=uniforms.image.value
  let disposed=0
  original.addEventListener('dispose',()=>disposed++)
  domElement.width=1280
  effects.draw({justJumped:.4},2)
  assert.equal(disposed,1)
  assert.equal(copies,4)
  assert.equal(uniforms.glitch.value,4)
  assert.deepEqual(uniforms.windowCrop.value.toArray(),[0,0,1])
  effects.dispose()
})

test('planet layers, local skies and scripted effects retain the original units in a TV snapshot',()=>{
  const engine=scenario()
  const game=engine.snapshot()
  const world=game.objects.find(o=>o.classicType==='Planet')
  assert.deepEqual([world.radius,world.cloudRadius,world.atmosphereRadius,world.z],[20,21,24,-4])
  assert.deepEqual(world.atmosphereColor,[.2,.33,1])
  assert.equal(world.axialRotationTime,12)
  assert.equal(world.cloudTexture,'planets/clouds-1.png')
  assert.deepEqual(skyAt(game,new T.PerspectiveCamera()),{base:'default',local:'purple',fade:.5})
  const [beam,blast,emp]=missionEffects(game)
  assert.equal(beam.duration,3)
  assert.equal(beam.fireRing,false)
  assert.equal(beam.texture,'texture/beam_blue.png')
  assert.equal(beam.from.id,game.player.id)
  assert.ok(Math.abs(beam.from.x-1.1)<1e-6 && Math.abs(beam.from.y-.54)<1e-6)
  assert.ok(Math.abs(beam.to.x-9.05)<1e-6 && Math.abs(beam.to.y-9.88)<1e-6)
  assert.deepEqual(beam.targetOffset,[5,12,-8])
  assert.equal(blast.radar,true)
  assert.equal(blast.size,1.3)
  assert.equal(emp.electrical,true)
  assert.equal(emp.to.y,7)
  for(let i=0;i<21;i++) engine.tick(.1)
  assert.deepEqual(missionEffects(engine.snapshot()).map(e=>e.id),[beam.id])
  for(let i=0;i<10;i++) engine.tick(.1)
  assert.deepEqual(missionEffects(engine.snapshot()),[])
})

test('main screen notices are escaped, scoped and restored when a global message expires',()=>{
  const game=scenario().snapshot()
  game.classicControls=[
    {entity:'player',position:'Main Screen',type:'info',label:'Hold <position>'},
    {entity:'player',position:'Engineering',type:'info',label:'Hidden control'},
    {entity:'other',position:'MainScreen',type:'info',label:'Other ship'}
  ]
  const render=time=>tv({status:'running',settings:{reduced:true},game:{...game,time}}, {})
  assert.match(render(0),/data-still="true"/)
  assert.match(render(0),/Odyssey &lt;approaching&gt;/)
  assert.match(render(1),/Mission &amp; report/)
  assert.doesNotMatch(render(1),/Hold/)
  assert.match(render(2),/Hold &lt;position&gt;/)
  assert.doesNotMatch(render(2),/Mission|Hidden control|Other ship/)
})
