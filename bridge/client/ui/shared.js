import {stationReserved} from '../crew-settings.js'
import {audioDefaults, isVolume} from '../audio-settings.js'
import {icon} from './icons.js'

export const stations = {
  captain: ['Captain', 'Command the bridge'],
  helm: ['Helm', 'Pilot the ship'],
  weapons: ['Weapons', 'Defend the crew'],
  engineering: ['Engineering', 'Manage power'],
  science: ['Science', 'Scan contacts'],
  comms: ['Comms', 'Talk to ships'],
}

export const roles = Object.keys(stations)
export const esc = str => String(str ?? '').replace(/[&<>"']/g, s => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[s])

export const cap = str => esc(str[0].toUpperCase() + str.slice(1))
export const pct = num => Math.round(num) + '%'
export const clock = time => [Math.floor(time / 60), Math.floor(time % 60)].map(n => String(n).padStart(2, '0')).join(':')
export const missionClock = time => String(Math.floor(time / 3600)).padStart(2, '0') + ':' + clock(time % 3600)
export const degrees = n => String(Math.round(n + 360) % 360).padStart(3, '0') + '°'
export const disabled = value => value ? ' disabled' : ''

export function crewRoleSwitch(s) {
  if (s.replay || !(s.tv || s.me?.admin)) return ''
  return `<button class="switch crew-role-switch" role="switch" aria-checked="${s.settings?.lockCrewRoles===true}" data-act="setting" data-value="lockCrewRoles">
    <span>Lock crew roles during missions<small>Crew can still fly fighters and switch mission consoles.</small></span><i></i>
  </button>`
}

export function activeBulletin({classicMessage, time}) {
  return classicMessage && time - classicMessage.at < classicMessage.timeout ? classicMessage : null
}

export function control(action, symbol, label, value = '', cls = '') {
  return `<button class="round ${cls}" data-act="${action}" data-value="${esc(value)}" aria-label="${esc(label)}" title="${esc(label)}">${icon(symbol)}</button>`
}

export function meter(label, num, color) {
  return `<div class="meter"><div class="between"><span>${label}</span><b>${pct(num)}</b></div>
    <div class="track"><i style="width:${num}%;background:var(--${color})"></i></div></div>`
}

export function relayReadouts({player, time}, signal = false) {
  const reputation = Math.round(player.classicReputation ?? player.reputation ?? 0)
  const seconds = Math.floor(time || 0)
  return `<div class="relay-readouts">
    <div class="stat"><span>Reputation</span><b>${reputation}</b></div>
    ${signal ? '<canvas id="signal" width="860" height="76" aria-hidden="true"></canvas>' : ''}
    <div class="stat"><span>Clock</span><time role="timer" aria-label="Mission clock" datetime="PT${seconds}S">${missionClock(seconds)}</time></div>
  </div>`
}

// On Relay the plotting key itself becomes Cancel. The selected contact's
// controls stay put, including Hail, while the next radar tap is armed.
export function plotButton(place, type, label, off = false, id = '') {
  const moving = type === 'moveWaypoint'
  const active = moving ? place?.type === type && place.id === id : place === type
  const act = moving && !active ? 'moveWaypoint' : 'place'
  const value = active ? '' : moving ? id : type
  return `<button class="btn secondary plot" data-act="${act}" data-value="${esc(value)}" aria-pressed="${active}"${disabled(off && !active)}>
    ${active ? 'Tap radar · Cancel' : label}
  </button>`
}

export function joinCard(room) {
  return `<section class="join-card">
    <h2>${icon('phone')} Scan to join</h2>
    <img src="${esc(room.qr)}" alt="Join this bridge using your phone camera">
    <p>On the same Wi-Fi, open</p>
    <strong>${esc(room.local || room.address)}</strong>
    <div class="room-code"><span>Room<br>code</span><b>${esc(room.code)}</b></div>
  </section>`
}

export function stationPicker(s, selected) {
  const ship=(s.fleet?.ships??s.game?.classicPlayerShips)?.find(ship=>ship.id===s.me?.shipId)
  const allowed=ship?.allowedRoles
  return `<div class="station-grid">${roles.filter(role=>!allowed||allowed.includes(role)).map(role => {
    const [title, detail] = stations[role]
    const count = s.crew.filter(c => c.role === role && (!s.me?.shipId||s.me.shipId===c.shipId)).length
    const reserved=!!s.fleet && !!ship && stationReserved(s,ship.id,role)
    return `<button type="button" class="tile" data-act="station" data-value="${role}" data-role="${role}" aria-pressed="${role === selected}"${disabled(reserved)}>
      <div>${icon(role)} <b>${title}</b></div>
      <small>${reserved?'Reserved':role==='helm' && ship?.fighter?'Fighter pilot':count ? count + ' on duty' : detail}</small>${role === selected ? icon('check') : ''}
    </button>`
  }).join('')}</div>`
}

export function roster(s) {
  return `<div class="roster">${s.crew.map(c => `<div data-role="${c.role}">${icon(c.role)}<span>${esc(c.name)}${c.admin ? ' <small>Admin</small>' : ''}</span><b>${stations[c.role][0]}</b></div>`).join('') || '<p>Waiting for crew</p>'}</div>`
}

export function mission(s) {
  return s.scenarios.find(m => m.id === s.selected)
}

export function audioControls(settings, {music=true}={}) {
  const titles={volume:'Master volume',musicVolume:'Music',effectsVolume:'Ship effects',missionVolume:'Lua mission audio'}
  return '<h3>Sound mix</h3>'+Object.entries(audioDefaults).filter(([key])=>music||key!=='musicVolume').map(([key,base])=>{
    const value=isVolume(settings[key]) ? settings[key] : base
    return `<label class="slider"><span class="between">${titles[key]}<output>${value}%</output></span>
      <input type="range" min="0" max="100" value="${value}" data-slider="${key}" data-unit="%"></label>`
  }).join('')
}

export function launchMenu(s) {
  return `<div class="launch-menu">
    <button class="btn" data-act="open" data-value="scenario">${icon('mission')}
      <span><small>Play</small>${esc(mission(s).title)}</span>${icon('down')}</button>
    <button class="btn" data-act="start">${icon('play')} Start mission</button>
  </div>`
}

export function camera(hail, label = true) {
  const name = hail.npc?.name && hail.npc.name !== hail.name ? hail.npc.name + ' · ' + hail.name : hail.name
  const portrait = hail.npc || /\.gif($|[?#])/i.test(hail.portrait)
    ? `<canvas class="actor" data-key="${hail.npc ? 'npc-'+hail.session : esc(hail.portrait)}" role="img" aria-label="${esc(hail.name)}"></canvas>`
    : hail.portrait ? `<img src="${esc(hail.portrait)}" alt="${esc(hail.name)}">` : ''
  return `<div class="camera">
    ${icon('comms')}
    ${portrait}
    ${label ? `<div class="screen-label">${icon('comms')} ${esc(name)}</div>` : ''}
  </div>`
}

// A vacant starting bridge is normal. Only an authoritative loss event
// indicates destruction. A replacement may arrive in that very same tick.
export function lossNotice(g, reduced=false) {
  const loss=g?.shipLoss
  if(!loss)return ''
  const relieved=loss.relievedAt!=null
  const name=esc(loss.name)
  const time=missionClock(loss.at)
  if (relieved) return `<div class="transfer-notice" data-key="transfer-${loss.id}" role="status">
    <b>${name} destroyed</b> <span>Now aboard ${esc(g.player.name)}</span></div>`
  return `<div class="lost-ship" data-key="loss-${loss.id}" data-still="${!!reduced}" role="alert">
    <div class="loss-report">
      <div><span>Hull 0%</span><time>${time}</time></div>
      <strong>Ship destroyed</strong>
      <b>${name}</b>
    </div>
  </div>`
}

export function outcome(s) {
  const result = s.game?.outcome
  const ended = s.status === 'ended'
  const admin = s.tv || s.me?.admin
  const lost = s.game?.shipLoss && s.game.shipLoss.relievedAt==null
  const log = s.tv || !s.me ? '' : `<button class="btn soft" data-act="open" data-value="log">${icon('log')} Ship’s log</button>`
  if (s.replay) return `<section class="outcome">
    <small class="overline">Replay · ${clock(s.replay.at/1000)}</small>
    <h2>${esc(result?.title || s.game.phase)}</h2><p>${esc(result?.text || s.game.objective)}</p>
    ${admin ? '<button class="btn" data-act="open" data-value="admin">Replay controls</button>' : '<p>Waiting for the bridge admin</p>'}
    ${log}
  </section>`
  return `<section class="outcome${lost?' casualty':''}">
    ${lost?lossNotice(s.game,s.settings?.reduced):''}
    <small class="overline">${ended ? (result?.success ? 'Mission complete' : 'Mission ended') : 'Simulation paused'}</small>
    ${lost && (!result||result.title==='Ship lost')?'':`<h2>${esc(result?.title || s.game.phase)}</h2>`}
    ${lost && !ended?'':`<p>${esc(result?.text || s.game.objective)}</p>`}
    ${admin ? `<button class="btn" data-act="${ended ? 'lobby' : 'resume'}">${icon(ended ? 'leave' : 'play')} ${ended ? 'Return to lobby' : 'Resume mission'}</button>` : '<p>Waiting for the bridge admin</p>'}
    ${log}
  </section>`
}
