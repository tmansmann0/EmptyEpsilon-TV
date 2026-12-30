import {fighterPilot} from '../classic-roles.js'
import {stickCourse,stickImpulse} from '../flight-controls.js'

// Independent dead zones allow a straight acceleration or a level turn.
export function stickAxes(dx,dy,travel) {
  const radius=Math.max(travel,Math.hypot(dx,dy),1)
  const axis=v=>Math.sign(v)*Math.round(100*Math.max(0,Math.abs(v)/radius-.16)/.84)
  return {x:axis(dx),y:axis(dy),left:dx*travel/radius,top:dy*travel/radius}
}

export function bindFighterStick(display,getState,ui,send) {
  let active
  function end() {
    if(!active)return
    const {pad,id,knob,timer}=active
    active=null
    clearInterval(timer)
    knob.style.transform=''
    if(pad.hasPointerCapture(id))pad.releasePointerCapture(id)
  }
  function step() {
    if(!active)return
    const s=getState(), p=s?.game?.player
    if(!active.pad.isConnected || active.pad.getAttribute('aria-disabled')==='true' ||
       s?.status!=='running' || s.handheld || s.replay || ui.stack.length || ui.fighterSliders ||
       !fighterPilot(s.game,s.me) || active.ship!==s.me.shipId || p.docked || p.docking)return end()
    const {x,y}=active
    if(x) {
      const heading=stickCourse(p,x)
      if(heading!==p.course)send({type:'course',heading})
    }
    if(y && !active.braked && !(p.jumpDelay>0)) {
      const current=Math.round(p.throttle??0)
      const value=stickImpulse(s.game,current,y)
      if(!value)active.braked=true
      if(value!==current)send({type:'throttle',value})
    }
  }
  function move(event) {
    if(!active || event.pointerId!==active.id)return
    const {cx,cy,travel,knob}=active
    const {x,y,left,top}=stickAxes(event.clientX-cx,event.clientY-cy,travel)
    active.x=x
    active.y=y
    if(!y)active.braked=false
    knob.style.transform='translate('+left+'px,'+top+'px)'
  }
  display.addEventListener('pointerdown',event=>{
    if(event.target.closest('[data-act=stop],[data-act=fighterSteering]'))return end()
    const pad=event.target.closest('.fighter-stick')
    if(!pad || active || event.button!==0 || pad.getAttribute('aria-disabled')==='true')return
    event.preventDefault()
    pad.setPointerCapture(event.pointerId)
    const knob=pad.querySelector('[data-fighter-knob]')
    const rect=pad.getBoundingClientRect()
    active={pad,knob,id:event.pointerId,ship:getState().me?.shipId,
      cx:rect.left+rect.width/2,cy:rect.top+rect.height/2,travel:(rect.width-knob.offsetWidth)/2,
      timer:setInterval(step,100)}
    move(event)
    step()
  })
  display.addEventListener('pointermove',move)
  for(const name of ['lostpointercapture','pointercancel','pointerup'])
    display.addEventListener(name,event=>{if(event.pointerId===active?.id)end()})
  window.addEventListener('blur',end)
  window.addEventListener('pagehide',end)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)end()})
}
