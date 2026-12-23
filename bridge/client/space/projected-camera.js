import * as T from 'three'
import { exterior } from './exterior.js'
import { changedObserver } from './flight.js'

// Render a second eye straight to a texture in the *existing* frame
// renderer. No more GL contexts, synchronous pixel reads or canvas uploads.
// Its own visibility list, target lock and boom never move the bow camera.
export function projectedCamera(renderer) {
  const camera=new T.PerspectiveCamera(59,16/9,.1,700)
  const scene=new T.Scene()
  scene.userData.linearSky=true
  const sector=exterior(scene,camera)
  let target, last, at, previous, started, previousKey
  function reset() {
    if (last) sector.reset()
    last=previous=previousKey=undefined
    target?.dispose()
    target=null
  }
  function render(key,game,settings,ms,time,reduced,still,w,h) {
    const dt=previous==null ? 0 : Math.min(.1,Math.max(0,(ms-previous)/1000))
    const [lens,view]=key.split('/')
    if (!last || changedObserver(last,game) || time<at-.5 || ms-previous>1500) {
      if (last) sector.reset()
      last=null
      started=ms
    }
    // Pose interpolation follows the host samples even when a retune is
    // finishing on the old channel. Never alter the shared simulation state.
    const feed=game.view===view?game:{...game,view}
    if (game!==last || key!==previousKey) sector.sync(feed)
    last=game
    previousKey=key
    at=time
    previous=ms
    const low=settings.quality==='low'||(settings.quality==='auto' && w<=740)
    // The projected camera uses WebGL, even when the main window uses FSR.
    const scale=settings.quality==='fsr2'?1:(settings.renderScale??100)/100
    const width=Math.max(1,Math.round(w*scale)),height=Math.max(1,Math.round(h*scale))
    if (!target) target=new T.WebGLRenderTarget(width,height,{
      colorSpace:T.SRGBColorSpace,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter
    })
    if (target.width!==width || target.height!==height) target.setSize(width,height)
    if (camera.aspect!==width/height) {
      camera.aspect=width/height
      camera.updateProjectionMatrix()
    }
    sector.draw(feed,dt,time,(ms-started)/1000,0,undefined,reduced,
      {chase:lens==='chase',still,low,hud:settings.flightHud})
    const before=renderer.getRenderTarget(), exposure=renderer.toneMappingExposure
    try {
      renderer.toneMappingExposure=1.07
      renderer.setRenderTarget(target)
      renderer.render(scene,camera)
    } finally {
      renderer.setRenderTarget(before)
      renderer.toneMappingExposure=exposure
    }
    return target.texture
  }
  return {reset,render}
}
