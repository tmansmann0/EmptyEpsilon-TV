import {fighterPilot} from '../classic-roles.js'

// Only the active single-screen cockpit can request the 3D module. A Thor
// already owns a separate display. Never create a second renderer there.
export function fighterView(display,ui,render,notify,send) {
  let surface,latest,loading,view,release,timeout
  let canvas,drag
  function createCanvas() {
    const canvas=document.createElement('canvas')
    canvas.setAttribute('aria-label','Forward view. Drag sideways to steer.')
    canvas.addEventListener('pointerdown',e=>{
      if (!latest || e.button!==0 || drag) return
      const p=latest.game.player
      if (p.docked || p.docking) return
      canvas.setPointerCapture(e.pointerId)
      drag={id:e.pointerId,x:e.clientX,heading:p.heading,at:0}
    })
    canvas.addEventListener('pointermove',e=>{
      if (!latest || e.pointerId!==drag?.id || e.timeStamp-drag.at<90) return
      const delta=e.clientX-drag.x
      if (Math.abs(delta)<3) return
      drag.at=e.timeStamp
      send({type:'course',heading:(Math.round(drag.heading+delta*150/canvas.clientWidth)+360)%360})
    })
    canvas.addEventListener('lostpointercapture',()=>{drag=null})
    return canvas
  }
  function dispose() {
    view?.dispose()
    canvas=view=null
  }
  function detach() {
    if (!surface) return
    drag=surface=latest=null
    clearTimeout(timeout)
    canvas?.remove()
    view?.update(null)
    // Reuse one context during quick switches between radar and flight.
    release=setTimeout(dispose,12000)
  }
  function fallback() {
    if (!surface) return dispose()
    detach()
    clearTimeout(release)
    dispose()
    ui.fighterRadar=true
    notify('Camera unavailable. Radar and flight controls are active.')
    render()
  }
  function mount() {
    if (!surface || !view) return
    if (canvas.parentNode!==surface) surface.append(canvas)
    view.update(latest)
  }
  return state=>{
    const slot=state.status==='running' && !state.tv && !state.replay && !state.handheld &&
      !ui.stack.length && !ui.fighterRadar && fighterPilot(state.game,state.me) &&
      display.querySelector('[data-fighter-view]')
    if (!slot) return detach()
    if (surface!==slot) {
      clearTimeout(release)
      clearTimeout(timeout)
      surface=slot
      timeout=setTimeout(()=>{if(!canvas?.hasAttribute('data-ready'))fallback()},15000)
    }
    latest=state
    if (view) return mount()
    if (loading) return
    loading=import('../space/fighter-camera.js').then(({fighterCamera})=>{
      if (!surface) return
      canvas=createCanvas()
      view=fighterCamera(canvas,fallback)
      mount()
    }).catch(fallback).finally(()=>{loading=null})
  }
}
