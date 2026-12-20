import {connect} from '/connection.js'
import {previewTime} from './archive.js'
import {tv} from './tv.js'
import {phone} from './phone.js'
import {panel} from './panels.js'
import {screenControls} from './screens-ui.js'
import {paintTactical} from './tactical.js'
import {signalState,remoteImpact,reception} from '../signal.js'
import {animatePortrait, releasePortrait} from '../portraits.js'
import {tapScope} from './scope.js'

const display = document.querySelector('#display')
const sheet = document.querySelector('#sheet')
const toast = document.querySelector('#toast')
const ui = {
  stack: [], role: 'captain', muted: false, mics: [],
  loadingMics: false, micMessage: '', linking: false, dictating: false, arming: false,
  unread: false, gmDraft: '',
  focus: {}, zoom: 1, place: '', relay: '',
}
let state, timeout, samples, activeSlider, actor, vocalShape, amplitude = 0, lastAudio = -Infinity
let currentView = '', signal, animating = false, closeEditor

function notify(message) {
  clearTimeout(timeout)
  toast.textContent = message
  // The modal top layer would otherwise obscure device permission errors.
  if (sheet.open) sheet.append(toast)
  else document.body.append(toast)
  timeout = setTimeout(() => { toast.textContent = '' }, 5000)
}

const api = connect({
  onArchive(packet) {
    if (!(state.me?.admin || state.tv)) return
    if (packet.journal) {
      if (ui.journalId!==packet.id) return
      ui.journal=packet.journal
    } else ui.library=packet
    render()
    sheet.scrollTop=0
  },
  async onCast({contacts,roster,more,offset,search}) {
    if (!contacts) return closeEditor?.receive?.({roster,more,offset,search})
    ui.stack=[]
    render()
    closeEditor?.()
    const {openNPCEditor}=await import('./npc-editor.js')
    if (!(state.me?.admin || state.tv) || !state.game || state.replay) return
    const host=document.createElement('div')
    document.body.append(host)
    const teardown=openNPCEditor({host,contacts,roster,more,
      onSearch:(search,offset)=>api.send({type:'cast',search,offset}),
      onSave:({npc,contactId})=>api.send({type:'posting',npc,contactId}),
      onClose:()=>{host.remove();closeEditor=null}
    })
    closeEditor=()=>{teardown();host.remove();closeEditor=null}
    closeEditor.receive=teardown.receive
  },
  onState(snapshot) {
    const previous = state
    state = snapshot
    if ((!state.me?.admin && !state.tv) || !state.game || state.replay || state.status==='ended') closeEditor?.()
    const latest = state.gmChat?.messages.at(-1)
    const prior = previous?.gmChat?.messages.at(-1)
    if (!state.me?.admin || state.status === 'lobby') {
      ui.unread = false
      ui.gmDraft = ''
    } else if (latest?.sender === 'gm' && (prior?.text !== latest.text || prior?.time !== latest.time)) {
      ui.unread = true
    }
    const view = [state.tv, state.replay?.id || state.status, state.me?.role, state.me?.admin].join('-')
    if (!state.tv && !state.me?.admin) ui.library=ui.journal=null
    if (view !== currentView) {
      currentView = view
      if (!ui.stack.includes('screens') || !(state.tv || state.me?.admin)) ui.stack = []
      ui.place = ''
      ui.relay = ''
      ui.zoom = 1
      if (!state.game) ui.focus = {}
      window.scrollTo(0, 0)
    }
    screens.sync(state)
    if (previous?.game?.hail?.id !== state.game?.hail?.id) {
      ui.relay = ''
      ui.place = ''
    }
    if (state.notice && state.notice !== previous?.notice) notify(state.notice)
    if (state.storageWarning && state.storageWarning !== previous?.storageWarning) notify(state.storageWarning)
    queueMicrotask(render)
  },
  onError: notify,
  onAudio(value, level, shape) {
    vocalShape = shape
    samples = value
    amplitude = level
    lastAudio = performance.now()
  },
})

const screens = screenControls({sheet, ui, send: action => api.send(action), notify, refresh: renderPanel})

// Apply only changed attributes and text on simulation ticks. Retain keyboard
// focus, field values, in-progress gestures, disclosure state and animated GIFs.
function reconcile(root, next) {
  let i = 0
  for (const child of Array.from(next.childNodes)) {
    const old = root.childNodes[i++]
    if (!old) root.append(child)
    else if (old.nodeName !== child.nodeName || old.dataset?.key !== child.dataset?.key) old.replaceWith(child)
    else if (child.nodeType === Node.TEXT_NODE) {
      if (old.data !== child.data) old.data = child.data
    } else if (old !== activeSlider) {
      if (old.tagName === 'LABEL' && activeSlider && old.contains(activeSlider)) continue
      for (const attr of Array.from(old.attributes)) {
        // The portrait and radar renderers own their backing-store dimensions.
        // Removing these attributes reallocates and clears a 1080p canvas.
        if (old.tagName === 'CANVAS' && ['width','height'].includes(attr.name)) continue
        if (!child.hasAttribute(attr.name) && attr.name !== 'open') old.removeAttribute(attr.name)
      }
      for (const attr of child.attributes) {
        if (attr.name !== 'open' && old.getAttribute(attr.name) !== attr.value)
          old.setAttribute(attr.name, attr.value)
      }
      if (old.type === 'range' && old.value !== child.value) old.value = child.value
      if (old.childNodes.length || child.childNodes.length) reconcile(old, child)
      if (old.tagName === 'SELECT' && old.value !== child.value) old.value = child.value
    }
  }
  while (root.childNodes.length > i) root.lastChild.remove()
}

const template = document.createElement('template')
function update(root, html) {
  template.innerHTML = html
  reconcile(root, template.content)
}

function showLatest(log, last) {
  const item = log.lastElementChild
  if (!item || last === item.textContent) return
  log.scrollTop += item.getBoundingClientRect().top - log.getBoundingClientRect().top
}

let lastDisplayHTML
function render() {
  if (!state) return
  const mode = state.tv ? 'tv' : 'phone'
  const scene = state.game?.hail?.onScreen ? 'hail' : state.game?.view === 'tactical' ? 'tactical' : 'space'
  if (document.body.dataset.mode !== mode) document.body.dataset.mode = mode
  if (document.body.dataset.scene !== scene) document.body.dataset.scene = scene
  const lastLine = display.querySelector('.transcript')?.lastElementChild?.textContent || ''
  if (ui.stack.at(-1) === 'gmChat') ui.unread = false
  const html = state.tv ? tv(state, ui) : phone(state, ui, api)
  // The 3D world and radio run on their own clocks. Identical bridge markup
  // needs no template parsing, DOM traversal or style work on a new tick.
  if (html !== lastDisplayHTML) {
    update(display, html)
    lastDisplayHTML = html
  }
  const transcript = display.querySelector('.transcript')
  if (transcript) showLatest(transcript, lastLine)
  if (state.tv) {
    const scope = display.querySelector('#tactical-feed')
    if (scope) {
      const width = state.settings.quality === 'low' ? 960 : 1920
      if (scope.width !== width) {
        scope.width = width
        scope.height = width * 9 / 16
      }
      paintTactical(scope, state.game, state.settings.frame)
      scope.frameChanged = true
    }
  } else if (state.game?.hail && state.me?.role === 'comms') {
    const reduced = state.settings.reduced || matchMedia('(prefers-reduced-motion: reduce)').matches
    const fault = reception(signalState(state.game, state.game.time, reduced), remoteImpact(state.game, state.game.time, reduced))
    display.style.setProperty('--strength', fault.brightness)
    display.style.setProperty('--static', .12 + fault.fault * .4 + fault.stress * .2)
    display.style.setProperty('--sweep', reduced ? '-100%' : (1 - (state.game.time * .173) % 1) * 125 - 20 + '%')
    display.style.setProperty('--drift', (fault.stress * Math.sin(state.game.time * 47) * 5) + 'px')
  }
  const nextActor = display.querySelector('.camera .actor')
  if (actor && actor !== nextActor) releasePortrait(actor)
  actor = nextActor
  signal = document.querySelector('#signal')
  if (signal && !animating) {
    animating = true
    requestAnimationFrame(waveform)
  }
  renderPanel()
}

function renderPanel() {
  if (ui.stack.length) {
    const changed = sheet.firstElementChild?.dataset.key !== ui.stack.at(-1)
    const lastGM = sheet.querySelector('.gm-log')?.lastElementChild?.textContent || ''
    if (toast.parentNode === sheet) document.body.append(toast)
    update(sheet, panel(state, ui, api))
    if (toast.textContent) sheet.append(toast)
    if (!sheet.open) sheet.showModal()
    if (changed) {
      sheet.scrollTop = 0
      document.querySelector('#sheet-title').focus({preventScroll: true})
    }
    const gmLog = sheet.querySelector('.gm-log')
    if (gmLog) {
      const input = sheet.querySelector('#gm-message')
      if (input && input.value !== ui.gmDraft) input.value = ui.gmDraft
      showLatest(gmLog, lastGM)
    }
  } else if (sheet.open) {
    sheet.close()
    if (toast.parentNode === sheet) document.body.append(toast)
    sheet.replaceChildren()
  }
}

let lastWave = -Infinity
function waveform(t) {
  if (!signal) { animating = false; lastWave = -Infinity; return }
  // The CRT and character never present faster than 30 Hz. Leave room
  // for small WebKit timestamp rounding errors at display refresh boundaries.
  if (t-lastWave < 1000/30-2) { requestAnimationFrame(waveform); return }
  lastWave = t
  const speaking = state?.status === 'running' && t - lastAudio < 180 && !api.muted
  const recorded=state?.replay?.vocalPose
  animatePortrait(actor, t, recorded ? recorded.level/255 : speaking ? amplitude : 0, state,
    recorded ? recorded.shape?.map(n=>n/255) : vocalShape)
  // The TV's CRT rasterizes the beam on the GPU from a 1D signal. Phones
  // and the unaccelerated TV fallback still draw a conventional canvas.
  const width = signal.width
  const voltage = x => !speaking ? 0 : samples ? samples[Math.floor(x * samples.length / width)] :
    amplitude * .14 * (Math.sin(x * .082 + t * .03) + Math.sin(x * .26 - t * .02))
  if (signal.voltages && t < signal.gpuUntil) {
    // The carrier is synthesized in the CRT. Upload an idle buffer once.
    if (speaking || !signal.silent) {
      const data = signal.voltages
      for (let i = 0; i < data.length; i++) {
        const v = voltage(i * width / data.length)
        data[i] = Math.round(128 + 127 * Math.tanh(v * 4.8))
      }
      signal.silent = !speaking
      signal.frameChanged = true
    }
    requestAnimationFrame(waveform)
    return
  }
  const context = signal.getContext('2d')
  const w = signal.width, h = signal.height
  context.clearRect(0, 0, w, h)
  context.strokeStyle = '#63ff97'
  context.shadowColor = '#38ff63'
  context.shadowBlur = 8
  context.lineWidth = 3.6
  context.beginPath()
  // Draw the current radio buffer. Soft limiting keeps syllables readable
  // at very different levels and leaves a thin carrier when the line is idle.
  for (let x = 0; x < w; x++) {
    const carrier = .008 * Math.sin(x * .11 + t * .012)
    context.lineTo(x, h * (.5 + carrier - .43 * Math.tanh(voltage(x) * 4.8)))
  }
  context.stroke()
  signal.frameChanged = true
  requestAnimationFrame(waveform)
}

document.addEventListener('submit', event => {
  event.preventDefault()
  const data = new FormData(event.target)
  if (event.target.id === 'join') {
    api.send({type: 'join', name: data.get('name').trim(), role: ui.role, code: data.get('code').trim().toUpperCase()})
  } else if (event.target.id === 'say') {
    api.send({type: 'say', text: data.get('message').trim()})
    event.target.reset()
  } else if (event.target.id === 'gm-form') {
    const text = data.get('message').trim()
    if (!text || state.gmChat?.pending) return
    api.send({type: 'gmChat', text})
    ui.gmDraft = ''
    event.target.reset()
  }
})

async function findMics() {
  ui.loadingMics = true
  ui.micMessage = ''
  render()
  try {
    ui.mics = (await api.devices()).filter(m => m.deviceId)
    if (!ui.mics.length) ui.micMessage = 'No microphone detected. Check this device’s permissions.'
  } catch (error) {
    ui.micMessage = error.message
  } finally {
    ui.loadingMics = false
    render()
  }
}

async function voice(action) {
  if (ui.linking || ui.dictating) return
  ui.dictating = action === 'dictate'
  ui.linking = !ui.dictating
  render()
  const input = display.querySelector('#message')
  try {
    if (action === 'live') await api.toggleLive()
    else {
      const words = await api.dictate()
      if (words && input.isConnected) {
        input.value = words
        input.focus()
      }
    }
  } catch (error) {
    notify(error.message)
  } finally {
    ui.dictating = ui.linking = false
    render()
  }
}

const set = patch => api.send({type: 'settings', patch})

async function perform({act, value, mode, at}) {
  switch (act) {
    case 'archive':
      if (ui.stack.at(-1)!=='archive') ui.stack.push('archive')
      ui.library=null
      api.send({type:'archive',offset:Number(value)||0})
      break
    case 'journal':
      ui.journalId=value
      ui.stack.push('journal')
      value=0
      // falls through
    case 'journalPage':
      ui.journal=null
      api.send({type:'journal',id:ui.journalId,offset:Number(value)})
      break
    case 'continue':case 'replay':
      api.send({type:act,id:value,at:Number(at)||0})
      break
    case 'jump':
      ui.stack.pop()
      api.send({type:'seek',at:Number(at)})
      break
    case 'skipReplay':return api.send({type:'seek',at:state.replay.at+Number(value)})
    case 'cast':return api.send({type:'cast'})
    case 'open': ui.stack.push(value); break
    case 'close': ui.stack = []; break
    case 'back': ui.stack.pop(); break
    case 'mute': api.mute(ui.muted = !ui.muted); break
    case 'fullscreen':
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
      break
    case 'mics': return findMics()
    case 'roomMic':
      if (!state.tv || ui.arming) return
      ui.arming=true
      render()
      try {await api.armRoom(!api.roomArmed)}
      finally {ui.arming=false;render()}
      return
    case 'tvMic':
      if (!state.tv || ui.arming) return
      ui.arming = true
      render()
      try { await api.armTVMic(!state.settings.tvMic) }
      finally { ui.arming = false; render() }
      return
    case 'setting': return set({[value]: !state.settings[value]})
    case 'enableGM': return set({ai: true, gm: true, gmChat: true})
    case 'station':
      if (state.me) {
        api.send({type: 'role', role: value})
        ui.stack = []
      } else ui.role = value
      break
    case 'select':
      api.send({type: 'select', id: value, mode})
      ui.stack.pop()
      break
    case 'dictate': case 'live': return voice(act)
    case 'focus': ui.focus[state.me.role] = value; break
    case 'place': ui.place = value; break
    case 'relay':
      ui.relay = ui.relay ? '' : state.game.hail?.id
      ui.place = ''
      break
    case 'zoom': ui.zoom = Math.max(1, Math.min(8, ui.zoom * (value === 'in' ? 2 : .5))); break
    case 'strafe': return api.send({type: act, direction: Number(value)})
    case 'shield': case 'beam': return api.send({type:'frequency', system: act, value: Number(value)})
    case 'tune': return api.send({type:act, value:Number(value)})
    case 'alert': return api.send({type: act, level: value})
    case 'view': return api.send({type: act, view: value})
    case 'navigate': case 'target': case 'choose': case 'scan': case 'hail': case 'reply': case 'dock': case 'removeWaypoint':
      return api.send({type: act, id: value})
    case 'stop': return api.send({type: 'throttle', value: 0})
    case 'warp': return api.send({type: act, enabled: !state.game.player.warp})
    case 'shields': return api.send({type: act, enabled: !state.game.player.shieldsUp})
    case 'answer': return api.send({type:'screen', enabled:value==='screen'})
    case 'screen': return api.send({type: act, enabled: !state.game.hail?.onScreen})
    case 'fire': return api.send({type: act, weapon: value})
    case 'repair': return api.send({type: act, system: value})
    case 'start': case 'pause': case 'resume': case 'lobby': case 'leave': case 'hangup': case 'undock': case 'boost':
      return api.send({type: act})
  }
  render()
}

document.addEventListener('click', event => {
  api.unlock()
  const button = event.target.closest('button[data-act]')
  if (button && !button.disabled) perform(button.dataset).catch(error => notify(error.message))
  const radar = event.target.closest('svg[data-scope]')
  if (radar && event.detail) {
    tapScope(event, radar, state, ui, api)
    render()
  }
})

document.addEventListener('input', ({target}) => {
  if (target.id === 'gm-message') ui.gmDraft = target.value
  if (target.hasAttribute('data-playhead')) {activeSlider=target;previewTime(target);return}
  if (!target.dataset.slider) return
  activeSlider = target
  target.style.setProperty('--amount', (target.value - target.min) * 100 / (target.max - target.min) + '%')
  target.closest('label').querySelector('output').textContent = target.value + target.dataset.unit
})

document.addEventListener('change', ({target}) => {
  switch (target.dataset.select) {
    case 'focus': return perform({act: 'focus', value: target.value})
    case 'target': return api.send({type: 'target', id: target.value || null})
    case 'load': return api.send({type: 'load', ammo: target.value})
    case 'subsystem': return api.send({type: 'subsystem', value: target.value})
    case 'alert': return perform({act: 'alert', value: target.value})
  }
  if (target.dataset.setting) set({[target.dataset.setting]: target.value})
  if (target.id === 'mic-source') {api.setInput(target.value);render()}
  if (target.id === 'mic') api.setMic(target.value)
  activeSlider = null
  const type = target.dataset.slider
  const value = Number(target.value)
  if (target.hasAttribute('data-playhead')) return api.send({type:'seek',at:value})
  if (type === 'volume') set({volume: value})
  if (type === 'power' || type === 'coolant') api.send({type, system: target.dataset.value, value})
  if (type === 'course') api.send({type, heading: value})
  if (type === 'throttle') api.send({type, value})
})

document.addEventListener('pointercancel', () => { activeSlider = null })
document.addEventListener('fullscreenchange', render)
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && state?.tv && (state.status === 'running' || state.replay) && !sheet.open) {
    event.preventDefault()
    perform({act: 'open', value: 'admin'})
  }
})
sheet.addEventListener('cancel', event => { event.preventDefault(); perform({act: 'back'}) })
sheet.addEventListener('click', event => { if (event.target === sheet) perform({act: 'close'}) })
