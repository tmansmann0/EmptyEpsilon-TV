import {screenAllowed} from '../classic-rules.js'
import {screenNames,sectorAt} from '../main-screen.js'
import {weapons as classicWeapons} from './classic-weapons.js'
import {helm as classicHelm, engineering as classicEngineering, flightSpeed} from './classic-flight.js'
import {science as classicScience, relay as classicRelay} from './classic-sensors.js'
import {camera, cap, control, degrees, disabled, esc, meter, pct} from './shared.js'
import {icon} from './icons.js'
import {bearing, canHail, distance, km, objects, radar, selection} from './scope.js'

const stat = (name, value) => `<div class="stat"><span>${name}</span><b>${value}</b></div>`
const button = (act, label, value = '', off = false, style = '') =>
  `<button class="btn ${style}" data-act="${act}" data-value="${esc(value)}"${disabled(off)}>${label}</button>`

function choices(items, action) {
  if (!items?.length) return ''
  const count = action === 'reply' && items.length > 3 ? `<small>/${String(items.length).padStart(2, '0')}</small>` : ''
  return `<div class="choices">${items.map((opt, i) => `<button data-act="${action}" data-value="${esc(opt.id)}">
    <b>${String(i + 1).padStart(2, '0')}${count}</b><span>${esc(opt.label)}${icon('right')}</span>
  </button>`).join('')}</div>`
}

function toggle(action, label, enabled, symbol) {
  return `<button class="btn toggle" data-act="${action}" aria-pressed="${!!enabled}">${icon(symbol)} ${label}<b>${enabled ? 'On' : 'Off'}</b></button>`
}

function slider(action, key, label, value, min, max, step = 1, unit = '%') {
  return `<label class="slider">
    <span class="between">${label}<output>${Math.round(value)}${unit}</output></span>
    <input type="range" aria-label="${key ? cap(key) + ' ' : ''}${label}" data-slider="${action}" data-value="${key}" data-unit="${unit}" min="${min}" max="${max}" step="${step}" value="${Math.round(value)}" style="--amount:${(value - min) * 100 / (max - min)}%">
  </label>`
}

function selector(label, action, items, value, empty = '') {
  return `<select aria-label="${esc(label)}" data-select="${action}">
    ${empty ? `<option value="">${empty}</option>` : ''}
    ${items.map(([id, title]) => `<option value="${esc(id)}" ${value === id ? 'selected' : ''}>${esc(title)}</option>`).join('')}
  </select>`
}

function frequencies(type, title, current) {
  return `<div class="frequency"><h3>${title}</h3><div>
    ${[1,2,3,4,5].map(n => `<button data-act="${type}" data-value="${n}" aria-label="${title} ${n}" aria-pressed="${n === current}">${n}</button>`).join('')}
  </div></div>`
}

function picker(g, role, focus) {
  const list = objects(g, role).map(o => [o.id, o.name])
  return selector(role === 'helm' ? 'Navigation destination' : 'Target', role === 'helm' ? 'focus' : 'target', list, focus?.id, role === 'weapons' ? 'Select target' : '')
}

function contacts(g, role, focus) {
  return `<div class="contacts">
    ${objects(g, role).map(o => `<button class="contact" data-act="focus" data-value="${esc(o.id)}" data-relation="${o.relation || 'waypoint'}" aria-pressed="${o.id === focus?.id}">
        <span>${esc(o.name)}</span><small>${bearing(g.player, o)} · ${km(distance(g.player, o))}</small>
      </button>`).join('') || '<p>No contacts in this sector.</p>'}
  </div>`
}

function captain(g, ui) {
  const p = g.player
  const group = (action, states) => `<div class="segments">${states.map(state => `<button data-act="${action}" data-value="${state}" aria-pressed="${g[action] === state}">${screenNames[state] || cap(state)}</button>`).join('')}</div>`
  const alerts = group('alert', ['green','yellow','red'])
  const radarViews = ['tactical','longRange','strategic'].filter(view=>screenAllowed(g,view))
  const views = `<h3>Main screen</h3>
    ${group('view', ['left','front','right'])}
    ${group('view', ['rear','target'])}
    ${radarViews.length?group('view', radarViews):''}
    ${g.hail?.onScreen ? '<small>Comms on screen</small>' : ''}`
  if (!g.classic) return `<section class="instruments captain">
    <div class="bank left">
      <h3>Alert level</h3>${alerts}${views}
      ${stat('Heading', degrees(p.heading))}${stat('Speed', km(p.speed) + '/s')}
    </div>
    ${radar(g, false, 'captain', ui)}
    <div class="bank right">
      <h3>${esc(g.phase)}</h3>
      <p>${esc(g.objective)}</p>
      ${choices(g.choices, 'choose')}
    </div>
  </section>`
  const locks = g.objects.find(o=>o.id===g.target)
  const focus = g.objects.find(o=>o.id===ui.focus?.captain) || locks
  const label = focus?.id===g.target ? 'Target lock' : 'Contact'
  const time = Math.floor(g.time)
  return `<section class="instruments captain command">
    <div class="bank left">
      ${views}
      <h3>Alert level</h3>${alerts}
    </div>
    ${radar(g, false, 'captain', ui)}
    <div class="bank right">
      <section>
        <h3>${esc(p.name)}</h3>
        ${stat('Sector', esc(sectorAt(p.x,p.y)))}
        ${stat('Heading',degrees(p.heading))}
        ${stat('Speed', flightSpeed(p))}
        ${stat('Mission time', Math.floor(time/60)+'m '+String(time%60).padStart(2,'0')+'s')}
      </section>
      <section>
        <h3>${focus ? label : 'Mission'}</h3>
        ${focus ? `${stat('Call sign',esc(focus.name || 'Unknown'))}
          ${stat('Bearing',bearing(p,focus))}
          ${stat('Range',(distance(p,focus)/10).toFixed(2)+' u')}
          ${focus.scanned ? stat('Hull',pct(focus.hull)) : ''}` :
          `<p>${esc(g.objective || 'Select a contact on the radar.')}</p>`}
      </section>
      ${choices(g.choices, 'choose')}
    </div>
  </section>`
}

function helm(g, ui) {
  const p = g.player
  const dest = selection(g, 'helm', ui)
  const d = dest ? distance(p, dest) : Infinity
  const approach = dest && p.destination === dest.id
  const dockable = dest?.kind === 'station' && dest.relation !== 'hostile' || dest?.kind === 'ship' && dest.relation === 'ally'
  return `<section class="instruments helm">
    <div class="bank left">
      ${stat('Heading', degrees(p.heading))}
      ${stat('Speed', km(p.speed) + '/s')}
      <div class="drive">
        ${slider('throttle', '', 'Throttle', p.throttle, -100, 100, 5)}
        <div>${slider('course', '', 'Course', p.course, 0, 359, 1, '°')}
          ${toggle('warp', 'Warp', p.warp, 'helm')}
        </div>
      </div>
      ${button('stop', 'All stop', '', false, 'stop')}
    </div>
    ${radar(g, false, 'helm', ui)}
    <div class="bank right">
      ${picker(g, 'helm', dest)}
      ${dest ? stat(bearing(p, dest), km(d)) : ''}
      ${button('navigate', approach ? 'En route' : 'Navigate', dest?.id, !dest || approach || !!p.docked, 'route')}
      ${p.docked ? button('undock', 'Undock') : button('dock', 'Dock · 10 km', dest?.id, !dockable || d > 10, 'secondary')}
      ${meter('Maneuver', p.maneuver ?? 100, 'blue')}
      <div class="thrusters">${button('strafe', '←', -1)}${button('boost', 'Boost')}${button('strafe', '→', 1)}</div>
    </div>
  </section>`
}

function weapons(g, ui) {
  const p = g.player, target = selection(g, 'weapons', ui)
  const d = target ? distance(p, target) : Infinity
  const fire = weapon => {
    const beam = weapon === 'beam'
    const cooldown = Math.max(p[weapon + 'Cooldown'], beam ? 0 : p.loadTime || 0)
    const range = g.ranges[weapon]
    const offline = p.systems.weapons.power * p.systems.weapons.health < 1000
    const status = cooldown > 0 ? cooldown.toFixed(1) + ' s' : !beam && !p.torpedoes ? 'Empty' : offline ? 'Offline' :
      p.heat >= 95 ? 'Cooling' : p.energy < (beam ? 5 : 3) ? 'Low energy' :
      !target ? 'Range' : d > range ? 'Too far' : 'Ready'
    return button('fire', `${icon(weapon)}<span>${cap(weapon)}${beam ? '' : ' · ' + p.torpedoes}<small>${status} · ${range} km</small></span>`, weapon, status !== 'Ready')
  }
  return `<section class="instruments weapons">
    <div class="bank left">
      ${picker(g, 'weapons', target)}
      ${target ? stat(bearing(p, target), km(d)) + stat('Hull', pct(target.hull)) + stat('Shield', pct(target.shields)) :
        '<p>Tap a radar contact to lock weapons.</p>'}
      <h3>Missile tube</h3>
      ${selector('Missile type', 'load', [['homing','Homing'],['emp','EMP'],['heavy','Heavy']], p.ammo)}
      ${fire('torpedo')}
    </div>
    ${radar(g, false, 'weapons', ui)}
    <div class="bank right">
      ${frequencies('shield', 'Shield frequency', p.shieldFrequency)}
      ${toggle('shields', 'Shields', p.shieldsUp, 'shield')}
      ${frequencies('beam', 'Beam frequency', p.beamFrequency)}
      ${selector('Beam target', 'subsystem', [['hull','Hull'],['engines','Engines'],['weapons','Weapons']], p.subsystem)}
      ${fire('beam')}
    </div>
  </section>`
}

function science(g, ui) {
  if (g.classic) return classicScience(g, ui)
  const p = g.player, focus = selection(g, 'science', ui)
  const scanning = focus && g.scan?.id === focus.id
  const d = focus ? Math.min(...[p, ...(g.probes || [])].map(o => distance(o, focus))) : Infinity
  const tooFar = d > g.ranges.scan
  return `<section class="instruments science">
    <div class="bank left">
      <h3>Contacts</h3>
      ${contacts(g, 'science', focus)}
    </div>
    ${radar(g, false, 'science', ui)}
    <div class="bank right">
      ${focus ? `<h3>${esc(focus.name)}</h3>
        ${stat('Bearing', bearing(p, focus))}${stat('Range', km(distance(p, focus)))}
        ${focus.scanned ? `
          ${stat('Type', cap(focus.kind))}
          ${stat('Faction', esc(focus.faction))}
          ${button('open', 'Database', 'database')}
        ` : button('scan', scanning ? 'Scan ' + pct(g.scan.progress) : tooFar ? 'Beyond ' + g.ranges.scan + ' km' : 'Scan', focus.id, tooFar || scanning)}
      ` : '<p>No signal</p>'}
      ${frequencies('tune', g.scan ? 'Match band ' + g.scan.band : 'Sensor band', p.sensorBand)}
    </div>
  </section>`
}

function engineering(g) {
  const p = g.player, systems = Object.entries(p.systems)
  const total = key => systems.reduce((sum, [, system]) => sum + (system[key] || 0), 0)
  return `<section class="engineering">
    <div class="resources">
      ${stat('Power', total('power') + ' / ' + g.powerBudget)}
      ${stat('Coolant', total('coolant') + ' / ' + (g.coolantBudget || 20))}
      ${meter('Heat', p.heat, p.heat > 75 ? 'coral' : 'gold')}
    </div>
    ${systems.map(([key, system]) => `<div class="system">
      <h3>${cap(key)}${key === 'sensors' ? ' ' + icon('tv') : ''}</h3>
      ${meter('Health', system.health, 'green')}
      ${meter('Heat', system.heat || 0, 'coral')}
      ${slider('power', key, 'Power', system.power, 0, 200, 5)}
      ${slider('coolant', key, 'Coolant', system.coolant ?? 5, 0, 10, 1, '')}
      ${button('repair', `${icon('repair')} ${p.repairing === key ? 'Repairing' : 'Repair'}`, key, system.health >= 100 || p.repairing === key)}
    </div>`).join('')}
  </section>`
}

function relay(g, ui) {
  const p = g.player, focus = selection(g, 'comms', ui)
  const waypoint = focus && !focus.kind
  const out = focus && distance(p, focus) > g.ranges.hail
  return `<section class="instruments relay">
    <div class="bank left">
      ${g.hail ? button('relay', 'Back to hail') : '<h3>Relay contacts</h3>'}
      ${contacts(g, 'comms', focus)}
    </div>
    ${radar(g, false, 'comms', ui)}
    <div class="bank right">
      ${ui.place ? button('place', 'Tap radar · Cancel', '') : `<h3>${esc(focus?.name || 'No contact')}</h3>
        ${waypoint ? button('removeWaypoint', 'Remove marker', focus.id) :
          button('hail', out ? 'Beyond ' + g.ranges.hail + ' km' : 'Hail', focus?.id, !focus || !canHail(focus) || out)}
      `}
      ${button('place', 'Add waypoint', 'waypoint', false, 'secondary')}
      ${button('place', 'Probe · ' + (p.probes ?? 4), 'probe', !p.probes, 'secondary')}
      ${selector('Alert', 'alert', [['green','Green alert'],['yellow','Yellow alert'],['red','Red alert']], g.alert)}
    </div>
  </section>`
}

function radioContact({hail, objects, player}) {
  const contact = objects.find(o => o.id === hail.id)
  const speaker = contact && contact.name === hail.name ? contact.faction : hail.name
  return `<div class="radio-contact">
    <div class="radio-status" role="${hail.ringing ? 'alert' : 'status'}">${icon('comms')}${hail.ringing ? 'Incoming hail' : hail.dialing ? 'Hailing…' : hail.classicChat ? 'Text channel' : 'Audio only'}</div>
    <div class="caller">
      <h2>${esc(contact?.name || hail.name)}</h2>
      ${contact && speaker ? `<p>${esc(speaker)}</p>` : ''}
    </div>
    ${contact ? `<div class="radio-data" data-relation="${esc(contact.relation)}">
      ${stat('Bearing', bearing(player, contact))}
      ${stat('Range', km(distance(player, contact)))}
      ${stat('Relation', esc(contact.relation))}
    </div>` : ''}
  </div>`
}

function comms(s, ui, api) {
  const g = s.game, hail = g.hail
  const map = g.classic ? classicRelay : relay
  if (!hail) return map(g, ui)
  if (hail.dialing) return `<section class="comms incoming" data-key="outgoing-${esc(hail.session)}">
    ${radioContact(g)}
    <div class="answers">${button('hangup',icon('close') + ' Cancel hail')}</div>
  </section>`
  if (hail.ringing) return `<section class="comms incoming" data-key="incoming-${esc(hail.id)}">
    ${radioContact(g)}
    <div class="answers">
      ${button('answer', hail.classicChat ? icon('comms') + ' Answer' : icon('volume') + ' Answer audio', 'audio')}
      ${button('answer', icon('tv') + ' On screen', 'screen')}
      ${button('hangup', icon('close') + ' Decline')}
    </div>
  </section>`
  if (ui.relay === hail.id) return map(g, ui)
  const flags = s.scenarios.find(m => m.id === s.selected)?.ai
  const text = hail.classicChat || (s.settings.ai && flags?.text && s.settings.hasKey)
  const live = !hail.classicChat && (api.live || (s.settings.ai && s.settings.duplex && flags?.duplex && s.settings.hasLiveKey))
  return `<section class="comms" data-key="hail-${esc(hail.id)}-${esc(hail.session)}">
    <div class="monitor">
      ${hail.onScreen ? camera(hail) : radioContact(g)}
      ${button('relay', 'Relay ' + icon('right'))}
      <canvas id="signal" width="860" height="76" aria-hidden="true"></canvas>
      <div class="transport">
        ${toggle('screen', 'Screen', hail.onScreen, 'tv')}
        ${live ? toggle('live', ui.linking ? 'Link…' : api.tvMic ? 'Live · Host' : 'Live · Local', api.live, 'mic') : ''}
        <button class="btn" data-act="hangup">End hail</button>
      </div>
    </div>
    <div class="dialogue">
      <div class="exchange">
        <div class="transcript" role="log" tabindex="0" aria-label="Hail transcript">${hail.lines.map(line => `<p><b>${esc(line.speaker)}</b> ${esc(line.text)}</p>`).join('')}</div>
        <div class="replies" data-key="${esc(hail.options?.map(o => o.id).join(' '))}">${choices(hail.options, 'reply')}</div>
      </div>
      ${text ? `<form id="say">
        <input type="text" id="message" name="message" required placeholder="${hail.pending ? 'Awaiting reply…' : 'Transmit a message'}" maxlength="500" aria-label="Message" enterkeyhint="send">
        ${hail.classicChat ? '' : control('dictate', 'mic', ui.dictating ? 'Listening' : 'Dictate message', '', ui.dictating ? 'active' : '').replace('<button', '<button type="button"')}
        <button class="round" type="submit" aria-label="Send message"${disabled(hail.pending)}>${icon('send')}</button>
      </form>` : ''}
    </div>
  </section>`
}

export function station(s, ui, api) {
  const g = s.game
  switch (s.me.role) {
    case 'captain': return captain(g, ui)
    case 'helm': return g.classic?classicHelm(g, ui):helm(g, ui)
    case 'weapons': return g.classic?classicWeapons(g,ui):weapons(g, ui)
    case 'engineering': return g.classic?classicEngineering(g,ui):engineering(g)
    case 'science': return science(g, ui)
    case 'comms': return comms(s, ui, api)
  }
}
