import {playerShips, stationActions, missionShortcut} from './mission-library.js'
import {classicRoleAllowed} from '../classic-roles.js'
import {brand, icon} from './icons.js'
import {activeBulletin, control, esc, launchMenu, meter, mission, outcome, lossNotice, roster, stationPicker, stations} from './shared.js'
import {station} from './stations.js'
import {shipDestroyed} from '../ship-loss.js'
import {selfDestruct} from './classic-flight.js'
import {displayShortcut} from './screens-ui.js'

function join(s, ui, api) {
  return `<form id="join" autocomplete="off">
    <section class="identify">
      <h1>Join the crew</h1>
      <div class="form-row">
        <label>Call sign<input id="name" required name="name" value="${esc(s.joinName||'')}" placeholder="Your name" maxlength="20" autocapitalize="words" enterkeyhint="next"></label>
        <label class="code-field">Room code<input id="code" name="code" required placeholder="ABCD" value="${esc(api.code)}" maxlength="4" minlength="4" autocapitalize="characters" spellcheck="false"></label>
      </div>
    </section>
    <section class="pick">
      <div class="between"><h2>Choose a station</h2><small>${s.crew.length} aboard</small></div>
      ${stationPicker(s, ui.role)}
    </section>
    <footer><button class="btn" type="submit">Join as ${stations[ui.role][0]} ${icon('right')}</button>
      <p>${s.crew.length ? '' : 'First to join is admin. '}${s.storageWarning ? 'Recording unavailable. Check host storage.' : 'Sessions and active mic audio stay on the host indefinitely.'}</p></footer>
  </form>`
}

function waiting(s) {
  const scenario = mission(s)
  return `<div class="waiting">
    <section>
      <small class="overline">Bridge lobby · ${esc(scenario.duration)}</small>
      <h1>${esc(scenario.title)}</h1>
      <p class="briefing-preview">${esc(scenario.description)}</p>
      <button class="briefing-link" data-act="open" data-value="briefing">Read mission briefing ${icon('right')}</button>
      ${s.me.admin ? launchMenu(s) : '<p class="wait-start">Waiting for the admin to start</p>'}
    </section>
    <section>
      ${missionShortcut(s,true)}
      ${displayShortcut(s)}
      <div class="between"><h2>Crew</h2><small>Room ${esc(s.room.code)}</small></div>
      ${roster(s)}
    </section>
  </div>`
}

function header(s, ui, playing) {
  const me = s.me, role = me?.role
  const p = s.game?.player
  return `<header>
    ${me ? `<button class="role-select" data-act="open" data-value="station" aria-label="Change station, currently ${stations[role][0]}">
      ${icon(role)}<span>${stations[role][0]}${s.game?.classicMulticrew && s.me.shipId && s.game.classicPlayerShips?.length>1?`<small class="aboard-name"> ${esc(p.name)}</small>`:''}</span>${icon('down')}
    </button>` : brand()}
    ${playing ? `<div class="vitals">
      ${meter('Hull', p.hull, 'green')}
      ${meter(p.shieldsUp ? 'Shield ↑' : 'Shield ↓', p.shields, p.shieldsUp ? 'blue' : 'muted')}
      ${meter('Energy', p.energy, 'gold')}
    </div>` : '<i class="stripe"></i>'}
    ${me?.admin ? `<button class="admin-btn" data-act="open" data-value="admin">${icon('tv')} ${s.replay?'Replay':'Admin'}${ui.unread ? '<i aria-label="New GM message"></i>' : ''}${playing && s.screens?.pending.length ? '<i class="pairing-dot" aria-label="Display waiting to pair"></i>' : ''}</button>` : ''}
    ${s.roomMic || s.callMic || (ui.dictating && (!s.settings.atlantis || ui.dictationPhase==='listening')) ? '<span class="mic-record" role="status" title="Microphone recording">● REC</span>' : ''}
    ${control('open', 'settings', 'Settings', 'settings')}
  </header>`
}

function unattendedHail({game,me,crew,replay}) {
  if (!game.hail?.ringing || replay || game.classicWaiting || game.classicScriptPaused || me.role==='comms') return ''
  const ship=game.classicPlayerShips?.find(ship=>ship.id===me.shipId)
  if (ship?.allowedRoles?.includes('comms')===false || !classicRoleAllowed(game.player,'comms')) return ''
  if (crew.some(c=>c.role==='comms' && c.connected!==false && (!me.shipId || c.shipId===me.shipId))) return ''
  const from=game.hail.name ? ' from '+esc(game.hail.name) : ''
  return `<button class="hail-shortcut" data-act="station" data-value="comms"
    aria-label="Incoming hail${from}. Switch to Comms">${icon('comms')}<span>Incoming hail<small>Comms ${icon('right')}</small></span></button>`
}

function orders(s, ui) {
  const g = s.game
  const custom=stationActions(s)
  const action=custom.find(c=>c.type==='message')??custom.find(c=>c.type==='button')??custom[0]
  const hail=unattendedHail(s)
  const caption=action?.type==='message'?'Message':hail?'Actions':esc(action?.label)
  const message=g.classicMessage
  const unread=message?.text && (message.at!==ui.readBulletin?.at || message.text!==ui.readBulletin?.text)
  const preview=unread && activeBulletin(g)?.text
  return `<footer class="orders">
    <button data-act="open" data-value="orders">
      <b>${shipDestroyed(g)?'Offline':esc(g.alert)+' alert'}</b>
      <span class="guidance">${esc(g.classicScriptPaused ? 'Mission paused' : preview || g.guidance?.[s.me.role] || g.objective)}</span>
      <strong aria-live="polite">${unread?'<small aria-label="New mission bulletin">New</small>':''}Orders ${icon('right')}</strong>
    </button>
    <div role="status" class="hail-slot">${hail}</div>
    ${action?`<button class="station-action" data-act="open" data-value="originalActions">
       ${caption}${custom.length>1?` <small>(+${custom.length-1})</small>`:''}</button>`:''}
    ${control('open', 'log', 'Ship’s log', 'log')}
  </footer>`
}

export function phone(s, ui, api) {
  const me = s.me, role = me?.role || ui.role
  const playing = me && s.status === 'running'
  const layout = !me || s.status === 'lobby' ? 'dock boarding' : playing ? 'console' : 'dock'
  return `<div class="phone ${layout}" data-role="${role}" data-key="${me ? role + s.status : 'join'}" data-alert="${shipDestroyed(s.game)?'red':s.game?.alert || 'green'}">
    ${header(s, ui, playing)}
    <div class="spine" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    ${!me ? join(s, ui, api) : s.status === 'lobby' ? waiting(s) : playing && s.game.classicWaiting ? playerShips(s) : playing ? station(s, ui, api) : outcome(s)}
    ${playing ? orders(s, ui) : '<div class="dock-rail"><i></i><i></i><i></i></div>'}
    ${playing && !s.game.classicWaiting ? lossNotice(s.game,s.settings.reduced):''}
    ${playing && s.game.classic ? selfDestruct(s.game, ui, role) : ''}
  </div>`
}
