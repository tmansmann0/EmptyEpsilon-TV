import {lossClock} from '../ship-loss.js'
import { driveEffects } from './drive-effects.js'
import { projectionKey, projectorPowered } from './projection.js'
import * as T from 'three'
import { createModel } from './models.js'
import { exterior } from './exterior.js'
import { changedObserver } from './flight.js'
import { firstBerth } from './hangar/opening.js'
import { viewscreen } from './viewscreen.js'
import { resolutionBudget } from './quality.js'
import { startRenderStats } from './render-stats.js'
import { flatChart, flatTactical, thorDisplayState, thorSampler } from './thor-diagnostics.js'
import { paintTactical } from '../ui/tactical.js'
import { performanceHud } from './performance-hud.js'
import { adaptive, outputSize, inputSize, frameLimit, lowDetail } from '../graphics-settings.js'

const rad=T.MathUtils.degToRad
const vec=(...args)=>new T.Vector3(...args)
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)')

async function backend(canvas,scene,camera,mode,antialias) {
  if (mode==='fsr2' && navigator.gpu) {
    const {fsrView}=await import('./fsr2-view.js')
    const view=await fsrView(canvas,scene,camera)
    camera.coordinateSystem=view.renderer.coordinateSystem
    camera.updateProjectionMatrix()
    return view
  }
  camera.coordinateSystem=T.WebGLCoordinateSystem
  camera.updateProjectionMatrix()
  const renderer=new T.WebGLRenderer({canvas,antialias,alpha:false,powerPreference:'high-performance'})
  canvas.dataset.backend='webgl'
  const drive=driveEffects(renderer)
  return {renderer,antialias,drive,draw:()=>renderer.render(scene,camera),dispose:()=>{
    drive.dispose()
    renderer.dispose()
    // A change to MSAA requires a new context. Repeated tuning should not
    // evict the bridge or portrait contexts while waiting for canvas GC.
    renderer.forceContextLoss()
  }}
}

export async function createView(canvas) {
  const stats=startRenderStats()
  const sample=thorSampler(stats)
  const fault=code=>globalThis.EpsilonDiagnostics?.graphicsFault?.(code)
  if (sample) {
    // Capture attached canvases only. MSAA changes intentionally discard
    // the old GL context after removing its canvas from the document.
    document.addEventListener('webglcontextlost',()=>fault('context-lost'),true)
    document.addEventListener('webglcontextrestored',()=>fault('context-restored'),true)
  }
  let chart,latest
  const hud=performanceHud(stats)
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(50,1,.1,700)
  const opening=firstBerth()
  const sector=exterior(scene,camera)
  const surround=viewscreen(camera,sector.deckScene)
  const finishLoss=lossClock()
  const budget=resolutionBudget()
  const hero=createModel('epsilon')
  const facing=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(vec(-1,.6,-1.02),vec(),vec(0,1,0))).invert()
  const tilt=new T.Quaternion()
  scene.add(hero)
  let needsSync=true,wake=true,next=0,settle=0,projecting=false
  scene.userData.wake=()=>{wake=true}
  let state,received,prev=0,lastDraw=-Infinity,now=0,backendMode,driver,loading=false,dirty=true
  let autoLean=false,staged
  function replacement() {
    const node=canvas.cloneNode(false)
    node.removeAttribute('title')
    node.style.removeProperty('background')
    delete node.dataset.backend
    return node
  }
  async function prepare(mode,fallback=false) {
    loading=true
    stats.device(performance.now(),'starting')
    backendMode=mode
    // Leave the last picture on screen while WebGPU starts and compiles
    // the FSR passes. Swap canvases on a draw, never on a loading frame.
    const target=driver || canvas.dataset.backend || fallback ? replacement() : canvas
    try {
      staged=await backend(target,scene,camera,fallback?'webgl':mode,mode!=='webgl')
      if (mode==='fsr2' && target.dataset.backend==='webgl') {
        fault('fallback')
        target.title='FSR 2 unavailable. Using WebGL.'
        console.warn(target.title)
      }
    } catch (error) {
      if (mode==='fsr2' && !fallback) {
        console.warn(error)
        return prepare(mode,true)
      }
      console.warn('Graphics unavailable',error)
      fault('backend-failed')
      if (!driver || canvas.dataset.backend!=='webgl') {
        driver?.dispose()
        driver=null
        stats.device(performance.now(),'failed')
        canvas.style.background='url(/assets/nebula.webp) center/cover'
      } else dirty=true
    }
    loading=false
  }
  function activate() {
    const target=staged.renderer.domElement
    if (canvas!==target) canvas.replaceWith(target)
    canvas=target
    driver?.dispose()
    driver=staged
    staged=null
    driver.renderer.toneMapping=T.ACESFilmicToneMapping
    driver.renderer.toneMappingExposure=1.07
    budget.reset()
    lastDraw=-Infinity
    next=0
    dirty=true
  }
  function resize() {
    // clientWidth rounds CSS pixels before DPR scaling, which can make
    // the compositor resample an otherwise native fullscreen canvas.
    const rect=canvas.getBoundingClientRect()
    const w=Math.max(1,rect.width),h=Math.max(1,rect.height)
    camera.aspect=w/h
    camera.updateProjectionMatrix()
    const {settings}=state
    const fsr=canvas.dataset.backend==='webgpu-fsr2'
    const output=outputSize(settings,w,h,devicePixelRatio,budget.width())
    // Use the target display density even while automatic scaling or FSR
    // is rendering fewer samples. Resolution changes must not recast a scene.
    camera.userData.outputHeight=outputSize(settings,w,h,devicePixelRatio,3840).height
    const input=inputSize(settings,output.width,output.height,fsr)
    // WebGL scales only the exterior. The separate bridge, CRT and text
    // stay sharp. FSR reconstructs into a full output-sized canvas.
    const size=fsr?output:input
    driver.renderer.setSize(size.width,size.height,false)
    stats.device(performance.now(),canvas.dataset.backend,canvas.width,canvas.height,input,output)
    dirty=false
  }
  window.addEventListener('resize',()=>{dirty=true})
  document.addEventListener('visibilitychange',()=>{
    stats.update(performance.now(),state,document.hidden)
    wake=true
    lastDraw=-Infinity
    budget.reset()
  })
  const fit=new T.Vector3()
  function lobby() {
    camera.position.set(0,0,0)
    camera.rotation.set(0,0,0)
    const t=reduced.matches || state.settings.reduced?0:now
    const portrait=camera.aspect<1
    const v=2*Math.tan(rad(camera.fov/2))
    const dist=Math.max(1.94,4.03/camera.aspect)
    fit.set(portrait?0:.013*camera.aspect*v*dist, (portrait?.235:-.022)*v*dist+.014*Math.sin(t*.51),-dist)
    hero.position.copy(fit)
    hero.quaternion.copy(facing).multiply(tilt.setFromEuler(new T.Euler(.035*Math.sin(t*.13),.13*Math.sin(t*.19),.04*Math.sin(t*.28))))
  }
  function frame(ms) {
    requestAnimationFrame(frame)
    if (!state || document.hidden) return
    if (flatTactical(state)) {
      if (!chart) {
        opening.stop()
        surround.reset()
        projecting=false
        chart=flatChart(stats,paintTactical)
      }
      chart(ms,document.getElementById('tactical-feed'),state,devicePixelRatio)
      hud(state,ms)
      sample?.(ms,state)
      return
    }
    if (chart) {
      chart=null
      stats.device(ms,'starting')
      budget.reset()
      lastDraw=-Infinity
      prev=ms
      next=0
      needsSync=dirty=wake=true
    }
    hud(state,ms)
    sample?.(ms,state)
    if (loading) return
    const {game,settings,status}=state
    const aa=settings.antialias==='on' || (settings.antialias!=='off' && settings.quality!=='low' && !autoLean)
    const mode=settings.quality==='fsr2'?'fsr2':aa?'msaa':'webgl'
    if (backendMode!==mode) {
      // A newer selection superseded this one during asynchronous setup.
      staged?.dispose()
      staged=null
      void prepare(mode)
      return
    }
    if (staged) activate()
    if (!driver) {opening.stop();return}
    if (opening.waiting(ms)) return
    const projection=projectionKey(game,settings)
    // The physical window always draws straight ahead. Budget both eyes
    // together on Auto when projecting a live camera or a chart.
    const low=lowDetail(settings,budget.width())
    // A moving edge uses the full display budget. High keeps the window
    // live at up to 60 Hz even around a locked chart or a hail.
    const cap=frameLimit(settings,budget.width(),game,projection,projecting)
    const reduce=reduced.matches||settings.reduced
    const still=game?status!=='running'||state.replay?.hold:reduce
    if (!opening.active && !dirty && !wake && (ms<next-2 || (still && ms>settle))) return
    wake=false
    next=Math.max(next+1000/cap,ms+500/cap)
    if (!opening.active && adaptive(settings) && game && !still && Number.isFinite(lastDraw)) {
      if (budget.observe(ms-lastDraw)) {
        // MSAA is a context creation option. Release it once when Auto
        // reaches the low tier, without oscillating between GL contexts.
        if (budget.width()<=960 && driver.antialias && settings.antialias!=='on') {
          autoLean=true
          void prepare('webgl')
          return
        }
        dirty=true
      }
    }
    const deltaMs=ms-prev
    const dt=Math.min(.1,deltaMs/1000)
    prev=ms
    if (status!=='paused') now+=dt
    if (dirty) resize()
    const time=game?game.time+(still?0:Math.min(.25,Math.max(0,(ms-received)/1000))):0
    if (needsSync) {
      sector.sync(game)
      needsSync=false
    }
    hero.visible=!game
    const fov=game?(game.classic?60:settings.frame?61:57):37
    if (camera.fov!==fov) { camera.fov=fov; camera.updateProjectionMatrix() }
    if (!game) lobby()
    camera.userData.opening=opening.active
    if(!projection)camera.userData.cover=null
    sector.draw(game,dt,time,now,settings.frame?-.05:game?.classic?0:.008,0,reduce,
      {chase:false,still,low,hud:settings.flightHud&&!projection&&projectorPowered(game)})
    try {
      if(opening.active){
        if(opening.advance(scene,i=>surround.prime(i,game,settings,ms,time,reduce,budget.width())))return
        budget.reset()
        lastDraw=-Infinity
      }
      const elapsed=ms-lastDraw
      driver.draw(Number.isFinite(elapsed)?elapsed:1000,game?[state.selected,game.player.id,fov].join('/'):'lobby',settings)
      if (game?.classic && !low && !reduce) driver.drive?.draw(game.player,time)
      lastDraw=ms
      const tail=finishLoss(state,dt,reduce)
      projecting=surround(canvas,game,settings,ms,time+tail,reduce,budget.width(),projection,still)
      if(game && !still)stats.drawn(performance.now(),cap)
      if (projecting || tail>0 && tail<4) settle=ms+130
    } catch (error) {
      console.warn('Graphics backend failed',error)
      if (canvas.dataset.backend.startsWith('webgpu')) {
        void prepare('fsr2',true)
      } else {
        fault('backend-failed')
        driver.dispose()
        driver=null
        stats.device(performance.now(),'failed')
      }
    }
  }
  requestAnimationFrame(frame)
  function update(raw) {
    latest=raw
    const snapshot=thorDisplayState(raw)
    const before=state?.settings, after=snapshot.settings
    if (before?.quality!==after.quality || before?.resolution!==after.resolution ||
        before?.antialias!==after.antialias || before?.renderScale!==after.renderScale) {
      budget.restart()
      autoLean=false
      dirty=true
    }
    if (before?.fsrPreset!==after.fsrPreset) dirty=true
    if (dirty || before?.frameLimit!==after.frameLimit || before?.fsrSharpness!==after.fsrSharpness) {
      wake=true
      next=0
    }
    const switchShip=state?.selected!==snapshot.selected || changedObserver(state?.game,snapshot.game)
    const reset=switchShip || state?.replay?.revision!==snapshot.replay?.revision ||
      (state?.game && (!snapshot.game || snapshot.game.time<state.game.time))
    if(reset) {
      sector.reset()
      projecting=false
      surround.reset()
    }
    // Hide raw radar/portrait sources before the DOM is reconciled.
    // Otherwise a full-screen frame can flash ahead of the aperture.
    if (driver && snapshot.game && !flatTactical(snapshot)) surround.prepare()
    const ms=performance.now()
    opening.sync(snapshot,switchShip||!state?.game,ms)
    stats.update(ms,snapshot,document.hidden,!!reset)
    if (snapshot.game?.time!==state?.game?.time || snapshot.status!==state?.status) {
      received=ms
      settle=ms+500
    }
    if (projectorPowered(state?.game)!==projectorPowered(snapshot.game) ||
        switchShip || state?.status!==snapshot.status || state?.game?.view!==snapshot.game?.view ||
        state?.game?.camera!==snapshot.game?.camera || state?.settings.camera!==snapshot.settings.camera || state?.settings.frame!==snapshot.settings.frame ||
        state?.settings.projectionStyle!==snapshot.settings.projectionStyle ||
        state?.settings.reduced!==snapshot.settings.reduced || state?.settings.flightHud!==snapshot.settings.flightHud ||
        state?.replay?.revision!==snapshot.replay?.revision || !!state?.game?.hail?.onScreen!==!!snapshot.game?.hail?.onScreen) {
      wake=true
      settle=ms+825
      lastDraw=-Infinity
    }
    state=snapshot
    needsSync=true
  }
  if (sample) window.addEventListener('thor-compare',()=>{if(latest)update(latest)})
  return update
}
