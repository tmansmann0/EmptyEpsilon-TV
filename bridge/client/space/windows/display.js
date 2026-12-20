import * as T from 'three'
import {screenLayout,screenCamera} from '../../screens.js'
import {exterior} from '../exterior.js'
import {createShield,shieldCue} from '../shield.js'
import {buildCabin} from './cabin.js'
import {wallSpill} from './light-spill.js'
import {buildFixtures} from './fixtures.js'
import {calibrationClock} from './beacon-drive.js'
import {buildMask,buildGlass} from './glass.js'
import {windowLight,sceneLights} from './lighting.js'
import {sceneTest,displayGame,localDamage} from './state.js'
import {buildFailures} from './failures.js'
import {alignmentCard} from './alignment.js'

function release(...scenes) {
  const resources=new Set()
  for(const scene of scenes)scene?.traverse(node=>{
    if(node.geometry)resources.add(node.geometry)
    if(node.isSpotLight) {
      if(node.map)resources.add(node.map)
      resources.add(node.shadow)
    }
    if(node.material){
      resources.add(node.material)
      for(const value of Object.values(node.material))if(value?.isTexture)resources.add(value)
    }
    if(node.userData.density)resources.add(node.userData.density)
    if(node.isInstancedMesh)resources.add(node)
  })
  for(const resource of resources)resource.dispose()
}

function bulkhead(layout,config,quality,light,previous) {
  const {width,height}=layout
  const {mode}=config
  const scene=new T.Scene()
  const camera=new T.OrthographicCamera(-width/2,width/2,height/2,-height/2,.1,40)
  camera.position.z=12
  const spec={...layout,quality,mode,wallLight:config.wallLight}
  // Moving a window should not rebuild the wiring, plumes and beacons.
  // Reparent matching groups before the old scene is released.
  const keys={
    cabin:JSON.stringify([mode,quality,width,height,layout.ports]),
    fixtures:JSON.stringify([quality,mode!=='wall'&&!config.wallLight,layout.lamps,layout.beacons]),
    damage:JSON.stringify([quality,mode==='view',mode==='wall',width,height,layout.panels.map(p=>p.kind)])
  }
  const reuse=name=>previous?.keys[name]===keys[name]
  const cabin=reuse('cabin')?previous.cabin:buildCabin(spec)
  const mask=mode==='view'?null:buildMask(layout)
  if(!reuse('cabin'))light.attach(cabin,layout)
  const fixtures=reuse('fixtures')?previous.fixtures:buildFixtures(spec)
  const shadows=layout.beacons.length>0 && quality!=='low'
  cabin.traverse(node=>{
    if(node.isMesh)node.castShadow=node.receiveShadow=shadows
  })
  const glass=buildGlass(layout,fixtures)
  const damage=reuse('damage')?previous.damage:buildFailures(spec)
  if(reuse('damage'))damage.arrange?.(layout.panels)
  const panes=new T.Scene()
  panes.add(glass.group)
  scene.add(cabin,fixtures.group,damage.group)
  const illuminate=sceneLights(scene,width)
  const reflective=cabin.children.length>0
  // A projector supplies the practical lights only. Discard the virtual
  // wall's base paint, room fill and key light on the physical wall.
  const projectLights=config.wallLight && mode!=='wall' && mode!=='view'
  const spill=projectLights?wallSpill(scene,layout,fixtures):null
  function draw(renderer,game,time,c,reduced,cue,clock) {
    const local=localDamage(c,game,time)
    const power=illuminate(game,time,c,reduced,local,cue,clock)
    fixtures.update(power)
    glass.update(renderer,c,local,power)
    damage.update(c,local,power)
    renderer.clearDepth()
    if(mask)renderer.render(mask,camera)
    if(glass.group.visible)renderer.render(panes,camera)
    // Reuse the optical pass's framebuffer texture once its last shard
    // has been drawn. Exclude everything hidden behind the physical wall.
    if(reflective)light.sample(glass.capture(renderer))
    renderer.toneMappingExposure=.95
    if(spill) {
      spill()
      camera.layers.set(1)
      renderer.render(scene,camera)
      camera.layers.set(0)
    }
    renderer.render(scene,camera)
  }
  return {draw,keys,cabin,fixtures,damage,dispose(){glass.dispose();release(scene,mask,panes)}}
}

function aim(camera,view,aspect) {
  const {vertical,crop}=view
  camera.fov=vertical
  camera.aspect=aspect
  if(crop)camera.setViewOffset(aspect,1,crop.left*aspect,crop.top,crop.ratio*aspect,crop.ratio)
  else camera.clearViewOffset()
}

export function createWindowRenderer(canvas) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,stencil:true,powerPreference:'high-performance'})
  renderer.autoClear=false
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.toneMapping=T.ACESFilmicToneMapping
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(60,16/9,.1,700)
  const sector=exterior(scene,camera)
  const shield=createShield()
  const field=new T.Scene()
  field.add(shield.mesh)
  const light=windowLight()
  const testClock=calibrationClock()
  let stage,retired,signature,view,lastScene,lastObjects,lastTime=-Infinity
  function configure(state,w,h) {
    const c=state.screen.config
    const quality=c.quality!=='auto'?c.quality:state.settings.quality
    const low=quality==='low'
    const cap=low?960:quality==='high'?3840:1920
    const aspect=w/h
    const scale=Math.min(devicePixelRatio,cap/w,cap*.75/h)
    const width=Math.max(1,Math.round(w*scale)),height=Math.max(1,Math.round(h*scale))
    if(canvas.width!==width || canvas.height!==height)renderer.setSize(width,height,false)
    const layout=screenLayout(c,aspect)
    const id=JSON.stringify([layout,c.mode,c.wallLight,quality])
    if(signature!==id){
      const next=bulkhead(layout,c,quality,light,stage)
      // Let the next draw claim existing shader programs before their last
      // reference disappears. Keep at most one old stage between frames.
      if(retired)stage.dispose()
      else retired=stage
      stage=next
      signature=id
    }
    view=screenCamera(c,aspect)
    aim(camera,view,aspect)
    return {layout,low}
  }
  function draw(state,dt,age,extra,reduced) {
    const {screen}=state
    const c=screen.config
    const testing=sceneTest(screen.test)
    const sceneKey=[state.selected,!!state.game,state.replay?.revision,testing?screen.test:''].join('/')
    const game=displayGame(state,age)
    const time=game.time+(testing?0:extra)
    const clock=testClock(testing,game,dt,reduced)
    const change=sceneKey!==lastScene || time+.25<lastTime
    if(change)sector.reset()
    // The host sends a new objects array per packet, also on paused edits.
    // Between packets only transforms and transients need interpolation.
    if(change || game.objects!==lastObjects)sector.sync(game)
    lastObjects=game.objects
    lastScene=sceneKey
    lastTime=time
    sector.draw(game,dt,time,time,T.MathUtils.degToRad(view.pitch),view.yaw,reduced)
    renderer.toneMappingExposure=1.07
    renderer.clear()
    renderer.render(scene,camera)

    // Only light that has passed through the ship's shield reaches the
    // observer. The exterior and the field share the same off-axis crop.
    const cue=shieldCue(game,time,reduced,view.yaw)
    if(cue) {
      shield.update(renderer,cue,time,false,view.crop)
      renderer.clearDepth()
      renderer.render(field,camera)
    }
    stage.draw(renderer,game,time,c,reduced,cue,clock)
    if(retired){
      retired.dispose()
      retired=null
    }
    return clock?.coasting
  }
  return {configure,draw}
}

export function createReceiver(canvas,overlay,onError) {
  const output=createWindowRenderer(canvas)
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  let state,lastMs=-Infinity,received,frame,changed=true,low,lastConfig,disabled=false
  let settleUntil=0
  const frameLoop=ms=>{
    frame=null
    if(disabled || !state || document.hidden)return
    const {screen,settings,status,replay}=state
    const {config,test}=screen
    const dark=config.blank && test==='off'
    canvas.hidden=dark
    if(dark){
      overlay.hidden=true
      return
    }
    const elapsed=(ms-received)*.001
    const since=Math.max(0,ms-lastMs)
    const reduced=settings.reduced || config.reduced || motion.matches
    const advance=status==='running' && !replay?.hold && state.game
    if(changed || advance || (sceneTest(test) && test!=='repaired'))settleUntil=ms+700
    try {
      if(changed) {
        const view=output.configure(state,Math.max(1,innerWidth),Math.max(1,innerHeight))
        low=view.low
        alignmentCard(overlay,state,view.layout)
        changed=false
      }
      // Receiver time never advances gameplay. Paused missions and replay
      // holds stay still, but the alignment tests run on their own clock.
      if(since>=1000/(low?24:30)-1) {
        const coasting=output.draw(state,Math.min(.1,since*.001),Math.max(0,screen.testAge+elapsed),
          advance?Math.min(.125,Math.max(0,elapsed)):0,reduced)
        if(coasting)settleUntil=ms+100
        lastMs=ms
      }
    } catch(error) {
      disabled=true
      onError(error)
      return
    }
    // Let camera interpolation settle. In a paused room the next packet,
    // resize or edit wakes the display without a continuous GPU workload.
    if(ms<settleUntil || ms!==lastMs)start()
  }
  function start(){
    if(!frame && state && !document.hidden && !disabled)frame=requestAnimationFrame(frameLoop)
  }
  function update(next){
    state=next
    if(!state)return
    received=performance.now()
    const {config,test,name}=state.screen
    const key=JSON.stringify([config,test,name,state.settings.quality])
    if(key!==lastConfig) {changed=true;lastConfig=key}
    start()
  }
  window.addEventListener('resize',()=>{changed=true;start()})
  document.addEventListener('visibilitychange',start)
  canvas.addEventListener('webglcontextrestored',()=>location.reload())
  return {update}
}
