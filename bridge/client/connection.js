import {lanDecoder,lanProtocol} from './game-delta.js'
import {Radio} from './radio.js'
import {speechLevel,articulation} from './performance.js'
import {seatMemory,seatToken} from './seat-memory.js'

export function connect({onState,onError,onAudio,onCast,onArchive,onShipLog}) {
  const tv=location.pathname==='/tv'
  const read=key=>{try{return sessionStorage.getItem(key)}catch{return null}}
  const write=(key,value)=>{try{value==null?sessionStorage.removeItem(key):sessionStorage.setItem(key,value)}catch{}}
  let code=(new URLSearchParams(location.search).get('room')||read('epsilon-seat:room')||'').toUpperCase()
  const memory=()=>seatMemory('epsilon-seat:2:'+code)
  let reservation=memory(), saved=reservation.load(), token=saved.token, name=saved.name, fallback=saved.fallback
  if(!token && seatToken(read('epsilon-seat')))token=read('epsilon-seat')
  let socket, retry=400, render, last, reconnect, lastSeen=Date.now(), awaiting=false, busyUntil=Date.now()+(fallback?3000:25000)
  function rememberRoom(value) {
    if(!value || value===code)return
    code=value
    radio.code=code
    reservation=memory()
    write('epsilon-seat:room',code)
  }
  const transmit=action=>socket.send(action instanceof ArrayBuffer?action:JSON.stringify(action))
  const send=action=>{
    if (socket?.readyState!==WebSocket.OPEN || awaiting) return onError('Reconnecting to the host…')
    if (action.type==='join') {
      if(!action.code)action.code=code
      rememberRoom(action.code)
      name=action.name
    }
    if(action.type==='leave' && !tv) {
      reservation.forget(token)
      token=null
      name=''
      write('epsilon-seat',null)
    }
    transmit(action)
  }
  let speaking=false,reported=-Infinity,session
  const radio=new Radio(send,onError,(samples,bins,rate)=>{
    const level=radio.muted || !radio.volume ? 0 : speechLevel(samples)
    const time=performance.now()
    const shape=level && last?.settings.rigged ? articulation(bins,rate) : null
    onAudio(level ? samples : null,level,shape)
    // The other monitor needs a mouth level, never a second audio stream.
    if (socket?.readyState===WebSocket.OPEN && session &&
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
  function stopMedia() {
    session=null
    onAudio(null,0)
    radio.alert?.stop()
    radio.revokeSharing()
    radio.stopMix()
    radio.silence()
  }
  function suspend() {
    clearTimeout(reconnect)
    const old=socket
    socket=null
    old?.close()
    stopMedia()
  }
  function wake() {
    if(!tv && document.hidden)return
    if(socket && Date.now()-lastSeen<20000 && socket.readyState<=WebSocket.OPEN)return
    suspend()
    retry=400
    busyUntil=Date.now()+(fallback?3000:25000)
    open()
  }
  function open() {
    if(!tv && document.hidden)return
    clearTimeout(reconnect)
    let inviteQR=''
    const scheme=location.protocol==='https:'?'wss':'ws'
    const decode=lanDecoder()
    const ws=socket=new WebSocket(scheme+'://'+location.host+(tv?'/display':'/crew'),lanProtocol)
    lastSeen=Date.now()
    awaiting=!tv && !!token
    ws.onopen=()=>{
      if(socket!==ws)return
      lastSeen=Date.now()
      retry=400
      if(!tv)transmit({type:'heartbeat'})
      if (awaiting) transmit({type:'restore',token,offlineOnly:true})
    }
    ws.onclose=event=>{
      if(socket!==ws)return
      socket=null
      stopMedia()
      if (event.code===4000) {
        reservation.forget(token,{sharedToken:false})
        token=null
        name=''
        write('epsilon-seat',null)
        onError('This station is now open in another window.')
      }
      if(!tv && document.hidden)return
      onError('Host disconnected. Reconnecting…')
      reconnect=setTimeout(open,retry)
      retry=Math.min(5000,retry*1.8)
    }
    ws.onmessage=({data})=>{
      if(socket!==ws)return
      lastSeen=Date.now()
      const message=decode(JSON.parse(data))
      if(!message)return ws.close(4001,'Refresh state')
      switch (message.type) {
        case 'heartbeat': if(!tv)transmit({type:'heartbeat'}); break
        case 'token': {
          if(tv)break
          if(seatToken(message.token)) {
            token=message.token
            fallback=false
            awaiting=false
            reservation.remember(token,name)
            write('epsilon-seat',null)
          } else {
            if(message.reason==='occupied' && Date.now()<busyUntil) {
              ws.close(4001,'Retry station')
              return
            }
            if(message.reason!=='expired' && !(message.reason==='occupied' && !fallback))name=''
            reservation.forget(token,{name,sharedToken:message.reason!=='occupied'})
            token=null
            fallback=false
            awaiting=false
            write('epsilon-seat',null)
          }
          break
        }
        case 'state': {
          const state=message.state
          if(awaiting && !state.me)return
          awaiting=false
          if(!tv && state.me) {
            rememberRoom(state.room.code)
            name=state.me.name
            if(token)reservation.remember(token,name)
            write('epsilon-seat:room',code)
          }
          if(!state.me && !tv)state.joinName=name
          if (state.room.qr===undefined) state.room.qr=inviteQR
          else inviteQR=state.room.qr
          radio.hostAvailable=state.settings.tvMic
          const local=!!state.settings.atlantis
          if(local!==!!radio.atlantis){
            if(tv)radio.clearTVMic()
            radio.radioInput=undefined
            radio.atlantis=local
          }
          const current=state.status==='running'&&(tv||state.me?.role==='comms')?state.game?.hail?.session:undefined
          if(current!==radio.hailSession)radio.finish?.('')
          radio.hailSession=current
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
        case 'shipLog':onShipLog?.(message); break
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
        case 'releaseTVMic':
          if(tv)radio.clearTVMic()
          break
        case 'tvDictate':
          if (tv && radio.armed) radio.dictateForTV(message).catch(error=>{
            send({type:'hostDictation',id:message.id,data:''})
            if(radio.atlantis&&radio.armed)radio.armTVMic(false)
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
        case 'dictationPhase':
          if(message.session===radio.hailSession)radio.dictationPhase?.(message.phase)
          break
        case 'dictation':
          if(message.session===undefined||message.session===radio.hailSession)radio.finish?.(message.text)
          break
      }
    }
  }
  window.addEventListener('pagehide',suspend)
  window.addEventListener('pageshow',e=>{ if(tv && e.persisted)location.reload();else if(!tv)wake() })
  if(!tv) {
    document.addEventListener('visibilitychange',()=>document.hidden?suspend():wake())
    window.addEventListener('focus',wake)
    window.addEventListener('online',wake)
  }
  open()
  async function importScripts(scripts,onProgress) {
    if(!tv) {
      // Mobile file pickers may suspend the page. Let its normal seat
      // restore finish, but never submit a selection from a different seat.
      const seat=token, deadline=Date.now()+5000
      const admin=()=>seatToken(seat) && seat===token && last?.me?.admin
      while(admin() && (awaiting || socket?.readyState!==WebSocket.OPEN)) {
        if(Date.now()>=deadline)throw Error('Reconnect to the TV and try the import again.')
        await new Promise(resolve=>setTimeout(resolve,50))
      }
      if(!admin())throw Error('Connect as the crew administrator to import missions.')
    }
    if(last?.status!=='lobby')throw Error('Return to the lobby before importing a scenario.')
    // Upload bytes directly to this host, outside the live command stream.
    // Reserve the final progress update until the library accepts the files.
    return new Promise((resolve,reject)=>{
      const request=new XMLHttpRequest()
      request.open('POST','/import-lua')
      request.setRequestHeader('Content-Type','application/json')
      if(!tv)request.setRequestHeader('X-Epsilon-Seat',token)
      request.responseType='json'
      request.upload.onprogress=({loaded,total})=>{
        if(total && loaded<total)onProgress?.(loaded/total)
      }
      request.onload=()=>{
        const result=request.response
        if(request.status!==201 || !result?.id)return reject(Error(result?.error||'Import failed.'))
        resolve(result.id)
        onProgress?.(1)
      }
      request.onerror=request.onabort=request.ontimeout=()=>reject(Error('Could not upload to the TV. Check your connection.'))
      onProgress?.(0)
      request.send(JSON.stringify({scripts}))
    })
  }
  async function waitForComms(session) {
    // A native recorder can hide the browser and close its socket.
    // Restore this same seat before sending an audio note, never a new call.
    const seat=token, until=Date.now()+5000
    while(Date.now()<until && (awaiting || socket?.readyState!==WebSocket.OPEN))
      await new Promise(resolve=>setTimeout(resolve,50))
    if(!seat||seat!==token||awaiting||socket?.readyState!==WebSocket.OPEN||
      last?.me?.role!=='comms'||!last?.settings.atlantis?.dictation||
      !session||radio.hailSession!==session)throw Error('Reconnect as Comms and choose the note again.')
  }
  return Object.assign(radio,{tv,code,importScripts,waitForComms})
}
