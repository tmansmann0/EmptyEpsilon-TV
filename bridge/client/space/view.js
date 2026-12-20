import * as T from 'three'
import { createModel } from './models.js'
import { sky } from './sky.js'
import { effects } from './effects.js'
import { viewscreen } from './viewscreen.js'

const rad=T.MathUtils.degToRad
const vec=(...args)=>new T.Vector3(...args)
const bearing=(from,to,f)=>from+(((to-from)%360+540)%360-180)*f
const sizes={crown:6.4,hearthline:3.6,lantern:2.8,patrol:1.6,collector:4.2}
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
  const background=sky(scene,camera)
  const fx=effects(scene,background.glow)
  const surround=viewscreen()
  const hero=createModel('epsilon')
  const contacts=new Map()
  const facing=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(vec(-1,.6,-1.02),vec(),vec(0,1,0))).invert()
  const tilt=new T.Quaternion()
  scene.add(hero)
  let state,received,prev=0,lastDraw=-Infinity,hdg,now=0,backendMode,driver,loading=false,dirty=true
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
  function spawn(o) {
    const mesh=o.kind==='asteroid'
      ? new T.Mesh(new T.DodecahedronGeometry(.45,1),new T.MeshStandardMaterial({color:0x68656d,flatShading:true}))
      : createModel(o.model)
    mesh.scale.setScalar(sizes[o.model]||2)
    mesh.position.set(o.x,0,-o.y)
    scene.add(mesh)
    contacts.set(o.id,{mesh,heading:o.heading,model:o.model})
  }
  function sync(game) {
    const objects=game?.objects.filter(o=>o.kind!=='planet') || []
    for (const [key,{mesh,model}] of contacts) {
      if (objects.some(o=>o.id===key && o.model===model)) continue
      scene.remove(mesh)
      if (mesh.isMesh) { mesh.geometry.dispose(); mesh.material.dispose() }
      contacts.delete(key)
    }
    for (const o of objects) {
      if (!contacts.has(o.id)) spawn(o)
    }
  }
  const destination=vec()
  const fit=new T.Vector3()
  function flight(game,dt,elapsed) {
    const p=game.player, f=1-Math.exp(-dt*18)
    hdg=hdg==null?p.heading:bearing(hdg,p.heading,f)
    const jitter=game.events.findLast(e=>e.to.id==='player' && e.type==='impact')
    const shake=jitter && !reduced.matches && !state.settings.reduced?Math.max(0,1-(elapsed-jitter.time)*2.8):0
    camera.position.set(p.x,.12,-p.y)
    const pitch=state.settings.frame?-.05:.008
    camera.rotation.set(pitch+Math.sin(elapsed*59)*.016*shake,-rad(hdg)+(game.view==='rear'?Math.PI:0),
      Math.sin(elapsed*24)*.01*shake,'YXZ')
    camera.updateMatrixWorld()

    for (const o of game.objects) {
      if (o.kind==='planet') continue
      const c=contacts.get(o.id)
      const {mesh}=c
      destination.set(o.x,0,-o.y)
      mesh.position.lerp(destination,f)
      c.heading=bearing(c.heading,o.heading,f)
      mesh.rotation.y=-rad(c.heading)
      if (o.model==='collector') mesh.rotation.z=elapsed*.14
    }
  }
  function lobby() {
    hdg=undefined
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
    canvas.style.visibility=obscured?'hidden':'visible'
    const cap=settings.quality==='low'||!game||obscured?30:60
    if (ms-prev<1000/cap-1) return
    const deltaMs=ms-prev
    const dt=Math.min(.1,deltaMs/1000)
    prev=ms
    if (status!=='paused') now+=dt
    if (dirty) resize()
    const time=game?game.time+(status==='running'?Math.min(.125,(ms-received)/1000):0):0
    if (obscured) {
      lastDraw=-Infinity
      surround(canvas,game,settings,ms,time,reduced.matches || settings.reduced)
      return
    }
    hero.visible=!game
    const fov=game?(settings.frame?61:57):37
    if (camera.fov!==fov) { camera.fov=fov; camera.updateProjectionMatrix() }
    if (game) flight(game,dt,time)
    else lobby()
    background.update(game,dt,now)
    fx(game,time)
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
    state=snapshot
    received=performance.now()
    sync(state.game)
  }
}
