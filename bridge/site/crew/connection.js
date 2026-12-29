import {Radio} from '../../client/radio.js'
import {speechLevel, articulation} from '../../client/performance.js'
import {isCode, nonce} from './protocol.js'
import {crewInvite} from '../../client/fleet-invite.js'

// Keep WebRTC and the public site separate from the installed host. The TV
// alone imports the mission engine and the exterior renderer.
export function connect({onState,onError,onAudio,onShipLog,onShipVoice,onCast}) {
  const tv = document.body.dataset.client === 'tv'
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
  function playback(packet) {
    if (!radio || !packet || packet.type !== 'clip' || typeof packet.url !== 'string') return
    const name = packet.url.split('/').at(-1)
    if (!/^[a-z0-9_-]+\.mp3$/i.test(name)) return
    // Only play files included with this build, even on untrusted links.
    radio.play({type:'clip',url:'/assets/voice/'+name,playId:packet.playId})
      .catch(() => onError('Unable to play this transmission.'))
  }
  const initial = crewInvite(location.hash.slice(1))
  const api = {
    tv,code:initial.valid&&isCode(initial.code) ? initial.code : '',ship:initial.valid?initial.ship:'',unlock,
    fleetMode:!tv&&new URLSearchParams(location.search).get('fleet')==='1',
    get muted() { return muted },
    get audioReady() { return audioReady },
    mute(value) { muted = value; radio?.mute(value) },
    send(action) { controller?.send(action) },
    importScripts(scripts,onProgress) {
      return controller?.importScripts?.(scripts,onProgress) ?? Promise.reject(Error('Reconnect to the TV before importing.'))
    },
    audio:onAudio, error:onError, shipLog:onShipLog, shipVoice:onShipVoice, cast:onCast, playback, silence:() => radio?.silence(),
    publish(state) {
      last = state
      if (state.settings && radio) {
        radio.setVolume(state.settings.volume / 100)
        if (tv && audioReady) radio.updateTV(state)
        if (audioReady && (tv || state.me?.role === 'comms')) radio.updateSignal(state)
      }
      onState({...state,audioReady,tv})
    },
  }
  try {
    radio = new Radio(action => {
      if (tv && action.type === 'clipEnd') api.send(action)
    }, message => setTimeout(() => { if (!audioReady) onError(message) },600), (samples,bins,rate) => {
      const level = !samples || muted || !radio.volume ? 0 : speechLevel(samples)
      const shape = level && last?.settings?.rigged ? articulation(bins,rate) : null
      onAudio(level ? samples : null,level,shape)
      controller?.envelope?.(level,shape)
    })
    radio.tv = tv
  } catch { /* Pairing and text dialogue work even with audio disabled. */ }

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
    }
  })
  if (tv) window.addEventListener('pageshow',event => { if (event.persisted) location.reload() })
  const module = tv ? import('./host.js') : import('./device.js')
  module.then(async m => {
    controller = await m.start(api)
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
