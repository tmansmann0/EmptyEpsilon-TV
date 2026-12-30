import {quickMissileCommand} from '../../client/classic-ballistics.js'
import {crewRolesLocked} from '../../client/crew-settings.js'
import {classicConsolePanels,fighterPilot} from '../../client/classic-roles.js'
import {nextFighterTarget} from '../../client/ui/fighter.js'
import {flightControls,stickCourse,stickImpulse,trimImpulse} from '../../client/flight-controls.js'
import {previewControllerInput} from './controller-guide.js'

const headings = axes => (Math.round(Math.atan2(axes[0],-axes[1])*180/Math.PI)+360)%360
const focusable = 'button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),summary,[tabindex="0"]'
const directions = {up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}
const available = node => node.getClientRects().length>0 && !node.closest('[hidden],[aria-hidden=true]')

function navigate(key) {
  document.documentElement.setAttribute('data-handheld-controller-focus','')
  const root=document.querySelector('dialog[open]')??document.querySelector('#display')
  const items=[...(root?.querySelectorAll(focusable)??[])].filter(available)
  const current=document.activeElement
  if (items.includes(current) && (key==='left'||key==='right')) {
    const step=key==='left'?-1:1
    if (current.matches('input[type=range]')) {
      if (step<0) current.stepDown()
      else current.stepUp()
      current.dispatchEvent(new Event('input',{bubbles:true}))
      current.dispatchEvent(new Event('change',{bubbles:true}))
      return
    }
    if (current instanceof HTMLSelectElement) {
      current.selectedIndex=Math.max(0,Math.min(current.options.length-1,current.selectedIndex+step))
      current.dispatchEvent(new Event('change',{bubbles:true}))
      return
    }
  }
  let next=items[0]
  if (items.includes(current)) {
    const here=current.getBoundingClientRect()
    const [x,y]=directions[key]
    let best=Infinity
    next=current
    for (const node of items) {
      const rect=node.getBoundingClientRect()
      const dx=rect.x+rect.width/2-here.x-here.width/2,dy=rect.y+rect.height/2-here.y-here.height/2
      const distance=dx*x+dy*y
      const across=Math.abs(dx*y-dy*x)
      if (distance<=3) continue
      const cost=distance+2.6*across
      if (cost<best) {best=cost;next=node}
    }
  }
  next?.focus({preventScroll:true})
  next?.scrollIntoView({block:'nearest',inline:'nearest'})
}

const contacts = (game,hostileOnly=true) => game.objects.filter(object=>!object.outOfRange && object.hull!==0 &&
  ['ship','station'].includes(object.kind) && (hostileOnly?object.relation==='hostile':object.relation!=='ally'))
  .sort((a,b)=>Math.hypot(a.x-game.player.x,a.y-game.player.y)-Math.hypot(b.x-game.player.x,b.y-game.player.y))

export function bindHandheldController({state,send}) {
  let axes=[0,0,0,0], aim, clock, stopUntilNeutral=false
  let aiming=false,centerRight=false
  const practice=()=>document.querySelector('#sheet[open] [data-controller-practice=true]')
  const owns=(s,role)=>s.game.classic ?
    classicConsolePanels(s.game.player,s.me.role,s.me.classicConsole).includes(role) : s.me.role===role
  function capable(role) {
    const s=state()
    if (!s?.me || !s.game?.player || s.status!=='running' || s.game?.classicWaiting || s.game?.classicScriptPaused || s.game?.player?.classicDestroyed) return false
    return (!s.remote && s.settings.controllerAssist) || owns(s,role)
  }
  const drive=(type,fields={})=>send({type:'controllerFlight',control:type,...fields})

  const held=new Map()
  let navigation=false,shipId
  const dialog=()=>document.querySelector('dialog[open]')
  const flying=()=>capable('helm') && !dialog()
  const free=p=>!p.docked && !p.docking
  function focusMode(enabled) {
    navigation=enabled
    document.documentElement.toggleAttribute('data-controller-navigation',enabled)
    if (!enabled) document.documentElement.removeAttribute('data-handheld-controller-focus')
  }

  // Track the function chosen on press. A ship entering a bay, opening a
  // menu or losing charge while a key is held cannot remap its release.
  function hold(key,axis,value) {
    startSampling()
    held.set(key,{axis,value})
    updateAxis(axis)
  }
  function updateAxis(axis) {
    let value=0
    for (const button of held.values()) if (button.axis===axis) value+=button.value
    if (axis==='lift') drive('deckLift',{value})
    else drive('maneuver',{[axis]:value})
  }
  function release(key) {
    const button=held.get(key)
    if (!button) return
    held.delete(key)
    if (capable('helm') && state().game.player.id===shipId) updateAxis(button.axis)
  }
  function cancelInput() {
    axes=[0,0,0,0]
    aiming=centerRight=false
    for (const key of held.keys()) release(key)
    clearInterval(clock)
    clock=null
  }
  function startSampling() {
    if (clock==null) {
      shipId=state()?.game?.player?.id
      clock=setInterval(sample,100)
    }
  }
  function sample() {
    const s=state(), p=s?.game?.player
    if (!p || p.id!==shipId || dialog() || (!axes.some(Boolean) && !held.size && !aiming)) return cancelInput()
    const [,y,rx,ry]=axes
    const manualAim=capable('weapons') && s.game.classic && p.classicWeaponTubes?.length &&
      (aiming || !capable('helm'))
    if (capable('helm') && free(p)) {
      const controls=flightControls(s.game)
      for (const [key,{axis}] of held) if (!controls[axis]) release(key)
      if (rx && !manualAim && !centerRight) {
        const heading=stickCourse(p,rx)
        if (heading!==p.course) drive('course',{heading})
      }
      if (y && !stopUntilNeutral && !(p.jumpDelay>0)) {
        const current=Math.round(p.throttle??0)
        const value=stickImpulse(s.game,current,y)
        if (value!==current) drive('throttle',{value})
        if (!value) stopUntilNeutral=true
      }
    } else {
      for (const key of held.keys()) release(key)
      if (y) stopUntilNeutral=true
    }
    if (manualAim && !centerRight && (rx||ry)) {
      const next=headings([rx,ry])
      if (next!==aim || p.classicMissileAim!==next) drive('missileAim',{heading:next})
      aim=next
    }
  }

  function flightButton(key) {
    const g=state().game,p=g.player
    if (!free(p) || held.has(key)) return
    const controls=flightControls(g)
    if (key==='up' && controls.boost && !controls.lift) {
      if (g.classic) hold(key,'boost',1)
      else drive('boost')
    } else if (key==='left'||key==='right') {
      const direction=key==='left'?-1:1
      if (!controls.strafe) drive('course',{heading:(Math.round(p.course??p.heading)+direction*5+360)%360})
      else if (g.classic) hold(key,'strafe',direction)
      else drive('strafe',{direction})
    } else {
      const direction=key==='up'?1:-1
      if (controls.lift) hold(key,'lift',direction)
      // The engine only supports forward boost. Down brakes rather
      // than sending a negative boost request or engaging reverse.
      else if (key==='down' && controls.boost) combat('l3')
      else if (!(p.jumpDelay>0)) {
        const value=trimImpulse(g,Math.round(p.throttle??0),direction)
        if (value!==p.throttle) drive('throttle',{value})
        if (axes[1]) stopUntilNeutral=true
      }
    }
  }

  function combat(key) {
    const g=state()?.game, p=g?.player
    if (!p) return
    if (key==='l3' && capable('helm')) {
      for (const key of held.keys()) release(key)
      if (p.manual?.lift) drive('deckLift',{value:0})
      if (p.warp || p.warpRequest) drive('warp',{enabled:false})
      drive('throttle',{value:0})
      stopUntilNeutral=!!axes[1]
      return
    }
    if (key==='r3' && capable('weapons') && g.classic && p.classicWeaponTubes?.length) {
      startSampling()
      aiming=true
      return
    }
    if (key==='select' && capable('helm')) {
      if (p.docked||p.docking||p.berth) { drive('undock');return }
      // Classic clearance already accounts for the carrier's size and
      // approach lane. A fixed center-to-center cutoff blocks valid bays.
      const distance=o=>Math.hypot(o.x-p.x,o.y-p.y)
      const near=g.objects.filter(o=>!o.outOfRange && o.hull!==0 && (g.classic?o.classicDockable:
        o.kind==='station'&&o.relation!=='hostile'&&distance(o)<=10))
        .sort((a,b)=>distance(a)-distance(b))[0]
      if (near && !p.warp && !p.warpLevel && !(p.jumpDelay>0)) drive('dock',{id:near.id})
      return
    }
    if (!capable('weapons')) return
    if (key==='y') {
      if (!g.classic || p.classicShieldMax?.length && !(p.classicCalibration>0))
        drive('shields',{enabled:!p.shieldsUp})
      return
    }
    if (key==='l2' || key==='x') {
      const targets=contacts(g)
      if (key==='l2') {
        if (g.classic && p.classicMissileAim!=null) {drive('missileAim',{heading:null});aim=null}
        const next=fighterPilot(g,state().me)?nextFighterTarget(g):
          targets[(targets.findIndex(o=>o.id===g.target)+1)%targets.length] ?? contacts(g,false)[0]
        if (next) drive('target',{id:next.id})
      } else if (!g.classic) drive('fire',{weapon:'beam'})
      else if (!targets.some(o=>o.id===g.target) && targets.length) drive('target',{id:targets[0].id})
      return
    }
    if (key!=='r2') return
    if (!g.classic) {drive('fire',{weapon:'torpedo'});return}
    const missile=quickMissileCommand(p)
    if (missile) {
      const {type,...fields}=missile
      drive(type,fields)
    }
  }

  function press(key,repeat) {
    const panel=dialog()
    if (Object.hasOwn(directions,key)) {
      if (!flying() || navigation) return navigate(key)
      // Android repeats digital D-pad keys; trim only on a deliberate press.
      if (!repeat) flightButton(key)
      return
    }
    if (repeat && ['a','b','start'].includes(key)) return
    if (key==='b') {
      if (panel) return panel.querySelector('[data-act=back], [data-act=close]')?.click()
      if (flying()) {
        cancelInput()
        focusMode(!navigation)
        if (navigation) navigate('down')
      }
      return
    }
    if (key==='a') {
      if (flying() && !navigation) return
      const node=document.activeElement
      if (node?.matches(focusable) && available(node) && (!panel||panel.contains(node))) node.click()
      else navigate('down')
      return
    }
    if (key==='start') {
      if (panel) (panel.querySelector('[data-act=close]') ?? panel.querySelector('[data-act=back]'))?.click()
      else document.querySelector('.handheld-console [data-value=admin]')?.click()
      return
    }
    if (panel) return
    if (key==='l1'||key==='r1') {
      const region=document.querySelector('.fighter-pages')??document.querySelector(
        crewRolesLocked(state()??{})?'.handheld-deck-tabs .segments':'.handheld-roles')
      const choices=[...(region?.querySelectorAll('button:not(:disabled)')??[])]
      if (choices.length>1) {
        const active=choices.findIndex(node=>node.getAttribute('aria-pressed')==='true')
        choices[(active+(key==='l1'?-1:1)+choices.length)%choices.length]?.click()
      }
      return
    }
    combat(key)
  }

  // Release transient requests while the current seat still owns the ship.
  document.addEventListener('click',event=>{
    const button=event.target.closest?.('button[data-act]:not(:disabled)')
    if (button && ['station','missionConsole','classicBoard','setting','pause','open','stop','dock','undock'].includes(button.dataset.act)) {
      if (axes[1]) stopUntilNeutral=true
      cancelInput()
    }
  },true)
  window.addEventListener('epsilon-controller',event=>{
    const data=event.detail
    const analog=Array.isArray(data?.axes) && data.axes.length===4 && data.axes.every(n=>Number.isFinite(n)&&Math.abs(n)<=100)
    if (!analog && typeof data?.key!=='string') return
    if (analog && !data.axes[1]) stopUntilNeutral=false
    if (analog && !data.axes[2] && !data.axes[3]) centerRight=false
    if (!analog && !data.down) {
      if (data.key==='r3' && aiming) {
        // Releasing the aim modifier must never execute a turn.
        aiming=false
        centerRight=!!(axes[2]||axes[3])
      }
      release(data.key)
    }
    if (dialog() && clock!=null) cancelInput()
    const panel=practice()
    if (panel) {
      if (data.key==='b' && data.down) panel.querySelector('[data-act=controllerPractice]')?.click()
      else previewControllerInput(panel,data)
      return
    }
    if (analog) {
      if (dialog()) return
      const rested=!axes.some(Boolean)
      axes=data.axes
      if (axes.some(Boolean)) {
        startSampling()
        if (rested) sample()
      }
    } else if (data.down===true) press(data.key,data.repeat)
  })
  document.addEventListener('pointerdown',()=>focusMode(false),{passive:true})
  window.addEventListener('blur',cancelInput)
  window.addEventListener('pagehide',cancelInput,{once:true})
}
