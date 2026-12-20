import {SoloSession} from '../site/solo-session.js'
import {Radio} from '../client/radio.js'
import {speechLevel, articulation} from '../client/performance.js'
import {clock, mission, roles, stations} from '../client/ui/shared.js'
import {icon} from '../client/ui/icons.js'

const byId = id => document.getElementById(id)
const station = byId('station'), monitor = byId('monitor'), expand = byId('expand')
const pause = byId('pause'), seats = byId('roles')
const split = matchMedia('(min-width: 1000px) and (min-height: 570px)')
const scenario = new URLSearchParams(location.search).get('mission') === 'dawn' ? 'dawn' : 'tutorial'
const firstSeat = scenario === 'dawn' ? 'comms' : 'captain'
const saveKey = 'epsilon-tv:solo:' + scenario
let screen, crew, display, last, expanded = false, leaving = false, previous = 0

for (const [i, role] of roles.entries()) {
  const button = document.createElement('button')
  button.dataset.role = role
  button.title = stations[role][1] + ' (' + (i+1) + ')'
  button.innerHTML = icon(role) + stations[role][0] + '<kbd>' + (i+1) + '</kbd>'
  button.onclick = () => send({type:'role', role})
  seats.append(button)
}
expand.innerHTML = icon('fullscreen')
expand.onclick = () => action('view')
pause.onclick = () => action('pause')
const error = message => crew?.error(message)

let radio
try {
  // WebKit may take a moment to finish resuming after the first touch.
  const warnIfSuspended = message => setTimeout(() => {
    if (radio.ctx?.state !== 'running') error(message)
  }, 600)
  radio = new Radio(send, warnIfSuspended, (samples, bins, rate) => {
    const level = radio.muted || !radio.volume ? 0 : speechLevel(samples)
    const shape = level && last?.settings.rigged ? articulation(bins,rate) : null
    crew?.audio(level ? samples : null, level, shape)
    display?.audio(level ? samples : null, level, shape)
  })
  radio.tv = true
} catch { /* The game can still run if browser storage is disabled. */ }

const session = new SoloSession({
  scenario, role:firstSeat, emit:publish, error,
  clip:packet => radio?.play(packet).catch(() => error('Unable to play this transmission.')),
  silence:() => radio?.silence(),
})

function publish(s) {
  const before = last
  last = s
  radio?.setVolume(s.settings.volume / 100)
  radio?.updateTV(s)
  radio?.updateSignal(s)
  crew?.state(s)
  display?.state(s)
  const g = s.game
  if (!before) {
    byId('title').textContent = mission(s).title
    document.title = mission(s).title + ' · EmptyEpsilon TV'
  }
  if (s.status !== before?.status) {
    const paused = s.status === 'paused'
    pause.hidden = s.status === 'ended'
    pause.innerHTML = paused ? icon('play') + 'Resume' : icon('pause') + 'Pause'
    if (s.status === 'ended') {
      clearSave()
      if (expanded) action('view')
    }
  }
  if (before?.me.role !== s.me.role || before?.status !== s.status ||
      before?.game.hail?.ringing !== g.hail?.ringing) {
    for (const button of seats.children) {
      button.disabled = s.status === 'ended'
      button.setAttribute('aria-pressed', String(button.dataset.role === s.me.role))
      button.classList.toggle('ring', button.dataset.role === 'comms' && !!g.hail?.ringing)
    }
  }
  setText('clock',clock(g.time))
  setText('phase',g.outcome?.title || g.phase)
  setText('orders',g.outcome?.text || (s.me.role === 'captain' && g.guidance?.captain) || g.objective)
  setText('alert',g.alert + ' alert')
  if (before?.game.alert !== g.alert) byId('deck').dataset.alert = g.alert
}

function setText(id,text) {
  const node = byId(id)
  if (node.textContent !== text) node.textContent = text
}

function clearSave() {
  try { sessionStorage.removeItem(saveKey) } catch {}
}
function save() {
  if (leaving) return
  try {
    const data = session.checkpoint()
    if (data) sessionStorage.setItem(saveKey, JSON.stringify(data))
    else clearSave()
  } catch { clearSave() }
}

function start() {
  let saved
  if (performance.getEntriesByType('navigation')[0]?.type === 'reload') {
    try { saved = JSON.parse(sessionStorage.getItem(saveKey)) } catch {}
  }
  clearSave()
  if (!saved || !session.restore(saved)) session.start()
  previous = performance.now()
  requestAnimationFrame(tick)
}

function tick(now) {
  if (leaving) return
  if (document.hidden || session.status !== 'running') previous = now
  else if (now - previous >= 98) {
    session.step(Math.min(.25, (now - previous)/1000))
    previous = now
  }
  requestAnimationFrame(tick)
}

function send(message) {
  if (message.type === 'lobby' || message.type === 'leave') return action('leave')
  session.dispatch(message)
}

function layout() {
  const visible = expanded || split.matches
  document.body.classList.toggle('expanded',expanded)
  station.inert = expanded
  expand.setAttribute('aria-label',expanded ? 'Return to station' : 'Enlarge viewscreen')
  expand.title = expanded ? 'Return to station (Esc)' : 'Enlarge viewscreen (V)'
  if (visible && !screen) {
    screen = document.createElement('iframe')
    screen.title = 'Main viewscreen'
    screen.tabIndex = -1
    screen.src = './frame.html?tv'
    monitor.prepend(screen)
  } else if (!visible && screen) {
    display = null
    screen.remove()
    screen = null
  }
}

function action(name) {
  if (name === 'view') {
    expanded = !expanded
    layout()
    if (expanded) expand.focus({preventScroll:true})
    else station.contentWindow.focus()
  } else if (name === 'pause' && session.status !== 'ended') {
    send({type:session.status === 'paused' ? 'resume' : 'pause'})
  } else if (name === 'leave') {
    leaving = true
    clearSave()
    location.assign('../#missions')
  } else if (name === 'restart') {
    clearSave()
    send({type:'role',role:firstSeat})
    send({type:'restart'})
  }
}

function key(e) {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,select,textarea,[contenteditable]')) return
  const k = e.key.toLowerCase()
  if (k === 'v' || (expanded && k === 'escape')) action('view')
  else if (expanded || !last) return
  else if (k === 'p') action('pause')
  else if (/^[1-6]$/.test(k)) seats.children[Number(k)-1].click()
}

// Restrict attachment to these two child windows. Sharing state directly keeps
// focus, rendering and audio in sync without a server, API token or network ID.
window.soloBridge = {
  attach(win, sink) {
    if (win === station.contentWindow) {
      crew = sink
      byId('loading').hidden = true
      byId('problem').hidden = true
      if (!last) return start()
    } else if (win === screen?.contentWindow) display = sink
    else return
    if (last) sink.state(last)
  },
  action, send, key,
  unlock:() => radio?.unlock(),
  mute:v => radio?.mute(v),
  get muted() { return !radio || !!radio.muted },
}
document.addEventListener('keydown',key)
document.addEventListener('click',() => radio?.unlock())
document.addEventListener('visibilitychange',() => {
  previous = performance.now()
  if (document.hidden && !leaving) {
    if (session.status === 'running') send({type:'pause'})
    save()
  }
})
window.addEventListener('pagehide',save)
window.addEventListener('pageshow',event => {
  if (event.persisted && leaving) location.reload()
})
split.addEventListener('change',layout)
station.src = './frame.html'
layout()
setTimeout(() => {
  if (!crew) {
    byId('loading').hidden = true
    byId('problem').hidden = false
  }
}, 20000)
