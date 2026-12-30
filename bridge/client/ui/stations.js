import {hasHailVideo, sectorAt} from '../main-screen.js'
import {classicConsolePanels, missionConsole} from '../classic-roles.js'
import {screenControls} from './screen-controls.js'
import {weapons as classicWeapons, engineeringShields, shieldButton} from './classic-weapons.js'
import {helm as classicHelm, engineering as classicEngineering, flightSpeed} from './classic-flight.js'
import {science as classicScience, relay as classicRelay, scienceReport} from './classic-sensors.js'
import {camera, cap, control, degrees, disabled, esc, meter, missionClock, pct, plotButton, relayReadouts, stations} from './shared.js'
import {icon} from './icons.js'
import {bearing, canHail, distance, km, objects, radar, rangeLabel, selection} from './scope.js'

const stat = (name, value) => `<div class="stat"><span>${name}</span><b>${value}</b></div>`
const button = (act, label, value = '', off = false, style = '') =>
  `<button class="btn ${style}" data-act="${act}" data-value="${esc(value)}"${disabled(off)}>${label}</button>`

function choices(items, action, suggested) {
  if (!items?.length) return ''
  const count = action === 'reply' && items.length > 3 ? `<small>/${String(items.length).padStart(2, '0')}</small>` : ''
  return `<div class="choices">${items.map((opt, i) => `<button data-act="${action}" data-value="${esc(opt.id)}"${suggested===opt.id?' class="suggested"':''}>
    <b>${String(i + 1).padStart(2, '0')}${count}</b><span>${opt.offer?'<em>Offer</em>':''}${esc(opt.label)}${icon('right')}</span>
  </button>`).join('')}</div>`
}

function toggle(action, label, enabled, symbol) {
  return `<button class="btn toggle" data-act="${action}" aria-pressed="${!!enabled}" data-key="${action}">${icon(symbol)} ${label}<b>${enabled ? 'On' : 'Off'}</b></button>`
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

function captain(s, ui) {
  const g = s.game
  const alerts = `<div class="segments">${['green','yellow','red'].map(id =>
    `<button data-act="alert" data-value="${id}" aria-pressed="${g.alert === id}">${cap(id)}</button>`).join('')}</div>`
  return `<section class="instruments captain command">
    <div class="bank left">
      ${screenControls(s,true)}
      <h3>Alert level</h3>${alerts}
    </div>
    ${radar(g, false, 'captain', ui)}
    <div class="bank right">${captainDetails(g,ui)}</div>
  </section>`
}

function captainDetails(g,ui) {
  const p = g.player
  if (!g.classic) return `<section>
      <h3>${esc(g.phase)}</h3>
      <p>${esc(g.objective)}</p>
      ${choices(g.choices,'choose')}
    </section>
    <section>${stat('Heading',degrees(p.heading))}${stat('Speed',km(p.speed)+'/s')}${stat('Mission time',missionClock(g.time??0))}</section>`
  const locks = g.objects.find(o=>o.id===g.target)
  const focus = g.objects.find(o=>o.id===ui.focus?.captain) || locks
  const label = focus?.id===g.target ? 'Target lock' : 'Contact'
  return `<section>
      <h3>${esc(p.name)}</h3>
      ${stat('Sector', esc(sectorAt(p.x,p.y)))}
      ${stat('Heading',degrees(p.heading))}
      ${stat('Speed', flightSpeed(p))}
      ${stat('Reputation',Math.round(p.classicReputation??p.reputation??0))}
      ${stat('Mission time',missionClock(g.time??0))}
    </section>
    <section>
      <h3>${focus ? label : 'Mission'}</h3>
      ${focus ? `${stat('Call sign',esc(focus.name || 'Unknown'))}
        ${stat('Bearing',bearing(p,focus))}
        ${stat('Range',(distance(p,focus)/10).toFixed(2)+' u')}
        ${focus.scanned ? stat('Hull',pct(focus.hull)) : ''}` :
        `<p>${esc(g.objective || 'Select a contact on the radar.')}</p>`}
    </section>
    ${choices(g.choices, 'choose')}`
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
      ${shieldButton(p,' toggle')}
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
  const command = focus && !focus.scanned ? button('scan', scanning ? 'Scan ' + pct(g.scan.progress) : tooFar ? 'Beyond ' + g.ranges.scan + ' km' : 'Scan', focus.id, tooFar || scanning) : ''
  const content = `
    ${focus ? stat('Bearing', bearing(p, focus)) + stat('Range', km(distance(p, focus))) : ''}
    ${focus?.scanned ? `
      ${stat('Type', cap(focus.kind))}
      ${stat('Faction', esc(focus.faction))}
      ${button('open', 'Database', 'database')}
    ` : ''}
    ${frequencies('tune', g.scan ? 'Match band ' + g.scan.band : 'Sensor band', p.sensorBand)}`
  return `<section class="instruments science science-console">
    <div class="bank left">
      <h3>Contacts</h3>
      ${contacts(g, 'science', focus)}
    </div>
    ${radar(g, false, 'science', ui)}
    ${scienceReport(ui, focus?.name || 'No signal', focus?.id || 'empty', content, command)}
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
      ${button('repair', `${icon('repair')} ${p.repairing === key ? 'Cancel repair' : 'Repair'}`, p.repairing === key ? '' : key, p.repairing !== key && system.health >= 100)}
    </div>`).join('')}
  </section>`
}

function relay(g, ui) {
  const p = g.player, focus = selection(g, 'comms', ui)
  const waypoint = focus && !focus.kind
  const out = focus && distance(p, focus) > g.ranges.hail
  return `<section class="instruments relay">
    <div class="bank left">
      ${relayReadouts(g)}
      ${g.hail ? button('relay', 'Back to hail') : '<h3>Relay contacts</h3>'}
      ${contacts(g, 'comms', focus)}
    </div>
    ${radar(g, false, 'comms', ui)}
    <div class="bank right">
      <h3>${esc(focus?.name || 'No contact')}</h3>
      ${waypoint ? plotButton(ui.place,'moveWaypoint','Move waypoint',false,focus.id) + button('removeWaypoint', 'Remove waypoint', focus.id) : g.hail ? '' :
        button('hail', out ? 'Beyond ' + g.ranges.hail + ' km' : 'Hail', focus?.id, !focus || !canHail(focus) || out)}
      ${plotButton(ui.place,'waypoint','Add waypoint')}
      ${plotButton(ui.place,'probe','Probe · ' + (p.probes ?? 4),!p.probes)}
      ${selector('Alert', 'alert', [['green','Green alert'],['yellow','Yellow alert'],['red','Red alert']], g.alert)}
    </div>
  </section>`
}

function radioContact(g) {
  const {hail, objects, player} = g
  const contact = objects.find(o => o.id === hail.id)
  const known = !g.classic || !contact?.classicScanLevel || ['simple','full'].includes(contact.classicScanLevel)
  const speaker = hail.officer || (contact && contact.name === hail.name ? known && contact.faction : hail.name)
  return `<div class="radio-contact">
    <div class="radio-status" role="${hail.ringing ? 'alert' : 'status'}">${icon('comms')}${hail.ringing ? 'Incoming hail' : hail.dialing ? 'Hailing…' : hail.classicChat==='player' ? 'Ship chat' : hail.autonomy ? 'AI hail' : hail.classicChat || g.classic || !hail.canScreen ? 'Text channel' : 'Audio only'}</div>
    <div class="caller">
      <h2>${esc(contact?.name || hail.name)}</h2>
      ${contact && speaker ? `<p>${esc(speaker)}</p>` : ''}
    </div>
    ${contact ? `<div class="radio-data" data-relation="${esc(contact.relation)}">
      ${stat('Bearing', bearing(player, contact))}
      ${stat('Range', rangeLabel(g, distance(player, contact)))}
      ${stat('Relation', esc(contact.relation))}
    </div>` : ''}
  </div>`
}

function transcriptLine({speaker, text, aside}) {
  const body = esc(text).split(/\r?\n(?:[ \t]*\r?\n)+/).join('</span><span>')
  return `<p><b>${esc(speaker)}</b> <span>${body}</span>${aside?`<span class="aside">${esc(aside)}</span>`:''}</p>`
}

function voiceControls(ui) {
  if (!ui.voiceAvailable)return ''
  const call=ui.voiceCall
  if (!call)return `<div class="ship-voice">${button('shipVoice',icon('mic')+' Voice call','start')}</div>`
  const labels={incoming:'Incoming voice call',calling:'Calling…',connecting:'Connecting voice…',live:'Voice connected'}
  return `<div class="ship-voice">
    <span role="status">${labels[call.phase]}</span>
    <div>${call.phase==='incoming'?button('shipVoice','Answer voice','answer'):''}
      ${call.phase==='live'&&!call.needsAudio?button('shipVoice',call.muted?'Unmute mic':'Mute mic','mute'):''}
      ${call.needsAudio?button('shipVoice','Enable audio','audio'):''}
      ${button('shipVoice',call.phase==='incoming'?'Decline voice':'End voice','end')}</div>
  </div>`
}

function qwenHailStatus(s,api) {
  if (!s.handheld || !s.game.hail.qwen || s.game.hail.ringing) return ''
  const {phase,percent,job,part,parts}=api.qwen?.state??{}
  const message=api.qwen?.available===false || phase==='unavailable' ? 'Qwen Voice · Runtime unavailable' :
    !s.settings.voice ? 'Hail voices are off' :
    phase==='download' || phase==='off' ? `Qwen Voice · Downloading model (${percent??0}%)` :
    phase==='error' ? 'Qwen Voice · Model download failed' :
    job==='synthesizing' ? (parts>1 ? `Qwen Voice · Preparing ${part} of ${parts}` : 'Qwen Voice · Preparing audio') :
    job==='error' ? 'Qwen Voice · Audio unavailable' : ''
  return message ? `<p class="qwen-hail" role="status">${message}</p>` : ''
}

function comms(s, ui, api) {
  const g = s.game, hail = g.hail
  const map = g.classic ? classicRelay : relay
  if (!hail) return map(g, ui)
  const video = !hail.classicChat && (hail.canScreen ?? hasHailVideo(hail,g.classicRules))
  if (hail.dialing) return `<section class="comms incoming" data-key="outgoing-${esc(hail.session)}">
    <div class="monitor">${radioContact(g)}${relayReadouts(g)}</div>
    <div class="answers">${button('hangup',icon('close') + ' Cancel hail')}</div>
  </section>`
  if (hail.ringing) return `<section class="comms incoming" data-key="incoming-${esc(hail.id)}">
    <div class="monitor">${radioContact(g)}${relayReadouts(g)}</div>
    <div class="answers">
      ${button('answer', hail.classicChat || g.classic || !video ? icon('comms') + ' Answer' : icon('volume') + ' Answer audio', 'audio')}
      ${video ? button('answer', icon('tv') + ' On screen', 'screen') : ''}
      ${button('hangup', icon('close') + ' Decline')}
    </div>
  </section>`
  if (ui.relay === hail.id) return map(g, ui)
  const flags = s.scenarios.find(m => m.id === s.selected)?.ai
  const assisted = !g.classic || hail.autonomy
  const primary = !g.classicMulticrew || g.classicPrimaryShip === g.player.id
  const text = hail.classicChat || (assisted && s.settings.ai && flags?.text && s.settings.hasKey)
  const live = assisted && primary && !hail.verbatim && !hail.classicChat && (api.live || (s.settings.ai && s.settings.duplex && flags?.duplex && s.settings.hasLiveKey))
  const openRelay=button('relay', 'Relay ' + icon('right'))
  const transport=`<div class="transport">
    ${s.handheld?openRelay:''}
    ${video ? toggle('screen', 'Screen', hail.onScreen, 'tv') : ''}
    ${live ? toggle('live', ui.linking ? 'Link…' : api.tvMic ? 'Live · Host' : 'Live · Local', api.live, 'mic') : ''}
    <button class="btn" data-act="hangup">End hail</button>
  </div>`
  return `<section class="comms" data-key="hail-${esc(hail.id)}-${esc(hail.session)}">
    <div class="monitor">
      ${qwenHailStatus(s,api)}
      ${video && hail.onScreen && hasHailVideo(hail,g.classicRules) ? camera(hail) : radioContact(g)}
      ${s.handheld?'':openRelay}
      ${relayReadouts(g, true)}
      ${s.handheld?'':transport}
      ${hail.classicChat==='player'?voiceControls(ui):''}
    </div>
    <div class="dialogue">
      <div class="exchange">
        <div class="transcript" role="log" tabindex="0" aria-label="Hail transcript">${hail.lines.map(transcriptLine).join('')}</div>
        <div class="replies" data-key="${esc(hail.options?.map(o => o.id).join(' '))}">${choices(hail.options, 'reply', hail.suggested)}</div>
      </div>
      ${text ? `<form id="say">
        <input type="text" id="message" name="message" required placeholder="${hail.pending ? 'Awaiting reply…' : 'Transmit a message'}" maxlength="500" aria-label="Message" enterkeyhint="send">
        ${hail.classicChat || !primary ? '' : control('dictate', 'mic', ui.dictating ? 'Listening' : 'Dictate message', '', ui.dictating ? 'active' : '').replace('<button', '<button type="button"')}
        <button class="round" type="submit" aria-label="Send message"${disabled(hail.pending)}>${icon('send')}</button>
      </form>` : ''}
    </div>
    ${s.handheld?transport:''}
  </section>`
}

export function activeConsolePanel(s,ui) {
  const role=s?.me?.role
  if(!role)return
  const panels=crewConsolePanels(s)
  if(panels.includes(ui.consolePanel))return ui.consolePanel
  return panels.includes(role)?role:panels[0]
}

export function crewConsolePanels(s) {
  const {role,classicConsole}=s.me
  return s.game?.classic ? classicConsolePanels(s.game.player,role,classicConsole) : [role]
}

export function consolePanelPicker(panels,kind) {
  return `<div class="segments" role="group" aria-label="Console controls">
      ${panels.map(panel=>`<button data-act="consolePanel" data-value="${panel}" aria-pressed="${panel===kind}">
        ${icon(panel)} ${stations[panel][0]}</button>`).join('')}
    </div>`
}

export function hasEngineeringShields(s) {
  const player=s.game?.player
  return Boolean(player?.classicShieldMax?.length &&
    missionConsole(player,s.me.role,s.me.classicConsole)==='engineering+')
}

export function station(s, ui, api, {compactDeck=false,externalReadouts=false,hideConsolePicker=false}={}) {
  const kind=activeConsolePanel(s,ui)
  const panels=crewConsolePanels(s)
  const controls=stationPanel(s,ui,api,kind,compactDeck,externalReadouts)
  if(compactDeck || hideConsolePicker || panels.length<2)return controls
  return `<div class="combined-console">
    ${consolePanelPicker(panels,kind)}${controls}
  </div>`
}

function stationPanel(s, ui, api, kind, compactDeck, externalReadouts) {
  const g = s.game
  switch (kind) {
    case 'captain': return captain(s, ui)
    case 'helm': return classicHelm(g,ui,undefined,{compact:compactDeck,externalReadouts})
    case 'weapons': return g.classic?classicWeapons(g,ui):weapons(g, ui)
    case 'engineering': {
      if(!g.classic)return engineering(g)
      const shields=hasEngineeringShields(s)?engineeringShields(g,ui):''
      if (compactDeck && shields && ui.handheldPane==='engineering') return shields
      const controls=classicEngineering(g,ui,{compact:compactDeck})
      if (compactDeck)return controls
      return shields?`<div class="engineering-advanced">${shields}${controls}</div>`:controls
    }
    case 'science': return science(g, ui)
    case 'comms': return comms(s, ui, api)
  }
}
