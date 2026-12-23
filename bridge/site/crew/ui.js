import {screenEntry} from '../../client/ui/screens-ui.js'
import {cameraSetting,projectionSetting,mainScreenEntry,combatEntry} from '../../client/ui/screen-controls.js'
import {renderReadout} from '../../client/space/render-stats.js'
import {missionShortcut, libraryButton} from '../../client/ui/mission-library.js'
export {bindMainScreen} from '../../client/ui/tv.js'
import {tv as originalTV} from '../../client/ui/tv.js'
import {phone as originalPhone} from '../../client/ui/phone.js'
import {panel as originalPanel} from '../../client/ui/panels.js'
import {brand, icon} from '../../client/ui/icons.js'
import {audioControls, control, disabled, esc, mission, roles, stationPicker, stations} from '../../client/ui/shared.js'
import {codeOf, pretty} from './protocol.js'

function invitation(s) {
  const {room, pairing} = s
  if (pairing !== 'open') {
    const title = {
      opening: 'Opening room…', retrying: 'Reconnecting…',
      failed: 'Room unavailable', unsupported: 'Browser unsupported',
    }[pairing] || 'Waiting for a room'
    return `<section class="join-card pairing" role="status">
      ${icon('phone')}<h2>${title}</h2>
      ${s.problem ? `<p>${esc(s.problem)}</p>` : ''}
      ${pairing === 'failed' || pairing === 'retrying' ? '<button class="btn" data-crew="retry">Try again</button>' : ''}
      ${pairing === 'unsupported' ? '<a href="../">Return home</a>' : ''}
    </section>`
  }
  const address = (room.address || '').replace(/^https?:\/\//, '').replace(/\/$/, '')
  return `<section class="join-card web-invite">
    <h2>${icon('phone')} ${room.qr ? 'Scan to join' : 'Join by code'}</h2>
    ${room.qr ? `<img src="${esc(room.qr)}" alt="Scan with your phone camera to join this room">` : ''}
    <p>${room.qr ? 'Or enter' : 'Enter'} the code at</p>
    <strong>${esc(address).replace('/', '/<wbr>')}</strong>
    <div class="room-code"><span>Room<br>code</span><b>${esc(pretty(room.code))}</b></div>
  </section>`
}

function crewStrip(crew) {
  const count = crew.filter(c => c.connected !== false).length
  const slots = roles.map(role => {
    const members = crew.filter(c => c.role === role)
    const first = members.find(c => c.connected !== false)
    const label = first ? esc(first.name) + (members.length > 1 ? ' +' + (members.length - 1) : '')
      : members.length ? 'Rejoining…' : 'Open'
    return `<div data-role="${role}" class="slot${first ? ' occupied' : ''}">
      ${icon(role)}<div><b>${stations[role][0]}</b><span>${label}</span></div>
    </div>`
  }).join('')
  return `<section class="crew-strip" aria-label="Bridge stations">
    <h2>${icon('crew')} ${count} aboard
      <span>${count ? 'Keep this tab open' : crew.length ? 'Reopen your station to reconnect' : 'First phone to join gets admin controls'}</span>
    </h2>${slots}
  </section>`
}

function start(s) {
  return `<button class="btn" data-act="start"${disabled(s.loading||!s.crew.some(c => c.connected !== false))}>
    ${icon('play')} ${s.loading?'Starting…':'Start mission'}</button>`
}

function choose(s) {
  const m = mission(s)
  return `<button class="btn" data-act="open" data-value="scenario">${icon('mission')}
    <span><small>${m.legacy ? 'EmptyEpsilon' : m.ai.text ? 'Scripted' : 'Training'}</small>${esc(m.title)}</span>${icon('down')}
  </button>`
}

export function tv(s, ui, outgoing) {
  const empty = s.status === 'paused' && !s.crew.some(c => c.connected)
  if (!empty && s.game && s.status !== 'lobby') return originalTV(s, ui, outgoing)
  return `<div class="tv-lobby${empty ? ' crew-return' : ''}">
    ${brand()}
    <div class="tv-controls">
      ${!s.audioReady && !ui.muted
        ? `<button class="enable-audio" data-crew="unlock">${icon('volume')} Enable sound</button>`
        : control('mute', ui.muted ? 'mute' : 'volume', ui.muted ? 'Unmute audio' : 'Mute audio')}
      ${control('open', 'crew', 'Manage crew', 'admin')}
      ${document.fullscreenEnabled ? control('fullscreen', document.fullscreenElement ? 'shrink' : 'fullscreen', 'Toggle fullscreen') : ''}
    </div>
    <nav class="launch" aria-label="Mission controls">
      ${empty ? `<section class="empty-bridge" role="status">
        <h2>${icon('pause')} Mission paused</h2>
        <p>Reconnect a phone or scan the code to rejoin the crew.</p>
      </section>` : start(s) + choose(s)}
      <button data-act="open" data-value="settings">${icon('settings')} Settings</button>
      ${empty ? `<button data-act="open" data-value="end">${icon('leave')} Return to lobby</button>` : ''}
    </nav>
    ${invitation(s)}${crewStrip(s.crew)}
  </div>`
}

function join(s, ui, api) {
  const code = codeOf(api.code)
  const linked = s.pairing === 'open'
  const pending = s.pairing === 'opening' || s.pairing === 'retrying'
  const fixed = code && (linked || pending)
  const note = s.problem || (pending ? 'Connecting to the TV…' :
    linked && s.crew.length ? 'You can switch stations during play.' : 'The first phone to join gets admin controls.')
  return `<div class="phone dock boarding" data-role="${ui.role}" data-key="join">
    <header>
      <a href="../" aria-label="EmptyEpsilon TV home">${brand()}</a><i class="stripe"></i>
      ${code && s.pairing !== 'idle' ? '<button class="change-room" data-crew="change">Change room</button>' : ''}
      ${control('open', 'settings', 'Settings', 'settings')}
    </header>
    <form id="join" autocomplete="off">
      <section class="identify">
        <h1>Join the crew</h1>
        <div class="form-row">
          <label>Call sign<input id="name" name="name" required value="${esc(s.joinName||'')}" placeholder="Your name" maxlength="20" autocapitalize="words" enterkeyhint="${fixed ? 'go' : 'next'}"></label>
          <label>Room code<input id="code" name="code" required minlength="8" maxlength="12" placeholder="ABCD EFGH"
            data-key="${esc(code)}" value="${code ? esc(pretty(code)) : ''}" autocapitalize="characters" spellcheck="false"${fixed ? ' readonly' : ''}></label>
        </div>
      </section>
      <section class="pick">
        <div class="between"><h2>Choose a station</h2><small>${linked ? s.crew.length + ' aboard' : ''}</small></div>
        ${stationPicker(s, ui.role)}
      </section>
      <footer>
        <button class="btn" type="submit"${disabled(pending || s.pairing === 'unsupported')}>Join as ${stations[ui.role][0]} ${icon('right')}</button>
        <p role="${s.problem ? 'alert' : 'status'}">${esc(note)}</p>
      </footer>
    </form>
    <div class="dock-rail"><i></i><i></i><i></i></div>
  </div>`
}

export function phone(s, ui, api) {
  if (!s.me) return join(s, ui, api)
  if (s.status !== 'lobby') return originalPhone(s, ui, api)
  const lobby = {...s, room: {...s.room, code: pretty(s.room.code)}}
  return originalPhone(lobby, ui, api).replace('<small>Scripted · Offline</small>', '<small>Scripted</small>')
}

function admin(s) {
  const playing = s.status === 'running' && !s.game?.classicScriptPaused
  const active = s.status === 'running' || s.status === 'paused'
  return `<div class="menu">
    ${s.status === 'lobby' ? `<div class="launch-menu">${choose(s)}${start(s)}</div>` : `
      <h3>${esc(mission(s).title)}</h3>
      ${active ? `<button class="btn" data-act="${playing ? 'pause' : 'resume'}"${disabled(!playing && !s.crew.some(c => c.connected))}>
        ${icon(playing ? 'pause' : 'play')} ${playing ? 'Pause' : 'Resume'} mission</button>` : ''}
      <button class="btn soft" data-act="${active ? 'open' : 'lobby'}" data-value="end">${icon('leave')} Return to lobby</button>`}
    ${s.game?.classicGM ? '<button class="btn soft" data-act="open" data-value="missionGM">Mission GM controls</button>' : ''}
    ${missionShortcut(s)}
    ${mainScreenEntry(s)}
    ${combatEntry(s)}
    ${screenEntry(s)}
    ${active ? `<button class="btn soft" data-act="cast">${icon('crew')} NPC editor</button>` : ''}
    <button class="btn soft" data-act="open" data-value="settings">${icon('settings')} Settings</button>
    <button class="btn soft" data-act="open" data-value="invite">${icon('phone')} Invite crew</button>
  </div><h3>Bridge stations</h3>
  <div class="roster">${s.crew.map(member => `<div data-role="${member.role}">
    ${icon(member.role)}
    <span>${esc(member.name)}${member.admin ? '<small>Admin</small>' : ''}${member.connected === false ? '<small>Rejoining…</small>' : ''}</span>
    <b>${stations[member.role][0]}</b>
    ${member.id !== s.me?.id ? `<button class="round" data-crew="remove" data-id="${esc(member.id)}" aria-label="Remove ${esc(member.name)}">${icon('close')}</button>` : ''}
  </div>`).join('') || '<p>Waiting for crew</p>'}</div>`
}

function settings(s, ui) {
  const st = s.settings
  const toggle = (key, label) => `<button class="switch" role="switch" aria-checked="${!!st[key]}" data-act="setting" data-value="${key}"><span>${label}</span><i></i></button>`
  return `<section class="settings">
    ${renderReadout(s)}
    ${s.tv || s.me ? `<button class="btn soft" data-act="open" data-value="invite">${icon('phone')} Invite crew · ${esc(pretty(s.room.code))}</button>` : ''}
    ${combatEntry(s)}
    <h3>This device</h3>
    <button class="switch" role="switch" aria-checked="${!ui.muted}" data-act="mute"><span>Sound</span><i></i></button>
    ${s.tv || s.me?.admin ? `
      ${screenEntry(s)}
      <h3>Main screen</h3>
      ${toggle('frame', 'Ship window frame')}
      ${projectionSetting(s)}
      ${toggle('reduced', 'Reduce motion and flicker')}${toggle('rigged', '3D characters<small>Off uses 2D portraits and animated calls.</small>')}
      ${cameraSetting(s)}
      <button class="switch" role="switch" aria-checked="${!!st.flightHud}" data-act="setting" data-value="flightHud"><span>Heading and target overlay</span><i></i></button>
      <label class="select-label">Graphics quality<select data-setting="quality">
        ${['auto', 'high', 'low', 'fsr2'].map(q => `<option value="${q}" ${st.quality === q ? 'selected' : ''}>${q === 'fsr2' ? 'FSR 2 · WebGPU' : q}</option>`).join('')}
      </select></label>
      ${toggle('voice', 'Recorded voices')}${toggle('klaxon', 'Red alert klaxon')}
      ${audioControls(st)}` : ''}
    ${s.tv ? '<button class="btn soft leave" data-crew="close-room">Close room</button>' : ''}
    ${s.me ? '<button class="btn soft leave" data-act="leave">Leave crew</button>' : ''}
  </section>`
}

function scenario(s) {
  return libraryButton(s)+s.scenarios.filter(m=>!m.legacy).map(m => `<button class="scenario" data-act="select" data-value="${esc(m.id)}" data-mode="scripted" aria-pressed="${m.id === s.selected}">
    <span>${esc(m.duration)} · ${m.ai.text ? 'Scripted' : 'Training'}</span>
    <h3>${esc(m.title)} ${m.id === s.selected ? icon('check') : ''}</h3><p>${esc(m.description)}</p>
  </button>`).join('')
}

function invite(s) {
  return `<div class="invite">
    ${invitation(s)}
    ${s.pairing === 'open' ? `<p>${esc(s.room.url)}</p><button class="btn" data-crew="copy">Copy invite link</button>` : ''}
  </div>`
}

export function panel(s, ui, api) {
  const id = ui.stack.at(-1)
  const panels = {
    admin: ['Admin menu', admin], settings: ['Settings', settings],
    scenario: ['Choose a mission', scenario], invite: ['Invite crew', invite],
  }
  if (!Object.hasOwn(panels, id)) return originalPanel(s, ui, api)
  const [title, contents] = panels[id]
  return `<div class="sheet-body" data-key="${id}"><header>
    ${ui.stack.length > 1 ? control('back', 'right', 'Back') : ''}
    <h2 id="sheet-title" tabindex="-1">${title}</h2>${control('close', 'close', 'Close menu')}
  </header>${contents(s, ui)}</div>`
}
