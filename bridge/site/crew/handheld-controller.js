import {tubeAllows} from '../../client/classic-ballistics.js'
import {classicConsolePanels} from '../../client/classic-roles.js'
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
  let axes=[0,0,0,0], throttle=0, aim, clock, stopUntilNeutral=false
  const practice=()=>document.querySelector('#sheet[open] [data-controller-practice=true]')
  const owns=(s,role)=>s.game.classic ?
    classicConsolePanels(s.game.player,s.me.role,s.me.classicConsole).includes(role) : s.me.role===role
  function capable(role) {
    const s=state()
    if (!s?.me || s.status!=='running' || s.game?.classicWaiting || s.game?.classicScriptPaused || s.game?.player?.classicDestroyed) return false
    return s.settings.controllerAssist || owns(s,role)
  }
  const drive=(type,fields={})=>send({type:'controllerFlight',control:type,...fields})

  function releaseImpulse() {
    if (throttle && capable('helm')) drive('throttle',{value:0})
    throttle=0
    stopUntilNeutral=!!axes[1]
  }

  function sample() {
    if (practice()) {
      releaseImpulse()
      axes=[0,0,0,0]
      clearInterval(clock)
      clock=null
      return
    }
    const s=state(), p=s?.game?.player
    if (!p) {
      if (!axes.some(Boolean)) {clearInterval(clock);clock=null}
      return
    }
    const [x,y,rx,ry]=axes
    if (!y) stopUntilNeutral=false
    if (capable('helm') && !p.docked && !p.docking) {
      if (x) drive('course',{heading:((Math.round(p.course??p.heading)+Math.round(x*.16)+360)%360)})
      const next=stopUntilNeutral?0:-Math.round(y/5)*5
      if ((next || throttle) && next!==throttle) drive('throttle',{value:next})
      throttle=next
    } else throttle=0
    if (capable('weapons') && s.game.classic && (rx||ry)) {
      const next=headings([rx,ry])
      if (next!==aim || p.classicMissileAim!==next) drive('missileAim',{heading:next})
      aim=next
    }
    if (!axes.some(Boolean) && !throttle) {clearInterval(clock);clock=null}
  }

  function combat(key) {
    const g=state()?.game, p=g?.player
    if (!p) return
    if (key==='l3' && capable('helm')) {
      if (p.manual?.lift) drive('deckLift',{value:0})
      if (p.warp || p.warpRequest) drive('warp',{enabled:false})
      drive('throttle',{value:0})
      throttle=0
      stopUntilNeutral=!!axes[1]
      return
    }
    if (key==='r3' && capable('helm')) {drive('boost');return}
    if (key==='select' && capable('helm')) {
      if (p.docked||p.docking||p.berth) { drive('undock');return }
      const near=g.objects.filter(o=>!o.outOfRange && (g.classic?o.classicDockable:o.kind==='station'&&o.relation!=='hostile'))
        .map(o=>[o,Math.hypot(o.x-p.x,o.y-p.y)]).filter(([,d])=>d<=10).sort((a,b)=>a[1]-b[1])[0]
      if (near) drive('dock',{id:near[0].id})
      return
    }
    if (!capable('weapons')) return
    if (key==='y') {drive('shields',{enabled:!p.shieldsUp});return}
    if (key==='l2' || key==='x') {
      const targets=contacts(g)
      if (key==='l2') {
        if (g.classic && p.classicMissileAim!=null) {drive('missileAim',{heading:null});aim=null}
        const next=targets[(targets.findIndex(o=>o.id===g.target)+1)%targets.length] ?? contacts(g,false)[0]
        if (next) drive('target',{id:next.id})
      } else if (!g.classic) drive('fire',{weapon:'beam'})
      else if (!targets.some(o=>o.id===g.target) && targets.length) drive('target',{id:targets[0].id})
      return
    }
    if (key!=='r2') return
    if (!g.classic) {drive('fire',{weapon:'torpedo'});return}
    const tubes=p.classicWeaponTubes??[]
    const ready=tubes.findIndex(tube=>tube?.state==='loaded')
    if (ready>=0) {drive('fireTube',{tube:ready});return}
    const ammo=['homing','hvli','emp'].find(type=>p.classicWeaponStorage?.[type]>0 &&
      tubes.some(tube=>tube?.state==='empty'&&tubeAllows(tube,type)))
    if (ammo) drive('loadTube',{tube:tubes.findIndex(tube=>tube?.state==='empty'&&tubeAllows(tube,ammo)),ammo})
  }

  function press(key) {
    if (Object.hasOwn(directions,key)) return navigate(key)
    const panel=document.querySelector('#sheet[open]')
    if (key==='b') return panel?.querySelector('[data-act=back], [data-act=close]')?.click()
    if (key==='a') {
      const node=document.activeElement
      if (node?.matches(focusable) && available(node) && (!panel||panel.contains(node))) node.click()
      else navigate('down')
      return
    }
    if (key==='start') {
      if (panel) panel.querySelector('[data-act=close]')?.click()
      else document.querySelector('.handheld-console [data-value=admin]')?.click()
      return
    }
    if (key==='l1'||key==='r1') {
      if (panel) return
      const roles=[...document.querySelectorAll('.handheld-roles button:not(:disabled)')]
      if (roles.length) {
        const active=roles.findIndex(node=>node.getAttribute('aria-pressed')==='true')
        roles[(active+(key==='l1'?-1:1)+roles.length)%roles.length]?.click()
      }
      return
    }
    combat(key)
  }

  // Release before the click handler changes the seat's authority. Touch,
  // D-pad activation, and shoulder navigation all use these buttons.
  document.addEventListener('click',event=>{
    const button=event.target.closest?.('button[data-act]:not(:disabled)')
    const s=state()
    if (!throttle || !button || !s?.me || !s.game) return
    const {act,value}=button.dataset
    if ((!s.settings.controllerAssist && (act==='station' && value!==s.me.role ||
          act==='missionConsole' && value!==s.me.classicConsole)) ||
        (s.settings.controllerAssist && act==='setting' && value==='controllerAssist' && !owns(s,'helm'))) {
      releaseImpulse()
    }
  },true)
  window.addEventListener('epsilon-controller',event=>{
    const data=event.detail
    const analog=Array.isArray(data?.axes) && data.axes.length===4 && data.axes.every(n=>Number.isFinite(n)&&Math.abs(n)<=100)
    if (!analog && typeof data?.key!=='string') return
    if (analog && !data.axes[1]) stopUntilNeutral=false
    const panel=practice()
    if (panel) {
      if (analog && !data.axes[1]) axes[1]=0
      if (data.key==='b' && data.down) panel.querySelector('[data-act=controllerPractice]')?.click()
      else previewControllerInput(panel,data)
      return
    }
    if (analog) {
      axes=data.axes
      if (!clock && axes.some(Boolean)) {
        clock=setInterval(sample,100)
        sample()
      }
    } else if (data?.down===true) press(data.key)
  })
  document.addEventListener('pointerdown',()=>document.documentElement.removeAttribute('data-handheld-controller-focus'),{passive:true})
  window.addEventListener('pagehide',()=>clearInterval(clock),{once:true})
}
