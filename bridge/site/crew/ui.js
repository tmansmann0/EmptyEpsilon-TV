import {screenEntry} from '../../client/ui/screens-ui.js'
import {cameraSetting,projectionSetting,mainScreenEntry,combatEntry} from '../../client/ui/screen-controls.js'
import {renderReadout} from '../../client/space/render-stats.js'
import {graphicsEntry} from '../../client/ui/graphics.js'
import {missionShortcut} from '../../client/ui/mission-library.js'
import {fleetButton,fleetPanel,roomAdmin,shipAccessField} from '../../client/ui/fleet-lobby.js'
import {fleetJoinPage} from '../../client/ui/fleet-join.js'
import {controllerGuide} from './controller-guide.js'
export {bindMainScreen} from '../../client/ui/tv.js'
import {tv as originalTV} from '../../client/ui/tv.js'
import {phone as originalPhone} from '../../client/ui/phone.js'
import {panel as originalPanel} from '../../client/ui/panels.js'
import {brand, icon} from '../../client/ui/icons.js'
import {audioControls, control, disabled, esc, mission, roles, stationPicker, stations} from '../../client/ui/shared.js'
import {codeOf, pretty} from './protocol.js'

function invitation(s) {
  if (s.handheld && !s.online) return `<section class="join-card handheld-card" role="status">
    ${icon('helm')}<h2>Handheld bridge</h2>
    <p>Play offline or bring other players aboard.</p>
    <button class="btn" data-crew="host-online">${icon('tv')} Host online</button>
  </section>`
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

function crewStrip(crew,handheld) {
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
      ${handheld?'':`<span>${count ? 'Keep this tab open' : crew.length ? 'Reopen your station to reconnect' : 'First phone to join gets admin controls'}</span>`}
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
    <span><small>Play</small>${esc(m.title)}</span>${icon('down')}
  </button>`
}

function connectLobby(s) {
  return `<form id="connect-lobby" class="connect-lobby">
    ${s.handheld?`<button class="btn" type="button" data-crew="host-online">${icon('tv')} Host online</button>`:''}
    <label>Room code<input name="code" required maxlength="22" placeholder="ABCD EFGH"
      autocapitalize="characters" autocomplete="off" spellcheck="false"></label>
    <p role="alert" hidden></p>
    <button class="btn" type="submit" value="fleet">${icon('helm')} Join multiplayer</button>
    <button class="btn soft" type="submit" value="crew">${icon('crew')} Join as crew</button>
    <button class="btn soft" type="submit" value="display">${icon('tv')} Connect display</button>
  </form>`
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
        <p>${s.handheld?'Open Controls to reconnect the station.':'Reconnect a phone or scan the code to rejoin the crew.'}</p>
      </section>` : start(s)}
      ${s.online?'<button data-crew="offline">Return offline</button>':`<button data-act="open" data-value="connectLobby">${icon('crew')} Connect to lobby</button>`}
      ${empty?'':choose(s)+fleetButton(s)}
      <button data-act="open" data-value="settings">${icon('settings')} Settings</button>
      ${empty ? `<button data-act="open" data-value="end">${icon('leave')} Return to lobby</button>` : ''}
    </nav>
    ${invitation(s)}${crewStrip(s.crew,s.handheld)}
  </div>`
}

function join(s, ui, api) {
  const code = codeOf(api.code)
  const displayed=code?pretty(code)+(api.ship?'.'+api.ship:''):''
  const linked = s.pairing === 'open'
  const pending = s.pairing === 'opening' || s.pairing === 'retrying'
  const fixed = code && (linked || pending)
  const note = s.problem || (pending ? 'Connecting to the TV…' :
    linked && s.crew.length ? 'You can switch stations during play.' : 'The first phone using the host room code gets admin controls.')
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
          <label>Room code<input id="code" name="code" required minlength="8" maxlength="22" placeholder="ABCD EFGH"
            data-key="${esc(displayed)}" value="${esc(displayed)}" autocapitalize="characters" spellcheck="false"${fixed ? ' readonly' : ''}></label>
        </div>
        ${shipAccessField()}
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
  if (s.remote && api.mode==='fleet' && !api.code) return `<div class="handheld-boarding"><section>
    ${brand()}<h1>Multiplayer</h1>
    <p role="status">Choose or add a ship on the viewscreen, then join its crew here.</p>
    <button class="btn soft" data-crew="offline">Return offline</button>
  </section></div>`
  if (s.handheld && !s.remote && !s.me) {
    const ready=s.pairing==='open'
    const retry=['failed','retrying'].includes(s.pairing)
    return `<div class="handheld-boarding"><section aria-label="Station connection">
      ${brand()}<h1>Bridge controls</h1>
      <p role="status">${esc(s.problem|| (ready?'Your viewscreen is ready.':'Connecting to the viewscreen…'))}</p>
      ${ready?'<button class="btn" data-crew="local-board">Take Helm</button>':
        retry?'<button class="btn soft" data-crew="retry">Reconnect</button>':''}
    </section></div>`
  }
  if (!s.me) return api.fleetMode?fleetJoinPage(s,ui,api):join(s, ui, api)
  if (s.handheld || s.status !== 'lobby') return originalPhone(s, ui, api)
  const lobby = {...s, room: {...s.room, code: pretty(s.room.code)}}
  return originalPhone(lobby, ui, api).replace('<small>Scripted · Offline</small>', '<small>Scripted</small>')
}

function admin(s) {
  const playing = s.status === 'running' && !s.game?.classicScriptPaused
  const active = s.status === 'running' || s.status === 'paused'
  const controls = `<div class="menu">
    ${s.status === 'lobby' ? `<div class="launch-menu">${choose(s)}${start(s)}</div>${fleetButton(s)}` : `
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
  </div>`
  return roomAdmin(s,controls,lobbyInvite(s))
}

function settings(s, ui) {
  const st = s.settings
  const toggle = (key, label) => `<button class="switch" role="switch" aria-checked="${!!st[key]}" data-act="setting" data-value="${key}"><span>${label}</span><i></i></button>`
  return `<section class="settings">
    ${renderReadout(s)}
    ${graphicsEntry(s)}
    ${(!s.handheld || s.online) && (s.tv || s.me) ? `<button class="btn soft" data-act="open" data-value="invite">${icon('phone')} Invite crew · ${esc(pretty(s.room.code))}</button>` : ''}
    ${combatEntry(s)}
    <h3>This device</h3>
    ${s.handheld ? `<button class="btn soft" data-act="open" data-value="controller">${icon('controller')} Controller guide</button>` : ''}
    <button class="switch" role="switch" aria-checked="${!ui.muted}" data-act="mute"><span>Sound</span><i></i></button>
    ${s.tv || s.me?.admin ? `
      ${screenEntry(s)}
      <h3>Main screen</h3>
      ${toggle('frame', 'Ship window frame')}
      ${projectionSetting(s)}
      ${toggle('reduced', 'Reduce motion and flicker')}${toggle('rigged', '3D characters<small>Off uses 2D portraits and animated calls.</small>')}
      ${cameraSetting(s)}
      <button class="switch" role="switch" aria-checked="${!!st.flightHud}" data-act="setting" data-value="flightHud"><span>Heading and target overlay</span><i></i></button>
      ${toggle('voice', s.handheld?'Hail voices':'Recorded voices')}${toggle('klaxon', 'Red alert klaxon')}
      ${audioControls(st,{music:!s.handheld})}` : ''}
    ${s.handheld && !s.remote && (s.tv || s.me?.admin) ? `
      <button class="btn soft" data-act="open" data-value="experimental">Experimental ${icon('right')}</button>`:''}
    ${s.online ? '<button class="btn soft leave" data-crew="offline">Return offline</button>' : ''}
    ${s.tv && !s.handheld ? '<button class="btn soft leave" data-crew="close-room">Close room</button>' : ''}
    ${s.me && (!s.handheld || s.remote) ? '<button class="btn soft leave" data-act="leave">Leave crew</button>' : ''}
  </section>`
}

function invite(s) {
  return `<div class="invite">
    ${invitation(s)}
    ${s.pairing === 'open' ? `<p>${esc(s.room.url)}</p><button class="btn" data-crew="copy">Copy invite link</button>` : ''}
  </div>`
}

function lobbyInvite(s) {
  return invitation(s) + ((!s.handheld || s.online) && s.pairing === 'open' ?
    '<button class="btn soft" data-crew="copy">Copy invite link</button>' : '')
}

function experimental(s,ui,api) {
  const enabled=s.settings.qwenVoice===true, ready=api.qwen?.available
  const {phase,percent}=api.qwen?.state??{}
  return `<section class="settings">
    <button class="switch" role="switch" aria-checked="${enabled}" data-act="setting" data-value="qwenVoice"${disabled(!ready)}>
      <span>Qwen Voice<small>Give NPC hails randomly cast 3D callers and voices.</small></span><i></i>
    </button>
    <p>Qwen3-TTS 0.6B runs on this device after a one-time 860 MB download.</p>
    ${!ready||phase==='unavailable'&&enabled?'<p role="status">The local voice runtime is unavailable.</p>':
      enabled&&phase==='download'?`<p role="status">Downloading speech model · ${percent}%</p><progress max="100" value="${percent}" aria-label="Speech model download"></progress>`:
      enabled&&phase==='error'?'<p role="status">Download failed. Check your connection and free space.</p><button class="btn" data-crew="qwen-retry">Retry download</button>':
      enabled&&phase==='ready'?'<p role="status">Voice model ready</p>':''}
  </section>`
}

export function panel(s, ui, api) {
  const id = ui.stack.at(-1)
  const panels = {
    admin: ['Admin menu', admin], settings: ['Settings', settings],
    invite: ['Invite crew', invite], connectLobby: ['Connect to lobby', connectLobby],
    fleet: ['Multiplayer', (s,ui)=>fleetPanel(s,ui,invitation(s))],
    ...(s.handheld&&{experimental:['Experimental',experimental],controller:['Controller guide',controllerGuide]}),
  }
  if (!Object.hasOwn(panels, id)) return originalPanel(s, ui, api)
  const [title, contents] = panels[id]
  return `<div class="sheet-body" data-key="${id}"><header>
    ${ui.stack.length > 1 ? control('back', 'right', 'Back') : ''}
    <h2 id="sheet-title" tabindex="-1">${title}</h2>${control('close', 'close', 'Close menu')}
  </header>${contents(s, ui, api)}</div>`
}
