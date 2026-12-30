// Loaded only by a single-screen fighter pilot. Keep the radio, radar and
// flight controls independent of WebGL availability and model downloads.
import * as T from 'three'
import {exterior} from './exterior.js'
import {defaultStation} from '../screen-eye.js'

const eye={...defaultStation('forward'),eyeUp:10}
export function nearbyScene(game) {
  const p=game.player
  const priority=o=>o.id===game.target || o.id===p.docked || o.id===p.berth?.host ? -1 :
    Math.hypot(o.x-p.x,o.y-p.y) / Math.max(1,o.radius||0)
  // Retain the original radar list. Only the forward camera has a draw budget.
  const visible=game.objects.filter(o=>!o.outOfRange && o.hull!==0 && !o.internalDocked)
  const objects=visible.length<=24?visible:visible.sort((a,b)=>priority(a)-priority(b)).slice(0,24)
  return {...game,objects,legacyScenery:[],view:'front'}
}

export function fighterCamera(canvas,fail) {
  const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'low-power'})
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.07
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(58,1,.1,700)
  const sector=exterior(scene,camera,{porthole:true,compact:true})
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  let latest,game,source,received,animation,destroyed=false,previous=0,deadline=0,slow=0,compact=false
  let width=0,height=0
  const size=()=>{
    const rect=canvas.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const scale=Math.min(devicePixelRatio,compact?1.25:2,(compact?512:800)/rect.width,(compact?320:480)/rect.height)
    width=Math.max(1,Math.round(rect.width*scale))
    height=Math.max(1,Math.round(rect.height*scale))
    renderer.setSize(width,height,false)
    camera.aspect=width/height
    camera.fov=Math.max(48,Math.min(85,360/Math.PI*Math.atan(1/camera.aspect)))
    camera.updateProjectionMatrix()
  }
  const observer=new ResizeObserver(size)
  observer.observe(canvas)
  const lost=()=>{if(!destroyed)fail()}
  canvas.addEventListener('webglcontextlost',lost)
  function tick(now) {
    animation=null
    if (!latest || destroyed || document.hidden || !canvas.isConnected) return
    if (now>=deadline-2 && width && height) {
      const dt=previous?now-previous:0
      previous=now
      // Ignore a single shader compilation or a suspended tab. Step down
      // under sustained load, then return to plotting if it is still slow.
      if (dt>0 && dt<1000) slow=dt>(compact?115:70)?slow+1:Math.max(0,slow-1)
      if (slow>=16) {
        if (compact) return fail()
        compact=true
        slow=0
        size()
      }
      const period=1000/(compact?20:24)
      deadline=Math.max(deadline+period,now+period*.5)
      try {
        if (latest.game!==source) {
          if (game && (game.player.id!==latest.game.player.id || game.time>latest.game.time)) sector.reset()
          game=nearbyScene(latest.game)
          source=latest.game
          sector.sync(game,true)
        }
        const time=game.time+Math.min(.125,Math.max(0,now-received)*.001)
        sector.draw(game,Math.min(.1,dt*.001),time,time,0,0,motion.matches||latest.settings.reduced,{eye,low:true})
        if (!Number.isFinite(camera.position.lengthSq())) return fail()
        renderer.render(scene,camera)
        if (!canvas.hasAttribute('data-ready')) canvas.setAttribute('data-ready','')
      } catch {return fail()}
    }
    if (now-received<2000) animation=requestAnimationFrame(tick)
  }
  function update(state) {
    if (destroyed) return
    if (state && state.game!==latest?.game) received=performance.now()
    latest=state
    if (state && animation==null) {
      previous=deadline=0
      animation=requestAnimationFrame(tick)
    }
    if (!state) {
      cancelAnimationFrame(animation)
      animation=null
      sector.reset()
      source=game=null
      canvas.removeAttribute('data-ready')
    }
  }
  function dispose() {
    if (destroyed)return
    destroyed=true
    cancelAnimationFrame(animation)
    observer.disconnect()
    canvas.removeEventListener('webglcontextlost',lost)
    sector.reset()
    renderer.dispose()
    renderer.forceContextLoss()
  }
  return {update,dispose}
}
