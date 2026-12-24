import {chartRange, flightCameraMode, keyView, radarView, screenNames} from '../main-screen.js'
import {projectionKey, projectorPowered} from '../space/projection.js'
import {brand, icon} from './icons.js'
import {radioLabel} from './atlantis.js'
import {activeBulletin, camera, control, esc, joinCard, mission, outcome, lossNotice, roles, stations} from './shared.js'

function crewStrip(s) {
  const slots = roles.map(role => {
    const names = s.crew.filter(c => c.role === role).map(c => c.name)
    return `<div data-role="${role}" class="slot ${names.length ? 'occupied' : ''}">
      ${icon(role)}<div><b>${stations[role][0]}</b><span>${names.length ? esc(names[0]) + (names.length > 1 ? ' +' + (names.length - 1) : '') : 'Open'}</span></div></div>`
  }).join('')
  return `<section class="crew-strip" aria-label="Bridge stations">
    <h2>${icon('crew')} ${s.crew.length} aboard</h2>
    ${slots}
  </section>`
}

function tvControls(ui, game) {
  return `<div class="tv-controls">
    ${game ? control('open', 'settings', 'Admin menu', 'admin') : ''}
    ${control('mute', ui.muted ? 'mute' : 'volume', ui.muted ? 'Unmute audio' : 'Mute audio')}
    ${document.fullscreenEnabled ? control('fullscreen', document.fullscreenElement ? 'shrink' : 'fullscreen', 'Toggle fullscreen') : ''}
  </div>`
}

function lobby(s, ui) {
  return `<div class="tv-lobby">
    ${brand()}
    ${tvControls(ui)}
    <nav class="launch" aria-label="Mission controls">
      <button data-act="start"${s.settings.atlantis?.loading?' disabled':''}>${icon('play')} Start mission</button>
      <button data-act="open" data-value="scenario">${icon('mission')}
        <span><small>${s.settings.atlantis?radioLabel(s.settings.atlantis):mission(s).ai.text ? s.settings.ai ? 'AI-assisted' : 'Scripted · Offline' : mission(s).legacy?'Scripted · Offline':'Training'}</small>${esc(mission(s).title)}</span>${icon('down')}
      </button>
      <button data-act="open" data-value="settings">${icon('settings')} Settings</button>
    </nav>
    ${joinCard(s.room)}
    ${crewStrip(s)}
  </div>`
}

function officerCaption(hail) {
  if (!hail?.onScreen || !hail.autonomy || hail.classicChat) return ''
  const line = hail.lines?.findLast(l => l.speaker === hail.name)
  if (!line?.text) return ''
  // Keep the bridge display on the last incoming transmission. Drafts,
  // transmitted crew lines and the private Comms controls stay off the TV.
  const text = line.text.replace(/\s+/g, ' ').trim()
  const size = text.length > 340 ? 'long' : text.length > 185 ? 'medium' : 'short'
  return `<div class="officer-caption" data-length="${size}" role="status">
    <b>${icon('comms')} ${esc(hail.name)}</b><span>${esc(text)}</span>
  </div>`
}

export function tv(s, ui, outgoing) {
  if (!s.game || s.status === 'lobby') return lobby(s, ui)
  const g = s.game
  const lost = g.shipLoss && g.shipLoss.relievedAt==null
  const powered = projectorPowered(g)
  // Keep the outgoing portrait while the next chart draws underneath.
  // Each radar gets its own canvas so a new plot can't repaint the old one.
  const hail = g.hail?.onScreen ? g.hail : powered && outgoing
  const countdown = g.player?.classicSelfDestruct?.countdown
  const message = activeBulletin(g)
  const banner = g.classicBanner
  const lines = (g.classicControls || [])
    .filter(c=>(c.entity==='player' || c.entity===g.player?.id) &&
      (c.positions??[c.position]).some(pos=>String(pos).replaceAll(' ','').toLowerCase()==='mainscreen') && ['info','message'].includes(c.type))
    .sort((a,b)=>a.order-b.order).map(c=>c.label)
  const notice = g.classicScriptPaused ? 'Mission paused' : countdown > 0 ? 'Self-destruct in '+Math.ceil(countdown)+' s' :
    message ? message.text : lines.join('\n')
  const paused = s.status !== 'running' && (!s.replay || s.replay.at >= s.replay.duration)
  return `<div class="tv-game ${s.settings.frame !== false ? 'window-frame' : ''}" data-alert="${g.alert}" data-lost="${!!lost}" data-signal="${powered?'on':'off'}">
    ${hail ? `<section class="channel" data-key="hail-${esc(hail.session ?? hail.id)}">
      ${camera(hail, false)}<canvas id="signal" width="1200" height="90" aria-hidden="true"></canvas>
    </section>` : ''}
    ${s.selected==='atlantis-plus' && powered && !paused ? officerCaption(g.hail) : ''}
    ${!g.hail?.onScreen && radarView(g.view) ? `<canvas id="tactical-feed" data-key="chart-${g.view}" role="img" aria-label="${screenNames[g.view]} radar, north up"></canvas>` :
      !hail && s.settings.flightHud && powered ? inset(g,!!projectionKey(g,s.settings)) : ''}
    ${!paused?lossNotice(g,s.settings.reduced):''}
    ${notice && !lost && !paused ? `<div class="flight-notice" role="status">${esc(notice)}</div>` : ''}
    ${banner && !lost && !paused ? `<div class="flight-banner" data-still="${!!s.settings.reduced}">
      <span style="animation-duration:${12+banner.length*.14}s">${esc(banner)}</span></div>` : ''}
    ${s.hostListening ? '<div class="host-listening" role="status">● Comms · Listening</div>' : ''}
    ${paused ? `<div class="interrupt">${tvControls(ui, true)}${outcome(s)}</div>` : ''}
  </div>`
}

// The native viewport's small, masked short-range radar. Keep its DOM
// bounded even when many asteroids or missiles appear in a single tick.
function inset(g,projected) {
  const paths = {ally:'',hostile:'',neutral:'',unknown:'',rock:''}
  const p = g.player, scale = 100/chartRange(g,'tactical')
  for (const o of g.objects) {
    if (o.outOfRange || o.hull===0 || o.classicType==='Zone') continue
    const x = Math.round((o.x-p.x)*scale), y = Math.round((p.y-o.y)*scale)
    if (x*x+y*y>10000) continue
    const key = o.kind==='asteroid' ? 'rock' : o.classicScanLevel==='none' ? 'unknown' :
      o.relation==='hostile' ? 'hostile' : o.relation==='ally' ? 'ally' : 'neutral'
    paths[key] += 'M'+x+' '+y+'h.1'
  }
  return `<svg class="flight-radar${projected?' projected':''}" viewBox="-102 -102 204 204" role="img" aria-label="Short-range radar">
    <circle r="100" fill="#081624ba" stroke="#92c7e6" stroke-width="2"/>
    <path d="M-99 0H99M0 -99V99" stroke="#b7e1f659"/><circle r="50" fill="none" stroke="#b7e1f659"/>
    <g stroke-width="6" stroke-linecap="round"><path stroke="#a99e91" stroke-width="3" d="${paths.rock}"/>
    <path stroke="#ccd9e2" d="${paths.unknown}"/><path stroke="#ffbe77" d="${paths.neutral}"/>
    <path stroke="#72ffb7" d="${paths.ally}"/><path stroke="#ff7067" d="${paths.hostile}"/></g>
    <path transform="rotate(${Number(p.heading)||0})" d="M0 -10L7 7L0 4L-7 7Z" fill="white"/>
  </svg>`
}

// The glass, radar and inset are passive displays. Only explicit screen
// controls and the original TV keyboard shortcuts can request a view.
export function bindMainScreen(getState,api) {
  const active = () => {
    const s = getState()
    return s?.tv && s.status==='running' && !s.replay && !s.game?.hail?.onScreen &&
      !document.querySelector('dialog[open]') && s.game
  }
  const change = view => api.send({type:'view',view})
  document.addEventListener('keydown',event=>{
    if (event.repeat || event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey ||
        event.target.closest?.('input,textarea,select,button,[contenteditable]') || !active()) return
    const view = keyView(event.key)
    if (view) change(view)
    else if (event.key==='Home') api.send({type:'view',camera:'bridge',view:'front'})
    else if (event.key.toLowerCase()==='f') {
      const {game,settings}=getState()
      const camera = flightCameraMode(game,settings)==='chase' ? 'bridge' : 'chase'
      api.send({type:'view',camera})
    } else return
    event.preventDefault()
  })
}
