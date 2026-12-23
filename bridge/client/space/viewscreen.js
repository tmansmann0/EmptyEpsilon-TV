import { shipDestroyed } from '../ship-loss.js'
import { forwardBreak } from './forward-break.js'
import { radarView } from '../main-screen.js'
import { projectionDrive, projectionRect, projectionOptics, projectorPowered } from './projection.js'
import { projectedCamera } from './projected-camera.js'
import * as T from 'three'
import { remoteImpact, reception } from '../signal.js'
import { createTube } from './crt.js'
import { createShield, shieldCue } from './shield.js'
import { bridgeBeacons } from './bridge-beacons.js'
import { buildProjectors } from './bridge-projectors.js'
import { lightFrame } from './bridge-lighting.js'
import { buildBulkhead, dressFrame } from './bulkhead.js'
import { buildConsole } from './console.js'
import { powerState, practicals } from './practicals.js'

// Keep just a tiny, low-pass copy of the current feed. In particular, avoid
// reading a full-res frame into JS on the TV. Updating this immediately after
// the scene draw works with both WebGL and the temporal WebGPU backend.
function spill() {
  const image=document.createElement('canvas')
  image.width=64
  image.height=36
  const ctx=image.getContext('2d',{alpha:false})
  const texture=new T.CanvasTexture(image)
  texture.colorSpace=T.SRGBColorSpace
  const picture={value:texture}, brightness={value:1}, mipOffset={value:0}
  let last, sampled=-Infinity
  function sample(source,game,ms,low) {
    if (source?.isTexture) {
      picture.value=source
      mipOffset.value=Math.log2((source.image?.width||832)/64)
      last=source
      return
    }
    picture.value=texture
    mipOffset.value=0
    if (source===last && ms-sampled<(low?300:110)) return
    if (source?.tagName==='IMG' && !source.naturalWidth) return
    ctx.globalAlpha=source===last ? .46 : 1
    if (source) ctx.drawImage(source,0,0,image.width,image.height)
    else {
      ctx.fillStyle=game.hail?.onScreen?'#285346':'#173959'
      ctx.fillRect(0,0,image.width,image.height)
    }
    last=source
    sampled=ms
    texture.needsUpdate=true
  }
  return {sample,picture,brightness,mipOffset,reset(){last=null;picture.value=texture;sampled=-Infinity}}
}

function createStage(quality) {
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'})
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
  const feed=spill()
  // Keep the window's low-resolution reflection available during a lift.
  // No extra copy of the sky is needed once the picture settles.
  feed.sky=spill()
  feed.coverage={value:1}
  const beacons=bridgeBeacons(surround,quality)
  const projectors=buildProjectors(surround,wall)
  const alarm=lightFrame(wall,desk,feed,beacons,projectors)
  const lights=practicals(scene,desk,beacons)
  const tube=createTube(renderer,projectors.point)
  const shield=createShield()
  const glass=forwardBreak(scene)
  scene.add(tube.mesh,shield.mesh)
  // Compile the phosphor pass off the first camera switch. Its quad is
  // normally invisible until the first line has already started opening.
  void renderer.compileAsync(tube.mesh,camera,scene).catch(()=>{})
  let prev=-Infinity,previousView,previousStyle,previousFrame,steady=false,eye,usingEye=false
  function reset() {
    if (usingEye) eye.reset()
    usingEye=false
    glass.clear()
    tube.reset()
    beacons.reset()
    feed.reset()
    feed.sky.reset()
    steady=false
    node.hidden=true
    document.body.classList.remove('tv-feed-ready')
    node.dataset.projection='window'
    prev=-Infinity
  }
  function draw(canvas,game,ms,time,settings,reduced,cue,budget,projection,still) {
    const {quality,frame,projectionStyle}=settings
    const view=projection.id
    const low=quality==='low'||(quality==='auto' && budget<=960)
    const cap=quality==='low'?960:quality==='high'?3840:quality==='auto'?budget:1920
    const scale=Math.min(devicePixelRatio,cap/innerWidth,cap*.75/innerHeight)
    const w=Math.round(innerWidth*scale),h=Math.round(innerHeight*scale)
    const changed=node.hidden || projectionStyle!==previousStyle || frame!==previousFrame || view!==previousView || node.width!==w || node.height!==h
    // Camera feeds share the forward view's cadence. Hails and stable
    // instruments keep their 30 Hz budget even on fast displays.
    if (!changed && !projection.moving && (low || !view.includes('/')) && ms-prev<1000/30-2) return
    const state=powerState(game,time,reduced)
    // A healthy window changes only when we resample the reflected sky.
    // Keep the last composited frame between samples. Damage, lamp pulses,
    // shields and incoming video still update at the full monitor rate.
    const coasting=!reduced && beacons.moving
    const quiet=frame && !coasting && !view && !cue && !state.alarm && !state.fault && !state.hit
    if (quiet && steady && !changed && ms-prev<(low?400:125)) return
    steady=quiet
    if (frame!==previousFrame) {
      beacons.reset()
      feed.reset()
      feed.sky.reset()
    }
    previousStyle=projectionStyle
    previousFrame=frame
    previousView=view
    node.hidden=false
    prev=ms
    if (node.width!==w || node.height!==h) renderer.setSize(w,h,false)
    const signal=reception(state,remoteImpact(game,time,reduced))
    // The small optional flight radar belongs inside the projected image.
    // Wait for its top corner to clear the moving edge before showing it.
    document.body.classList.toggle('tv-feed-ready',view.includes('/') && projection.live && projection.phase>.88)
    const rect=projectionRect(frame)
    let picture
    if (view && view!=='hail' && !radarView(view)) {
      eye ||= projectedCamera(renderer)
      usingEye=true
      picture=eye.render(view,game,settings,ms,time,reduced,still,w*rect.width,h*rect.height)
    } else if (usingEye) {
      eye.reset()
      usingEye=false
    }
    const optics=projectionOptics(projection,projectionStyle,signal)
    const source=tube.update(game,signal,time,reduced,frame,w,h,projection,rect,picture,optics)
    shield.update(renderer,cue,time,frame)
    glass.update(game,time,h,reduced)
    surround.visible=frame
    if (frame) {
      beacons.update(state)
      projectors.update(optics,reduced?0:time)
      alarm.value=state.redLight
      const lift=optics.kind===3
      const coverage=lift ? optics.progress*optics.exposure : Number(projection.phase>.42)
      const projected=source && coverage>0
      feed.coverage.value=projected ? coverage : 1
      if (projected && coverage<1) feed.sky.sample(canvas,game,ms,low)
      feed.sample(projected ? source : canvas,game,ms,low)
    }
    feed.brightness.value=(view ? .65+.35*signal.brightness**1.8 : 1)*(1-.26*state.redLight)
    if (node.dataset.projection!==(view||'window')) node.dataset.projection=view||'window'
    lights(state,frame,cue)
    camera.position.x=state.kick*state.side*.05
    camera.position.y=state.kick*.028
    camera.rotation.z=state.kick*state.side*.0036
    renderer.render(scene,camera)
  }
  return {node,draw,reset}
}

export function viewscreen(windowCamera) {
  let stage,failed=false,active=false
  const drive=projectionDrive()
  function capture(enabled) {
    if (enabled===active) return
    active=enabled
    // The unfiltered feed is only a fallback for machines without WebGL.
    // Keep its source canvases alive, but never let them cover the window.
    document.body.classList.toggle('tv-capture',active)
  }
  function reset() {
    drive.reset()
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
      stage ||= createStage(settings.quality)
      stage.draw(canvas,game,ms,time,settings,reduced,cue,budget,projection,still)
      return projection.moving
    } catch (error) {
      failed=true
      reset()
      document.querySelector('#viewscreen')?.remove()
      console.warn('Bridge surround unavailable',error)
    }
  }
  return Object.assign(draw,{reset,prepare:()=>capture(!failed)})
}
