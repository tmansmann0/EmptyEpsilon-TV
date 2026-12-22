import {scopeZoom} from './scope.js'
import {chartZoom,radarView} from '../main-screen.js'

// Use the same ranges and origin for every input method.
export function scaleScope(game,ui,role,factor) {
  if(!game || !(factor>0) || !Number.isFinite(factor))return false
  const {key,min,max,value:old}=scopeZoom(game,ui,role)
  const next=Math.max(min,Math.min(max,old*factor))
  if(old===next)return false
  ui[key]=next
  return true
}

export function wheelScale(event) {
  const units=event.deltaMode===1?32:event.deltaMode===2?240:1
  const motion=event.deltaY*units*(event.ctrlKey ? .012 : .0038)
  return Math.exp(-Math.max(-.69,Math.min(.69,motion)))
}

// Only Captain's projected charts have a shared zoom. Preview locally for
// smooth pinches and coalesce absolute values to avoid flooding the room.
export function scopeController(ui,state,send) {
  let pending, timer, sentAt=-Infinity
  function current(s) {
    return s?.status==='running' && !s.replay && s.me?.role==='captain' &&
      s.game?.view===pending.view && s.game.player.id===pending.ship
  }
  function clear() {
    clearTimeout(timer)
    timer=pending=ui.displayZoom=undefined
  }
  function flush() {
    timer=undefined
    if (!current(state())) return clear()
    sentAt=performance.now()
    send({type:'chartZoom',view:pending.view,zoom:ui.displayZoom})
  }
  function change(role,factor) {
    const s=state()
    if (!scaleScope(s?.game,ui,role,factor)) return false
    if (role==='captain' && radarView(s.game.view)) {
      pending={view:s.game.view,ship:s.game.player.id}
      const delay=80-(performance.now()-sentAt)
      if (!timer) {
        if (delay>0) timer=setTimeout(flush,delay)
        else flush()
      }
    }
    return true
  }
  function sync() {
    if (!pending) return
    const s=state()
    if (!current(s) || (!timer && (chartZoom(s.game)===ui.displayZoom || performance.now()-sentAt>1500))) clear()
  }
  return {change,sync}
}

export function bindScopeZoom(root,change,refresh) {
  const selector='.scope svg[data-scope]'
  const touches=new Map()
  let plot=null,pinching=false,block=null,gesture,redraw=0
  const zoom=(svg,factor)=>{
    if(!svg?.isConnected || !change(svg.dataset.scope,factor))return
    // Several trackpad events can arrive in one frame on a very busy chart.
    if(!redraw)redraw=requestAnimationFrame(()=>{redraw=0;refresh()})
  }
  const plotFor=e=>e.target.closest?.(selector)
  root.addEventListener('wheel',e=>{
    const svg=e.target.closest?.('.scope')?.querySelector('svg[data-scope]')
    if(!svg || !e.deltaY)return
    e.preventDefault()
    zoom(svg,wheelScale(e))
  },{passive:false})

  const span=()=>{
    const [a,b]=touches.values()
    return Math.max(6,Math.hypot(b.x-a.x,b.y-a.y))
  }
  const clear=()=>{
    plot=null
    touches.clear()
    pinching=false
    gesture=null
  }
  root.addEventListener('pointerdown',e=>{
    block=null
    if(e.pointerType!=='touch')return
    const svg=plotFor(e)
    if(!svg)return
    if(plot && plot!==svg)clear()
    plot=svg
    touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
    svg.setPointerCapture(e.pointerId)
    if(touches.size<2)return
    // Cancel the first finger's single-finger drag. Neither remaining
    // finger is allowed to steer or pan as the pinch ends.
    pinching=true
    plot.dispatchEvent(new Event('scopepinch',{bubbles:true}))
    e.stopPropagation()
    e.preventDefault()
  },true)
  root.addEventListener('pointermove',e=>{
    const point=touches.get(e.pointerId)
    if(!point)return
    const before=touches.size===2 && span()
    point.x=e.clientX
    point.y=e.clientY
    if(!pinching)return
    e.stopPropagation()
    if(before)zoom(plot,span()/before)
  },true)
  const lift=e=>{
    if(!touches.delete(e.pointerId))return
    if(pinching) {
      block=plot
      e.stopPropagation()
    }
    if(!touches.size)clear()
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(type,lift,true)
  root.addEventListener('click',e=>{
    if(e.detail && block && plotFor(e)===block) {
      e.preventDefault()
      e.stopPropagation()
    }
  },true)

  // Desktop Safari reports a trackpad pinch as a WebKit gesture. iOS
  // may dispatch both streams for the same fingers. Only use one of them.
  root.addEventListener('gesturestart',e=>{
    const svg=plotFor(e)
    if(!svg)return
    e.preventDefault()
    gesture={svg,scale:e.scale||1}
  },{passive:false})
  root.addEventListener('gesturechange',e=>{
    if(!gesture)return
    e.preventDefault()
    if(!touches.size)zoom(gesture.svg,e.scale/gesture.scale)
    gesture.scale=e.scale||1
  },{passive:false})
  root.addEventListener('gestureend',()=>{gesture=null})
  for(const type of ['blur','pagehide'])window.addEventListener(type,clear)
}
