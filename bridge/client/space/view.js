import * as T from 'three'
import { createModel } from './models.js'
import { exterior } from './exterior.js'
import { viewscreen } from './viewscreen.js'

const rad=T.MathUtils.degToRad
const vec=(...args)=>new T.Vector3(...args)
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)')

async function backend(canvas,scene,camera,mode) {
  if (mode==='fsr2' && navigator.gpu) {
    const {fsrView}=await import('./fsr2-view.js')
    return fsrView(canvas,scene,camera)
  }
  camera.coordinateSystem=T.WebGLCoordinateSystem
  camera.updateProjectionMatrix()
  const renderer=new T.WebGLRenderer({canvas,antialias:mode!=='low',alpha:false,powerPreference:'high-performance'})
  canvas.dataset.backend='webgl'
  return {renderer,draw:()=>renderer.render(scene,camera),dispose:()=>renderer.dispose()}
}

export async function createView(canvas) {
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(50,1,.1,700)
  const sector=exterior(scene,camera)
  const surround=viewscreen()
  const hero=createModel('epsilon')
  const facing=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(vec(-1,.6,-1.02),vec(),vec(0,1,0))).invert()
  const tilt=new T.Quaternion()
  scene.add(hero)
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
    backendMode=mode
    if (driver) {
      driver.dispose()
      driver=null
      replace()
    }
    try {
      driver=await backend(canvas,scene,camera,mode)
      if (mode==='fsr2' && canvas.dataset.backend==='webgl') warn('WebGPU unavailable. Using WebGL.')
    } catch (error) {
      if (mode!=='fsr2') {
        console.warn('Graphics unavailable',error)
        canvas.style.background='url(/assets/nebula.webp) center/cover'
        return
      }
      console.warn(error)
      warn('FSR 2 unavailable. Using WebGL.')
      replace()
      driver=await backend(canvas,scene,camera,'auto')
    }
    driver.renderer.toneMapping=T.ACESFilmicToneMapping
    driver.renderer.toneMappingExposure=1.07
    dirty=true
    loading=false
  }
  function resize() {
    const w=canvas.clientWidth,h=canvas.clientHeight
    camera.aspect=w/h
    camera.updateProjectionMatrix()
    const cap=backendMode==='low'?960:backendMode==='high'?3840:1920
    driver.renderer.setPixelRatio(Math.min(devicePixelRatio,cap/w,cap*.75/h))
    driver.renderer.setSize(w,h,false)
    dirty=false
  }
  window.addEventListener('resize',()=>{dirty=true})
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
    const obscured=game && (game.hail?.onScreen || game.view==='tactical')
    const visible=obscured?'hidden':'visible'
    if (canvas.style.visibility!==visible) canvas.style.visibility=visible
    const cap=settings.quality==='low'||!game||obscured?30:60
    if (ms-prev<1000/cap-2) return
    const deltaMs=ms-prev
    const dt=Math.min(.1,deltaMs/1000)
    prev=ms
    if (status!=='paused') now+=dt
    if (dirty) resize()
    const time=game?game.time+(status==='running'&&!state.replay?.hold?Math.min(.125,(ms-received)/1000):0):0
    if (obscured) {
      lastDraw=-Infinity
      surround(canvas,game,settings,ms,time,reduced.matches || settings.reduced)
      return
    }
    hero.visible=!game
    const fov=game?(settings.frame?61:57):37
    if (camera.fov!==fov) { camera.fov=fov; camera.updateProjectionMatrix() }
    if (!game) lobby()
    sector.draw(game,dt,time,now,settings.frame?-.05:.008,game?.view==='rear'?180:0,
      reduced.matches || settings.reduced)
    try {
      const elapsed=ms-lastDraw
      driver.draw(Number.isFinite(elapsed)?elapsed:1000,game?[state.selected,game.view,fov].join('/'):'lobby')
      lastDraw=ms
      surround(canvas,game,settings,ms,time,reduced.matches || settings.reduced)
    } catch (error) {
      console.warn('Graphics backend failed',error)
      if (canvas.dataset.backend.startsWith('webgpu')) {
        void prepare('auto').then(()=>{backendMode=settings.quality})
      } else loading=true
    }
  }
  requestAnimationFrame(frame)
  return snapshot=>{
    if(state?.replay?.revision!==snapshot.replay?.revision ||
      (state?.game && (!snapshot.game || snapshot.game.time<state.game.time)))sector.reset()
    state=snapshot
    received=performance.now()
    sector.sync(state.game)
  }
}
