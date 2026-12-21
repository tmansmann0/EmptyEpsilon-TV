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

function drives(g, ui, locked) {
  const p = g.player
  const jammed = g.objects.some(o => o.warpJammerRadius > 0 && distance(o, p) < o.warpJammerRadius)
  const [min, max] = p.classicJumpRange ?? [5000, 50000]
  const charge = p.classicJumpDriveCharge ?? 0
  const jumping = p.jumpDelay > 0
  const jump = clamp(jumping ? p.jumpDistance / 1000 : ui.jumpDistance ?? 10, min / 1000, max / 1000)
  const levels = Array.from({length: (p.warpMaxLevel ?? 4) + 1}, (_, i) => [i, i || 'Off'])
  return `<div class="bank drive-options" data-key="drive">
    ${jammed ? '<h3>Drive jammed</h3>' : ''}
    ${p.classicWarpDrive ? `
      ${stat('Warp', (p.warpLevel || 0).toFixed(1))}
      ${choices('warpLevel', levels, p.warpRequest ?? 0, 'Warp factor', locked || jumping)}` : ''}
    ${p.classicJumpDrive ? `
      ${fader('jumpDistance', 'Distance', jump, min / 1000, max / 1000, .1, ' u', locked || jumping)}
      ${jumping ? action('abortJump', 'Abort · ' + jumpStatus(p)) :
        charge < max ? meter('Charging', Math.max(0, charge / max) * 100, 'lavender') :
        action('jumpDrive', 'Jump ' + jump + ' u', decimal(jump * 10), locked || jammed)}` : ''}
  </div>`
}

function thrusters(p, locked) {
  const c = p.classicCombat
  if (!c || p.classicProperties?.canCombatManeuver === false || !p.combatBoostSpeed && !p.combatStrafeSpeed) return ''
  const key = (type, label, active) =>
    `<button class="btn" data-thrust="${type}" aria-label="Hold to ${type === 'boost' ? 'boost' : 'strafe ' + type}" aria-pressed="${active}"${disabled(locked)}>${label}</button>`
  return `${meter('Maneuver', c.charge * 100, 'blue')}
    <div class="thrusters">
      ${p.combatStrafeSpeed ? key('port', '←', c.strafeRequest < 0) : ''}
      ${p.combatBoostSpeed ? key('boost', 'Boost', c.boostRequest > 0) : ''}
      ${p.combatStrafeSpeed ? key('starboard', '→', c.strafeRequest > 0) : ''}
    </div>`
}

function navigation(g, dest, locked) {
  const p = g.player
  // Large belts can contain hundreds of rocks. A tapped rock is still a
  // destination, but the full belt does not belong in the navigation menu.
  const list = objects(g, 'helm').filter(o => o.id === dest?.id ||
    !['asteroid', 'missile'].includes(o.kind) && !['Zone', 'Nebula', 'Mine'].includes(o.classicType))
  const dockable = dest?.kind === 'station' && dest.relation !== 'hostile' || dest?.kind === 'ship' && dest.relation === 'ally'
  const range = 10 + (dest?.collisionRadius ?? dest?.radius ?? 1)
  const d = dest ? distance(p, dest) : Infinity
  const approach = dest && p.destination === dest.id
  const canDock = dockable && d <= range && !p.warp && !(p.warpLevel > 0 || p.jumpDelay > 0)
  return `<div class="bank nav-options" data-key="nav">
    <select aria-label="Navigation destination" data-select="focus"${disabled(!list.length)}>
      ${list.map(o => `<option value="${esc(o.id)}"${dest?.id === o.id ? ' selected' : ''}>${esc(o.name || o.id)}</option>`).join('') || '<option>No contacts</option>'}
    </select>
    ${dest ? stat(bearing(p, dest), rangeLabel(g, d)) : ''}
    <div class="nav-actions">
      ${action('navigate', approach ? 'En route' : 'Navigate', dest?.id, !dest || approach || locked)}
      ${locked ? action('undock', p.docking ? 'Cancel dock' : 'Undock') :
        p.classicProperties?.canDock !== false ? action('dock', 'Dock', dest?.id, !canDock) : ''}
    </div>
    ${thrusters(p, locked)}
  </div>`
}

export function helm(g, ui, focus = selection(g, 'helm', ui)) {
  const p = g.player
  const locked = !!(p.docked || p.docking)
  const hasDrive = p.classicWarpDrive || p.classicJumpDrive
  const page = hasDrive && ui.helmPage === 'drive' ? 'drive' : 'nav'
  const driveTitle = jumpStatus(p) || (p.warpLevel > 0 ? 'Warp ' + p.warpLevel.toFixed(1) : 'Drives')
  return `<section class="instruments helm classic-helm">
    <div class="bank left">
      ${stat('Heading', degrees(p.heading))}
      ${stat('Speed', flightSpeed(p))}
      <div class="drive">
        ${fader('throttle', 'Throttle', Math.round(p.throttle), -100, 100, 1, '%', locked || p.jumpDelay > 0)}
        <div>${fader('course', 'Course', Math.round(p.course) % 360, 0, 359, 1, '°', locked)}</div>
      </div>
      ${action('stop', 'All stop', '', locked)}
    </div>
    ${radar(g, false, 'helm', ui)}
    <div class="bank right">
      ${hasDrive ? choices('helmPage', [['nav', 'Nav'], ['drive', driveTitle]], page, 'Helm controls') : ''}
      ${page === 'nav' ? navigation(g, focus, locked) : drives(g, ui, locked)}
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
    drag = {svg, id:event.pointerId, x:event.clientX, y:event.clientY, last:0}
  })
  function steer(event, finish) {
    if (drag?.id !== event.pointerId) return
    const {svg, x, y, last} = drag
    if (!last && Math.hypot(event.clientX - x, event.clientY - y) < 5) return
    if (!finish && event.timeStamp - last < 65) return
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

function reading(value, limit, color, unit = '%') {
  const width = clamp(value * 100 / limit, 0, 100)
  return `<span class="reading" style="--level:${width}%;--fill:var(--${color})">${unit ? pct(value) : decimal(value)}</span>`
}

function systemList(p, selected) {
  const coolant = p.classicHasCoolant
  return `<div class="system-list${coolant ? ' cooled' : ''}" data-key="systems">
    <div class="system-titles"><span>System</span><span>Health</span><span>Heat</span><span>Power</span>${coolant ? '<span>Coolant</span>' : ''}</div>
    ${Object.entries(p.classicSystems).map(([key, sys]) =>
      `<button data-act="system" data-value="${esc(key)}" aria-pressed="${key === selected}"
        aria-label="${esc(systemName(key))}, health ${pct(sys.health)}, heat ${pct(sys.heat)}, power ${pct(sys.power)}${coolant ? ', coolant ' + decimal(sys.coolant) : ''}">
        <span>${symbol(key)}${esc(systemName(key))}</span>
        ${reading(sys.health, 100, sys.health < 50 ? 'coral' : 'green')}
        ${reading(sys.heat, 100, sys.heat > 75 ? 'coral' : 'gold')}
        ${reading(sys.power, 300, 'lavender')}
        ${coolant ? reading(sys.coolant, 10, 'blue', '') : ''}
      </button>`).join('')}
  </div>`
}

function allocations(p, key, max, crew, number) {
  const sys = p.classicSystems[key]
  const properties = p.classicProperties || {}
  const limit = !p.classicHasCoolant && !p.classicSystems.reactor ? 100 : 300
  const repair = crew && p.classicRooms?.some(room => room.system === key)
  return `<div class="bank allocations" data-key="controls-${esc(key)}">
    <h3>${symbol(key)}${esc(systemName(key))}</h3>
    ${stat(systems[key]?.[2] || 'Effectiveness', pct(effectiveness(p, sys) * 100))}
    ${sys.hacked > 0 ? stat('Hacked', pct(sys.hacked)) : ''}
    ${sys.healthMax < 100 ? stat('Max health', pct(sys.healthMax)) : ''}
    ${fader('power', 'Power', Math.round(sys.powerRequest), 0, limit, 1, '%', false, key)}
    ${p.classicHasCoolant ? `
      ${fader('coolant', 'Coolant', decimal(sys.coolantRequest), 0, Math.min(10, max), .1, '', properties.autoCoolant, key)}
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
    ${choices('crew', p.classicRepairCrew.map((c,i) => [c.id,i+1]), crew.id, 'Repair crew')}
    ${stat(crew.route.length ? 'To' : 'At', esc(systemName(room?.system)))}
    ${system ? meter('Health', clamp(system.health, 0, 100), 'green') : ''}
    <p>Tap a room to send crew ${number}.</p>
    ${action('assignCrew', 'Stop crew', crew.id, !crew.route.length)}
    ${toggle('autoRepair', 'Auto repair', p.classicProperties?.autoRepair)}
  </div>`
}

export function engineering(g, ui) {
  const p = g.player
  const keys = Object.keys(p.classicSystems || {})
  if (!keys.length) return '<section>No controllable systems on this ship.</section>'
  const key = keys.includes(ui.system) ? ui.system : keys[0]
  const max = p.classicProperties?.maxCoolant ?? g.coolantBudget ?? 10
  const used = Object.values(p.classicSystems).reduce((sum, s) => sum + s.coolant, 0)
  const members = p.classicRepairCrew || []
  const crew = members.find(c => String(c.id) === ui.crew) || members[0]
  const number = members.indexOf(crew) + 1
  const hasDeck = crew && p.classicRooms?.length
  const deck = hasDeck && ui.engineeringPage === 'deck'
  const energy = Math.round(p.energy * (p.classicEnergyMax ?? 1000) / 100)
  return `<section class="classic-engineering">
    <div class="engineering-tabs">
      ${hasDeck ? choices('engineeringPage', [['systems', 'Systems'], ['deck', 'Repairs']], deck ? 'deck' : 'systems', 'Engineering controls') : ''}
      ${stat('Energy', energy)}
      ${p.classicHasCoolant ? stat('Coolant', decimal(used) + '/' + max) : ''}
      ${p.classicProperties?.canSelfDestruct && !p.classicSelfDestruct?.active ?
        '<button class="scuttle" data-act="destructArm" aria-label="Self-destruct controls" title="Self-destruct controls">' + icon('alert') + '</button>' : ''}
    </div>
    ${deck ? deckPlan(p, crew) + crewControls(p, crew, number) : systemList(p, key) + allocations(p, key, max, crew, number)}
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
