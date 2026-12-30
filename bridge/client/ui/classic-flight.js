import { bayName } from '../hangars.js'
import {degrees, disabled, esc, meter, pct, stations} from './shared.js'
import {bearing, distance, objects, radar, rangeLabel, selection} from './scope.js'
import {icon} from './icons.js'

const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi))
const decimal = v => Math.round(v * 10) / 10
const stat = (label, value) => `<div class="stat"><span>${label}</span><b>${value}</b></div>`
const action = (act, label, value = '', off = false, mode = '') =>
  `<button class="btn" data-act="${act}" data-value="${esc(value)}" data-mode="${esc(mode)}"${disabled(off)}>${label}</button>`

function choices(act, items, current, label, off = false) {
  return `<div class="segments" role="group" aria-label="${label}">${items.map(([value, title]) =>
    `<button data-act="${act}" data-value="${esc(value)}" aria-pressed="${value === current}"${disabled(off)}>${title}</button>`).join('')}</div>`
}

function toggle(act, label, enabled) {
  return `<button class="btn" data-act="${act}" aria-pressed="${!!enabled}">${label}<b>${enabled ? 'On' : 'Off'}</b></button>`
}

function fader(type, label, value, min, max, step, unit, off = false, system = '') {
  const n = clamp(value, min, max)
  const amount = max > min ? (n - min) * 100 / (max - min) : 100
  return `<label class="slider"><span class="between">${label}<output>${n}${unit}</output></span>
    <input type="range" aria-label="${esc(system ? systemName(system) + ' ' : '')}${label}" data-slider="${type}" data-value="${esc(system)}" data-unit="${unit}"
      min="${min}" max="${max}" step="${step}" value="${n}" style="--amount:${amount}%"${disabled(off || max <= min)}>
  </label>`
}

// Display the same output as the simulator even while power is ramping or a
// system is hacked. Commands always set the request, never the live reading.
function effectiveness(p, system) {
  if (!system) return 0
  const power = Math.max(0, system.power - .75 * (system.hacked || 0)) / 100
  return power * Math.max(0, p.classicSystemDamage === false ? 1 - system.heat / 100 : system.health / 100)
}

function jumpStatus(p) {
  if (!(p.jumpDelay > 0)) return ''
  const rate = effectiveness(p, p.classicSystems?.jumpdrive)
  return rate > 0 ? `Jump in ${Math.ceil(p.jumpDelay / rate)}s` : 'Jump delayed'
}

// VelocityInfoDisplay measures the whole velocity vector. The host keeps
// engine speed signed, then applies the combat thrusters independently.
export function flightVelocity(p) {
  const angle=(p.heading||0)*Math.PI/180
  const active=!p.docked && p.classicCombat?.charge>0 ? p.classicCombat : null
  const along=(p.speed||0)+(active?.boostActive||0)*(p.combatBoostSpeed||0)
  const across=(active?.strafeActive||0)*(p.combatStrafeSpeed||0)
  return {x:along*Math.sin(angle)+across*Math.cos(angle),y:along*Math.cos(angle)-across*Math.sin(angle)}
}

export function flightSpeed(p) {
  const v=flightVelocity(p)
  return (Math.hypot(v.x,v.y)*6).toFixed(1)+' u/min'
}

function warpControls(g,locked,jammed) {
  const p = g.player
  const requested = p.warp ? p.warpRequest || 1 : 0
  const actual = p.warpLevel || 0
  const maximum = Math.max(0,Math.floor(p.warpMaxLevel ?? 4))
  const waiting = requested && (g.classic ? p.impulseActual : p.impulseSpeed)
  const reason = p.classicWarpReason || (locked ? 'Undock first' : p.jumpDelay>0 ? 'Jump active' :
    jammed ? 'Drive jammed' : p.warpSpeed===0 ? 'Offline' :
    !g.classic && p.energy<10 ? 'Low energy' :
    g.classic && p.classicSystems?.warpdrive && !effectiveness(p,p.classicSystems.warpdrive) ? 'Drive offline' : '')
  const status = reason || (waiting ? 'Slowing impulse' : actual<requested ? 'Charging' :
    actual>requested ? 'Slowing' : requested ? 'Engaged' : 'Ready')
  const key = (n,label=n || 'Off',title=n?'Warp '+n:'Warp off',blocked=false) =>
    `<button data-act="warpLevel" data-value="${n}"${label==='−'||label==='+'?'':' aria-pressed="'+(requested===n)+'"'}
      aria-label="${title}"${disabled(locked || blocked || n>0&&!!reason)}>${label}</button>`
  // Custom Lua ships can exceed the stock four factors. Keep each control
  // finger-sized, with Off always available even when power is cut.
  const factors = maximum<=4 ? Array.from({length:maximum+1},(_,n)=>key(n)).join('') :
    key(0)+key(Math.max(0,requested-1),'−','Decrease warp',requested<=0)+
    key(Math.min(maximum,requested+1),'+','Increase warp',requested>=maximum)+
    key(maximum,'Max','Maximum warp '+maximum)
  return `<div class="helm-warp" data-active="${requested>0||actual>0}">
    <div class="helm-reading"><strong>Warp ${actual.toFixed(1)}</strong>
      <span${reason?' class="drive-blocked"':''}>${esc(status)}${requested&&!reason?' → '+requested:''}</span></div>
    <div class="segments" role="group" aria-label="Warp factor">
      ${factors}
    </div>
    <div class="warp-track" aria-hidden="true"><i style="width:${clamp(100*actual/Math.max(requested,actual,1),0,100)}%"></i></div>
  </div>`
}

function drives(g,ui,locked) {
  const p=g.player,warp=!g.classic||p.classicWarpDrive
  if(p.manual){
    const {vY=0,lift}=p.manual
    const rate=Math.round(vY)
    const speed=rate===0?'Level':(rate>0?'↑ ':'↓ ')+Math.abs(rate)+' m/s'
    const control=choices('deckLift',[[-1,'Down'],[0,'Hold'],[1,'Up']],lift,'Vertical thrust')
    return {main:`<div class="helm-warp deck-lift">
      <div class="helm-reading"><strong>Manual entry</strong><span>${speed}</span></div>
      ${control}
    </div>`,extra:''}
  }
  const jammed = g.objects.some(o => o.warpJammerRadius > 0 && distance(o,p)<o.warpJammerRadius)
  const both = warp && p.classicJumpDrive
  const [min,max] = p.classicJumpRange ?? [5000,50000]
  const charge = p.classicJumpDriveCharge ?? 0
  const jumping = p.jumpDelay > 0
  const jump = clamp(jumping ? p.jumpDistance/1000 : ui.jumpDistance ?? 10,min/1000,max/1000)
  const block = p.classicJumpReason || (locked ? 'Undock first' : jammed ? 'Drive jammed' : '')
  const level = max>0 ? clamp(Math.floor(charge*100/max),0,100) : 0
  const label = jumping ? 'Abort' : 'Jump'
  const system = p.classicSystems?.jumpdrive
  const recharge = system && effectiveness(p,system)<=.2 ? 'Low power' :
    p.energy<=0 && p.classicSystems?.reactor ? 'Low energy' : 'Charging '+level+'%'
  const status = jumping ? jumpStatus(p) : block || (level<100 ? recharge : 'Ready')
  const jumpPanel=p.classicJumpDrive?`<div class="helm-jump">
      <div class="helm-reading"><strong>Jump drive</strong>${warp?'':'<span>No warp drive</span>'}</div>
      <div class="jump-command">${fader('jumpDistance',both?'Jump distance':'Distance',jump,min/1000,max/1000,.1,' u',locked||jumping)}
        <button class="btn" data-act="${jumping?'abortJump':'jumpDrive'}" data-value="${decimal(jump*10)}"
          aria-label="${label} · ${esc(status)}" style="--charge:${level}%"${disabled(!jumping&&(!!block||level<100))}>
          <b>${label}</b><small>${esc(status)}</small>
        </button>
      </div>
    </div>`:''
  const main=warp?warpControls(g,locked,jammed):jumpPanel||
    '<div class="helm-reading"><strong>Impulse only</strong><span>No warp or jump drive</span></div>'
  return {main,extra:both?jumpPanel:''}
}

function thrusters(p,locked,classic) {
  if(!classic)return `${meter('Maneuver',p.maneuver??100,'blue')}
    <div class="thrusters">${action('strafe','←',-1,locked)}${action('boost','Boost','',locked)}${action('strafe','→',1,locked)}</div>`
  const c = p.classicCombat
  if (!c || p.classicProperties?.canCombatManeuver===false || !p.combatBoostSpeed&&!p.combatStrafeSpeed) return ''
  const key = (type,label,active) =>
    `<button class="btn" data-thrust="${type}" aria-label="Hold to ${type==='boost'?'boost':'strafe '+type}" aria-pressed="${active}"${disabled(locked)}>${label}</button>`
  return `${meter('Maneuver',c.charge*100,'blue')}
    <div class="thrusters">
      ${p.combatStrafeSpeed?key('port','←',c.strafeRequest<0):''}
      ${p.combatBoostSpeed?key('boost','Boost',c.boostRequest>0):''}
      ${p.combatStrafeSpeed?key('starboard','→',c.strafeRequest>0):''}
    </div>`
}

function docking(g,locked,dest,launch=false) {
  const p=g.player
  if(p.docked && p.classicProperties?.canDock===false)return action('undock','Undocking disabled','',true)
  if (p.berth) {
    const {phase,launchBlocked}=p.berth
    if(launchBlocked)return action('undock','<span>Launch<small>'+esc(launchBlocked)+'</small></span>','',true)
    return action('undock',({parked:'Launch',enter:'Abort approach',abort:'Backing out',launch:'Launching'})[phase],
      '',phase==='launch'||phase==='abort')
  }
  if(locked)return action('undock',p.docking?'Cancel dock':launch&&p.internalDocked?'Launch':'Undock')
  if(p.classicProperties?.canDock===false)return ''
  const bays=g.objects.filter(o=>!o.outOfRange && o.hull!==0 && (g.classic ? o.classicDockable===true :
    (o.kind==='station'&&o.relation!=='hostile'||o.kind==='ship'&&o.relation==='ally') && distance(p,o)<=10))
  const blocked=!!(p.warp||p.warpLevel>0||p.jumpDelay>0)
  if(bays.length>1)return `<select class="helm-dock" data-select="dockTarget" aria-label="Request docking"${disabled(blocked)}>
    <option value="">Dock (${bays.length})</option>
    ${bays.map(o=>`<option value="${esc(o.id)}">${esc(o.name||o.id)} · ${rangeLabel(g,distance(p,o))}</option>`).join('')}</select>`
  const bay=bays[0]
  const excluded=dest?.bayRestriction?dest:!bay&&g.objects.find(o=>o.bayRestriction&&!o.outOfRange&&distance(p,o)<48)
  if (!bay && excluded) return action('dock','<span>Dock<small>'+esc(excluded.bayRestriction)+'</small></span>','',true)
  return action('dock',bay?`<span>Dock<small>${esc(bay.name||bay.id)}</small></span>`:'Dock',bay?.id,!bay||blocked)
}

function navigation(g,dest,locked) {
  const p=g.player
  if(p.manual){
    const {altitude,ceiling,ahead,lastHit}=p.manual
    function range(label,metres,rate){
      const limit=Math.max(12,rate*2.5)
      return `<div class="helm-reading"><span>${label}</span><strong${metres!=null&&metres<limit?' class="drive-blocked"':''}>${metres==null?'Clear':Math.floor(metres)+' m'}</strong></div>`
    }
    return `<div class="bank right nav-options">
      ${range('Ahead',ahead,p.speed*100)}
      ${range('Above',ceiling,p.manual.vY)}
      ${range('Below',altitude,-p.manual.vY)}
      ${lastHit?`<div class="helm-reading"><span class="drive-blocked">${esc(lastHit.label)} · ${lastHit.speed} m/s</span></div>`:''}
      ${thrusters(p,locked,g.classic)}
    </div>`
  }
  const list=objects(g,'helm').filter(o=>o.id===dest?.id ||
    !['asteroid','missile'].includes(o.kind)&&!['Zone','Nebula','Mine'].includes(o.classicType))
  const approach=dest&&p.destination===dest.id
  const host=locked&&g.objects.find(o=>o.id===(p.docking||p.docked))
  const status=p.berth?bayName(p.berth)+' · '+({parked:'Docked',enter:'Approach',launch:'Launch',abort:'Abort'})[p.berth.phase]:
    p.docking?'Docking':'Docked'
  return `<div class="bank right nav-options">
    ${locked?`<div class="helm-reading"><strong>${status}</strong><span>${esc(host?.name)}</span></div>`:
      `<select aria-label="Navigation destination" data-select="focus"${disabled(!list.length)}>
        ${list.map(o=>`<option value="${esc(o.id)}"${dest?.id===o.id?' selected':''}>${esc(o.name||o.id)}</option>`).join('')||'<option>No contacts</option>'}
      </select>
      ${dest?stat(bearing(p,dest),rangeLabel(g,distance(p,dest))):''}`}
    <div class="nav-actions">
      ${locked?'':action('navigate',approach?'En route':'Navigate',dest?.id,!dest||approach)}
      ${docking(g,locked,dest)}
    </div>
    ${thrusters(p,locked,g.classic)}
  </div>`
}

// Direct increments complement the full-travel sliders on small touchscreens.
function trim(type,value,step,off) {
  const course=type==='course'
  return `<div class="helm-trim">${[-step,step].map(n=>{
    const next=course?(value+n+360)%360:clamp(value+n,-100,100)
    const label=(n>0?'+':'−')+step+(course?'°':'')
    return `<button data-act="${type}" data-value="${next}" aria-label="${course?'Course':'Throttle'} ${label}${course?'':'%'}"${disabled(off||next===value)}>${label}</button>`
  }).join('')}</div>`
}

export function helmReadouts(g,extra='') {
  const p=g.player
  const impulse=g.classic?Math.round((p.impulseActual||0)*100)+'%':rangeLabel(g,p.impulseSpeed??p.speed)+'/s'
  const fault=g.classic&&p.classicSystems?.impulse&&!effectiveness(p,p.classicSystems.impulse)
  return `<div class="helm-stats" aria-label="Flight readouts">
    ${stat('Heading',degrees(p.heading))}
    ${stat('Speed',g.classic?flightSpeed(p):rangeLabel(g,p.speed)+'/s')}
    ${stat('Impulse',fault?'Offline':impulse)}${extra}
  </div>`
}

function flightFaders(g,throttle,course,locked,delayed) {
  return `<div class="drive">
    <div>${fader('throttle','Throttle',throttle,-100,100,g.classic?1:5,'%',delayed)}
      ${trim('throttle',throttle,10,delayed)}</div>
    <div>${fader('course','Course',course,0,359,1,'°',locked)}
      ${trim('course',course,5,locked)}</div>
  </div>`
}

export function fighterFlightControls(g,ui,handheld=false) {
  const p=g.player
  const locked=!!(p.docked||p.docking)
  const throttle=Math.round(p.throttle??0)
  const course=(Math.round(p.course??p.heading)%360+360)%360
  return `<div class="fighter-flight">
    ${handheld?flightFaders(g,throttle,course,locked,locked||p.jumpDelay>0):!ui.fighterSliders?`
    <div class="fighter-stick" data-key="flight-stick" role="group"
      aria-label="Flight stick. Up and down adjust throttle. Left and right turn. Release to hold. Switch to sliders for precise control."
      aria-disabled="${!!(locked||p.berth?.phase==='parked'||p.berth?.phase==='launch'||p.apronExit)}">
      <span>+ Throttle</span><i data-fighter-knob></i><span>− Throttle</span>
    </div>`:`
    ${fader('throttle','Throttle',throttle,-100,100,1,'%',locked||p.jumpDelay>0)}
    <div class="fighter-course"><span>Course <b>${degrees(course)}</b></span>${trim('course',course,5,locked)}</div>`}
    <div class="fighter-actions fighter-launch">
      ${docking(g,locked,selection(g,'helm',ui),true)}
      ${action('stop','All stop','',locked)}
    </div>
  </div>`
}

export function helm(g,ui,focus=selection(g,'helm',ui),{compact=false,externalReadouts=false}={}) {
  const p=g.player
  const locked=!!(p.docked||p.docking),delayed=locked||p.jumpDelay>0
  const throttle=Math.round(p.throttle),course=(Math.round(p.course)%360+360)%360
  const drive=drives(g,ui,locked)
  const readouts=externalReadouts?'':helmReadouts(g)
  const stop=action('stop','All stop','',locked)
  const nav=navigation(g,focus,locked)
  return `<section class="instruments helm classic-helm${drive.extra&&!compact?' dual-drive':''}">
    <div class="helm-port">
      ${compact?'':readouts}
      <div class="bank left">
        ${flightFaders(g,throttle,course,locked,delayed)}
        ${compact?'':stop}
      </div>
      ${compact?stop:''}
    </div>
    ${radar(g,false,'helm',ui)}
    ${compact?readouts:''}
    ${drive.extra&&!compact?`<div class="bank drive-options extra-drive">${drive.extra}</div>`:''}
    <div class="helm-starboard">
      ${compact?nav:''}
      <div class="bank drive-options">${drive.main}</div>
      ${compact?drive.extra:nav}
    </div>
  </section>`
}

// Hold two controls together for a diagonal maneuver. A single release must
// preserve the other axis. Capture keeps the stop event even off the button.
export function bindManeuvers(send) {
  const held = new Map()
  const update = () => {
    const keys = new Set(held.values())
    send({type:'maneuver', boost:+keys.has('boost'), strafe:+keys.has('starboard') - +keys.has('port')})
  }
  const release = id => { if (held.delete(id)) update() }
  let drag
  document.addEventListener('scopepinch',()=>{drag=undefined})
  function reset() {
    drag = undefined
    if (held.size) { held.clear(); update() }
  }
  document.addEventListener('pointerdown', event => {
    if (event.button !== 0) return
    const key = event.target.closest?.('[data-thrust]:enabled')
    if (key) {
      key.setPointerCapture(event.pointerId)
      held.set(event.pointerId, key.dataset.thrust)
      update()
      return
    }
    const svg = event.target.closest?.('.classic-helm svg[data-scope]')
    if (!svg) return
    svg.setPointerCapture(event.pointerId)
    drag = {svg, id:event.pointerId, x:event.clientX, y:event.clientY, last:0,
      ready:event.timeStamp+(event.pointerType==='touch'?85:0)}
  })
  function steer(event, finish) {
    if (drag?.id !== event.pointerId) return
    const {svg, x, y, last} = drag
    if (!last && Math.hypot(event.clientX - x, event.clientY - y) < 5) return
    if (!finish && (event.timeStamp<drag.ready || event.timeStamp - last < 65)) return
    const box = svg.getBoundingClientRect()
    const angle = Math.atan2(event.clientX - box.x - box.width / 2, box.y + box.height / 2 - event.clientY)
    send({type:'course', heading:Math.round(angle * 180 / Math.PI + 360) % 360})
    drag.last = event.timeStamp
    // A tap still goes to tapScope for contact selection. Suppress the
    // synthetic click immediately following an actual drag.
    if (finish) {
      const block = e => e.stopImmediatePropagation()
      svg.addEventListener('click', block, {once:true})
      setTimeout(() => svg.removeEventListener('click', block), 200)
    }
  }
  document.addEventListener('pointermove', event => steer(event, false))
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) document.addEventListener(type, event => {
    if (type === 'pointerup') steer(event, true)
    if (drag?.id === event.pointerId) drag = undefined
    release(event.pointerId)
  })
  document.addEventListener('keydown', event => {
    const key = event.target.closest?.('[data-thrust]:enabled')
    if (!key || ![' ', 'Enter'].includes(event.key)) return
    event.preventDefault()
    if (!event.repeat) { held.set(event.key, key.dataset.thrust); update() }
  })
  document.addEventListener('keyup', event => release(event.key))
  // Assistive activation can dispatch a click without a pointer or key pair.
  document.addEventListener('click', event => {
    const key = !event.detail && event.target.closest?.('[data-thrust]:enabled')
    if (!key || held.size) return
    const axis = key.dataset.thrust
    send(axis === 'boost' ? {type:'boost'} : {type:'strafe', direction:axis === 'port' ? -1 : 1})
  })
  window.addEventListener('blur', reset)
  window.addEventListener('pagehide', reset)
  document.addEventListener('visibilitychange', reset)
}

const systems = {
  reactor: ['Reactor', 'system_reactor', 'Output'],
  beamweapons: ['Beams', 'system_beam', 'Fire rate'],
  missilesystem: ['Missiles', 'system_missile', 'Reload rate'],
  maneuvering: ['Maneuver', 'system_maneuver', 'Turn rate'],
  impulse: ['Impulse', 'system_impulse', 'Speed'],
  warpdrive: ['Warp', 'system_warpdrive', 'Speed'],
  jumpdrive: ['Jump', 'system_jumpdrive', 'Activation'],
  frontshield: ['Front shield', 'shields-fore', 'Charge rate'],
  rearshield: ['Rear shield', 'shields-aft', 'Charge rate']
}
export const systemName = key => systems[key]?.[0] || key || 'Passage'
const symbol = key => systems[key]?.[1]
  ? `<img src="/classic/resources/gui/icons/${systems[key][1]}.png" alt="">` : ''

function reading(value, limit, color, unit = '%', marker = '', title = '') {
  const width = clamp(value * 100 / limit, 0, 100)
  return `<span class="reading" style="--level:${width}%;--fill:var(--${color})"${title?` title="${esc(title)}"`:''}>${unit ? pct(value) : decimal(value)}${marker?`<i aria-hidden="true">${marker}</i>`:''}</span>`
}

// Matches the native heating formula in tickClassicSystems and the power
// transaction in tickClassicEnergy. Keep requested and applied values distinct.
function heatTrend(sys) {
  return (Math.pow(1.7,sys.power/100-1)-(1.01+sys.coolant*.1))*(sys.heatRate??.05)
}
function powerFlow(p,sys) {
  const factor=(sys.powerFactor??0)*.08*60
  if(factor>=0)return -factor*sys.power/100
  const effect=effectiveness(p,sys)
  return -factor*(effect>1?(1+effect)/2:effect)
}
const energyRate=value=>`${value>0?'+':''}${decimal(value)}/min`
function energySnapshot(g,ui) {
  const p=g.player, capacity=p.classicEnergyMax??1000
  const amount=p.energy*capacity/100, prior=ui.engineeringEnergy
  if(!prior || prior.ship!==p.id || g.time<prior.time || g.time-prior.time>8 || prior.capacity!==capacity) {
    ui.engineeringEnergy={ship:p.id,capacity,amount,time:g.time,rate:null}
  } else if(g.time-prior.time>=1) {
    ui.engineeringEnergy={...prior,rate:(amount-prior.amount)*60/(g.time-prior.time),amount,time:g.time}
  }
  return {amount,capacity,rate:ui.engineeringEnergy.rate}
}

function systemEffects(p,key,sys) {
  const effect=effectiveness(p,sys)
  const average=(a,b)=>(effectiveness(p,p.classicSystems[a])+effectiveness(p,p.classicSystems[b]))/2
  const details=[]
  if(key==='beamweapons'&&p.classicBeamWeapons?.some(m=>m?.turret_arc>0))details.push(stat('Turret speed',pct(effect*100)))
  if(['impulse','maneuvering'].includes(key)&&p.classicCombat)details.push(stat('Combat recharge',pct(average('impulse','maneuvering')*100)))
  if(key==='jumpdrive') {
    details.push(stat('Jump recharge',pct((-.25+1.25*effect)*100)))
    if(p.jumpDelay>0)details.push(stat('Jump activation',effect>0?Math.ceil(p.jumpDelay/effect)+'s':'Delayed'))
  }
  if(['frontshield','rearshield'].includes(key)) {
    if(p.classicCalibration>0)details.push(stat('Calibration rate',pct(average('frontshield','rearshield')*100)))
    const reduction=(Math.pow(effect,1.6)-1)/7*100
    details.push(stat(reduction>=0?'Damage negated':'Extra damage',pct(Math.abs(reduction))))
  }
  return details.join('')
}

function systemList(p, selected) {
  const coolant = p.classicHasCoolant
  return `<div class="system-list${coolant ? ' cooled' : ''}" data-key="systems">
    <div class="system-titles"><span>System</span><span>Health</span><span>Heat</span><span>Power</span>${coolant ? '<span>Coolant</span>' : ''}</div>
    ${Object.entries(p.classicSystems).map(([key, sys]) => {
      const trend=coolant?heatTrend(sys):0, trendText=trend>.0001?'heating':trend<-.0001&&sys.heat>0?'cooling':''
      const heatWarning=sys.heat>=90?' · overheating risk':''
      return `<button data-act="system" data-value="${esc(key)}" aria-pressed="${key === selected}"
        aria-label="${esc(systemName(key))}, health ${pct(sys.health)}, heat ${pct(sys.heat)}${trendText?', '+trendText:''}${heatWarning}, power ${pct(sys.power)}, requested ${pct(sys.powerRequest)}${coolant ? ', coolant ' + decimal(sys.coolant)+', requested '+decimal(sys.coolantRequest) : ''}">
        <span>${symbol(key)}${esc(systemName(key))}</span>
        ${reading(sys.health, 100, sys.health < 50 ? 'coral' : 'green')}
        ${reading(sys.heat, 100, sys.heat >= 90 ? 'coral' : 'gold','%',trendText==='heating'?'↑':trendText==='cooling'?'↓':'',trendText+heatWarning)}
        ${reading(sys.power, 300, 'lavender','%',Math.abs(sys.powerRequest-sys.power)>=1?(sys.powerRequest>sys.power?'↑':'↓'):'','Requested '+pct(sys.powerRequest))}
        ${coolant ? reading(sys.coolant, 10, 'blue', '',Math.abs(sys.coolantRequest-sys.coolant)>=.1?(sys.coolantRequest>sys.coolant?'↑':'↓'):'','Requested '+decimal(sys.coolantRequest)) : ''}
      </button>`
    }).join('')}
  </div>`
}

export function glassServiceButton(p) {
  const job=p.berth?.windows
  if(!job)return ''
  return action('serviceGlass',icon('repair')+(job.active?'Sealing glass · ':'Repair windows · ')+job.count,'',job.active)
}

function allocations(p, key, max, crew, number, compact) {
  const sys = p.classicSystems[key]
  const properties = p.classicProperties || {}
  const limit = !p.classicHasCoolant && !p.classicSystems.reactor ? 100 : 300
  const repair = crew && p.classicRooms?.some(room => room.system === key)
  const reserve=clamp(max-Object.values(p.classicSystems).reduce((sum,s)=>sum+s.coolantRequest,0),0,max)
  const output=key==='reactor'?stat('Energy output',energyRate(powerFlow(p,sys))):stat(systems[key]?.[2] || 'Effectiveness', pct(effectiveness(p, sys) * 100))
  return `<div class="bank allocations" data-key="controls-${esc(key)}">
    <h3>${symbol(key)}${esc(systemName(key))}</h3>
    ${glassServiceButton(p)}
    ${output}
    ${compact?`<div class="handheld-system-vitals">${stat('Integrity',pct(sys.health))}${stat('Heat',pct(sys.heat))}</div>`:''}
    ${systemEffects(p,key,sys)}
    ${p.classicHasCoolant&&sys.heat>=90?'<p class="overheat-warning">'+icon('alert')+' Overheat risk</p>':''}
    ${sys.hacked > 0 ? stat('Hacked', pct(sys.hacked)) : ''}
    ${sys.healthMax < 100 ? stat('Max health', pct(sys.healthMax)) : ''}
    ${fader('power', 'Power · '+pct(sys.power)+' live', Math.round(sys.powerRequest), 0, limit, 1, '%', false, key)}
    ${p.classicHasCoolant ? `
      ${fader('coolant', 'Coolant · '+decimal(sys.coolant)+' live', decimal(sys.coolantRequest), 0, Math.min(10, max), .1, '', properties.autoCoolant, key)}
      <details class="coolant-distribution"><summary>Coolant reserve</summary>${fader('coolantReserve','Reserve request',decimal(reserve),0,max,.1,'',properties.autoCoolant)}</details>
      ${toggle('autoCoolant', 'Auto coolant', properties.autoCoolant)}` : ''}
    ${repair ? action('assignCrew', icon('repair') + 'Send crew ' + number, crew.id, false, key) : ''}
  </div>`
}

function deckPlan(p, crew) {
  const rooms = p.classicRooms
  const left = Math.min(...rooms.map(r => r.position[0]))
  const top = Math.min(...rooms.map(r => r.position[1]))
  const width = Math.max(...rooms.map(r => r.position[0] + r.size[0])) - left
  const height = Math.max(...rooms.map(r => r.position[1] + r.size[1])) - top
  const place = (x, y, w = 1, h = 1) => `left:${(x - left) / width * 100}%;top:${(y - top) / height * 100}%;width:${w / width * 100}%;height:${h / height * 100}%`
  const path = [[crew.x, crew.y], ...crew.route].map(([x, y]) => `${x - left + .5},${y - top + .5}`).join(' ')
  const deck = rooms.map(({position:[x,y], size:[w,h], system}) => {
    const sys = p.classicSystems[system]
    const status = !sys ? 'passage' : sys.health < 50 ? 'critical' : sys.health < sys.healthMax ? 'damaged' : 'normal'
    const cells = Array.from({length:w * h}, (_, i) => {
      const tx = x + i % w, ty = y + Math.floor(i / w)
      const target = tx === crew.target[0] && ty === crew.target[1]
      return `<button data-act="moveRepair" data-value="${esc(crew.id)}" data-mode="${tx},${ty}" aria-pressed="${target}"
        aria-label="Move crew to ${esc(systemName(system))}, cell ${tx}, ${ty}${sys ? ', health ' + pct(sys.health) : ''}"></button>`
    })
    return `<div class="deck-room ${status}" style="${place(x,y,w,h)};grid-template-columns:repeat(${w},1fr)">
      ${symbol(system)}${cells.join('')}</div>`
  })
  return `<div class="deck-view" data-key="deck">
    <div class="deck-plan" style="--cols:${width};--rows:${height}">
      ${deck.join('')}
      ${(p.classicDoors || []).map(([x,y,h]) => `<i style="${h ? place(x+.26,y-.05,.48,.1) : place(x-.05,y+.26,.1,.48)}"></i>`).join('')}
      <svg viewBox="0 0 ${width} ${height}" aria-hidden="true"><polyline points="${path}"/></svg>
      ${p.classicRepairCrew.map((member, i) =>
        `<button data-act="crew" data-value="${esc(member.id)}" aria-pressed="${member === crew}" aria-label="Select crew ${i+1}" style="${place(member.x,member.y)}">${i+1}</button>`).join('')}
    </div>
  </div>`
}

function crewControls(p, crew, number) {
  const [x,y] = crew.target
  const room = p.classicRooms.find(({position:[a,b], size:[w,h]}) => x >= a && y >= b && x < a+w && y < b+h)
  const system = p.classicSystems[room?.system]
  return `<div class="bank crew-controls" data-key="crew">
    <h3>${icon('crew')} Repair crew</h3>
    ${glassServiceButton(p)}
    ${choices('crew', p.classicRepairCrew.map((c,i) => [c.id,i+1]), crew.id, 'Repair crew')}
    ${stat(crew.route.length ? 'To' : 'At', esc(systemName(room?.system)))}
    ${system ? meter('Health', clamp(system.health, 0, 100), 'green') : ''}
    <p>Tap a room to send crew ${number}.</p>
    ${action('assignCrew', 'Stop crew', crew.id, !crew.route.length)}
    ${toggle('autoRepair', 'Auto repair', p.classicProperties?.autoRepair)}
  </div>`
}

export function engineering(g, ui, {compact=false}={}) {
  const p = g.player
  const keys = Object.keys(p.classicSystems || {})
  if (!keys.length) return '<section>'+ (glassServiceButton(p)||'No controllable systems on this ship.')+'</section>'
  const key = keys.includes(ui.system) ? ui.system : keys[0]
  const max = p.classicProperties?.maxCoolant ?? g.coolantBudget ?? 10
  const used = Object.values(p.classicSystems).reduce((sum, s) => sum + s.coolant, 0)
  const members = p.classicRepairCrew || []
  const crew = members.find(c => String(c.id) === ui.crew) || members[0]
  const number = members.indexOf(crew) + 1
  const hasDeck = crew && p.classicRooms?.length
  const deck = hasDeck && ui.engineeringPage === 'deck'
  const energy=energySnapshot(g,ui), balance=Object.values(p.classicSystems).reduce((sum,sys)=>sum+powerFlow(p,sys),0)
  return `<section class="classic-engineering">
    <div class="engineering-tabs">
      ${hasDeck ? choices('engineeringPage', [['systems', 'Systems'], ['deck', 'Repairs']], deck ? 'deck' : 'systems', 'Engineering controls') : ''}
      ${p.classicSystems.reactor ? `<div class="engineering-energy"><span>Energy</span><b>${Math.round(energy.amount)}/${energy.capacity}</b><small data-draining="${(energy.rate??balance)<0}">${energy.rate===null?'Balance ':''}${energyRate(energy.rate??balance)}</small></div>` : ''}
      ${p.classicHasCoolant ? stat('Coolant free', decimal(Math.max(0,max-used)) + '/' + max) : ''}
      ${p.classicProperties?.canSelfDestruct && !p.classicSelfDestruct?.active ?
        '<button class="scuttle" data-act="destructArm" aria-label="Self-destruct controls" title="Self-destruct controls">' + icon('alert') + '</button>' : ''}
    </div>
    ${deck ? deckPlan(p, crew) + crewControls(p, crew, number) : systemList(p, key) + allocations(p, key, max, crew, number, compact)}
  </section>`
}

export function selfDestruct(g, ui, role) {
  const destruct = g.player.classicSelfDestruct
  const engineer = role === 'engineering'
  if (!destruct?.active) {
    if (!engineer || !ui.destructArm || !g.player.classicProperties?.canSelfDestruct) return ''
    return `<aside class="destruct" role="alert">
      <h2>Arm self-destruct?</h2>
      <p>After three codes are confirmed, the ship will explode in ten seconds. The countdown cannot be stopped.</p>
      <div>${action('destructDismiss','Cancel')}${action('selfDestructActivate','Arm sequence')}</div>
    </aside>`
  }
  if (destruct.countdown > 0)
    return `<aside class="destruct brief" role="alert">Self-destruct in ${Math.ceil(destruct.countdown)}s</aside>`
  const own = destruct.entries.filter(e => e.entryRole === role || e.showRole === role)
  const progress = destruct.entries.filter(e => e.confirmed).length
  if (ui.hideCodes || !own.length && !engineer)
    return `<aside class="destruct brief">${own.length || engineer ? action('destructFold','Self-destruct · Codes '+progress+'/3') : 'Self-destruct · '+progress+'/3 codes'}</aside>`
  return `<aside class="destruct">
    <h2 role="alert">Self-destruct · ${progress}/3 codes</h2>
    ${own.map(e => {
      const label = 'Code ' + (e.index + 1)
      if (e.confirmed) return `<p>${label} confirmed</p>`
      const reveal = e.showRole === role, enter = e.entryRole === role
      const help = reveal ? (enter ? '' : ' for ' + stations[e.entryRole][0]) : ' from ' + stations[e.showRole][0]
      return `<div class="authorization" data-key="code-${e.index}">
        <p>${label}${help}${reveal ? ' <b>' + String(e.code).padStart(5,'0') + '</b>' : ''}</p>
        ${enter ? `<form data-authorization="${e.index}">
          <input name="authorization" aria-label="${label}" required autocomplete="off" inputmode="numeric" maxlength="5" pattern="[0-9]{5}" placeholder="00000">
          <button class="btn" type="submit">Confirm</button>
        </form>` : ''}
      </div>`
    }).join('')}
    <div>${action('destructFold','Hide codes')}${engineer ? action('selfDestructCancel','Abort sequence') : ''}</div>
  </aside>`
}
