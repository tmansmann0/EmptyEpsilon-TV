import * as T from 'three'
import {lossClock} from '../../ship-loss.js'
import {screenLayout,screenCamera} from '../../screens.js'
import {exterior} from '../exterior.js'
import {changedObserver} from '../flight.js'
import {driveEffects} from '../drive-effects.js'
import {resolutionBudget} from '../quality.js'
import {createShield,shieldCue} from '../shield.js'
import {buildCabin} from './cabin.js'
import {wallSpill} from './light-spill.js'
import {buildFixtures} from './fixtures.js'
import {calibrationClock} from './beacon-drive.js'
import {buildMask,buildGlass} from './glass.js'
import {windowLight,sceneLights} from './lighting.js'
import {sceneTest,exteriorGame,displayGame,calibrationLayer,localDamage} from './state.js'
import {calibrationCues,calibrationPlayhead,impactPitch} from './calibration.js'
import {buildFailures} from './failures.js'
import {alignmentCard} from './alignment.js'
import {launchBlend} from './launch.js'
import {windowInspection} from '../hangar/inspection-light.js'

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

function bulkhead(layout,config,quality,light,previous,wake) {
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
  const inspection=windowInspection(layout,wake)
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
  let prepared=false
  function prepare(renderer,c){
    if(prepared)return
    prepared=true
    // A shader compile alone doesn't upload the meshes, morph targets,
    // or volume textures. Exercise the actual pipelines in one pixel
    // before the normal exterior clear. Nothing here reaches the display.
    const panels=displayGame({screen:{test:'panels',config:c}},.83)
    const power={time:panels.time,alarm:0,bus:1,reduced:false}
    damage.update(c,localDamage(c,panels,panels.time),power)
    renderer.setScissor(0,0,1,1)
    renderer.setScissorTest(true)
    renderer.render(scene,camera)
    if(c.cracks){
      const game=displayGame({screen:{test:'damage',config:c}},calibrationCues.damage.restoreAt)
      glass.update(null,c,localDamage(c,game,game.time),power)
      renderer.render(panes,camera)
    }
    renderer.setScissorTest(false)
  }
  function draw(renderer,game,time,c,reduced,cue,clock) {
    const local=localDamage(c,game,time)
    const power=illuminate(game,time,c,reduced,local,cue,clock)
    fixtures.update(power)
    inspection.draw(renderer,game,time,c,reduced,local)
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
  return {draw,prepare,keys,cabin,fixtures,damage,dispose(){inspection.dispose();glass.dispose();release(scene,mask,panes)}}
}

function aim(camera,view,aspect) {
  const {vertical,crop}=view
  camera.fov=vertical
  camera.aspect=aspect
  if(crop)camera.setViewOffset(aspect,1,crop.left*aspect,crop.top,crop.ratio*aspect,crop.ratio)
  else camera.clearViewOffset()
}

const qualityOf=state=>state.screen.config.quality==='auto'?state.settings.quality:state.screen.config.quality

export function createWindowRenderer(canvas,wake) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,stencil:true,powerPreference:'high-performance'})
  renderer.autoClear=false
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.toneMapping=T.ACESFilmicToneMapping
  const scene=new T.Scene()
  scene.userData.wake=wake
  const camera=new T.PerspectiveCamera(60,16/9,.1,700)
  const sector=exterior(scene,camera,{porthole:true})
  const drive=driveEffects(renderer)
  const shield=createShield()
  let shieldReady=false
  const field=new T.Scene()
  field.add(shield.mesh)
  const light=windowLight()
  let testClock=calibrationClock(),playhead=calibrationPlayhead(),layer=calibrationLayer()
  const launch=launchBlend()
  const finishLoss=lossClock()
  let stage,retired,signature,view,lastScene,lastGame,lastPlayer,lastTime=-Infinity,lowDetail=false
  function clear() {
    launch.clear()
    sector.reset()
    testClock=calibrationClock()
    playhead=calibrationPlayhead()
    layer=calibrationLayer()
    lastGame=lastPlayer=lastScene=null
    lastTime=-Infinity
  }
  function configure(state,w,h,autoCap=1920) {
    const c=state.screen.config
    const quality=qualityOf(state)
    const low=quality==='low'
    const cap=low?960:quality==='high'?3840:quality==='auto'?autoCap:1920
    lowDetail=cap<=960
    const aspect=w/h
    const scale=Math.min(devicePixelRatio,cap/w,cap*.75/h)
    const width=Math.max(1,Math.round(w*scale)),height=Math.max(1,Math.round(h*scale))
    camera.userData.outputHeight=quality==='auto'?
      Math.round(h*Math.min(devicePixelRatio,3840/w,2880/h)):height
    if(canvas.width!==width || canvas.height!==height)renderer.setSize(width,height,false)
    const layout=screenLayout(c,aspect)
    const id=JSON.stringify([layout,c.mode,c.wallLight,quality])
    if(signature!==id){
      const next=bulkhead(layout,c,quality,light,stage,wake)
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
    // Tests affect the glass and fittings only. Never retime the fleet,
    // clear its interpolation history or reload the sky on a test switch.
    const outside=exteriorGame(state)
    const flightTime=outside.time+extra
    const sceneKey=[state.selected,!!state.game,state.game?.player?.id,state.replay?.revision].join('/')
    const game=layer(displayGame(state,playhead(screen.test,age,dt)),dt,reduced)
    const testing=game!==outside
    const tail=finishLoss(state,dt,reduced)
    const time=testing?game.time:flightTime+tail
    const clock=testClock(testing,game,dt,reduced,time)
    if(screen.test==='damage' && !reduced && !shieldReady){
      shield.prepare(renderer)
      shieldReady=true
    }
    if(sceneTest(screen.test) && screen.test!=='alert')stage.prepare(renderer,c)
    const change=sceneKey!==lastScene || flightTime+.25<lastTime || changedObserver(lastGame,state.game)
    if(change) {
      if(lastScene && !lastGame && state.game && !sceneTest(screen.test) && !reduced)launch.capture(renderer,scene,camera)
      else launch.clear()
    }
    if(change)sector.reset()
    // Delta frames can reuse an unchanged objects array while missiles
    // and effects change. Only camera-only samples can skip the scene.
    if(change || (!state.poseOnly && state.game!==lastGame))sector.sync(outside,state.relayed)
    else if(state.poseOnly && outside.player!==lastPlayer)sector.syncPilot(outside)
    lastGame=state.game
    lastPlayer=outside.player
    lastScene=sceneKey
    lastTime=flightTime
    const pitch=T.MathUtils.degToRad(view.pitch)+(testing&&!reduced?impactPitch(game):0)
    sector.draw(outside,dt,flightTime,flightTime,pitch,view.yaw,reduced,{
      eye:view.eye,low:lowDetail,still:state.status!=='running' || state.replay?.hold
    })
    renderer.toneMappingExposure=1.07
    renderer.clear()
    renderer.render(scene,camera)
    if(outside.classic && !reduced && !lowDetail)drive.draw(outside.player,flightTime,view.crop)
    const launching=launch.draw(renderer,camera,dt,scene.userData.skyPending)

    // Only light that has passed through the ship's shield reaches the
    // observer. The exterior and the field share the same off-axis crop.
    const cue=shieldCue(game,time,reduced,view.yaw,camera)
    if(cue && game.calibration==='settling'){
      cue.energy*=game.previewLevel
      cue.bounce*=game.previewLevel
    }
    if(cue) {
      shield.update(renderer,cue,time,false,view.crop)
      renderer.clearDepth()
      renderer.render(field,camera)
      // The shader spans the whole bank. A lamp illuminating the local
      // frame, however, is positioned relative to this display's crop.
      if (view.crop) {
        const {left,top,ratio}=view.crop
        cue.x=(cue.x+1-2*left)/ratio-1
        cue.y=1-(1-cue.y-2*top)/ratio
      }
    }
    stage.draw(renderer,game,time,c,reduced,cue,clock)
    if(retired){
      retired.dispose()
      retired=null
    }
    return launching || clock?.coasting || tail>0 && tail<4
  }
  return {configure,draw,clear}
}

export function createReceiver(canvas,overlay,onError) {
  const output=createWindowRenderer(canvas,()=>{next=0;start()})
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const budget=resolutionBudget()
  let state,lastMs=-Infinity,received,frame,changed=true,low,lastConfig,disabled=false
  let settleUntil=0,next=0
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
    const animated=sceneTest(test) && test!=='repaired'
    if(changed || advance || animated)settleUntil=ms+700
    try {
      // Count actual rendered frames only. Resizing the drawing buffer
      // preserves the physical calibration, motor coast and pane damage.
      const adapt=(animated || (advance && test==='off')) && qualityOf(state)==='auto'
      if(changed || !adapt)budget.reset()
      if(changed || (adapt && ms>=next-2 && budget.observe(since))) {
        const view=output.configure(state,Math.max(1,innerWidth),Math.max(1,innerHeight),budget.width())
        low=view.low
        alignmentCard(overlay,state,view.layout)
        next=0
        changed=false
      }
      // Receiver time never advances gameplay. Paused missions and replay
      // holds stay still, but the alignment tests run on their own clock.
      // Follow display deadlines, rather than dropping a whole refresh
      // whenever WebKit reports 32 ms for a pair of 60 Hz frames.
      if(ms>=next-2) {
        const period=1000/(low?24:30)
        next=Math.max(next+period,ms+period*.5)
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
    if(!state) {
      output.clear()
      lastConfig=null
      return
    }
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
