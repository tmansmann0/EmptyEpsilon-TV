import * as T from 'three'
import { exterior } from './exterior.js'
import { changedObserver } from './flight.js'
import { deckViews } from '../main-screen.js'

// Render a second eye straight to a texture in the *existing* frame
// renderer. No more GL contexts, synchronous pixel reads or canvas uploads.
// Its own visibility list, target lock and boom never move the bow camera.
export function projectedCamera(renderer,deckScene) {
  const camera=new T.PerspectiveCamera(59,16/9,.1,700)
  const dockEye=camera.clone()
  const scene=new T.Scene()
  scene.userData.linearSky=true
  const borrowed=[]
  function borrowHangar(host,yaw) {
    const mesh=deckScene?.borrow?.(camera,host,yaw)
    if(!mesh)return false
    borrowed.push(mesh)
    return true
  }
  // Fixed pier feeds borrow the window scene. Only a free camera needs its
  // own sky, combat effects, hulls and contact list.
  let sector
  let target, last, at, previous, started, previousKey
  function reset(keepBuffer=false) {
    sector?.reset()
    last=previous=previousKey=undefined
    if(!keepBuffer){
      target?.dispose()
      target=null
    }
  }
  function render(key,game,settings,ms,time,reduced,still,w,h,opening=false) {
    const dt=previous==null ? 0 : Math.min(.1,Math.max(0,(ms-previous)/1000))
    const [lens,view]=key.split('/')
    if (!last || changedObserver(last,game) || time<at-.5 || ms-previous>1500) {
      if (last && (game.player.berth?.phase!=='parked'||changedObserver(last,game)||time<at-.5)) sector?.reset()
      last=null
      started=ms
    }
    // Pose interpolation follows the host samples even when a retune is
    // finishing on the old channel. Never alter the shared simulation state.
    const feed=game.view===view?game:{...game,view}
    const low=settings.quality==='low'||(settings.quality==='auto' && w<=740)
    // The projected camera uses WebGL, even when the main window uses FSR.
    const scale=settings.quality==='fsr2'?1:(settings.renderScale??100)/100
    const width=Math.max(1,Math.round(w*scale)),height=Math.max(1,Math.round(h*scale))
    if (dockEye.aspect!==width/height) {
      dockEye.aspect=width/height
      dockEye.updateProjectionMatrix()
    }
    camera.userData.opening=dockEye.userData.opening=opening
    camera.userData.outputHeight=dockEye.userData.outputHeight=h
    const hall=deckViews.includes(view) && deckScene?.(dockEye,game,view,reduced)
    const eye=hall?dockEye:camera
    if (!hall) {
      sector??=exterior(scene,camera,{borrowHangar})
      if (game!==last || key!==previousKey) sector.sync(feed)
    }
    last=game
    previousKey=key
    at=time
    previous=ms
    if (!target) target=new T.WebGLRenderTarget(width,height,{
      colorSpace:T.SRGBColorSpace,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter
    })
    if (target.width!==width || target.height!==height) target.setSize(width,height)
    if (eye.aspect!==width/height) {
      eye.aspect=width/height
      eye.updateProjectionMatrix()
    }
    borrowed.length=0
    if (!hall) sector.draw(feed,dt,time,(ms-started)/1000,0,undefined,reduced,
      {chase:lens==='chase',still,low,hud:settings.flightHud})
    const before=renderer.getRenderTarget(), exposure=renderer.toneMappingExposure
    // Both sector roots are identity transforms. Borrow the draw list
    // without reparenting the dock or giving this eye disposal rights.
    const own=scene.children.length
    try {
      for(const dock of borrowed)scene.children.push(dock)
      renderer.toneMappingExposure=1.07
      renderer.setRenderTarget(target)
      renderer.render(hall||scene,eye)
    } finally {
      scene.children.length=own
      borrowed.length=0
      renderer.setRenderTarget(before)
      renderer.toneMappingExposure=exposure
    }
    return target.texture
  }
  return {reset,render}
}
