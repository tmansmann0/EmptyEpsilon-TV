import {sectorMap} from './gm-map.js'
import {renderReadout} from '../space/render-stats.js'
import {graphicsEntry,graphicsPanel} from './graphics.js'
import {cameraSetting,projectionSetting,mainScreenEntry,mainScreenPanel,combatEntry,combatPanel} from './screen-controls.js'
import {playerShips,missionShortcut, libraryButton, originals, originalSetup, missionGM, originalActions} from './mission-library.js'
import {icon} from './icons.js'
import {selection} from './scope.js'
import {archive,journal,playback} from './archive.js'
import {screenEntry, screenPanel} from './screens-ui.js'
import {activeBulletin, clock, audioControls, control, disabled, esc, joinCard, launchMenu, mission, missionClock, roster, stationPicker} from './shared.js'
import {shipLogPanel} from './log.js'

const hints = {
  captain: 'Use Main screen to select the camera, direction or radar. Target follows the Weapons lock. During a transmission, your choice appears when Comms takes the call off screen.',
  helm: 'Tap open radar space to set a course. Tap a contact or pick its name, then select Navigate. Dock within 10 km of a friendly ship or non-hostile station.',
  weapons: 'Tap a radar contact to lock it. Match your beam to its shield frequency and your shields to its beam frequency. Tap a cluster again to cycle targets.',
  engineering: 'Lower one setting before raising another. Sensors power scans and the main screen. Move coolant to hot systems. Only one system can undergo repairs at a time.',
  science: 'Select a contact and scan within 35 km of your ship or a probe. Match the sensor band to speed up scanning. Open Database for the results.',
  comms: 'Select a contact and tap Hail. Screen shares the call with the TV. Relay keeps the call open while you place a probe or waypoint. To change a route, select a waypoint, choose Move waypoint and tap the radar.',
}

function admin(s, ui) {
  if (s.replay) return playback(s, screenEntry(s))
  const playing = s.status === 'running' && !s.game?.classicScriptPaused
  const active = s.status === 'running' || s.status === 'paused'
  return `<div class="menu">
    ${s.storageWarning ? `<p role="alert">${esc(s.storageWarning)}</p>` : ''}
    ${s.status === 'lobby' ? launchMenu(s) : `
      <h3>${esc(mission(s).title)}</h3>
      ${active ? `<button class="btn" data-act="${playing ? 'pause' : 'resume'}">
        ${icon(playing ? 'pause' : 'play')} ${playing ? 'Pause' : 'Resume'} mission</button>` : ''}
      <button class="btn soft" data-act="${active ? 'open' : 'lobby'}" data-value="end">${icon('leave')} Return to lobby</button>`}
    ${s.status==='lobby'?'<button class="btn soft" data-act="archive">Saved sessions</button>':''}
    ${s.game?.classicGM && !s.replay ? '<button class="btn soft" data-act="open" data-value="missionGM">Mission GM controls</button>' : ''}
    ${missionShortcut(s)}
    ${mainScreenEntry(s)}
    ${combatEntry(s)}
    ${screenEntry(s)}
    ${active && !s.replay ? `<button class="btn soft" data-act="cast">${icon('crew')} NPC editor</button>` : ''}
    ${s.me?.admin && !mission(s).ai?.actors ? `<button class="btn soft" data-act="open" data-value="gmChat">${icon('chat')} GM chat${ui.unread ? ' · New' : ''}</button>` : ''}
    <button class="btn soft" data-act="open" data-value="settings">${icon('settings')} Settings</button>
    <button class="btn soft" data-act="open" data-value="invite">${icon('phone')} Invite crew</button>
  </div><h3>Bridge stations</h3>${roster(s)}`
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

function scenario(s) {
  return libraryButton(s)+s.scenarios.filter(m=>!m.legacy).flatMap(m => {
    const entry = (mode, label, summary, unavailable = false) => {
      const current = s.selected === m.id && (mode === 'assisted') === !!(m.ai.text && s.settings.ai)
      return `<button class="scenario" data-act="select" data-value="${esc(m.id)}" data-mode="${mode}" aria-pressed="${current}"${disabled(unavailable)}>
        <span>${esc(m.duration)} · ${label}</span>
        <h3>${esc(m.title)} ${current ? icon('check') : ''}</h3>
        <p>${esc(summary)}</p>
      </button>`
    }
    if (!m.ai.text) return entry('scripted', 'Training', m.description)
    return [
      entry('scripted', 'Scripted · Offline', m.description + ' Choose written replies and hear the recorded cast.'),
      entry('assisted', 'AI-assisted', s.settings.hasKey ?
        'Negotiate by text with ship captains and let the GM adapt the story. Enable two-way voice in settings.' :
        'Add an OpenAI or OpenRouter key on the host for free-form negotiations and an AI game master.', !s.settings.hasKey)
    ]
  }).join('')
}

function settings(s, ui, api) {
  const st = s.settings
  const {ai:flags,legacy} = mission(s)
  const assisted=st.hasKey||st.localOfficers&&legacy&&(flags.actors||flags.choices)
  const options = [
    ['ai', flags.choices ? flags.actors ? 'AI character hails and branch decisions' : 'AI branch decisions' :
      flags.actors ? 'AI character hails' : 'Enable AI', assisted || st.hasLiveKey, 'No AI key configured'],
    ['gm', flags.actors ? 'Agentic GM · review officer requests' : 'AI game master', assisted && flags.gm],
    ...(flags.actors ? [] : [
      ['gmChat', 'Admin GM chat', st.hasKey && flags.gm],
      ['ships', 'AI ship decisions', st.hasKey && flags.ships],
    ]),
    ['voice', legacy && !flags.actors ? 'Read on-screen dialogue aloud' : 'Voice playback',
      legacy ? st.ai && assisted : flags.voice, legacy ? 'Enable AI on the host to use speech' : 'Unavailable for this scenario'],
    ['duplex', 'Live two-way voice', flags.duplex && st.hasLiveKey, !st.hasLiveKey && 'No live key configured'],
    ['wled', 'WLED bridge lights', st.hasWled, 'No lights configured'],
  ]
  const providers = [
    ['provider', 'Decisions & dialogue'],
    ['audioProvider', 'Speech & transcription'],
    ['liveProvider', 'Live hails'],
  ]
  const bridge = `<h3>Main screen</h3>
    <button class="switch" role="switch" aria-checked="${st.frame !== false}" data-act="setting" data-value="frame"><span>Ship window frame</span><i></i></button>
    ${projectionSetting(s)}
    <button class="switch" role="switch" aria-checked="${!!st.reduced}" data-act="setting" data-value="reduced"><span>Reduce motion and flicker</span><i></i></button>
    <button class="switch" role="switch" aria-checked="${!!st.rigged}" data-act="setting" data-value="rigged"><span>3D characters<small>Off uses 2D portraits and animated calls.</small></span><i></i></button>
    ${cameraSetting(s)}
      <button class="switch" role="switch" aria-checked="${!!st.flightHud}" data-act="setting" data-value="flightHud"><span>Heading and target overlay</span><i></i></button>
    <button class="switch" role="switch" aria-checked="${!!st.klaxon}" data-act="setting" data-value="klaxon"><span>Red alert klaxon</span><i></i></button>
    ${audioControls(st)}
    <h3>Scenario features</h3>
    ${flags.choices && !st.localOfficers ? '<p>Lua may ask your provider to choose one written outcome. This sends the question and supplied scene details and may incur charges. Offline play uses the authored fallback.</p>' : ''}
    ${st.atlantis?`<p>${st.atlantis.ready?'Local officers answer on Comms. The GM can approve only help allowed by the current orders.':'Written replies are available.'}</p>${s.status==='lobby'?'<button class="btn soft" data-act="open" data-value="originalSetup">Radio setup</button>':''}`:
      assisted && st.localOfficers ? '<p>The model and voices run on this Mac. Type in Comms to talk with designated officers. The GM can approve only actions the mission author allowed.</p>' :
      flags.actors ? '<p>Designated officers can answer in character. The GM can approve only actions the mission author allowed. Choose Live during a hail to connect your microphone. Dialogue, scene details and enabled audio go to your providers and may incur charges.</p>' :
      legacy && st.hasKey && !flags.choices ? '<p>Enable AI to give ships and stations a caller when you put them on screen. With voice playback on, the host sends their scripted lines to your speech provider. Usage may incur charges.</p>' : ''}
    ${options.filter(([key])=>st.atlantis?key==='wled'||st.atlantis.ready&&(key==='gm'||key==='voice'&&st.atlantis.voice):
      (!st.localOfficers||key!=='duplex')&&(!flags.choices||flags.actors||['ai','wled'].includes(key))).map(([key, title, available, reason]) => {
      const off = !['ai', 'voice', 'wled'].includes(key) && !st.ai || key === 'gmChat' && !st.gm
      const why = !available ? reason || (!st.hasKey ? 'No AI key configured' : 'Unavailable for this scenario') : ''
      return `<button class="switch" role="switch" aria-checked="${!!(st[key] && available && !off)}" data-act="setting" data-value="${key}"${disabled(!available || off)}>
        <span>${title}${why ? `<small>${why}</small>` : ''}</span><i></i>
      </button>`
    }).join('')}
    ${!st.atlantis&&(st.hasOpenAI || st.hasOpenRouter) ? `<h3>AI providers</h3>
      ${providers.map(([key, label]) => `<label class="select-label">${label}
        <select data-setting="${key}">
          ${st.hasOpenAI ? `<option value="openai" ${st[key] === 'openai' ? 'selected' : ''}>OpenAI</option>` : ''}
          ${st.hasOpenRouter ? `<option value="openrouter" ${st[key] === 'openrouter' ? 'selected' : ''}>OpenRouter</option>` : ''}
        </select>
      </label>`).join('')}
      <p class="models">${[st.model, flags.actors ? st.hailLiveModel : st.liveModel].filter(Boolean).map(esc).join(' · ')}</p>` : ''}`
  return `<section class="settings">
    ${s.storageWarning ? `<p role="alert">${esc(s.storageWarning)}</p>` : ''}
    ${renderReadout(s)}
    ${graphicsEntry(s)}
    ${s.tv || s.me ? `<button class="btn soft" data-act="open" data-value="invite">${icon('phone')} Join QR · ${esc(s.room.code)}</button>` : ''}
    ${s.status==='lobby' && (s.tv||s.me?.admin)?'<button class="btn soft" data-act="archive">Saved sessions</button>':''}
    ${s.tv && globalThis.location?.pathname==='/tv' ? '<a class="btn soft" href="/live-lab.html" target="_blank" rel="noopener">Live Comms Lab ↗</a>' : ''}
    ${screenEntry(s)}
    ${combatEntry(s)}
    <h3>This device</h3>
    <button class="switch" role="switch" aria-checked="${!ui.muted}" data-act="mute"><span>Sound</span><i></i></button>
    ${s.me?.role==='comms' ? `<label class="select-label">Comms microphone
      <select id="mic-source"${disabled(api.live || ui.dictating)}>
        <option value="device" ${!api.tvMic ? 'selected' : ''}>This device</option>
        <option value="host" ${api.tvMic && api.hostIndex<0 ? 'selected' : ''}${disabled(!st.tvMic)}>Host · ${st.tvMic?'Selected input':'Not shared'}</option>
        ${(st.atlantis?[]:s.hostInputs||[]).map((name,i)=>`<option value="host-${i}" ${api.tvMic && api.hostIndex===i ? 'selected' : ''}>Host · ${esc(name)}</option>`).join('')}
      </select></label>
      <p>${st.tvMic?'Use the selected input for live hails and dictation.':'Enable microphone sharing in TV settings to use a host input.'} Calls and dictation are saved with the mission.</p>` : ''}
    <label class="select-label">${s.tv?'Host microphone':'Local input'}
      <select id="mic"${disabled(api.roomArmed || api.live || ui.dictating || (s.tv && (s.callMic||st.atlantis&&st.tvMic)))}>
        <option value="">System default</option>
        ${api.micId && !ui.mics.length ? `<option value="${esc(api.micId)}" selected>Saved microphone</option>` : ''}
        ${ui.mics.map((mic, i) => `<option value="${esc(mic.deviceId)}" ${mic.deviceId === api.micId ? 'selected' : ''}>${esc(mic.label || 'Microphone ' + (i + 1))}</option>`).join('')}
      </select>
    </label>
    <button class="btn soft" data-act="mics"${disabled(ui.loadingMics)}>${icon('mic')} ${ui.loadingMics ? 'Checking inputs…' : 'Find microphones'}</button>
    ${ui.micMessage ? `<p>${esc(ui.micMessage)}</p>` : ''}
    ${s.tv ? `<button class="switch" role="switch" aria-checked="${!!st.tvMic}" data-act="tvMic"${disabled(ui.arming||st.atlantis&&!st.atlantis.dictation)}>
      <span>${st.atlantis?'Share selected microphone<small>Comms can request a short clip for each draft. Stop sharing before changing inputs.</small>':'Share host microphones<small>Comms may choose an input for live calls or dictation. Access ends on reload.</small>'}</span><i></i>
    </button>
    <button class="switch" role="switch" aria-checked="${!!api.roomArmed}" data-act="roomMic"${disabled(ui.arming || s.replay || s.storageWarning)}>
      <span>Record bridge conversation<small>Use the selected host mic while this mission runs. Everyone in the room should know audio is kept on this host indefinitely. No AI receives this room track.</small></span><i></i>
    </button>` : ''}
    ${s.storageWarning ? '' : '<p>Sessions and active mic audio are stored on this host without automatic deletion. The admin can replay them on the bridge.</p>'}
    ${s.tv || s.me?.admin ? bridge : ''}
    ${s.me ? '<button class="btn soft leave" data-act="leave">Leave crew</button>' : ''}
  </section>`
}

export function panel(s, ui, api) {
  const id = ui.stack.at(-1)
  if (ui.stack.includes('screens')) return screenPanel(s, ui)
  if (id === 'log') return shipLogPanel()
  const panels = {
    admin: [s.replay?'Replay controls':'Admin menu', admin],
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
    settings: ['Settings', settings],
    graphics: ['Advanced graphics', graphicsPanel],
    mainScreen: ['Main screen', mainScreenPanel],
    combatStyles: ['Shields &amp; explosions', combatPanel],
    invite: ['Invite crew', invite],
    scenario: ['Choose a scenario', scenario],
    briefing: ['Mission briefing', () => `<section class="scenario-setup"><h2>${esc(mission(s).title)}</h2><p>${esc(mission(s).description)}</p></section>`],
    originals: ['EmptyEpsilon missions', originals],
    originalSetup: ['Mission settings', originalSetup],
    missionGM: ['Game master', missionGM],
    gmMap: ['Sector map', sectorMap],
    originalActions: ['Station actions',originalActions],
    station: ['Change station', () => playerShips(s) + stationPicker(s, s.me.role) + '<h3>Crew</h3>' + roster(s)],
    end: ['End mission?', () => `<p>Returning to the lobby ends this mission for everyone.</p>
      <div class="menu"><button class="btn" data-act="back">Keep playing</button><button class="btn soft" data-act="lobby">End mission</button></div>`],
  }
  const [title, contents] = panels[id]
  return `<div class="sheet-body" data-key="${id}"><header>
    ${ui.stack.length > 1 ? control('back', 'right', 'Back') : ''}
    <h2 id="sheet-title" tabindex="-1">${title}</h2>${control('close', 'close', 'Close menu')}
  </header>${contents(s, ui, api)}</div>`
}
