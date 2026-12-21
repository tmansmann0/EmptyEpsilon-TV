import {scopeZoom} from './scope.js'

// Use the same ranges and origin as the keys. Scrolling changes the local
// radar scale only. It never sends a heading, selection or relay command.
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

export function bindScopeZoom(root,ui,state,refresh) {
  const selector='.scope svg[data-scope]'
  const touches=new Map()
  let plot=null,pinching=false,block=null,gesture,redraw=0
  const zoom=(svg,factor)=>{
    if(!svg?.isConnected || !scaleScope(state()?.game,ui,svg.dataset.scope,factor))return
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
