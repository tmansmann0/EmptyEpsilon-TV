import {routeHandheld,shipChannel,remoteCommand} from './handheld-online.js'
import {crewStation} from './crew-screen.js'
import {Radio} from '../../client/radio.js'
import {speechLevel, articulation} from '../../client/performance.js'
import {isCode, nonce} from './protocol.js'
import {crewInvite} from '../../client/fleet-invite.js'
import {handheldSession, handheldStation} from './handheld-link.js'
import {bindHandheldPicker} from './handheld-picker.js'
import {bindHandheldController} from './handheld-controller.js'
import {handheldPreferences, playHail, qwenSpeech, saveHandheldPreferences} from './qwen-voice.js'

// Keep WebRTC and the public site separate from the installed host. The TV
// alone imports the mission engine and the exterior renderer.
export function connect({onState,onError,onAudio,onShipLog,onShipVoice,onCast}) {
  const tv = document.body.dataset.client === 'tv'
  const handheld = handheldSession()
  const requestedMode=handheld && new URLSearchParams(location.search).get('mode')
  const mode=['host','crew','fleet','display'].includes(requestedMode)?requestedMode:null
  const remote=!!mode && mode!=='host'
  const qwen = qwenSpeech(handheld && !remote ? window.EpsilonQwen : null)
  let radio, controller, last, audioReady = false, muted = false, warned = false
  function refreshSound() {
    const ready = radio?.ctx?.state === 'running'
    if (ready !== audioReady) {
      audioReady = ready
      controller?.sound?.()
    }
  }
  function unlock() {
    if (radio?.ctx?.state === 'running') return refreshSound()
    try {
      radio?.unlock()
      if (radio?.ctx) radio.ctx.onstatechange = refreshSound
      refreshSound()
    } catch {
      if (!warned)onError('Sound is unavailable in this browser.')
      warned=true
    }
  }
  let voiceGeneration=0
  function silence() {
    voiceGeneration++
    qwen.cancel()
    radio?.silence()
  }
  function playback(packet) {
    if (!radio || !packet) return
    if (packet.type==='qwen' && handheld && qwen.available) {
      const generation=++voiceGeneration
      const current=()=>generation===voiceGeneration && last?.game?.hail?.session===packet.session
      playHail(qwen,packet,current,(clip,append)=>radio.play(clip,append)).then(played=>{
        if (played===false && current()) playback({...packet,type:'clip',url:packet.fallback})
      }).catch(()=>{
        if (!current()) return
        api.send({type:'clipEnd',playId:packet.playId})
        onError('Qwen could not read this transmission.')
      })
      return
    }
    if (packet.type !== 'clip' || typeof packet.url !== 'string') return
    const name = packet.url.split('/').at(-1)
    if (!/^[a-z0-9_-]+\.mp3$/i.test(name)) return
    // Only play files included with this build, even on untrusted links.
    radio.play({type:'clip',url:'/assets/voice/'+name,playId:packet.playId})
      .catch(() => onError('Unable to play this transmission.'))
  }
  const initial = crewInvite(location.hash.slice(1))
  const api = {
    tv,handheld,mode,qwen,code:initial.valid&&isCode(initial.code) ? initial.code : '',ship:initial.valid?initial.ship:'',unlock,
    handheldSettings:handheld ? handheldPreferences(qwen.available) : null,
    crewScreen:!tv && mode==='crew' ? crewStation(handheld) : null,
    fleetMode:!tv&&new URLSearchParams(location.search).get('fleet')==='1',
    get muted() { return muted },
    get audioReady() { return audioReady },
    mute(value) { muted = value; radio?.mute(value) },
    send(action) { controller?.send(action) },
    importScripts(scripts,onProgress) {
      return controller?.importScripts?.(scripts,onProgress) ?? Promise.reject(Error('Reconnect to the TV before importing.'))
    },
    audio:onAudio, error:onError, shipLog:onShipLog, shipVoice:onShipVoice, cast:onCast, playback, silence,
    publish(state) {
      if (remote) state={...state,settings:{...state.settings,controllerAssist:false,qwenVoice:false}}
      last = state
      if (handheld && typeof state.settings?.qwenVoice==='boolean') {
        qwen.enable(state.settings.qwenVoice,tv)
        if (tv) saveHandheldPreferences(state.settings)
      }
      if (state.settings && radio) {
        radio.setVolume(state.settings.volume / 100)
        if (tv && audioReady) radio.updateTV(state)
        if (audioReady && (tv || state.me?.role === 'comms')) radio.updateSignal(state)
      }
      onState({...state,audioReady,tv,...(handheld&&{handheld:true,online:!!mode,remote})})
    },
  }
  try {
    radio = new Radio(action => {
      if (tv && action.type === 'clipEnd') api.send(action)
    }, message => setTimeout(() => { if (!audioReady) onError(message) },600), (samples,bins,rate) => {
      const level = !samples || muted || !radio.volume ? 0 : speechLevel(samples)
      const shape = level && (last?.settings?.rigged||last?.game?.hail?.qwen) ? articulation(bins,rate) : null
      onAudio(level ? samples : null,level,shape)
      controller?.envelope?.(level,shape)
    })
    radio.tv = tv
  } catch { /* Pairing and text dialogue work even with audio disabled. */ }
  if (handheld && !tv) bindHandheldPicker()
  if (handheld && !tv) bindHandheldController({state:()=>last,send:action=>api.send(remote?remoteCommand(action):action)})

  document.addEventListener('submit',event => {
    if (event.target.id !== 'connect-lobby') return
    event.preventDefault()
    const {code,ship,valid}=crewInvite(new FormData(event.target).get('code'))
    const error=event.target.querySelector('[role=alert]')
    const fleet=event.submitter?.value==='fleet'
    error.hidden=valid&&isCode(code)&&!(fleet&&ship)
    if (!error.hidden) {
      error.textContent=fleet?'Enter the code from the host’s Multiplayer lobby.':'Enter the room or ship code from the host.'
      return
    }
    const display=event.submitter?.value==='display'
    if (handheld) return routeHandheld(fleet?'fleet':display?'display':'crew',code+(ship&&!display?'.'+ship:''))
    const url=new URL(display||fleet?'../screen/':'../join/',location.href)
    url.hash=display||fleet||!ship?code:code+'.'+ship
    if (display) url.searchParams.set('slot',nonce().slice(0,16))
    if (fleet) url.searchParams.set('fleet','1')
    window.open(url.href,'_blank','noopener')
  })
  document.addEventListener('click',async event => {
    const button = event.target.closest('button[data-crew]')
    if (!button || button.disabled) return
    const command = button.dataset.crew
    if (handheld && command==='host-online') return routeHandheld('host')
    if (mode && (command==='offline' || command==='change')) return routeHandheld('offline')
    if (command === 'unlock') {
      // The DOM reconciler can reuse this button for Mute as soon as
      // Web Audio starts. Never dispatch the original click a second time.
      event.stopImmediatePropagation()
      return unlock()
    }
    if (command === 'copy') {
      try {
        await navigator.clipboard.writeText(last.room.url)
        onError('Invitation copied.')
      } catch { onError('Copy the invitation from the address below the code.') }
    } else if (command === 'close-room') {
      if (tv && confirm('Close this room for the whole crew? This ends the mission.')) controller?.close()
    } else if (command === 'retry' || command === 'change') {
      controller?.[command]?.()
    } else if (command === 'local-board' && !tv && handheld && isCode(api.code)) {
      controller?.send({type:'join',code:api.code,name:'Handheld',role:'helm'})
    } else if (command === 'qwen-retry' && handheld) {
      qwen.retry()
    }
  })
  if (tv) window.addEventListener('pageshow',event => { if (event.persisted) location.reload() })
  const module = tv ? import('./host.js') : import('./device.js')
  module.then(async m => {
    controller = await m.start(api,!tv&&handheld&&!remote ? {
      openLink: (_code,handlers) => handheldStation(handheld,handlers),
      autoRole: 'helm',
      renderQR: async room => room,
    } : undefined)
    if (mode==='fleet' && !tv) shipChannel(handheld,controller.selectInvite)
    if (mode) window.addEventListener('epsilon-online-leave',()=>{
      if (tv) void controller.close()
      else if (remote && last?.me) controller.send({type:'leave'})
    },{once:true})
    if (audioReady) controller.sound?.()
  }).catch(error => {
    console.warn('Could not initialize the bridge',error)
    const message = document.createElement('p')
    message.className = 'loading'
    message.textContent = 'Couldn’t open the bridge. Check your connection and '
    const retry = document.createElement('a')
    retry.href = location.href
    retry.onclick = event => { event.preventDefault(); location.reload() }
    retry.textContent = 'reload'
    message.append(retry,'.')
    document.querySelector('#display').replaceChildren(message)
  })
  return api
}
