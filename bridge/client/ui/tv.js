import {chartRange, keyView, pointerView, radarView, screenNames} from '../main-screen.js'
import {brand, icon} from './icons.js'
import {camera, control, esc, joinCard, mission, outcome, roles, stations} from './shared.js'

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
      <button data-act="start">${icon('play')} Start mission</button>
      <button data-act="open" data-value="scenario">${icon('mission')}
        <span><small>${mission(s).ai.text ? s.settings.ai ? 'AI-assisted' : 'Scripted · Offline' : 'Training'}</small>${esc(mission(s).title)}</span>${icon('down')}
      </button>
      <button data-act="open" data-value="settings">${icon('settings')} Settings</button>
    </nav>
    ${joinCard(s.room)}
    ${crewStrip(s)}
  </div>`
}

export function tv(s, ui) {
  if (!s.game || s.status === 'lobby') return lobby(s, ui)
  const g = s.game
  const hail = g.hail?.onScreen && g.hail
  const countdown = g.player?.classicSelfDestruct?.countdown
  const message = g.classicMessage
  const banner = g.classicBanner
  const lines = (g.classicControls || [])
    .filter(c=>(c.entity==='player' || c.entity===g.player?.id) &&
      (c.positions??[c.position]).some(pos=>String(pos).replaceAll(' ','').toLowerCase()==='mainscreen') && ['info','message'].includes(c.type))
    .sort((a,b)=>a.order-b.order).map(c=>c.label)
  const notice = g.classicScriptPaused ? 'Mission paused' : countdown > 0 ? 'Self-destruct in '+Math.ceil(countdown)+' s' :
    message && g.time-message.at < message.timeout ? message.text : lines.join('\n')
  const paused = s.status !== 'running' && (!s.replay || s.replay.at >= s.replay.duration)
  return `<div class="tv-game ${s.settings.frame !== false ? 'window-frame' : ''}" data-alert="${g.alert}">
    ${hail ? `<section class="channel">${camera(hail, false)}<canvas id="signal" width="1200" height="90" aria-hidden="true"></canvas></section>` :
      radarView(g.view) ? `<canvas id="tactical-feed" role="img" aria-label="${screenNames[g.view]} radar, north up"></canvas>` :
      s.settings.flightHud ? inset(g) : ''}
    ${notice && !paused ? `<div class="flight-notice" role="status">${esc(notice)}</div>` : ''}
    ${banner && !paused ? `<div class="flight-banner" data-still="${!!s.settings.reduced}">
      <span style="animation-duration:${12+banner.length*.14}s">${esc(banner)}</span></div>` : ''}
    ${paused ? `<div class="interrupt">${tvControls(ui, true)}${outcome(s)}</div>` : ''}
  </div>`
}

// The native viewport's small, masked short-range radar. Keep its DOM
// bounded even when many asteroids or missiles appear in a single tick.
function inset(g) {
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
  return `<svg class="flight-radar" viewBox="-102 -102 204 204" role="img" aria-label="Short-range radar">
    <circle r="100" fill="#081624ba" stroke="#92c7e6" stroke-width="2"/>
    <path d="M-99 0H99M0 -99V99" stroke="#b7e1f659"/><circle r="50" fill="none" stroke="#b7e1f659"/>
    <g stroke-width="6" stroke-linecap="round"><path stroke="#a99e91" stroke-width="3" d="${paths.rock}"/>
    <path stroke="#ccd9e2" d="${paths.unknown}"/><path stroke="#ffbe77" d="${paths.neutral}"/>
    <path stroke="#72ffb7" d="${paths.ally}"/><path stroke="#ff7067" d="${paths.hostile}"/></g>
    <path transform="rotate(${Number(p.heading)||0})" d="M0 -10L7 7L0 4L-7 7Z" fill="white"/>
  </svg>`
}

export function bindMainScreen(display,getState,api) {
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
    else if (event.key.toLowerCase()==='f') {
      const camera = getState().settings.camera==='chase' ? 'bridge' : 'chase'
      api.send({type:'settings',patch:{camera}})
    } else return
    event.preventDefault()
  })
  display.addEventListener('pointerdown',event=>{
    const game = active()
    if (!game || !event.isPrimary || event.button>2 || !event.target.closest('.tv-game') ||
        event.target.closest('button,input,a,select,.flight-notice,.flight-banner')) return
    let button = event.button
    if (event.target.closest('.flight-radar')) button = 1
    else if (event.pointerType==='touch') {
      const x = event.clientX - innerWidth/2, y = event.clientY - innerHeight/2
      button = radarView(game.view) ? Math.hypot(x,y) < Math.min(innerWidth,innerHeight)*.42 ? 1 : 0 :
        x < 0 ? 0 : 2
    }
    event.preventDefault()
    change(pointerView(game.view,button))
  })
  display.addEventListener('contextmenu',event=>{
    if (active() && event.target.closest('.tv-game')) event.preventDefault()
  })
}
