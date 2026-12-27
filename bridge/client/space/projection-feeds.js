import { createTube } from './crt.js'
import { projectedCamera } from './projected-camera.js'

// Each slot owns its video, trace and (only for an exterior view) camera.
// The old slot stays alive just long enough to paint the fading fields.
// A rapid retune reuses it immediately, without copying the framebuffer.
export function projectionFeeds(renderer,emitter,deckScene) {
  function slot() {
    const tube=createTube(renderer,emitter)
    let id='', eye, retained=false
    function clear(keepBuffer=false) {
      if (!id && (!retained || keepBuffer)) return
      if (id) tube.reset()
      if (!keepBuffer||id.includes('/')) eye?.reset(keepBuffer)
      retained=!!eye && keepBuffer
      id=''
    }
    function prime(key,game,settings,ms,time,reduced,w,h) {
      eye ||= projectedCamera(renderer,deckScene)
      retained=true
      eye.render(key,game,settings,ms,time,reduced,true,w,h,true)
    }
    function show(game,signal,settings,ms,time,reduced,still,w,h,projection,rect,optics) {
      if (id!==projection.id || !projection.id) clear(!!projection.id || game.player?.berth?.phase==='parked')
      id=projection.id
      if (!id) return null
      let picture
      if (id.includes('/')) {
        eye ||= projectedCamera(renderer,deckScene)
        picture=eye.render(id,game,settings,ms,time,reduced,still,w*rect.width,h*rect.height)
      }
      return tube.update(game,signal,time,reduced,settings.frame,w,h,projection,rect,picture,optics)
    }
    return {get id(){return id},mesh:tube.mesh,show,clear,prime}
  }
  let active=slot(), spare=slot()
  const meshes=[active.mesh,spare.mesh]
  function draw(game,signal,settings,ms,time,reduced,still,w,h,projection,rect,optics) {
    const {id,exchange}=projection
    if (id && (id===spare.id || active.id===exchange?.from)) {
      const prior=active
      active=spare
      spare=prior
    }
    let outgoing
    if (exchange) {
      const old={...projection,id:exchange.from,side:exchange.waiting?0:-1,live:false}
      outgoing=spare.show(game,signal,settings,ms,time,reduced,still,w,h,old,rect,optics)
    } else spare.clear(!!id || game.player?.berth?.phase==='parked')
    const next=exchange && !exchange.waiting ? {...projection,side:1} : projection
    const source=active.show(game,signal,settings,ms,time,reduced,still,w,h,next,rect,optics)
    // Bind the renderer to a loading actor without drawing its empty carrier.
    if (exchange?.waiting) active.mesh.visible=false
    return {source,outgoing}
  }
  function prime(i,...args){
    const slot=i%2?spare:active
    slot.prime(...args)
  }
  return {meshes,draw,prime,reset(){active.clear();spare.clear()}}
}
