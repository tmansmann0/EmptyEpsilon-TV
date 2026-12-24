import {sectorController} from './gm-map.js'
import {audioDefaults} from '../audio-settings.js'
import {graphicsValidators,tuningDefaults} from '../graphics-settings.js'
import {canImport,filterOriginals,importFiles} from './mission-library.js'
import {radioScales} from './atlantis.js'
import {bindSensors} from './classic-sensors.js'
import {bindManeuvers} from './classic-flight.js'
import {bindRangeCommit} from './range-commit.js'
import {connect} from '/connection.js'
import {previewTime} from './archive.js'
import {tv,bindMainScreen} from './tv.js'
import {radarView, sameHail} from '../main-screen.js'
import {phone} from './phone.js'
import {panel} from './panels.js'
import {bindShipLog} from './log.js'
import {screenControls} from './screens-ui.js'
import {paintTactical} from './tactical.js'
import {signalState,remoteImpact,reception} from '../signal.js'
import {animatePortrait, prepareHumanPortrait, releasePortrait} from '../portraits.js'
import {focusContact,tapScope} from './scope.js'
import {bindScopeZoom,scopeController} from './scope-zoom.js'
import {bindScrollHints} from './scroll-hints.js'

const display = document.querySelector('#display')
const sheet = document.querySelector('#sheet')
const toast = document.querySelector('#toast')
const stationHints = bindScrollHints(display)
const panelHints = bindScrollHints(sheet)
const ui = {
  stack: [], role: 'captain', muted: false, mics: [],
  loadingMics: false, micMessage: '', linking: false, dictating: false, arming: false,
  unread: false, gmDraft: '',
  focus: {}, zoom: 1, place: '', relay: '', hailGuide: 'hints',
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

let shipLog, graphicsRefresh
const scopeZoom = scopeController(ui,()=>state,action=>api.send(action))
const api = connect({
  onShipLog(packet) {
    if (!shipLog) return
    shipLog.receive(packet)
    panelHints()
  },
  onArchive(packet) {
    if (!(state.me?.admin || state.tv)) return
    if (packet.journal) {
      if (ui.journalId!==packet.id) return
      ui.journal=packet.journal
    } else ui.library=packet
    render()
    sheet.scrollTop=0
  },
  async onCast(packet) {
    const {contacts,roster,more,totalContacts}=packet
    if (!contacts || !roster) return closeEditor?.receive?.(packet)
    ui.stack=[]
    render()
    closeEditor?.()
    const {openNPCEditor}=await import('./npc-editor.js')
    if (!(state.me?.admin || state.tv) || !state.game || state.replay || state.status==='ended') return
    const host=document.createElement('div')
    document.body.append(host)
    const teardown=openNPCEditor({host,contacts,roster,more,totalContacts,
      onContactSearch:(contactSearch,contactsOffset)=>api.send({type:'cast',contactSearch,contactsOffset}),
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
    scopeZoom.sync()
    if (ui.openingMission===state.selected || state.status!=='lobby') ui.openingMission=null
    if (!state.tv && !state.me?.admin) ui.importError=null
    if (!state.game?.classicMessage || state.me?.shipId !== previous?.me?.shipId || state.game.time < previous?.game?.time) ui.readBulletin = null
    if (state.me?.role !== previous?.me?.role || state.status !== 'running' ||
        !!state.game?.player?.classicSelfDestruct?.active !== !!previous?.game?.player?.classicSelfDestruct?.active) {
      ui.destructArm = ui.hideCodes = false
    }
    if ((!state.me?.admin && !state.tv) || !state.game || state.replay || state.status==='ended') closeEditor?.()
    const latest = state.gmChat?.messages.at(-1)
    const prior = previous?.gmChat?.messages.at(-1)
    if (!state.me?.admin || state.status === 'lobby') {
      ui.unread = false
      ui.gmDraft = ''
    } else if (latest?.sender === 'gm' && (prior?.text !== latest.text || prior?.time !== latest.time)) {
      ui.unread = true
    }
    const view = [state.tv, state.replay?.id || state.status, state.me?.role, state.me?.admin, state.me?.shipId].join('-')
    if (!state.tv && !state.me?.admin) ui.library=ui.journal=null
    if (view !== currentView) {
      currentView = view
      if (!state.game || state.me?.role !== previous?.me?.role || state.me?.shipId !== previous?.me?.shipId) ui.scienceExpanded = false
      const mapping=ui.stack.at(-1)==='gmMap' && state.game?.classicGM && ['running','paused'].includes(state.status) && !state.replay
      const readingLog = ui.stack.at(-1) === 'log' && state.me && state.game &&
        state.me.id === previous?.me?.id && state.me.shipId === previous?.me?.shipId &&
        state.replay?.id === previous?.replay?.id && ['running','paused'].includes(state.status)
      if (!readingLog && !((ui.stack.includes('screens') || mapping) && (state.tv || state.me?.admin))) ui.stack = []
      ui.place = ''
      ui.relay = ''
      ui.zoom = 1
      if (!state.game || state.me?.shipId!==previous?.me?.shipId) {
        ui.focus={}
        ui.shieldBand=ui.weaponAmmo=ui.relayCenter=undefined
        ui.tuneWeapons=false
      }
      window.scrollTo(0, 0)
    }
    if(!previous && state.tv && state.status==='lobby' && new URLSearchParams(location.search).get('library')==='1') {
      ui.stack=['originals']
    }
    if(state.settings.atlantis&&state.status==='lobby'&&state.settings.rigged!==false&&(state.tv||state.me?.role==='comms'))
      prepareHumanPortrait()
    if(state.tv&&state.settings.atlantis&&state.status==='lobby'&&!previous?.settings.atlantis&&ui.stack.at(-1)!=='originalSetup'){
      // A phone admin can select the mission. Only a gesture on this
      // computer can ask its browser to enumerate or share an input.
      ui.stack=['originalSetup']
    }
    if(previous?.settings.atlantis&&(!state.settings.atlantis?.dictation||state.status!=='lobby')&&ui.loadingMics){
      ui.micProbe?.abort()
    }
    if(previous?.settings.atlantis&&!state.settings.atlantis){
      ui.useVoiceFile=false
      ui.micMessage=''
      ui.mics=[]
    }
    screens.sync(state)
    if (ui.place?.type==='moveWaypoint' && !state.game?.waypoints?.some(w=>w.id===ui.place.id)) ui.place=''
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

bindMainScreen(()=>state,api)
bindRangeCommit(document)
bindScopeZoom(display,scopeZoom.change,render)
bindManeuvers(action=>api.send(action))
bindSensors(ui,()=>state,action=>api.send(action),render)
const refreshSector = sectorController(sheet,api,notify)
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
      if (old.hasAttribute('data-sector-map')) continue
      if (old.tagName === 'LABEL' && activeSlider && old.contains(activeSlider)) continue
      for (const attr of Array.from(old.attributes)) {
        // The portrait and radar renderers own their backing-store dimensions.
        // Removing these attributes reallocates and clears a 1080p canvas.
        if (old.tagName === 'CANVAS' && ['width','height'].includes(attr.name)) continue
        if (attr.name==='data-scroll' || (attr.name==='style' && old.hasAttribute('data-scroll'))) continue
        if (!child.hasAttribute(attr.name) && attr.name !== 'open') old.removeAttribute(attr.name)
      }
      for (const attr of child.attributes) {
        if (attr.name !== 'open' && old.getAttribute(attr.name) !== attr.value)
          old.setAttribute(attr.name, attr.value)
      }
      if (old.type === 'range' && old.value !== child.value) old.value = child.value
      // Reconciling a changed option list moves nodes out of the template.
      // Read its selection before that can change the temporary select.
      const selected = old.tagName === 'SELECT' ? child.value : undefined
      if (old.childNodes.length || child.childNodes.length) reconcile(old, child)
      if (old.tagName === 'SELECT' && old.name==='seat' && old.value)continue
      if (old.tagName === 'SELECT' && old.value !== selected) old.value = selected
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
  const scene = state.game?.hail?.onScreen ? 'hail' : radarView(state.game?.view) ? 'tactical' : 'space'
  if (document.body.dataset.mode !== mode) document.body.dataset.mode = mode
  if (document.body.dataset.scene !== scene) document.body.dataset.scene = scene
  const lastLine = display.querySelector('.transcript')?.lastElementChild?.textContent || ''
  if (ui.stack.at(-1) === 'gmChat') ui.unread = false
  if (ui.stack.at(-1) === 'orders') ui.readBulletin = state.game?.classicMessage
  const html = state.tv ? tv(state, ui, signal?.projectedHail) : phone(state, ui, api)
  // The 3D world and radio run on their own clocks. Identical bridge markup
  // needs no template parsing, DOM traversal or style work on a new tick.
  if (html !== lastDisplayHTML) {
    update(display, html)
    if (!state.tv) stationHints()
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
  // A paused TV may receive no more state packets after the switch.
  // Reconcile once the projector has actually finished with this source.
  if (state.tv && signal) signal.onProjectionEnd = finishProjection
  if (signal && !animating) {
    animating = true
    requestAnimationFrame(waveform)
  }
  renderPanel()
}

function renderPanel() {
  // Device setup can finish after the last room packet in a lobby or pause.
  if (graphicsRefresh) {
    clearTimeout(graphicsRefresh)
    graphicsRefresh=undefined
  }
  if (state.tv && ui.stack.at(-1)==='graphics') graphicsRefresh=setTimeout(renderPanel,500)
  const readingLog = ui.stack.at(-1) === 'log'
  if (shipLog && !readingLog) {
    shipLog.dispose()
    shipLog = null
  }
  if (ui.stack.length) {
    const changed = sheet.firstElementChild?.dataset.key !== ui.stack.at(-1)
    const lastRadio = new Map(Array.from(sheet.querySelectorAll('[data-radio-log]'),node=>
      [node.dataset.radioLog,node.lastElementChild?.textContent || '']))
    const lastGM = sheet.querySelector('.gm-log')?.lastElementChild?.textContent || ''
    if (toast.parentNode === sheet) document.body.append(toast)
    // The log owns its scroll position, search field and paged history between ticks.
    if (!readingLog || changed) update(sheet, panel(state, ui, api))
    if (readingLog) {
      shipLog ??= bindShipLog(sheet, action => api.send(action))
      shipLog.sync(state.game)
    }
    const search=sheet.querySelector('#original-search')
    if(search?.value)filterOriginals(search)
    if (toast.textContent) sheet.append(toast)
    if (!sheet.open) sheet.showModal()
    if (changed) {
      sheet.scrollTop = 0
      document.querySelector('#sheet-title').focus({preventScroll: true})
    }
    for (const log of sheet.querySelectorAll('[data-radio-log]')) showLatest(log,lastRadio.get(log.dataset.radioLog))
    const gmLog = sheet.querySelector('.gm-log')
    if (gmLog) {
      const input = sheet.querySelector('#gm-message')
      if (input && input.value !== ui.gmDraft) input.value = ui.gmDraft
      showLatest(gmLog, lastGM)
    }
    panelHints()
  } else if (sheet.open) {
    sheet.close()
    if (toast.parentNode === sheet) document.body.append(toast)
    sheet.replaceChildren()
    panelHints()
  }
  refreshSector(state)
}

function finishProjection() {
  if (state?.tv && !state.game?.hail?.onScreen) queueMicrotask(render)
}

let lastWave = -Infinity
function waveform(t) {
  const picture = signal?.projectedHail
  const hail = state?.game?.hail
  // Once the call ends, stop painting both the actor and waveform. The
  // projector owns their last frame until it releases the signal canvas.
  if (!signal || (picture && !sameHail(picture,hail))) {
    animating = false
    lastWave = -Infinity
    return
  }
  // The CRT and character never present faster than 30 Hz. Leave room
  // for small WebKit timestamp rounding errors at display refresh boundaries.
  if (t-lastWave < 1000/30-2) { requestAnimationFrame(waveform); return }
  lastWave = t
  const speaking = state?.status === 'running' && t - lastAudio < 180 && !api.muted
  const recorded=state?.replay?.vocalPose
  // Off-screen snapshots omit the character design. Keep animating the
  // same rig with current dialogue, pose and impact data during the wipe.
  animatePortrait(actor, t, recorded ? recorded.level/255 : speaking ? amplitude : 0, state,
    recorded ? recorded.shape?.map(n=>n/255) : vocalShape, hail?.npc ?? picture?.npc)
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
  if (event.target.hasAttribute('data-authorization')) {
    api.send({type:'selfDestructConfirm',index:Number(event.target.dataset.authorization),code:Number(data.get('authorization'))})
    return
  }
  if (event.target.id === 'join') {
    api.send({type: 'join', name: data.get('name').trim(), role: ui.role, code: data.get('code').trim().toUpperCase()})
  } else if (event.target.hasAttribute('data-gm-radio')) {
    const {gmRadio:id,session}=event.target.dataset
    const operation=event.submitter?.value || (session?'send':'hail')
    const action={type:'classicChannel',id,operation}
    if (session) action.session=Number(session)
    if (operation==='hail') action.name=data.get('callsign')?.trim()
    if (operation==='send') {
      action.text=data.get('message')?.trim()
      if(!action.text)return
    }
    api.send(action)
    if (operation==='send') event.target.reset()
  } else if (event.target.dataset.ship) {
    api.send({type:'classicBoard',id:event.target.dataset.ship,code:data.get('passcode')||'',...(data.has('seat')?{role:data.get('seat')}:{})})
    event.target.reset()
  } else if (event.target.id === 'gm-spawn') {
    api.send({type:'classicSpawn',id:data.get('template'),x:Number(data.get('x'))/100,y:-Number(data.get('y'))/100})
  } else if (event.target.id === 'gm-point') {
    api.send({type:'classicGMClick',x:Number(data.get('x'))/100,y:-Number(data.get('y'))/100})
  } else if (event.target.id === 'say') {
    const text=data.get('message').trim()
    if(!text)return
    api.send({type:state.game?.hail?.classicChat?'classicSend':'say',text})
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
  ui.micProbe?.abort()
  const probe=ui.micProbe=new AbortController()
  ui.loadingMics = true
  ui.mics=[]
  ui.micMessage = ''
  render()
  try {
    const devices=await api.devices(probe.signal)
    if(probe.signal.aborted)return
    ui.mics=devices.filter(m=>m.deviceId)
    if(api.micId&&!ui.mics.some(m=>m.deviceId===api.micId))api.setMic('')
    ui.useVoiceFile=false
    if (!ui.mics.length) ui.micMessage = 'No microphone detected. Check this device’s permissions.'
  } catch (error) {
    if(!probe.signal.aborted)ui.micMessage=error.name==='TimeoutError'?'No response to the microphone request. Use Comms or try again.':
      error.name==='NotAllowedError'?'Microphone blocked. Allow it in this browser or use the Comms device.':error.message
  } finally {
    if(ui.micProbe===probe){
      ui.loadingMics = false
      render()
    }
  }
}

async function voice(action,file) {
  if (ui.linking || ui.dictating) return
  ui.dictating = action === 'dictate'
  ui.dictationPhase='opening'
  ui.linking = !ui.dictating
  render()
  const input = display.querySelector('#message')
  const session=state.game?.hail?.session
  const here=!api.tvMic
  try {
    if (action === 'live') await api.toggleLive()
    else {
      const words = await api.dictate(file,phase=>{ui.dictationPhase=phase;render()})
      if (words && input?.isConnected&&session===state.game?.hail?.session) {
        input.value = [input.value.trim(),words.trim()].filter(Boolean).join(' ').slice(0,500)
        input.focus()
      }
    }
  } catch (error) {
    if(file)return notify('Could not transcribe that note. Choose up to ten seconds of audio or type instead.')
    if(state.settings.atlantis&&here&&['NotAllowedError','NotFoundError','NotReadableError','NotSupportedError','OverconstrainedError'].includes(error.name)){
      ui.useVoiceFile=true
      return notify('Microphone unavailable. Choose an audio note, switch to the host or type.')
    }
    notify(error.message)
  } finally {
    ui.dictating = ui.linking = false
    render()
  }
}

const set = patch => api.send({type: 'settings', patch})

async function perform({act, value, mode, at}) {
  if (ui.importProgress!=null && ['start','select','original'].includes(act))
    return notify('Wait for the mission import to finish.')
  switch (act) {
    case 'loadTube': return api.send({type:act,tube:Number(value),ammo:mode})
    case 'unloadTube': case 'fireTube': return api.send({type:act,tube:Number(value)})
    case 'missileAim': case 'course': return api.send({type:act,heading:Number(value)})
    case 'throttle': return api.send({type:act,value:Number(value)})
    case 'targetCycle': ui.targetCycle=value; break
    case 'aimMode': {
      const p=state.game.player
      return api.send({type:'missileAim',heading:Number.isFinite(p.classicMissileAim)?null:p.heading})
    }
    case 'tuneWeapons':
      ui.tuneWeapons=!ui.tuneWeapons
      ui.shieldBand=undefined
      break
    case 'destructArm': ui.destructArm = true; break
    case 'destructDismiss': ui.destructArm = false; break
    case 'destructFold': ui.hideCodes = !ui.hideCodes; break
    case 'selfDestructActivate': case 'selfDestructCancel':
      ui.destructArm = false
      return api.send({type:act})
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
    case 'manageDisplays':
      if (state.me?.admin && state.screens) ui.stack.push('screens')
      break
    case 'open':
      if (value==='graphics') ui.graphicsPage='rendering'
      if(value==='originalSetup')ui.openingMission=null
      if(value==='originals')ui.importError=null
      ui.stack.push(value)
      break
    case 'close': ui.stack = []; break
    case 'back': ui.stack.pop(); break
    case 'mute': api.mute(ui.muted = !ui.muted); break
    case 'fullscreen':
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
      break
    case 'mics': return findMics()
    case 'radioMode':return set({radioMode:value})
    case 'swapMic':
      api.setInput(api.tvMic?'device':'host')
      break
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
      try { await api.armTVMic(!state.settings.tvMic);ui.micMessage='' }
      catch(error){
        ui.micMessage=error.message
        if(state.settings.atlantis){
          ui.mics=[]
          ui.micMessage='Cannot open this input. Reconnect it or use the Comms device.'
          return
        }
        throw error
      }
      finally { ui.arming = false; render() }
      return
    case 'setting': return set({[value]: !state.settings[value]})
    case 'graphicsPage':
      ui.graphicsPage=value
      sheet.scrollTop=0
      break
    case 'graphics':
      if ((state.tv || state.me?.admin) && Object.hasOwn(graphicsValidators,mode) && graphicsValidators[mode](value))
        return set({[mode]:value})
      return
    case 'resetGraphics': return set({...tuningDefaults})
    case 'enableGM': return set({ai: true, gm: true, gmChat: true})
    case 'station':
      if (state.me) {
        api.send({type: 'role', role: value})
        ui.stack = []
      } else ui.role = value
      break
    case 'original':
      if (!canImport(state)) return
      ui.openingMission=value
      api.send({type:'select',id:value,mode:value==='atlantis-plus'?'local':'scripted'})
      if(ui.stack.at(-1)!=='originalSetup')ui.stack.push('originalSetup')
      if(value==='atlantis-plus'&&state.tv&&state.atlantisMic)return findMics()
      break
    case 'classicLaunch': return api.send({type:'classicSpawn',id:'Atlantis',x:0,y:24})
    case 'classicObserve': case 'classicTransfer': case 'classicCustom': return api.send({type:act,id:value})
    case 'classicGM': return api.send({type:act,id:Number(value)})
    case 'engineeringPage': case 'system': case 'crew':
      ui[act]=value
      break
    case 'warpLevel': return api.send({type:'warp',enabled:Number(value)>0,level:Number(value)||1})
    case 'jumpDrive': return api.send({type:'jump',distance:Number(value)})
    case 'abortJump': return api.send({type:act})
    case 'autoCoolant':case 'autoRepair':
      return api.send({type:act,enabled:!state.game.player.classicProperties?.[act]})
    case 'assignCrew':case 'moveRepair': {
      const crew=state.game.player.classicRepairCrew?.find(c=>String(c.id)===value)?.id
      if(act==='assignCrew') return api.send({type:'repair',crew,system:mode||null})
      const [x,y]=mode.split(',').map(Number)
      return api.send({type:'moveRepair',crew,x,y})
    }
    case 'select':
      api.send({type: 'select', id: value, mode})
      ui.stack.pop()
      break
    case 'dictate': case 'live': return voice(act)
    case 'focus':
      ui.place = ''
      ui.lastTap = null
      focusContact(state.game,state.me.role,value,ui,api)
      break
    case 'scienceExpand': ui.scienceExpanded = !ui.scienceExpanded; break
    case 'reportPage': {
      const report=display.querySelector('#sensor-report')
      if (report) report.scrollTo({
        top: report.dataset.scroll==='up' ? 0 : report.scrollTop + report.clientHeight * .84,
        behavior: state.settings.reduced || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
      })
      return
    }
    case 'place': ui.place = value; break
    case 'moveWaypoint': ui.place = {type:act, id:value}; break
    case 'hailGuide': ui.hailGuide = value; break
    case 'relay':
      ui.relay = ui.relay ? '' : state.game.hail?.id
      ui.place = ''
      break
    case 'zoom': scopeZoom.change(state.me?.role,value==='in'?2:.5); break
    case 'strafe': return api.send({type: act, direction: Number(value)})
    case 'shield': case 'beam': return api.send({type:'frequency', system: act, value: Number(value)})
    case 'tune': return api.send({type:act, value:Number(value)})
    case 'alert': return api.send({type: act, level: value})
    case 'shieldStyle': case 'explosionStyle':
      return api.send({type:'combatStyle',[act]:value})
    case 'window': case 'view': case 'camera':
      api.send(act==='window' ? {type:'view',camera:'bridge',view:'front'} : {type:'view',[act]:value})
      if (state.tv && ui.stack.at(-1)==='mainScreen') {
        ui.stack.length=0
        render()
      }
      return
    case 'hail': case 'removeWaypoint':
      if (ui.place) {
        ui.place = ''
        render()
      }
      return api.send({type: act, id: value})
    case 'navigate': case 'target': case 'choose': case 'scan': case 'reply': case 'dock':
      return api.send({type: act, id: value})
    case 'stop':
      if (state.game.player.warp || state.game.player.warpRequest) api.send({type:'warp',enabled:false})
      return api.send({type: 'throttle', value: 0})
    case 'warp': return api.send({type: act, enabled: !state.game.player.warp})
    case 'shields': return api.send({type: act, enabled: !state.game.player.shieldsUp})
    case 'answer': return api.send({type:'screen', enabled:value==='screen'})
    case 'repeatOfficer': return api.send({type:act,session:state.game.hail?.session})
    case 'screen': return api.send({type: act, enabled: !state.game.hail?.onScreen})
    case 'fire': return api.send({type: act, weapon: value})
    case 'repair': return api.send({type: act, system: value || null})
    case 'start': case 'pause': case 'resume': case 'lobby': case 'leave': case 'hangup': case 'undock': case 'boost':
      return api.send({type: act})
  }
  render()
}

document.addEventListener('click', event => {
  const button = event.target.closest('button[data-act]')
  const action = button && !button.disabled ? {...button.dataset} : null
  api.unlock()
  if (action) perform(action).catch(error => notify(error.message))
  const radar = event.target.closest('svg[data-scope]')
  if (radar && event.detail) {
    tapScope(event, radar, state, ui, api)
    render()
  }
})

document.addEventListener('input', ({target}) => {
  const scale=target.dataset.radioScale
  if(Object.hasOwn(radioScales,scale)){
    activeSlider=target
    const [,labels,tips]=radioScales[scale],label=target.closest('label')
    label.querySelector('output').textContent=labels[target.value]
    label.querySelector('small').textContent=tips[target.value]
    target.setAttribute('aria-valuetext',labels[target.value])
    return
  }
  if (target.id === 'original-search') {
    filterOriginals(target)
    return panelHints()
  }
  if (target.id === 'gm-message') ui.gmDraft = target.value
  if (target.hasAttribute('data-playhead')) {activeSlider=target;previewTime(target);return}
  if (!target.dataset.slider) return
  activeSlider = target
  target.style.setProperty('--amount', (target.value - target.min) * 100 / (target.max - target.min) + '%')
  target.closest('label').querySelector('output').textContent = target.value + target.dataset.unit
})

document.addEventListener('change', ({target}) => {
  if(target.hasAttribute('data-audio-note')){
    const file=target.files?.[0]
    target.value=''
    if(file)return voice('dictate',file)
  }
  if(Object.hasOwn(radioScales,target.dataset.radioScale)){
    activeSlider=null
    return set({[target.dataset.radioScale]:Number(target.value)})
  }
  if (target.dataset.classicRule) {
    if (!target.checkValidity()) return target.reportValidity()
    return api.send({type:'classicOption',id:target.dataset.mission,key:target.dataset.classicRule,
      value:target.value===''?null:Number(target.value)})
  }
  if (target.dataset.classicOption!==undefined) return api.send({
    type:'classicOption',id:target.dataset.mission,key:Number(target.dataset.classicOption),value:Number(target.value),
  })
  if (target.dataset.scripts) {
    if (!target.files?.length || ui.importProgress!=null || !canImport(state)) return
    const seat = state.me?.id, room = state.room.code
    const here = () => canImport(state) && state.me?.id===seat && state.room.code===room
    ui.importError=null
    ui.importProgress=0
    const pending=importFiles(target,api,fraction=>{
      const percent=Math.round(fraction*100)
      if (percent===ui.importProgress) return
      ui.importProgress=percent
      if (here() && ui.stack.at(-1)==='originals') renderPanel()
    })
    renderPanel()
    pending.then(id=>{
      if (!here()) return
      if (ui.stack.at(-1)==='originals') {
        ui.openingMission=id
        ui.stack.push('originalSetup')
      } else notify('Mission imported. Open Lua missions to review it.')
    }).catch(error=>{
      if (!here()) return
      if (ui.stack.at(-1)==='originals') ui.importError=error.message
      else notify(error.message)
    }).finally(()=>{
      ui.importProgress=null
      renderPanel()
    })
    return
  }
  switch (target.dataset.select) {
    case 'focus': return perform({act: 'focus', value: target.value})
    case 'target': return api.send({type: 'target', id: target.value || null})
    case 'dockTarget': {
      const id=target.value
      target.value=''
      if(id)api.send({type:'dock',id})
      return
    }
    case 'load': return api.send({type: 'load', ammo: target.value})
    case 'weaponAmmo': ui.weaponAmmo=target.value; render(); return
    case 'shieldBand': ui.shieldBand=Number(target.value); render(); return
    case 'beamBand': return perform({act:'beam',value:target.value})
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
  if (type === 'jumpDistance') {ui.jumpDistance=value;render();return}
  if (Object.hasOwn(audioDefaults,type) || type==='fsrSharpness' || type==='renderScale') set({[type]: value})
  if (type === 'power' || type === 'coolant') api.send({type, system: target.dataset.value, value})
  if (type === 'coolantReserve') api.send({type,value})
  if (type === 'course') api.send({type, heading: value})
  if (type === 'throttle') api.send({type, value})
})

document.addEventListener('pointercancel', () => { activeSlider = null })
document.addEventListener('fullscreenchange', render)
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !sheet.open && ui.place) {
    event.preventDefault()
    return perform({act:'place',value:''})
  }
  if (event.key === 'Escape' && !sheet.open && display.querySelector('.science-expand[aria-expanded=true]')) {
    event.preventDefault()
    return perform({act:'scienceExpand'})
  }
  if (['Enter',' '].includes(event.key) && event.target.matches?.('label[role="button"]')) {
    event.preventDefault()
    event.target.querySelector('input[type="file"]')?.click()
  }
  if (event.key === 'Escape' && state?.tv && (state.status === 'running' || state.replay) && !sheet.open) {
    event.preventDefault()
    perform({act: 'open', value: 'admin'})
  }
})
sheet.addEventListener('cancel', event => { event.preventDefault(); perform({act: 'back'}) })
sheet.addEventListener('click', event => { if (event.target === sheet) perform({act: 'close'}) })
