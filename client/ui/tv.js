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
  const paused = s.status !== 'running' && (!s.replay || s.replay.at >= s.replay.duration)
  return `<div class="tv-game ${s.settings.frame !== false ? 'window-frame' : ''}" data-alert="${g.alert}">
    ${hail ? `<section class="channel">${camera(hail, false)}<canvas id="signal" width="1200" height="90" aria-hidden="true"></canvas></section>` :
      g.view === 'tactical' ? `<canvas id="tactical-feed" role="img" aria-label="Main tactical radar, north up"></canvas>` : ''}
    ${paused ? `<div class="interrupt">${tvControls(ui, true)}${outcome(s)}</div>` : ''}
  </div>`
}
