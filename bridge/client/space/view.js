import {lossClock} from '../ship-loss.js'
import { driveEffects } from './drive-effects.js'
import { projectionKey, projectorPowered } from './projection.js'
import * as T from 'three'
import { createModel } from './models.js'
import { exterior } from './exterior.js'
import { changedObserver } from './flight.js'
import { viewscreen } from './viewscreen.js'
import { resolutionBudget } from './quality.js'
import { startRenderStats } from './render-stats.js'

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
  }}
}

export async function createView(canvas) {
  const stats=startRenderStats()
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(50,1,.1,700)
  const sector=exterior(scene,camera)
  const surround=viewscreen(camera)
  const finishLoss=lossClock()
  const budget=resolutionBudget()
  const hero=createModel('epsilon')
  const facing=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(vec(-1,.6,-1.02),vec(),vec(0,1,0))).invert()
  const tilt=new T.Quaternion()
  scene.add(hero)
  let needsSync=true,wake=true,next=0,settle=0,projecting=false
  scene.userData.wake=()=>{wake=true}
  let state,received,prev=0,lastDraw=-Infinity,now=0,backendMode,driver,loading=false,dirty=true
  const warn=message=>{
    console.warn(message)
    canvas.title=message
  }
  function replace() {
    const node=canvas.cloneNode(false)
    canvas.replaceWith(node)
    canvas=node
  }
  async function prepare(mode) {
    loading=true
    stats.device(performance.now(),'starting')
    backendMode=mode
    if (driver) {
      driver.dispose()
      driver=null
      replace()
    }
    try {
      driver=await backend(canvas,scene,camera,mode,mode!=='low' && (mode!=='auto' || budget.width()>960))
      if (mode==='fsr2' && canvas.dataset.backend==='webgl') warn('WebGPU unavailable. Using WebGL.')
    } catch (error) {
      if (mode!=='fsr2') {
        stats.device(performance.now(),'failed')
        console.warn('Graphics unavailable',error)
        canvas.style.background='url(/assets/nebula.webp) center/cover'
        return
      }
      console.warn(error)
      warn('FSR 2 unavailable. Using WebGL.')
      replace()
      try { driver=await backend(canvas,scene,camera,'auto',true) }
      catch (failure) {
        stats.device(performance.now(),'failed')
        console.warn('Graphics unavailable',failure)
        return
      }
    }
    driver.renderer.toneMapping=T.ACESFilmicToneMapping
    driver.renderer.toneMappingExposure=1.07
    budget.reset()
    lastDraw=-Infinity
    dirty=true
    loading=false
  }
  function resize() {
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight)
    camera.aspect=w/h
    camera.updateProjectionMatrix()
    const cap=backendMode==='low'?960:backendMode==='high'?3840:backendMode==='auto'?budget.width():1920
    driver.renderer.setPixelRatio(Math.min(devicePixelRatio,cap/w,cap*.75/h))
    driver.renderer.setSize(w,h,false)
    stats.device(performance.now(),canvas.dataset.backend,canvas.width,canvas.height)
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
    if (!state || document.hidden || loading) return
    const {game,settings,status}=state
    if (backendMode!==settings.quality) { void prepare(settings.quality); return }
    if (!driver) return
    const projection=projectionKey(game,settings)
    // The physical window always draws straight ahead. Budget both eyes
    // together on Auto when projecting a live camera or a chart.
    const low=settings.quality==='low'||(settings.quality==='auto' && budget.width()<=960)
    // Let the moving edge travel at the display rate. Once the projection
    // locks, a hail or chart can return to its lower refresh budget.
    const cap=!game || low || (!projecting && projection && !projection.includes('/')) ? 30 : 60
    const reduce=reduced.matches||settings.reduced
    const still=game?status!=='running'||state.replay?.hold:reduce
    if (!dirty && !wake && (ms<next-2 || (still && ms>settle))) return
    wake=false
    next=Math.max(next+1000/cap,ms+500/cap)
    if (settings.quality==='auto' && game && !still && Number.isFinite(lastDraw)) {
      if (budget.observe(ms-lastDraw)) {
        // MSAA is a context creation option. Release it once when Auto
        // reaches the low tier, without oscillating between GL contexts.
        if (budget.width()<=960 && driver.antialias) { void prepare('auto'); return }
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
    sector.draw(game,dt,time,now,settings.frame?-.05:game?.classic?0:.008,0,reduce,
      {chase:false,still,low,hud:settings.flightHud&&!projection&&projectorPowered(game)})
    try {
      const elapsed=ms-lastDraw
      driver.draw(Number.isFinite(elapsed)?elapsed:1000,game?[state.selected,game.player.id,fov].join('/'):'lobby')
      if (game?.classic && !low && !reduce) driver.drive?.draw(game.player,time)
      if(game && !still)stats.drawn(performance.now())
      lastDraw=ms
      const tail=finishLoss(state,dt,reduce)
      projecting=surround(canvas,game,settings,ms,time+tail,reduce,budget.width(),projection,still)
      if (projecting || tail>0 && tail<4) settle=ms+130
    } catch (error) {
      console.warn('Graphics backend failed',error)
      if (canvas.dataset.backend.startsWith('webgpu')) {
        void prepare('auto').then(()=>{backendMode=settings.quality})
      } else {
        loading=true
        stats.device(performance.now(),'failed')
      }
    }
  }
  requestAnimationFrame(frame)
  return snapshot=>{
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
    if (driver && snapshot.game) surround.prepare()
    const ms=performance.now()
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
}
