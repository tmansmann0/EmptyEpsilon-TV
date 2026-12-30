import {crewDisplay} from '../crew/crew-screen.js'
import {byId,display,hide,notice,pair,wake} from '../../client/ui/receiver-page.js'
import {screenConfig} from '../../client/screens.js'
import {bearing,distance,radar,rangeLabel,scopeOrigin,selection} from '../../client/ui/scope.js'
import {degrees,esc,stations} from '../../client/ui/shared.js'

// This is the local companion to a crew station, never a projector peer.
// Only gestures go back to the station, which checks its live seat and panel.
export function startCrewView(session) {
  const screen={id:'crew',name:'Fighter',config:screenConfig({preset:'viewport'}),test:'off',testAge:0}
  const deck=document.createElement('section')
  deck.id='crew-view'
  deck.hidden=true
  deck.innerHTML='<aside></aside><div id="crew-chart"></div><aside></aside><strong id="crew-paused">Paused</strong>'
  document.body.append(deck)
  const chart=byId('crew-chart'), [left,right]=deck.querySelectorAll('aside')
  let current,drag
  const stat=(name,value)=>`<div><span>${name}</span><b>${esc(value)}</b></div>`
  function show(next) {
    if (!next?.game) {
      current=drag=null
      deck.hidden=true
      const waiting=next?.status
      notice(!waiting?'Join as crew':waiting==='ended'?'Mission complete':'Crew connected',
        !waiting?'Choose your station below.':waiting==='lobby'?'Waiting for mission launch.':'Check your station below.')
      return
    }
    if (current?.role!==next.role || current?.game.player.id!==next.game.player.id) drag=null
    const {game:g,ui,role,forward}=next
    const p=g.player
    if (!forward && current?.forward) hide()
    current=next
    pair.hidden=true
    deck.hidden=false
    byId('crew-paused').hidden=next.status!=='paused'
    const target=forward || role==='weapons' ? g.objects.find(o=>o.id===g.target) :
      role==='engineering' ? null : selection(g,role,ui)
    const range=target && rangeLabel(g,distance(p,target))
    const info=target ? stat(forward||role==='weapons'?'Target':'Contact',target.name||'Unknown')+
      stat('Bearing',bearing(p,target))+stat('Distance',range) : ''
    deck.dataset.view=forward?'forward':'radar'
    if (forward) {
      chart.hidden=true
      left.innerHTML=stat(esc(p.name||'Fighter'),degrees(p.heading))
      right.innerHTML=info || stat('Impulse',Math.round((p.impulseActual??0)*100)+'%')
      display({...next,screen})
      return
    }
    chart.hidden=false
    // Preserve the surface holding the pointer while new sweeps arrive.
    chart.innerHTML=radar(g,false,role,ui)
    left.innerHTML=stat(stations[role][0],p.name||'Your ship')+stat('Heading',degrees(p.heading))+
      stat('Course',degrees(p.course??p.heading))
    const hint=role==='comms' && ui.place?'Tap to plot':role==='helm'?'Tap to steer':
      role==='weapons'?'Tap to target':role==='comms'?'Drag to pan':'North up'
    right.innerHTML=(info || stat('Contacts',g.objects.length+(g.classicMarks?.length||0)))+
      '<small>'+hint+'</small>'
  }
  show(null)
  const send=crewDisplay(session,show)
  const input=gesture=>send({...gesture,role:current.role,ship:current.game.player.id})
  chart.addEventListener('pointerdown',event=>{
    if (current?.status!=='running' || drag || event.button!==0) return
    const button=event.target.closest('button')
    if (button) {
      if (!button.disabled) input({type:'zoom',factor:button.dataset.value==='in'?2:.5})
      return
    }
    const svg=chart.querySelector('svg.radar')
    const matrix=svg?.getScreenCTM()
    if (!matrix) return
    const {game,role,ui}=current
    const origin=scopeOrigin(game,role,ui)
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,matrix,radius:Number(svg.dataset.range),
      pan:game.classic && role==='comms' && !ui.place,cx:origin.x,cy:origin.y}
    chart.setPointerCapture(event.pointerId)
  })
  chart.addEventListener('pointermove',event=>{
    if (event.pointerId!==drag?.id || !drag.pan) return
    const dx=event.clientX-drag.x,dy=event.clientY-drag.y
    if (!drag.moved && Math.hypot(dx,dy)<6) return
    drag.moved=true
    const scale=drag.radius/(100*drag.matrix.a)
    input({type:'pan',x:drag.cx-dx*scale,y:drag.cy+dy*scale})
  })
  chart.addEventListener('pointerup',event=>{
    if (event.pointerId!==drag?.id) return
    if (!drag.moved) {
      const {x,y}=new DOMPoint(event.clientX,event.clientY).matrixTransform(drag.matrix.inverse())
      if (Math.hypot(x,y)<=101) input({type:'tap',x,y,radius:drag.radius})
    }
    drag=null
  })
  chart.addEventListener('lostpointercapture',()=>{drag=null})
  void wake()
}
