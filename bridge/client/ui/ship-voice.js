import {classicConsolePanels} from '../classic-roles.js'

export function shipVoiceAvailable() {
  return globalThis.isSecureContext && typeof RTCPeerConnection==='function' && !!navigator.mediaDevices?.getUserMedia
}

function gatherIce(peer) {
  if (peer.iceGatheringState==='complete')return Promise.resolve()
  return new Promise(resolve=>{
    const done=()=>{
      clearTimeout(timer)
      peer.removeEventListener('icegatheringstatechange',check)
      resolve()
    }
    const check=()=>{if (peer.iceGatheringState==='complete')done()}
    const timer=setTimeout(done,3500)
    peer.addEventListener('icegatheringstatechange',check)
  })
}

export function shipVoice({send,change,error}) {
  let local,call,outputMuted=false
  const transmit=(active,signal,sdp)=>send({type:'shipVoice',call:active.id,session:active.session,signal,...(sdp && {sdp})})
  const show=()=>change(call && {phase:call.phase,muted:call.muted,needsAudio:call.needsAudio})
  function end(notify=true,message) {
    if (!call)return
    const previous=call
    call=null
    clearTimeout(previous.timer)
    if (notify)transmit(previous,'end')
    previous.peer?.close()
    for (const track of previous.stream?.getTracks()??[])track.stop()
    if (previous.audio) {
      previous.audio.pause()
      previous.audio.srcObject=null
    }
    show()
    if (message)error(message)
  }
  function timeout(active,seconds) {
    clearTimeout(active.timer)
    active.timer=setTimeout(()=>{
      if (call===active)end(true,'The voice call could not connect. You can still type in ship chat.')
    },seconds*1000)
  }
  function sync(state) {
    const {game,me}=state,hail=game?.hail
    const next=me && !state.replay && state.status==='running' && hail?.classicChat==='player' && !hail.ringing && !hail.dialing &&
      classicConsolePanels(game.player,me.role,me.classicConsole).includes('comms')
      ? {ship:game.player.id,session:hail.session} : null
    if (call && (!next || next.ship!==local?.ship || next.session!==call.session))end(false)
    local=next
  }
  async function play(active) {
    try {
      await active.audio.play()
      active.needsAudio=false
    } catch {
      active.needsAudio=true
    }
    if (call===active)show()
  }
  async function connect(active,answering) {
    active.phase='connecting'
    show()
    try {
      const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}})
      if (call!==active) {
        for (const track of stream.getTracks())track.stop()
        return
      }
      active.stream=stream
      const peer=active.peer=new RTCPeerConnection({iceServers:[
        {urls:'stun:stun.cloudflare.com:3478'},{urls:'stun:stun.l.google.com:19302'},
      ]})
      const audio=active.audio=new Audio()
      audio.muted=outputMuted
      peer.ontrack=({track,streams})=>{
        if (call!==active || track.kind!=='audio')return
        audio.srcObject=streams[0]??new MediaStream([track])
        void play(active)
      }
      peer.onconnectionstatechange=()=>{
        if (call!==active)return
        if (peer.connectionState==='connected') {
          clearTimeout(active.timer)
          active.phase='live'
          show()
        } else if (peer.connectionState==='failed' || peer.connectionState==='closed')
          end(true,'The voice connection dropped. You can still type in ship chat.')
        else if (peer.connectionState==='disconnected')timeout(active,12)
      }
      for (const track of stream.getAudioTracks())peer.addTrack(track,stream)
      if (answering)await peer.setRemoteDescription({type:'offer',sdp:active.sdp})
      await peer.setLocalDescription(answering?await peer.createAnswer():await peer.createOffer())
      await gatherIce(peer)
      if (call!==active)return
      active.phase=answering?'connecting':'calling'
      timeout(active,answering?18:42)
      transmit(active,answering?'answer':'offer',peer.localDescription.sdp)
      show()
    } catch {
      if (call===active)end(true,'Couldn’t use the microphone or open a voice connection.')
    }
  }
  async function receive(packet) {
    if (!packet)return end(false)
    if (!local || packet.session!==local.session)return
    if (packet.signal==='offer') {
      if (!shipVoiceAvailable() || call) {
        transmit({id:packet.call,session:packet.session},'end')
        return
      }
      call={id:packet.call,session:packet.session,phase:'incoming',sdp:packet.sdp,muted:false}
      timeout(call,45)
      show()
      return
    }
    const active=call
    if (!active || active.id!==packet.call)return
    if (packet.signal==='end')return end(false)
    if (packet.signal==='answer' && active.phase==='calling') {
      active.phase='connecting'
      timeout(active,18)
      show()
      try {await active.peer.setRemoteDescription({type:'answer',sdp:packet.sdp})}
      catch {if (call===active)end(true,'Couldn’t connect the voice call.')}
    }
  }
  function operate(action) {
    if (!local)return
    if (action==='end')return end()
    if (action==='audio' && call?.audio)return void play(call)
    if (action==='mute' && call?.stream) {
      call.muted=!call.muted
      for (const track of call.stream.getAudioTracks())track.enabled=!call.muted
      show()
      return
    }
    if (!shipVoiceAvailable())return error('Voice calls need a secure connection and microphone access.')
    if (action==='answer' && call?.phase==='incoming')return void connect(call,true)
    if (action==='start' && !call) {
      call={id:crypto.randomUUID(),session:local.session,muted:false}
      void connect(call,false)
    }
  }
  function mute(value) {
    outputMuted=value
    if (call?.audio)call.audio.muted=value
  }
  return {sync,receive,operate,mute,end}
}
