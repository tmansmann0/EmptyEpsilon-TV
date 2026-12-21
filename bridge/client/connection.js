import {lanDecoder,lanProtocol} from './game-delta.js'
import {Radio} from './radio.js'
import {speechLevel,articulation} from './performance.js'

export function connect({onState,onError,onAudio,onCast,onArchive}) {
  const tv=location.pathname==='/tv'
  const code=(new URLSearchParams(location.search).get('room')||'').toUpperCase()
  const store='epsilon-seat'
  let socket, retry=400, render, last
  const send=action=>{
    if (socket.readyState!==WebSocket.OPEN) return onError('Reconnecting to the host…')
    if (action.type==='join' && !action.code) action.code=code
    socket.send(action instanceof ArrayBuffer?action:JSON.stringify(action))
  }
  let speaking=false,reported=-Infinity,session
  const radio=new Radio(send,onError,(samples,bins,rate)=>{
    const level=radio.muted || !radio.volume ? 0 : speechLevel(samples)
    const time=performance.now()
    const shape=level && last?.settings.rigged ? articulation(bins,rate) : null
    onAudio(level ? samples : null,level,shape)
    // The other monitor needs a mouth level, never a second audio stream.
    if (socket.readyState===WebSocket.OPEN && session &&
        ((time-reported>=64 && (speaking || level)) || (speaking && !samples))) {
      speaking=!!level
      reported=time
      send({type:'envelope',level:Math.round(level*255),session,shape:shape?.map(n=>Math.round(n*255))})
    }
  })
  if (tv) import('./space/view.js').then(async ({createView})=>{
    render=await createView(document.querySelector('#space'))
    if (last) render(last)
  }).catch(err=>console.error('Viewscreen unavailable',err))
  function open() {
    let inviteQR=''
    const scheme=location.protocol==='https:'?'wss':'ws'
    const decode=lanDecoder()
    socket=new WebSocket(scheme+'://'+location.host+(tv?'/display':'/crew'),lanProtocol)
    socket.onopen=()=>{
      retry=400
      if (!tv && sessionStorage.getItem(store)) send({type:'restore',token:sessionStorage.getItem(store)})
    }
    socket.onclose=event=>{
      session=null
      onAudio(null,0)
      radio.alert?.stop()
      radio.revokeSharing()
      radio.stopMix()
      radio.silence()
      if (event.code===4000) return onError('This station is now open in another window.')
      onError('Host disconnected. Reconnecting…')
      setTimeout(open,retry)
      retry=Math.min(5000,retry*1.8)
    }
    socket.onmessage=({data})=>{
      const message=decode(JSON.parse(data))
      if(!message)return socket.close(4001,'Refresh state')
      switch (message.type) {
        case 'token': sessionStorage.setItem(store,message.token); break
        case 'state': {
          const state=message.state
          if (state.room.qr===undefined) state.room.qr=inviteQR
          else inviteQR=state.room.qr
          radio.hostAvailable=state.settings.tvMic
          if (tv) radio.updateRecorder(state)
          if (last?.replay && !state.replay) radio.stopMix()
          if ((radio.stream || radio.acquiring) && (!state.game?.hail || state.status!=='running' ||
            state.game.hail.session!==last?.game?.hail?.session || (!tv && state.me?.role!=='comms'))) radio.stop()
          radio.setVolume(state.settings.volume/100)
          if (tv) radio.updateTV(state)
          if (tv || state.me?.role==='comms') radio.updateSignal(state)
          last=state
          onState(state)
          render?.(state)
          break
        }
        case 'cast':onCast?.(message); break
        case 'archive':onArchive?.(message); break
        case 'notice':onError(message.message); break
        case 'error':
          if (radio.live && !radio.confirmed) radio.stop()
          radio.finish?.('')
          onError(message.message)
          break
        case 'live':
          radio.confirmed=message.active
          if (!message.active) radio.stop()
          if (last) onState(last)
          break
        case 'tvDictate':
          if (tv && radio.armed) radio.dictateForTV(message).catch(error=>{
            send({type:'hostDictation',id:message.id,data:''})
            onError(error.message)
          })
          break
        case 'tvCapture':
          if (tv && radio.armed && message.active) radio.captureForTV(message.input).catch(error=>{
            radio.armTVMic(false)
            onError(error.message)
          })
          else if (tv) radio.stop()
          break
        case 'silence':
          session=null
          speaking=false
          radio.silence()
          onAudio(null,0)
          break
        case 'envelope':
          if (last?.game?.hail?.session===message.session) onAudio(null,message.level/255,message.shape?.map(n=>n/255))
          break
        case 'recorded':
          if (last?.replay) radio.playRecorded(message)
          break
        case 'mixStop':radio.stopMix();break
        case 'clip':case 'pcm':
          session=message.session
          radio.play(message).catch(()=>onError('Unable to play this transmission.'))
          break
        case 'dictation':radio.finish?.(message.text); break
      }
    }
  }
  window.addEventListener('pagehide',()=>{ radio.revokeSharing();socket.close() })
  window.addEventListener('pageshow',e=>{ if (e.persisted) location.reload() })
  open()
  async function importScripts(scripts) {
    if(!tv)throw Error('Import files at the TV.')
    const response=await fetch('/import-lua',{method:'POST',headers:{'content-type':'application/json'},
      body:JSON.stringify({scripts})})
    const result=await response.json()
    if(!response.ok)throw Error(result.error||'Import failed.')
    return result.id
  }
  return Object.assign(radio,{tv,code,importScripts})
}
