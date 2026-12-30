import {handheldDeck} from './mobile-graphics.js'
import { shipDestroyed } from '../ship-loss.js'
import { lowDetail, outputSize } from '../graphics-settings.js'
import { forwardBreak } from './forward-break.js'
import { projectionDrive, projectionRect, projectionOptics, projectorPowered } from './projection.js'
import { projectionSpill } from './projection-spill.js'
import { deckPreparation } from './hangar/prepare.js'
import { projectionFeeds } from './projection-feeds.js'
import { feedReady } from './crt.js'
import * as T from 'three'
import { remoteImpact, reception } from '../signal.js'
import { createShield, shieldCue } from './shield.js'
import { bridgeBeacons } from './bridge-beacons.js'
import { buildProjectors } from './bridge-projectors.js'
import { lightFrame } from './bridge-lighting.js'
import { buildBulkhead, dressFrame } from './bulkhead.js'
import { buildConsole } from './console.js'
import { powerState, practicals } from './practicals.js'

function createStage(quality,deckScene) {
  const renderer=new T.WebGLRenderer({alpha:true,antialias:!handheldDeck,powerPreference:'high-performance'})
  const node=renderer.domElement
  node.style.removeProperty('display')
  node.id='viewscreen'
  node.setAttribute('aria-hidden','true')
  document.body.append(node)
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=.95
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(T.MathUtils.radToDeg(2*Math.atan(4.5/18)),16/9,1,30)
  camera.position.z=18
  const desk=buildConsole()
  const wall=buildBulkhead()
  dressFrame(wall,desk)
  const surround=new T.Group()
  surround.add(wall,desk)
  scene.add(surround)
  const beacons=bridgeBeacons(surround,quality)
  const projectors=buildProjectors(surround,wall)
  const feeds=projectionFeeds(renderer,projectors.point,deckScene)
  const feed=projectionSpill(feeds.meshes,handheldDeck)
  const alarm=lightFrame(wall,desk,feed,beacons,projectors)
  const lights=practicals(scene,desk,beacons)
  const shield=createShield()
  const glass=forwardBreak(scene)
  scene.add(...feeds.meshes,shield.mesh)
  // Compile the phosphor pass off the first camera switch. Its quad is
  // normally invisible until the first line has already started opening.
  void renderer.compileAsync(feeds.meshes[0],camera,scene).catch(()=>{})
  void renderer.compileAsync(projectors.dome.group,camera,scene).catch(()=>{})
  let prev=-Infinity,previousView,previousStyle,previousFrame,steady=false,wasMoving=false
  let previousLight
  let queue,warmFailed=false,primed=false,cover=null
  // A parked start has no approach to amortize upload across. Give each
  // lens one frame behind the loading panel in the projector's GL context.
  const lenses=['left','right','workshop','concourse','deck','target','rear']
  function prime(i,game,settings,ms,time,reduced,budget) {
    if(warmFailed)return false
    primed=true
    if(i>=lenses.length)return false
    const size=outputSize(settings,innerWidth,innerHeight,devicePixelRatio,budget)
    const rect=projectionRect(settings.frame)
    feeds.prime(i,'bridge/'+lenses[i],game,settings,ms,time,reduced,size.width*rect.width,size.height*rect.height)
    return true
  }
  function prepare(game) {
    // A second GL context must not upload a complete copy of the deck
    // for cameras that the handheld pilot may never open.
    if(handheldDeck)return
    if(!game.player.berth)primed=false
    if(!deckScene?.prepare||warmFailed||primed)return
    try {
      if(!queue&&game.player.berth)queue=deckPreparation(renderer)
      if(queue)deckScene.prepare(queue,game)
    } catch(error) {
      // Preloading must never interrupt the forward window.
      warmFailed=true
      queue?.cancel()
      queue=null
      console.warn('Could not preload dock cameras',error)
    }
  }
  function reset() {
    queue?.cancel()
    queue=null
    wasMoving=primed=false
    cover=null
    glass.clear()
    feeds.reset()
    beacons.reset()
    feed.reset()
    steady=false
    node.hidden=true
    document.body.classList.remove('tv-feed-ready')
    node.dataset.projection='window'
    prev=-Infinity
  }
  function draw(canvas,game,ms,time,settings,reduced,cue,budget,projection,still) {
    const {frame,projectionStyle}=settings
    const view=projection.id
    const low=lowDetail(settings,budget)
    const {width:w,height:h}=outputSize(settings,innerWidth,innerHeight,devicePixelRatio,budget)
    const changed=node.hidden || wasMoving || projectionStyle!==previousStyle || frame!==previousFrame || view!==previousView || node.width!==w || node.height!==h
    const cadence=view && settings.quality==='high'?60:30
    if (!changed && !projection.moving && !view.includes('/') && ms-prev<1000/cadence-2) return
    const state=powerState(game,time,reduced)
    // A healthy window changes only when we resample the reflected sky.
    // Keep the last composited frame between samples. Damage, lamp pulses,
    // shields and incoming video still update at the full monitor rate.
    const coasting=!reduced && beacons.moving
    const quiet=frame && !coasting && !view && !cue && !state.alarm && !state.fault && !state.hit
    // Android stalls the forward WebGL context when the trim samples its
    // image every eighth refresh. Hold a real reflection between changes
    // in the scene. The forward view and animated effects remain live.
    const light=handheldDeck ? [game.player.id,game.player.berth?.host,state.warp,
      game.hail?.onScreen?2:game.hail?1:0,reduced].join('/') : null
    if (quiet && steady && !changed &&
        (handheldDeck ? previousLight===light : ms-prev<(low?400:125))) return
    previousLight=light
    steady=quiet
    if (frame!==previousFrame) {
      beacons.reset()
      feed.reset()
    }
    wasMoving=projection.moving
    previousStyle=projectionStyle
    previousFrame=frame
    previousView=view
    node.hidden=false
    prev=ms
    if (node.width!==w || node.height!==h) renderer.setSize(w,h,false)
    const signal=reception(state,remoteImpact(game,time,reduced))
    // The small optional flight radar belongs inside the projected image.
    // Wait for its top corner to clear the moving edge before showing it.
    document.body.classList.toggle('tv-feed-ready',view.includes('/') && projection.live && projection.phase>.88 && !projection.exchange?.waiting)
    const rect=projectionRect(frame)
    // Only the fully settled interior has negligible light coming through
    // from behind it. Never include the feathered edge, dropout or a fade.
    cover=projection.phase===1 && !projection.exchange?.waiting &&
      signal.brightness>=.92 && !signal.stress && !state.fault ? rect : null
    const optics=projectionOptics(projection,projectionStyle,signal)
    feeds.draw(game,signal,settings,ms,time,reduced,still,w,h,projection,rect,optics)
    shield.update(renderer,cue,time,frame)
    glass.update(game,time,h,reduced)
    surround.visible=frame
    if (frame) {
      beacons.update(state)
      projectors.update(optics,reduced?0:time)
      alarm.value=state.redLight
      feed.update(renderer,canvas,ms,low,projection,light)
    }
    feed.uniforms.uBrightness.value=(view ? .65+.35*signal.brightness**1.8 : 1)*(1-.26*state.redLight)
    if (node.dataset.projection!==(view||'window')) node.dataset.projection=view||'window'
    lights(state,frame,cue)
    camera.position.x=state.kick*state.side*.05
    camera.position.y=state.kick*.028
    camera.rotation.z=state.kick*state.side*.0036
    renderer.render(scene,camera)
  }
  return {node,draw,reset,prepare,prime,get cover(){return cover}}
}

export function viewscreen(windowCamera,deckScene) {
  let stage,failed=false,active=false
  const drive=projectionDrive(feedReady)
  function capture(enabled) {
    if (enabled===active) return
    active=enabled
    // The unfiltered feed is only a fallback for machines without WebGL.
    // Keep its source canvases alive, but never let them cover the window.
    document.body.classList.toggle('tv-capture',active)
  }
  function reset() {
    drive.reset()
    windowCamera.userData.cover=null
    stage?.reset()
    capture(false)
  }
  function draw(canvas,game,settings,ms,time,reduced,budget,channel,still) {
    if (!game || failed) return reset()
    // There's no powered hardware to run a closing animation in a blackout.
    const projection=drive.step(channel,ms,reduced || !projectorPowered(game),settings.projectionStyle)
    const cue=shieldCue(game,time,reduced,0,windowCamera)
    capture(true)
    if (!settings.frame && !projection.id && !cue && !shipDestroyed(game)) {
      if (stage && !stage.node.hidden) stage.reset()
      return false
    }
    try {
      stage ||= createStage(settings.quality,deckScene)
      stage.draw(canvas,game,ms,time,settings,reduced,cue,budget,projection,still)
      windowCamera.userData.cover=stage.cover
      if(!projection.id&&!still)stage.prepare(game)
      return projection.moving
    } catch (error) {
      failed=true
      reset()
      document.querySelector('#viewscreen')?.remove()
      console.warn('Bridge surround unavailable',error)
    }
  }
  function prime(i,game,settings,ms,time,reduced,budget){
    if(handheldDeck||failed||windowCamera.coordinateSystem!==T.WebGLCoordinateSystem)return false
    try{
      if(!stage){
        stage=createStage(settings.quality,deckScene)
        stage.node.hidden=true
      }
      return stage.prime(i,game,settings,ms,time,reduced,budget)
    }catch(error){
      console.warn('Dock camera preparation skipped',error)
      return false
    }
  }
  return Object.assign(draw,{reset,prime,prepare:()=>capture(!failed)})
}
