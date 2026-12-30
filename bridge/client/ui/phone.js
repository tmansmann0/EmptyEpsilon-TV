import {playerShips, missionShortcut} from './mission-library.js'
import {stationActions} from './mission-tray.js'
import {classicRoleAllowed, fighterPilot, missionConsole, missionConsoleName} from '../classic-roles.js'
import {crewRolesLocked} from '../crew-settings.js'
import {fighterCockpit} from './fighter.js'
import {brand, icon} from './icons.js'
import {activeBulletin, control, disabled, esc, launchMenu, meter, mission, outcome, lossNotice, roles, roster, stationPicker, stations} from './shared.js'
import {activeConsolePanel, consolePanelPicker, crewConsolePanels, hasEngineeringShields, station} from './stations.js'
import {shipDestroyed} from '../ship-loss.js'
import {helmReadouts, selfDestruct} from './classic-flight.js'
import {displayShortcut} from './screens-ui.js'
import {fleetButton,fleetDetail,shipAccessField} from './fleet-lobby.js'
import {fleetJoinPage} from './fleet-join.js'

function join(s, ui, api) {
  return `<form id="join" autocomplete="off">
    <section class="identify">
      <h1>Join the crew</h1>
      <div class="form-row">
        <label>Call sign<input id="name" required name="name" value="${esc(s.joinName||'')}" placeholder="Your name" maxlength="20" autocapitalize="words" enterkeyhint="next"></label>
        <label class="code-field">Room code<input id="code" name="code" required placeholder="ABCD" value="${esc(api.code)}" maxlength="16" minlength="4" autocapitalize="characters" spellcheck="false"></label>
      </div>
      ${shipAccessField()}
    </section>
    <section class="pick">
      <div class="between"><h2>Choose a station</h2><small>${s.crew.length} aboard</small></div>
      ${stationPicker(s, ui.role)}
    </section>
    <footer><button class="btn" type="submit">Join as ${stations[ui.role][0]} ${icon('right')}</button>
      <p>${s.crew.length ? '' : 'The first phone using the host room code gets admin controls. '}${s.storageWarning ? 'Recording unavailable. Check host storage.' : 'Sessions and active mic audio stay on the host indefinitely.'}</p></footer>
  </form>`
}

function waiting(s,ui) {
  const scenario = mission(s)
  if(s.fleet?.planning)return `<div class="waiting fleet-waiting">
    <div class="fleet-waiting-header"><h1><button data-act="open" data-value="briefing"
      aria-label="Read mission briefing for ${esc(scenario.title)}">${esc(scenario.title)} ${icon('right')}</button></h1>
      ${s.me.admin?fleetButton(s):'<small>Waiting for launch</small>'}
    </div>
    ${fleetDetail(s,ui)}
  </div>`
  return `<div class="waiting">
    <section>
      <small class="overline">Bridge lobby · ${esc(scenario.duration)}</small>
      <h1>${esc(scenario.title)}</h1>
      <p class="briefing-preview">${esc(scenario.description)}</p>
      <button class="briefing-link" data-act="open" data-value="briefing">Read mission briefing ${icon('right')}</button>
      ${s.me.admin ? launchMenu(s)+fleetButton(s) : '<p class="wait-start">Waiting for the admin to start</p>'}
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
  const consoleName = fighterPilot(s.game,me)?
    missionConsoleName(missionConsole(p,role,me.classicConsole)):missionConsoleName(me?.classicConsole)
  const nativeConsole=consoleName && consoleName!==stations[role][0]
  const title = me && (s.handheld && fighterPilot(s.game,me)?'Fighter pilot':consoleName || stations[role][0])
  const label=crewRolesLocked(s)?'Crew and mission consoles':'Change station'
  return `<header>
    ${me && s.handheld ? `<button class="role-select handheld-console-picker" data-act="open" data-value="station"
      aria-label="${label}, currently ${esc(title)}" title="${label}">
      ${icon('crew')}${nativeConsole?`<span>${esc(title)}</span>`:''}${icon('down')}
    </button>` : me ? `<button class="role-select" data-act="open" data-value="station" aria-label="${label}, currently ${esc(title)}">
      ${icon(role)}<span>${esc(title)}${s.game?.classicMulticrew && s.me.shipId && s.game.classicPlayerShips?.length>1?`<small class="aboard-name"> ${esc(p.name)}</small>`:''}</span>${icon('down')}
    </button>` : brand()}
    ${playing ? `<div class="vitals">
      ${meter('Hull', p.hull, 'green')}
      ${meter(p.shieldsUp ? 'Shield ↑' : 'Shield ↓', p.shields, p.shieldsUp ? 'blue' : 'muted')}
      ${meter('Energy', p.energy, 'gold')}
    </div>` : '<i class="stripe"></i>'}
    ${s.handheld && me ? control('open', 'controller', 'Controller guide', 'controller', 'handheld-help') : ''}
    ${s.roomMic || s.callMic || ui.dictating ? '<span class="mic-record" role="status" title="Microphone recording">● REC</span>' : ''}
    ${me ? `<button class="admin-btn" data-act="open" data-value="admin" aria-label="Menu" aria-haspopup="dialog" aria-controls="sheet">
      ${icon('menu')} <span>Menu</span>${me.admin && ui.unread ? '<i aria-label="New GM message"></i>' : ''}${me.admin && playing && s.screens?.pending.length ? '<i class="pairing-dot" aria-label="Display waiting to pair"></i>' : ''}
    </button>` : control('open', 'settings', 'Settings', 'settings')}
  </header>`
}

function unattendedHail(s) {
  const {game,me,crew,replay}=s
  if (!game.hail?.ringing || replay || game.classicWaiting || game.classicScriptPaused || me.role==='comms') return ''
  const ship=game.classicPlayerShips?.find(ship=>ship.id===me.shipId)
  if (ship?.allowedRoles?.includes('comms')===false || !classicRoleAllowed(game.player,'comms')) return ''
  if (crew.some(c=>c.role==='comms' && c.connected!==false && (!me.shipId || c.shipId===me.shipId))) return ''
  const hasComms=crewConsolePanels(s).includes('comms')
  if(!hasComms && crewRolesLocked(s))return ''
  const from=game.hail.name ? ' from '+esc(game.hail.name) : ''
  return `<button class="hail-shortcut" data-act="${hasComms?'consolePanel':'station'}" data-value="comms"
    aria-label="Incoming hail${from}. Switch to Comms">${icon('comms')}<span>Incoming hail<small>Comms ${icon('right')}</small></span></button>`
}

function orders(s, ui) {
  const g = s.game
  const custom=stationActions(s)
  const messages=custom.filter(c=>c.type==='message').length
  const newActions=custom.filter(c=>c.type==='button' && ui.newMissionActions?.has(c.id)).length
  const readout=custom.find(c=>c.type==='info')?.label
  const hail=unattendedHail(s)
  const message=g.classicMessage
  const unread=message?.text && (message.at!==ui.readBulletin?.at || message.text!==ui.readBulletin?.text)
  const preview=unread && activeBulletin(g)?.text
  return `<footer class="orders">
    <button data-act="open" data-value="orders">
      <b>${shipDestroyed(g)?'Offline':esc(g.alert)+' alert'}</b>
      <span class="guidance">${esc(g.classicScriptPaused ? 'Mission paused' : preview || readout || g.guidance?.[s.me.role] || g.objective)}</span>
      <strong aria-live="polite">${unread?'<small aria-label="New mission bulletin">New</small>':''}Orders ${icon('right')}</strong>
    </button>
    <div role="status" class="hail-slot">${hail}</div>
    ${custom.length?`<button class="station-action" data-act="open" data-value="originalActions"
      aria-controls="sheet" aria-expanded="${ui.stack?.at(-1)==='originalActions'}" data-attention="${messages?'message':newActions?'new':'none'}"
      aria-label="Mission, ${custom.length} ${custom.length===1?'item':'items'}${messages?`, ${messages} pending ${messages===1?'message':'messages'}`:''}${newActions?`, ${newActions} new ${newActions===1?'action':'actions'}`:''}">
      Mission <span class="mission-count" aria-hidden="true">${custom.length}</span></button>`:''}
    ${control('open', 'log', 'Ship’s log', 'log')}
  </footer>`
}

function handheldRoles(s) {
  const ship=(s.fleet?.ships??s.game?.classicPlayerShips)?.find(ship=>ship.id===s.me.shipId)
  return `<nav class="handheld-roles" aria-label="Bridge stations">${roles.map(role=> {
    const allowed = ship?.allowedRoles ? ship.allowedRoles.includes(role) :
      !s.game?.classic || s.game.classicWaiting || classicRoleAllowed(s.game.player,role)
    const name=role==='engineering'?'Eng':stations[role][0]
    return `<button data-act="station" data-value="${role}" data-role="${role}" aria-label="${stations[role][0]}"
      aria-pressed="${s.me.role===role}"${disabled(!allowed)}>${icon(role)}<span>${name}</span></button>`
  }).join('')}</nav>`
}

const handheldPanes = {
  captain: ['Command','Briefing'], helm: ['Flight','Navigation'], weapons: ['Targeting','Tubes'],
  science: ['Sensors','Report'], comms: ['Contacts','Tools'],
}

function handheldStation(s,ui,api,hideConsolePicker=false) {
  const kind=activeConsolePanel(s,ui)
  const panels=crewConsolePanels(s)
  const helmInTabs=kind==='helm' && panels.length===1
  const split=!!api.crewScreen && !hideConsolePicker && kind!=='engineering'
  const panes=kind==='engineering' && hasEngineeringShields(s) ? ['Systems','Shields'] : !split && handheldPanes[kind]
  const active=ui.handheldPane===kind
  const pages=panes?`<div class="handheld-panes" role="group" aria-label="Station pages">
      ${panes.map((label,index)=>`<button data-act="handheldPane" data-value="${index?kind:''}"
        aria-pressed="${active===!!index}">${label}</button>`).join('')}
    </div>`:''
  const picker=!hideConsolePicker && panels.length>1
  return `<div class="handheld-workbench" data-pane="${split?'both':active?'second':'first'}" data-station="${kind}">
    ${picker || pages || helmInTabs ? `<div class="handheld-deck-tabs">
      ${helmInTabs?helmReadouts(s.game):''}${picker?consolePanelPicker(panels,kind):''}${pages}
    </div>`:''}
    <div class="handheld-instruments" data-key="${kind}-${active?'second':'first'}">${station(s,split?{...ui,externalRadar:true}:ui,api,{compactDeck:true,externalReadouts:helmInTabs})}</div>
  </div>`
}

function fighterStation(s,ui,api) {
  const kind=activeConsolePanel(s,ui)
  return `<div class="fighter-station">
    <nav class="fighter-pages" aria-label="Fighter console pages">
      ${crewConsolePanels(s).map(panel=>`<button data-act="consolePanel" data-value="${panel}" aria-pressed="${kind===panel}">
        ${icon(panel)} ${panel==='helm'?'Cockpit':stations[panel][0]}</button>`).join('')}
    </nav>
    ${kind==='helm'?fighterCockpit(s.game,ui,s.handheld):s.handheld?handheldStation(s,ui,api,true):station(s,ui,api,{hideConsolePicker:true})}
  </div>`
}

function handheldLobby(s) {
  const scenario=mission(s)
  return `<section class="handheld-lobby">
    <h1>${esc(scenario.title)}</h1>
    ${s.me.admin?`<button class="btn" data-act="open" data-value="originals">${icon('mission')} Choose mission</button>
      ${fleetButton(s)}`:'<p role="status">Waiting for the host to launch</p>'}
    <button class="btn soft" data-act="open" data-value="connectLobby">${icon('crew')} Connect to lobby</button>
    <button class="btn soft" data-act="open" data-value="briefing">Mission briefing</button>
    <button class="btn soft" data-act="open" data-value="controller">${icon('controller')} Controller guide</button>
    ${s.me.admin?`<button class="btn" data-act="start"${disabled(s.loading)}>${icon('play')} ${s.loading?'Starting…':'Start mission'}</button>`:''}
  </section>`
}

export function phone(s, ui, api) {
  const me = s.me, role = me?.role || ui.role
  if (!me && api.fleetMode)return fleetJoinPage(s,ui,api)
  const playing = me && s.status === 'running'
  const layout = !me || s.status === 'lobby' ? 'dock boarding' : playing ? 'console' : 'dock'
  const local = s.handheld && me
  const locked=crewRolesLocked(s)
  const fighter=playing && fighterPilot(s.game,me) && !s.replay
  return `<div class="phone ${layout}${local?' handheld-console':''}${fighter?' fighter-pilot':''}" data-roles-locked="${locked}" data-role="${role}" data-key="${me ? role + s.status : 'join'}" data-alert="${shipDestroyed(s.game)?'red':s.game?.alert || 'green'}">
    ${header(s, ui, playing)}
    ${local && !locked && !fighter?handheldRoles(s):''}
    <div class="spine" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    ${!me ? join(s, ui, api) : s.status === 'lobby' ? local?handheldLobby(s):waiting(s,ui) : playing && s.game.classicWaiting ? playerShips(s) :
      playing ? fighter?fighterStation(s,ui,api):local?handheldStation(s,ui,api):station(s, ui, api) : outcome(s)}
    ${playing ? orders(s, ui) : '<div class="dock-rail"><i></i><i></i><i></i></div>'}
    ${playing && !s.game.classicWaiting ? lossNotice(s.game,s.settings.reduced):''}
    ${playing && s.game.classic ? selfDestruct(s.game, ui, role) : ''}
  </div>`
}
