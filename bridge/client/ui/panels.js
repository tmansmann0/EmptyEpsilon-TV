import {missionConsolePicker, missionTray} from './mission-tray.js'
import {crewRolesLocked} from '../crew-settings.js'
import {sectorMap} from './gm-map.js'
import {renderReadout} from '../space/render-stats.js'
import {graphicsEntry,graphicsPanel} from './graphics.js'
import {cameraSetting,projectionSetting,mainScreenEntry,mainScreenPanel,combatEntry,combatPanel} from './screen-controls.js'
import {canChooseMission, playerShips, fighterPicker, pilotChoices, returnStation, originals, moreMissions, originalSetup, missionGM} from './mission-library.js'
import {icon} from './icons.js'
import {selection} from './scope.js'
import {archive,journal,playback} from './archive.js'
import {screenEntry, screenPanel} from './screens-ui.js'
import {activeBulletin, clock, audioControls, control, crewRoleSwitch, disabled, esc, joinCard, mission, missionClock, roster, stationPicker} from './shared.js'
import {shipLogPanel} from './log.js'
import {fleetButton,fleetPanel,fleetDetail,fleetCrewPanel,fleetBoardPanel,fleetRoster,fleetInvitation} from './fleet-lobby.js'
import {fleetInvite} from '../fleet-invite.js'

const hints = {
  captain: 'Use Main screen to select the camera, direction or radar. Target follows the Weapons lock. During a transmission, your choice appears when Comms takes the call off screen.',
  helm: 'Tap open radar space to set a course. Tap a contact or pick its name, then select Navigate. Dock within 10 km of a friendly ship or non-hostile station.',
  weapons: 'Tap a radar contact to lock it. Match your beam to its shield frequency and your shields to its beam frequency. Tap a cluster again to cycle targets.',
  engineering: 'Lower one setting before raising another. Sensors power scans and the main screen. Move coolant to hot systems. Only one system can undergo repairs at a time.',
  science: 'Select a contact and scan within 35 km of your ship or a probe. Match the sensor band to speed up scanning. Open Database for the results.',
  comms: 'Select a contact and tap Hail. Screen shares the call with the TV. Relay keeps the call open while you place a probe or waypoint. To change a route, select a waypoint, choose Move waypoint and tap the radar.',
}

const managesRoom = s => s.tv || s.me?.admin
const inMission = s => !s.replay && ['running','paused'].includes(s.status)
const link = (id, symbol, label) =>
  `<button class="btn soft" data-act="open" data-value="${id}">${icon(symbol)} ${label}</button>`

function bridgeMenu(s, ui, hosted) {
  const manage = managesRoom(s)
  const active = inMission(s)
  const paused = active && (s.status === 'paused' || s.game?.classicScriptPaused)
  const empty = hosted && !s.crew.some(c => c.connected !== false)
  const role = s.tv ? 'Host' : manage ? 'Admin' : 'Crew'
  const status = s.replay ? 'Replay' : active ? (paused ? 'Paused' : 'In flight') : s.status === 'lobby' ? 'Lobby' : 'Mission ended'
  if (s.replay && manage) return playback(s, screenEntry(s) + link('settings','settings','Settings') + link('crew','crew','Crew &amp; invites'))

  // Opening the menu is local. Only the explicit pause / resume action changes the room clock.
  let primary = ''
  if (active && manage) {
    primary = `<button class="btn" data-act="${paused ? 'resume' : 'pause'}"${disabled(paused && empty)}>
      ${icon(paused ? 'play' : 'pause')} ${paused ? 'Resume' : 'Pause'} mission</button>`
  } else if (manage && s.status === 'lobby') {
    primary = `<button class="btn" data-act="start"${disabled(empty || s.loading)}>${icon('play')} ${s.loading?'Starting…':'Start mission'}</button>`
  } else if (manage && s.status === 'ended') {
    primary = `<button class="btn" data-act="lobby">${icon('leave')} Return to lobby</button>`
  } else {
    primary = `<button class="btn" data-act="close">${icon('right')} ${paused || s.status==='ended' ? 'Back to overview' : s.status==='lobby' ? 'Back to lobby' : 'Back to station'}</button>`
  }
  return `<div class="bridge-menu">
    <div class="menu-state" data-paused="${!!paused}"><b>${status}</b><span>${esc(mission(s)?.title)}</span><small>${role}</small></div>
    ${s.storageWarning ? `<p role="alert">${esc(s.storageWarning)}</p>` : ''}
    ${paused && !manage ? '<p role="status">Waiting for the host or admin to resume.</p>' :
      paused && empty ? '<p role="status">Reconnect a station to resume.</p>' : ''}
    ${primary}
    <nav class="menu menu-links" aria-label="Bridge menu">
      ${s.status==='lobby' && manage ?
        (canChooseMission(s) ? link('scenario','mission','Choose mission') : link('briefing','mission','Mission briefing')) + fleetButton(s) :
        link('missionMenu','mission',ui.unread && manage ? 'Mission · New GM message' : 'Mission')}
      ${mainScreenEntry(s)}
      ${link('crew','crew','Crew &amp; invites')}
      ${link('settings','settings',manage && s.screens?.pending.length ? 'Settings · Pair display' : 'Settings')}
      ${!hosted && manage && s.status==='lobby' ? '<button class="btn soft" data-act="archive">Saved sessions</button>' : ''}
    </nav>
  </div>`
}

function missionMenu(s, ui, hosted) {
  const manage = managesRoom(s) && !s.replay
  return `<div class="menu menu-links">
    ${s.me && s.game ? link('orders','mission','Mission orders') : link('briefing','mission','Mission briefing')}
    ${s.me && s.game ? link('log','log','Ship’s log') : ''}
    ${manage && s.game?.classicGM ? link('missionGM','captain','Mission GM controls') : ''}
    ${manage && inMission(s) ? `<button class="btn soft" data-act="cast">${icon('crew')} NPC editor</button>` : ''}
    ${manage && !hosted && s.me?.admin && !mission(s).ai?.actors ? link('gmChat','chat',ui.unread?'GM chat · New':'GM chat') : ''}
    ${manage && inMission(s) ? link('end','leave','End mission') : ''}
  </div>`
}

function crewMenu(s, hosted) {
  const manage = managesRoom(s)
  return `<div class="menu menu-links">
    ${s.me && !s.replay ? link('station','helm',crewRolesLocked(s)?'Crew &amp; consoles':'Change station') : ''}
    ${!s.handheld || s.online ? link('invite','phone','Invite crew') : link('connectLobby','phone','Connect to lobby')}
    ${crewRoleSwitch(s)}
    ${fleetInvitation(s)}
    ${fleetRoster(s,{manage:manage && (!s.handheld || s.online)})}
    ${s.online ? '<button class="btn soft leave" data-crew="offline">Return offline</button>' : ''}
    ${hosted && s.tv && !s.handheld ? '<button class="btn soft leave" data-crew="close-room">Close room</button>' : ''}
    ${s.me && (!s.handheld || s.remote) ? link('leaveCrew','leave','Leave crew') : ''}
  </div>`
}

function gmChat(s) {
  if (!s.me?.admin || s.tv) return ''
  const {provider, ai, gm, gmChat, hasKey} = s.settings
  const name = provider === 'openrouter' ? 'OpenRouter' : 'OpenAI'
  const why = !mission(s).ai.gm ? 'This scenario does not use an AI game master.' :
    !hasKey ? 'Configure an AI provider on the host to use GM chat.' :
    s.status === 'paused' ? 'Resume the mission to send a message.' :
    s.status !== 'running' ? 'Start a mission to chat with the game master.' : ''
  const messages = s.gmChat?.messages || []
  if (why && !messages.length) return `<p>${why}</p>`
  const note = `<p class="gm-note">Only the bridge admin sees this chat. Messages go to ${name}. The GM can act on your requests and change the mission for everyone.</p>`
  const enable = `<button class="btn" data-act="enableGM">${icon('chat')} ${ai && gm ? 'Enable GM chat' : 'Enable AI game master & chat'}</button>`
  const enabled = ai && gm && gmChat
  if (!enabled && !messages.length) return note + enable
  const pending = s.gmChat?.pending
  return `<div class="gm-channel">
    ${note}
    <div class="gm-log" role="log" aria-label="GM messages">
      ${messages.map(m => `<article class="${m.sender === 'gm' ? 'gm' : 'admin'}"><small>${m.sender === 'gm' ? 'Game master' : 'Admin'} · ${clock(m.time)}</small><div>${esc(m.text)}</div></article>`).join('')}
      ${!messages.length ? '<p>Ask for advice, request a course change for an NPC, or suggest a new encounter.</p>' : ''}
      ${pending ? '<small>Waiting for the game master…</small>' : ''}
    </div>
    ${why ? `<p>${why}</p>` : !enabled ? enable : `<form id="gm-form">
      <textarea id="gm-message" name="message" maxlength="600" placeholder="Message the game master" aria-label="Message the game master" rows="3" required></textarea>
      <button type="submit" class="btn"${disabled(pending)}>${icon('send')} Send to GM</button>
    </form>`}
  </div>`
}

function invite(s) {
  return `<div class="invite">${joinCard(s.room)}<p>Local address<br><b>${esc(s.room.address)}</b></p></div>`
}

function connectLobby(s) {
  const fleet=fleetInvite(s.room,s.fleet)
  return `<div class="connect-lobby">${joinCard(s.room)}
    <a class="btn" href="${esc(fleet?.url??'/screen?fleet=1')}" target="_blank" rel="noopener">${icon('helm')} Join multiplayer</a>
    <a class="btn" href="${esc(s.room.url)}" target="_blank" rel="noopener">${icon('crew')} Join as crew</a>
    ${s.screens?`<button class="btn soft" data-sc="launch">${icon('tv')} Connect display</button>`:''}
  </div>`
}

function settings(s, ui, hosted) {
  const manage = managesRoom(s)
  return `<div class="menu menu-links settings">
    ${s.storageWarning ? `<p role="alert">${esc(s.storageWarning)}</p>` : ''}
    ${manage ? link('audio','volume','Audio') : soundSwitch(ui)}
    ${!hosted ? link('microphones','mic','Microphones') : ''}
    ${s.handheld ? link('controller','controller','Controller guide') : ''}
    ${manage ? link('display','tv','Display') + link('video','settings','Graphics') : graphicsEntry(s)}
    ${combatEntry(s)}
    ${screenEntry(s)}
    ${manage && !hosted ? link('features','mission','Scenario features') : ''}
    ${manage && hosted && s.handheld && !s.remote ? link('experimental','science','Experimental') : ''}
    ${s.tv && !ui.stack.includes('admin') ? link('crew','crew','Crew &amp; invites') : ''}
    ${!hosted && s.tv && s.status==='lobby' ? '<button class="btn soft" data-act="archive">Saved sessions</button>' : ''}
    ${!hosted && s.tv && globalThis.location?.pathname==='/tv' ? '<a class="btn soft" href="/live-lab.html" target="_blank" rel="noopener">Live Comms Lab ↗</a>' : ''}
  </div>`
}

function soundSwitch(ui) {
  return `<button class="switch" role="switch" aria-checked="${!ui.muted}" data-act="mute"><span>Sound on this device</span><i></i></button>`
}

function toggle(s, key, label, checked = !!s.settings[key]) {
  return `<button class="switch" role="switch" aria-checked="${checked}" data-act="setting" data-value="${key}"><span>${label}</span><i></i></button>`
}

function audio(s, ui, hosted) {
  return `<section class="settings">
    ${soundSwitch(ui)}
    <h3>Bridge audio</h3>
    ${hosted ? toggle(s,'voice',s.handheld?'Hail voices':'Recorded voices') : ''}
    ${toggle(s,'klaxon','Red alert klaxon')}
    ${audioControls(s.settings,{music:!s.handheld})}
  </section>`
}

function displaySettings(s) {
  return `<section class="settings">
    ${toggle(s,'frame','Ship window frame',s.settings.frame!==false)}
    ${projectionSetting(s)}
    ${cameraSetting(s)}
    ${toggle(s,'flightHud','Heading and target overlay')}
    ${toggle(s,'reduced','Reduce motion and flicker')}
    ${toggle(s,'rigged','3D characters<small>Off uses 2D portraits and animated calls.</small>')}
  </section>`
}

function scenarioFeatures(s) {
  const st = s.settings
  const {ai:flags,legacy} = mission(s)
  const options = [
    ['ai', flags.choices ? flags.actors ? 'AI character hails and branch decisions' : 'AI branch decisions' :
      flags.actors ? 'AI character hails' : 'Enable AI', st.hasKey || st.hasLiveKey, 'No AI key configured'],
    ['gm', flags.actors ? 'Agentic GM · review officer requests' : 'AI game master', st.hasKey && flags.gm],
    ...(flags.actors ? [] : [
      ['gmChat', 'Admin GM chat', st.hasKey && flags.gm],
      ['ships', 'AI ship decisions', st.hasKey && flags.ships],
    ]),
    ['voice', legacy && !flags.actors ? 'Read on-screen dialogue aloud' : 'Voice playback',
      legacy ? st.ai && st.hasKey : flags.voice, legacy ? 'Enable AI on the host to use speech' : 'Unavailable for this scenario'],
    ['duplex', 'Live two-way voice', flags.duplex && st.hasLiveKey, !st.hasLiveKey && 'No live key configured'],
    ['wled', 'WLED bridge lights', st.hasWled, 'No lights configured'],
  ]
  const providers = [
    ['provider', 'Decisions & dialogue'],
    ['audioProvider', 'Speech & transcription'],
    ['liveProvider', 'Live hails'],
  ]
  return `<section class="settings">
    ${flags.choices ? '<p>Lua may ask your provider to choose one written outcome. This sends the question and supplied scene details and may incur charges. Offline play uses the authored fallback.</p>' : ''}
    ${flags.actors ? '<p>Designated officers can answer in character. The GM can approve only actions the mission author allowed. Choose Live during a hail to connect your microphone. Dialogue, scene details and enabled audio go to your providers and may incur charges.</p>' :
      legacy && st.hasKey && !flags.choices ? '<p>Enable AI to give ships and stations a caller when you put them on screen. With voice playback on, the host sends their scripted lines to your speech provider. Usage may incur charges.</p>' : ''}
    ${options.filter(([key])=>!flags.choices||flags.actors||['ai','wled'].includes(key)).map(([key, title, available, reason]) => {
      const off = !['ai', 'voice', 'wled'].includes(key) && !st.ai || key === 'gmChat' && !st.gm
      const why = !available ? reason || (!st.hasKey ? 'No AI key configured' : 'Unavailable for this scenario') : ''
      return `<button class="switch" role="switch" aria-checked="${!!(st[key] && available && !off)}" data-act="setting" data-value="${key}"${disabled(!available || off)}>
        <span>${title}${why ? `<small>${why}</small>` : ''}</span><i></i>
      </button>`
    }).join('')}
    ${st.hasOpenAI || st.hasOpenRouter ? `<h3>AI providers</h3>
      ${providers.map(([key, label]) => `<label class="select-label">${label}
        <select data-setting="${key}">
          ${st.hasOpenAI ? `<option value="openai" ${st[key] === 'openai' ? 'selected' : ''}>OpenAI</option>` : ''}
          ${st.hasOpenRouter ? `<option value="openrouter" ${st[key] === 'openrouter' ? 'selected' : ''}>OpenRouter</option>` : ''}
        </select>
      </label>`).join('')}
      <p class="models">${[st.model, flags.actors ? st.hailLiveModel : st.liveModel].filter(Boolean).map(esc).join(' · ')}</p>` : ''}
  </section>`
}

function microphones(s, ui, api) {
  const st = s.settings
  return `<section class="settings">
    ${s.me?.role==='comms' ? `<label class="select-label">Comms microphone
      <select id="mic-source"${disabled(api.live || ui.dictating)}>
        <option value="device" ${!api.tvMic ? 'selected' : ''}>This device</option>
        <option value="host" ${api.tvMic && api.hostIndex<0 ? 'selected' : ''}${disabled(!st.tvMic)}>Host · ${st.tvMic?'Selected input':'Not shared'}</option>
        ${(s.hostInputs||[]).map((name,i)=>`<option value="host-${i}" ${api.tvMic && api.hostIndex===i ? 'selected' : ''}>Host · ${esc(name)}</option>`).join('')}
      </select></label>
      <p>${st.tvMic?'Use the selected input for live hails and dictation.':'Enable microphone sharing in TV settings to use a host input.'} Calls and dictation are saved with the mission.</p>` : ''}
    <label class="select-label">${s.tv?'Host microphone':'Local input'}
      <select id="mic"${disabled(api.roomArmed || api.live || ui.dictating || (s.tv && s.callMic))}>
        <option value="">System default</option>
        ${api.micId && !ui.mics.length ? `<option value="${esc(api.micId)}" selected>Saved microphone</option>` : ''}
        ${ui.mics.map((mic, i) => `<option value="${esc(mic.deviceId)}" ${mic.deviceId === api.micId ? 'selected' : ''}>${esc(mic.label || 'Microphone ' + (i + 1))}</option>`).join('')}
      </select>
    </label>
    <button class="btn soft" data-act="mics"${disabled(ui.loadingMics)}>${icon('mic')} ${ui.loadingMics ? 'Checking inputs…' : 'Find microphones'}</button>
    ${ui.micMessage ? `<p>${esc(ui.micMessage)}</p>` : ''}
    ${s.tv ? `<button class="switch" role="switch" aria-checked="${!!st.tvMic}" data-act="tvMic"${disabled(ui.arming)}>
      <span>Share host microphones<small>Comms may choose an input for live calls or dictation. Access ends on reload.</small></span><i></i>
    </button>
    <button class="switch" role="switch" aria-checked="${!!api.roomArmed}" data-act="roomMic"${disabled(ui.arming || s.replay || s.storageWarning)}>
      <span>Record bridge conversation<small>Use the selected host mic while this mission runs. Everyone in the room should know audio is kept on this host indefinitely. No AI receives this room track.</small></span><i></i>
    </button>` : ''}
    ${s.storageWarning ? '' : '<p>Sessions and active mic audio are stored on this host without automatic deletion. The admin can replay them on the bridge.</p>'}
  </section>`
}

export function panel(s, ui, api, {hosted=false}={}) {
  const requested = ui.stack.at(-1)
  const missionPicker = ['scenario','originals','moreMissions','originalSetup'].includes(requested)
  const id = missionPicker && !canChooseMission(s) ? 'briefing' : requested
  if (ui.stack.includes('screens')) return screenPanel(s, ui)
  if (id === 'log') return shipLogPanel(ui.stack.length > 1)
  const panels = {
    admin: [s.replay && managesRoom(s) ? 'Replay controls' : 'Menu', () => bridgeMenu(s,ui,hosted)],
    missionMenu: ['Mission', () => missionMenu(s,ui,hosted)],
    crew: ['Crew &amp; invites', () => crewMenu(s,hosted)],
    leaveCrew: ['Leave crew?', () => `<p>Your station will be available to other players.</p>
      <div class="menu"><button class="btn" data-act="back">Stay aboard</button><button class="btn soft" data-act="leave">Leave crew</button></div>`],
    archive:['Saved sessions',archive],
    journal:['Recorded events',journal],
    database: ['Science database', () => {
      const o = selection(s.game, 'science', ui)
      return !o?.scanned ? '<p>Signal lost</p>' : `<h3>${esc(o.name)}</h3><p>${esc(o.description)}</p>
        <p>Hull ${Math.round(o.hull)}% · Shields ${Math.round(o.shields)}%</p>
        ${o.beamFrequency ? `<p>Beam frequency ${o.beamFrequency} · Shield frequency ${o.shieldFrequency}</p>` : ''}`
    }],
    orders: ['Mission orders', () => `${s.game.classicMessage?.text ? `<section class="bulletin" role="status">
      <h3>${activeBulletin(s.game) ? 'Mission bulletin' : 'Last bulletin'} · ${missionClock(s.game.classicMessage.at)}</h3>
      <p>${esc(s.game.classicMessage.text)}</p></section>` : ''}
      <h3>${esc(s.game.phase)}</h3>
      <p>${esc(s.game.objective)}</p><h3>Your station</h3>
      <p>${esc(s.game.guidance?.[s.me.role])}</p>
      <details><summary>Station controls ${icon('down')}</summary><p>${hints[s.me.role]}</p></details>`],
    gmChat: ['GM chat', gmChat],
    settings: ['Settings', () => settings(s,ui,hosted)],
    microphones: ['Microphones', microphones],
    audio: ['Audio', () => audio(s,ui,hosted)],
    display: ['Display', displaySettings],
    video: ['Graphics', () => `<section class="settings">${renderReadout(s)}${graphicsEntry(s)}</section>`],
    features: ['Scenario features', scenarioFeatures],
    graphics: ['Advanced graphics', graphicsPanel],
    mainScreen: ['Main screen', mainScreenPanel],
    combatStyles: ['Shields &amp; explosions', combatPanel],
    invite: ['Invite crew', invite],
    connectLobby: ['Connect to lobby', connectLobby],
    fleet: ['Multiplayer', (s,ui)=>fleetPanel(s,ui,joinCard(s.room))],
    fleetCrew: ['Crew roster',fleetCrewPanel],
    fleetBoard: ['Board ship',fleetBoardPanel],
    scenario: ['Play', originals],
    briefing: ['Mission briefing', () => `<section class="scenario-setup"><h2>${esc(mission(s).title)}</h2><p>${esc(mission(s).description)}</p></section>`],
    originals: ['Play', originals],
    moreMissions: ['More missions', moreMissions],
    originalSetup: ['Mission settings', originalSetup],
    missionGM: ['Game master', missionGM],
    gmMap: ['Sector map', sectorMap],
    originalActions: ['Mission',missionTray],
    fighters: ['Fly a fighter',()=>fighterPicker(s)],
    station: [crewRolesLocked(s)?'Crew &amp; consoles':'Change station', () => s.fleet?.planning?fleetDetail(s,ui):
      returnStation(s) + (pilotChoices(s).length?`<div class="menu">${link('fighters','helm','Fly a fighter')}</div>`:'') +
      (crewRolesLocked(s)?'<p class="crew-role-note">Crew roles are locked for this mission.</p>':stationPicker(s,s.me.role)) +
      missionConsolePicker(s) + playerShips(s) + '<h3>Crew</h3>' + roster(s)],
    end: ['End mission?', () => `<p>Returning to the lobby ends this mission for everyone.</p>
      <div class="menu"><button class="btn" data-act="back">Cancel</button><button class="btn soft" data-act="lobby">End mission</button></div>`],
  }
  const restricted = ['audio','display','video','graphics','features','end','archive','journal','missionGM','gmMap']
  const [title, contents] = !managesRoom(s) && restricted.includes(id)
    ? ['Menu', () => '<p>Only the host or admin can use these controls.</p>'] : panels[id]
  const more = ['scenario','originals'].includes(id) ? `<button class="play-more" data-act="open" data-value="moreMissions">More missions ${icon('right')}</button>` : ''
  return `<div class="sheet-body" data-key="${id}"><header>
    ${ui.stack.length > 1 ? control('back', 'right', 'Back') : ''}
    <h2 id="sheet-title" tabindex="-1">${title}</h2>${more}${control('close', 'close', 'Close menu')}
  </header>${contents(s, ui, api)}</div>`
}
