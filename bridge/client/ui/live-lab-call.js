export function captureMedia(constraints,signal) {
  const deadline=AbortSignal.any([signal,AbortSignal.timeout(15000)])
  deadline.throwIfAborted()
  return new Promise((resolve,reject)=>{
    const cancel=()=>reject(deadline.reason)
    deadline.addEventListener('abort',cancel,{once:true})
    navigator.mediaDevices.getUserMedia(constraints).then(stream=>{
      if (deadline.aborted) stream.getTracks().forEach(track=>track.stop())
      else resolve(stream)
    },reject).finally(()=>deadline.removeEventListener('abort',cancel))
  })
}

export function microphoneError(error) {
  switch (error?.name) {
    case 'NotAllowedError': return 'Microphone access was blocked. Allow microphone access for localhost, or open the lab in Chrome.'
    case 'NotFoundError': return 'No microphone was found. Connect or enable one, then try again.'
    case 'NotReadableError': return 'The microphone could not be opened. Check the system microphone settings and try again.'
    case 'TimeoutError': return 'No microphone permission response. If you see no prompt, open this lab in Chrome.'
    default: return 'Microphone access failed. Check your browser and system permissions.'
  }
}

function gatherICE(peer,signal) {
  if (peer.iceGatheringState==='complete') return Promise.resolve()
  return new Promise((resolve,reject)=>{
    const finish=error=>{
      clearTimeout(deadline)
      peer.removeEventListener('icegatheringstatechange',change)
      signal.removeEventListener('abort',cancel)
      if (error) reject(error)
      else resolve()
    }
    const change=()=>{ if (peer.iceGatheringState==='complete') finish() }
    const cancel=()=>finish(signal.reason)
    const deadline=setTimeout(()=>finish(Error('Timed out preparing the WebRTC connection.')),10000)
    peer.addEventListener('icegatheringstatechange',change)
    signal.addEventListener('abort',cancel,{once:true})
    if (signal.aborted) cancel()
    else change()
  })
}

export class LabCall {
  constructor({phase,event,camera,audio,notice,fire,preview=false}) {
    this.onPhase=phase
    this.onEvent=event
    this.onCamera=camera
    this.onAudio=audio
    this.notice=notice
    this.fire=fire
    this.preview=preview
    this.toolCalls=new Set()
    this.tacticalDecisions=new Set()
    this.controller=new AbortController()
    this.state='connecting'
  }
  async start(settings,withCamera,previewInput=null) {
    const {signal}=this.controller
    this.input=previewInput
    try {
      if (typeof RTCPeerConnection!=='function') throw Error('WebRTC is unavailable in this browser.')
      if (this.preview && !previewInput) throw Error('Could not prepare audio for the preview.')
      if (!this.preview && !navigator.mediaDevices?.getUserMedia)
        throw Error('Use a browser with WebRTC and microphone access on localhost.')
      let input=previewInput
      if (!this.preview) {
        this.onPhase('connecting','Allow microphone access to start the call.')
        try {
          input=await captureMedia({audio:{echoCancellation:true,noiseSuppression:true}},signal)
        } catch (error) {
          throw Error(microphoneError(error))
        }
      }
      if (signal.aborted) return input.getTracks().forEach(track=>track.stop())
      this.input=input
      const peer=this.peer=new RTCPeerConnection()
      this.inputTrack=input.getAudioTracks()[0]
      peer.addTrack(this.inputTrack,input)
      this.inputTrack.addEventListener('ended',()=>this.end(this.preview?'Preview audio ended.':'Microphone disconnected.'))
      peer.addEventListener('track',({track})=>{
        if (track.kind==='audio' && ['connecting','live'].includes(this.state)) this.onAudio(track)
      })
      peer.addEventListener('connectionstatechange',()=>{
        if (this.state==='ended') return
        clearTimeout(this.reconnect)
        if (peer.connectionState==='failed') this.finish('WebRTC connection failed.',true)
        if (peer.connectionState==='disconnected')
          this.reconnect=setTimeout(()=>this.finish('WebRTC connection lost.',true),7000)
      })
      if (!this.preview && settings.model==='gpt-live-1.2') this.video=peer.addTransceiver('video',{direction:'sendonly'})
      const channel=this.channel=peer.createDataChannel('oai-events')
      channel.addEventListener('message',({data})=>this.receive(data))
      channel.addEventListener('close',()=>this.finish('Connection closed before final usage was confirmed.',true))

      if (withCamera && this.video) {
        this.onPhase('connecting','Allow camera access to share video.')
        await this.setCamera(true)
      }
      if (signal.aborted) return
      this.onPhase('connecting',this.preview?'Requesting the AI voice preview…':this.cameraProblem || 'Opening the full-duplex link…')
      this.deadline=setTimeout(()=>this.finish('OpenAI Live did not finish connecting.',true),35000)
      await peer.setLocalDescription(await peer.createOffer())
      await gatherICE(peer,signal)
      const response=await fetch('/api/live-lab/session',{
        method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',signal,
        body:JSON.stringify({...settings,sdp:peer.localDescription.sdp})
      })
      const result=await response.json().catch(()=>({}))
      if (!response.ok || !result.sdp) {
        const message=result.error || 'The local host could not start the session.'
        throw Error(result.reference ? `${message} OpenAI request ${result.reference}.` : message)
      }
      await peer.setRemoteDescription({type:'answer',sdp:result.sdp})
    } catch (error) {
      if (!signal.aborted) this.finish(error.message || 'Could not start the call.',true)
    }
  }
  receive(data) {
    if (this.state==='ended') return
    let event
    try { event=JSON.parse(data) } catch { return }
    if (event?.type==='session.started' && this.state==='connecting') {
      clearTimeout(this.deadline)
      this.state='live'
      this.videoCanSend=this.video?.currentDirection==='sendonly'
      if (this.video && !this.videoCanSend) {
        void this.setCamera(false)
        this.cameraProblem='The connection could not negotiate video. Voice is live.'
      }
      this.onPhase('live',this.cameraProblem || 'Speak naturally. Try interrupting while the character talks.')
      if (this.cameraTrack && this.videoCanSend) this.reportCamera(true)
    } else if (event?.type==='session.closed') {
      this.onEvent(event)
      const message=event.reason==='expired' ? 'The session reached its duration limit.' :
        event.reason==='connection_lost' ? 'The Live connection was lost.' :
        event.reason==='content' ? 'OpenAI ended the call.' : this.endMessage || 'Call ended.'
      this.finish(message,event.reason==='connection_lost')
    } else if (event?.type==='error') {
      if (this.state==='connecting') this.finish('OpenAI declined the Live session.',true)
      else this.notice('OpenAI declined a session command.',true)
    } else if (event?.type==='response.event' && event.event?.type==='response.output_item.done') {
      this.combatTool(event.delegation_id,event.event.item)
    } else if (event?.type==='response.event' && event.event?.type==='response.failed' && this.state==='live') {
      this.notice('The combat decision failed. Check GPT-6 Luna access for this OpenAI project.',true)
    } else this.onEvent(event)
  }
  combatTool(delegation,item) {
    if (this.preview || this.state!=='live' || this.channel?.readyState!=='open' || item?.type!=='function_call' ||
        typeof item.call_id!=='string' || !item.call_id || this.toolCalls.has(item.call_id)) return
    this.toolCalls.add(item.call_id)
    let result={ok:false,message:'No shot was fired. End this decision.'}
    if (item.name==='fire_torpedo' && (item.status==null || item.status==='completed') &&
        typeof delegation==='string' && delegation && !this.tacticalDecisions.has(delegation)) {
      this.tacticalDecisions.add(delegation)
      let args
      try { args=JSON.parse(item.arguments) } catch { /* malformed tool calls are declined */ }
      result=this.fire?.(args) || result
    }
    const sent=this.send({type:'response.item.create',event_id:crypto.randomUUID(),
      item:{type:'function_call_output',call_id:item.call_id,output:JSON.stringify(result)}})
    // The backend requests at most one tool per response. Live queues this
    // continuation if the response is still completing.
    if (sent) this.send({type:'response.create',event_id:crypto.randomUUID()})
  }
  send(event) {
    if (this.channel?.readyState!=='open') return false
    try { this.channel.send(JSON.stringify(event));return true } catch { return false }
  }
  direct(content) {
    return this.state==='live' && this.send({type:'session.instructions.append',event_id:crypto.randomUUID(),delegation_id:null,content})
  }
  reportCamera(on) {
    this.direct(on ? 'The caller is sharing live video. Use the current view when relevant. Do not announce the camera change.' :
      'The camera is off. Treat earlier views as history. If asked what you see now, say that you have no live view. Do not announce the camera change.')
  }
  mute(value) {
    if (this.preview || this.state!=='live') return
    this.muted=value
    this.inputTrack.enabled=!value
  }
  async setCamera(on) {
    if (!this.video || this.cameraBusy || !['connecting','live'].includes(this.state)) return
    this.cameraBusy=true
    this.onCamera(this.cameraTrack,true)
    try {
      if (on) {
        const stream=await captureMedia({video:{width:{ideal:640},height:{ideal:480},frameRate:{ideal:20,max:30}}},this.controller.signal)
        const [track]=stream.getVideoTracks()
        if (!['connecting','live'].includes(this.state)) return track.stop()
        this.cameraTrack=track
        await this.video.sender.replaceTrack(track)
        if (this.cameraTrack!==track) return
        if (track.readyState!=='live') throw Error('Camera disconnected.')
        track.addEventListener('ended',()=>{ if (this.cameraTrack===track) void this.setCamera(false) })
        this.cameraProblem=''
        this.reportCamera(true)
        if (this.state==='live') this.notice('Sharing camera with GPT-Live.')
      } else {
        this.releaseCamera()
        await this.video.sender.replaceTrack(null)
        this.reportCamera(false)
        if (this.state==='live') this.notice('Camera off. The voice call is still live.')
      }
    } catch {
      if (!['connecting','live'].includes(this.state)) return
      this.releaseCamera()
      this.cameraProblem='Camera unavailable. You can continue by voice.'
      if (this.state==='live') this.notice(this.cameraProblem,true)
    } finally {
      this.cameraBusy=false
      if (this.state!=='ended') this.onCamera(this.cameraTrack,false)
    }
  }
  releaseCamera() {
    this.cameraTrack?.stop()
    this.cameraTrack=null
    this.onCamera(null,this.cameraBusy)
  }
  end(message) {
    if (this.state==='closing' || this.state==='ended') return
    this.endMessage=message
    if (this.state!=='live') return this.finish(message || 'Call cancelled.')
    this.state='closing'
    this.inputTrack.enabled=false
    this.releaseCamera()
    if (this.preview) this.onAudio(null)
    this.onPhase('closing','Waiting for final usage…')
    if (!this.send({type:'session.close'})) return this.finish('Call ended. Final usage was unconfirmed.',true)
    this.deadline=setTimeout(()=>this.finish('Call ended. Final usage was unconfirmed.',true),15000)
  }
  finish(message,failed=false) {
    if (this.state==='ended') return
    this.state='ended'
    clearTimeout(this.deadline)
    clearTimeout(this.reconnect)
    this.controller.abort()
    this.input?.getTracks().forEach(track=>track.stop())
    this.releaseCamera()
    this.onAudio(null)
    this.channel?.close()
    this.peer?.close()
    this.onPhase(failed?'error':'idle',message)
  }
}
