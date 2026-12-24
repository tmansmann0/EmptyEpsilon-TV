import {AlertSound} from './klaxon.js'
import {RemoteFX} from './impact-sound.js'
import {FlightSound} from './flight-sound.js'
import {WindowSound} from './window-sound.js'
import {Music} from './music.js'
import {MissionAudio} from './mission-audio.js'
import {audioLevel} from './audio-settings.js'
import {captureMedia} from './capture-media.js'

function requireMic() {
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia)
    throw Error('Microphone access requires HTTPS or localhost. Use text on this connection.')
}

// The browser can enumerate the same microphone both by name and as
// the system default. Keep device IDs local to this display.
export function sameInput(a,b) {
  if (!a || !b) return false
  const first=a.getSettings?.(), second=b.getSettings?.()
  if (first?.deviceId && second?.deviceId && first.deviceId===second.deviceId) return true
  return !!(first?.groupId && first.groupId===second?.groupId &&
    [first.deviceId,second.deviceId].some(id=>!id || id==='default' || id==='communications'))
}

function wave(chunks) {
  const count=chunks.reduce((sum,c)=>sum+c.length,0)
  const buffer=new ArrayBuffer(44+2*count)
  const data=new DataView(buffer)
  const chars=(offset,text)=>[...text].forEach((c,i)=>data.setUint8(offset+i,c.charCodeAt(0)))
  chars(0,'RIFF')
  data.setUint32(4,36+2*count,true)
  chars(8,'WAVEfmt ')
  data.setUint32(16,16,true)
  data.setUint16(20,1,true)
  data.setUint16(22,1,true)
  data.setUint32(24,24000,true)
  data.setUint32(28,48000,true)
  data.setUint16(32,2,true)
  data.setUint16(34,16,true)
  chars(36,'data')
  data.setUint32(40,2*count,true)
  let offset=44
  for (const chunk of chunks) {
    new Int16Array(buffer,offset,chunk.length).set(chunk)
    offset+=chunk.byteLength
  }
  let binary=''
  for (let i=0;i<buffer.byteLength;i+=8192)
    binary+=String.fromCharCode(...new Uint8Array(buffer,i,Math.min(8192,buffer.byteLength-i)))
  return btoa(binary)
}

export class Radio {
  constructor(send,onError,onAudio) {
    this.send=send
    this.onError=onError
    this.onAudio=onAudio
    this.micId=localStorage.getItem('epsilon-mic')||''
    this.inputSource=localStorage.getItem('epsilon-input') || (window.isSecureContext?'device':'host')
    this.roomPlaying=new Set()
    this.mixTimes=new Map()
    this.playing=new Set()
    this.volume=0.75
    this.next=0
    this.generation=0
    this.shareEpoch=0
    this.roomEpoch=0
  }
  unlock() {
    if (!this.ctx) {
      // Station controls call unlock on a user gesture. A missing output
      // device or a browser without Web Audio must never cancel the input.
      const Driver=globalThis.AudioContext??globalThis.webkitAudioContext
      if (typeof Driver!=='function' || this.noAudio) return false
      let ctx
      try {
        ctx=new Driver()
        const gain=ctx.createGain(),meter=ctx.createAnalyser(),master=ctx.createGain()
        meter.fftSize=2048
        meter.smoothingTimeConstant=.22
        gain.connect(meter).connect(master).connect(ctx.destination)
        const effectsBus=ctx.createGain()
        effectsBus.connect(master)
        const effects=new RemoteFX(ctx,effectsBus)
        Object.assign(this,{ctx,gain,meter,master,effects,effectsBus})
        if (this.tv) {
          this.alert=new AlertSound(ctx,effectsBus)
          this.flight=new FlightSound(ctx,effectsBus)
          this.windows=new WindowSound(ctx,effectsBus)
          this.music=new Music(ctx,master)
          this.mission=new MissionAudio(ctx,master)
          const refresh=()=>{ if (this.lastScene) this.updateTV(this.lastScene) }
          ctx.addEventListener('statechange',refresh)
          document.addEventListener('visibilitychange',refresh)
          window.addEventListener('pagehide',()=>this.stopMix())
        }
        this.setVolume(this.volume)
      } catch {
        this.noAudio=true
        ctx?.close?.()?.catch?.(()=>{})
        return false
      }
    }
    if (this.ctx.state==='closed') return false
    if (this.ctx.state!=='running') {
      try { this.ctx.resume().catch(()=>{}) } catch { return false }
    }
    return true
  }
  setVolume(level) {
    this.volume=level
    if (this.master) this.master.gain.value=this.muted?0:level
  }
  updateTV(state) {
    if(state!==this.lastScene)this.sceneAt=performance.now()
    this.lastScene=state
    if (!this.ctx && state.status==='running' && !this.muted && this.volume) this.unlock()
    if (!this.ctx) return
    const audible=!this.muted && this.volume>0 && !document.hidden && this.ctx.state==='running'
    const effects=audioLevel(state.settings,'effectsVolume')
    this.effectsBus.gain.value=effects
    // A freshly-created context can still be resuming on the first frame.
    // Hold rather than consuming the script's opening cues during startup.
    const unlocking=this.ctx.state!=='running' && !document.hidden && !this.muted && this.volume
    if (!unlocking || !state.game || state.game.time>1.5) this.mission?.update(state,audible)
    const speaking=this.playing.size>0 || !!state.game?.hail?.onScreen || this.mission?.speaking
    const game=audible && effects && state.status==='running' && !state.replay?.hold && state.settings.klaxon ? state.game : null
    this.alert?.update(game,speaking)
    // Visibility, mute and context changes can reuse a single paused
    // snapshot for seconds. Don't replay a stale projector test on return.
    if(unlocking)this.windows?.stop()
    else this.windows?.update(state,!!(audible && effects),speaking,(performance.now()-this.sceneAt)/1000)
    if (audible && effects) this.flight?.update(state,speaking)
    else this.flight?.stop()
    if (audible) this.music?.update(state,{speaking,alarm:game?.alert==='red',scriptMusic:this.mission?.music})
    else if (state.game && ['running','paused'].includes(state.status)) this.music?.pause()
    else this.music?.stop()
  }
  updateSignal(state) {
    if (this.effectsBus) this.effectsBus.gain.value=audioLevel(state.settings,'effectsVolume')
    const hail=state.game?.hail, hit=hail?.impact
    if (!hit || hail.ringing || state.status!=='running' || state.replay?.hold) {
      this.lastHit=null
      this.effects?.stop()
      return
    }
    if (this.lastHit===hit.id || state.game.time-hit.time>.35) return
    if (!this.ctx && this.tv && hail.onScreen) this.unlock()
    if (!this.ctx) return
    this.lastHit=hit.id
    if (this.tv===!!hail.onScreen && (hit.weapon==='torpedo' || hit.hullDamage>=8)) this.effects.play(hit)
    if (state.settings.reduced) return
    const t=this.ctx.currentTime, gain=this.gain.gain
    const loss=hit.weapon==='torpedo' ? .95 : Math.min(.62,hit.damage*.035)
    gain.cancelScheduledValues(t)
    gain.setValueAtTime(gain.value,t)
    gain.linearRampToValueAtTime(1-loss,t+.026)
    gain.setValueAtTime(1-loss,t+.092)
    gain.linearRampToValueAtTime(1,t+.145)
    gain.linearRampToValueAtTime(1-.57*loss,t+.31)
    gain.linearRampToValueAtTime(1,t+.38)
  }
  mute(value) {
    this.muted=value
    this.setVolume(this.volume)
    if (this.tv && this.lastScene) this.updateTV(this.lastScene)
  }
  silence() {
    this.generation++
    if (this.gain) {
      this.gain.gain.cancelScheduledValues(this.ctx.currentTime)
      this.gain.gain.value=1
    }
    for (const src of this.playing) src.stop()
    this.playing.clear()
    this.next=0
  }
  stopMix() {
    for (const src of this.roomPlaying) src.stop()
    this.roomPlaying.clear()
    this.mixTimes.clear()
    this.effects?.stop()
    this.lastScene=null
    this.flight?.stop()
    this.windows?.stop()
    this.music?.stop()
    this.alert?.stop()
    this.mission?.stop()
  }
  playRecorded(packet) {
    // Player and room audio bypass the NPC's mouth and waveform analyser.
    if (!this.unlock()) return
    const bytes=Uint8Array.from(atob(packet.data),c=>c.charCodeAt(0))
    const pcm=new Int16Array(bytes.buffer)
    const {ctx}=this
    const buffer=ctx.createBuffer(1,pcm.length,24000)
    const samples=buffer.getChannelData(0)
    for (let i=0;i<pcm.length;i++) samples[i]=pcm[i]/32768
    const src=ctx.createBufferSource()
    src.buffer=buffer
    src.connect(this.master)
    const previous=this.mixTimes.get(packet.track)||0
    const start=previous>ctx.currentTime ? previous : ctx.currentTime+.045
    src.start(start)
    this.mixTimes.set(packet.track,start+buffer.duration)
    this.roomPlaying.add(src)
    src.onended=()=>this.roomPlaying.delete(src)
  }
  async play(packet) {
    if (!this.unlock()) {
      if (packet.playId) this.send({type:'clipEnd',playId:packet.playId})
      return
    }
    const ctx=this.ctx
    if (ctx.state!=='running' && !this.warned) {
      this.warned=true
      this.onError('Tap the screen to enable sound.')
    }
    let buffer
    if (packet.type==='clip') {
      this.silence()
      const generation=this.generation
      const response=await fetch(packet.url)
      buffer=await ctx.decodeAudioData(await response.arrayBuffer())
      if (generation!==this.generation) return
    } else {
      const bytes=Uint8Array.from(atob(packet.data),c=>c.charCodeAt(0))
      const pcm=new Int16Array(bytes.buffer)
      buffer=ctx.createBuffer(1,pcm.length,24000)
      const floats=buffer.getChannelData(0)
      for (let i=0;i<pcm.length;i++) floats[i]=pcm[i]/32768
    }
    const src=ctx.createBufferSource()
    src.buffer=buffer
    src.connect(this.gain)
    const lead=packet.recorded ? .045 : /-(player|fleet|other)\.mp3$/.test(packet.url) ? .19 : .015
    const start=this.next>ctx.currentTime ? this.next : ctx.currentTime+lead
    // Bound a suspended browser as well as the server's live queue.
    if (packet.type==='pcm' && start-ctx.currentTime>12) return
    const offset=packet.offset||0
    if (offset>=buffer.duration) {
      if (packet.playId) this.send({type:'clipEnd',playId:packet.playId})
      return
    }
    src.start(start,offset)
    this.next=start+buffer.duration-offset
    src.onended=()=>{
      if (this.playing.delete(src) && packet.playId) this.send({type:'clipEnd',playId:packet.playId})
    }
    this.playing.add(src)
    if (!this.frame) this.measure()
  }
  measure() {
    const samples=new Float32Array(this.meter.fftSize)
    const bins=new Float32Array(this.meter.frequencyBinCount)
    const draw=()=>{
      this.meter.getFloatTimeDomainData(samples)
      this.meter.getFloatFrequencyData(bins)
      this.onAudio(this.playing.size ? samples : null,bins,this.ctx.sampleRate)
      this.frame=this.playing.size?requestAnimationFrame(draw):null
    }
    draw()
  }
  setMic(value) { this.micId=value; localStorage.setItem('epsilon-mic',value) }
  prepareInput() {
    requireMic()
    if (!this.unlock() || !this.ctx.audioWorklet?.addModule || typeof AudioWorkletNode!=='function')
      throw Error('Microphone input is unavailable in this browser. Use text on this connection.')
  }
  async devices(signal=new AbortController().signal, selected='') {
    this.prepareInput()
    const stream=await captureMedia({audio:selected?{deviceId:{exact:selected}}:true},signal)
    try {
      // Some browsers expose labels only while the grant is active.
      return (await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audioinput')
    }finally{stream.getTracks().forEach(t=>t.stop())}
  }
  async capture(consume,input=this.micId) {
    this.prepareInput()
    if (this.stream || this.acquiring) throw Error('The microphone is already in use.')
    this.acquiring=true
    const controller=this.captureRequest=new AbortController()
    const generation=this.captureEpoch || 0
    try {
      this.worklet ||= this.ctx.audioWorklet.addModule('/mic.js')
      await this.worklet
      const stream=await captureMedia({audio:{echoCancellation:true,noiseSuppression:true,
        ...(input && {deviceId:{exact:input}})}},controller.signal)
      if (generation!==(this.captureEpoch||0)) {
        stream.getTracks().forEach(t=>t.stop())
        throw Error('Capture cancelled.')
      }
      this.stream=stream
      this.source=this.ctx.createMediaStreamSource(stream)
      this.processor=new AudioWorkletNode(this.ctx,'radio-input')
      this.source.connect(this.processor).connect(this.ctx.destination)
      this.processor.port.onmessage=({data})=>consume(data)
    } catch (e) { this.stop(); throw e }
    finally { this.acquiring=false;this.captureRequest=null }
  }
  stop() {
    this.captureRequest?.abort()
    this.endCollection?.()
    this.captureEpoch=(this.captureEpoch||0)+1
    this.live=false
    this.confirmed=false
    this.listening=false
    this.forwarding=false
    this.stream?.getTracks().forEach(t=>t.stop())
    this.stream=null
    this.source?.disconnect()
    this.processor?.disconnect()
    this.processor?.port.close()
  }
  revokeSharing() {
    this.shareEpoch++
    this.roomEpoch++
    this.armed=this.roomArmed=this.recordedRoom=false
    this.sharedInputs=[]
    this.updateRecorder(null)
    this.finish?.('')
    this.stop()
  }
  setInput(value) {
    if(this.atlantis){
      this.radioInput=value==='device'?'device':'host'
      return
    }
    this.inputSource=value
    localStorage.setItem('epsilon-input',value)
  }
  get tvMic(){return this.hostAvailable && (this.atlantis?this.radioInput:this.inputSource)!=='device'}
  get hostIndex(){return !this.atlantis&&this.inputSource.startsWith('host-') ? Number(this.inputSource.slice(5)) : -1}
  hostDevice(index) {
    if (!this.tv || !this.armed) throw Error('Host mic access is off.')
    if(this.atlantis)return this.selectedMic
    if (index===-1 || index===undefined) return this.micId
    if (!Number.isInteger(index) || !this.sharedInputs?.[index]) throw Error('Host mic no longer available.')
    return this.sharedInputs[index].deviceId
  }
  async armTVMic(enabled) {
    if (!this.tv) return
    const epoch=++this.shareEpoch
    if (enabled) {
      const requested=this.atlantis?this.micId:''
      const inputs=await this.devices(undefined,requested)
      if (epoch!==this.shareEpoch)return
      if(this.atlantis){
        const chosen=requested?inputs.find(d=>d.deviceId===requested):inputs[0]
        if(!chosen?.deviceId)
          throw Error('Microphone unavailable. Choose a connected input or use the Comms device.')
        // Chromium exposes aliases as well as the real microphone. Bind
        // sharing to the physical input when the browser identifies it.
        const alias=['default','communications'].includes(chosen.deviceId)
        const actual=alias&&chosen.groupId&&inputs.find(d=>d.deviceId&&d.groupId===chosen.groupId&&
          !['default','communications'].includes(d.deviceId))
        this.selectedMic=actual?.deviceId||chosen.deviceId
        this.sharedInputs=[]
      }else this.sharedInputs=inputs.slice(0,16)
    }
    else {
      this.clearTVMic()
    }
    this.armed=enabled
    this.send({type:'armTV',enabled,inputs:this.sharedInputs.map((d,i)=>d.label||'Mic '+(i+1))})
  }
  clearTVMic(){
    this.shareEpoch++
    this.armed=false
    this.selectedMic=''
    this.sharedInputs=[]
    this.stop()
  }
  async captureForTV(input) {
    await this.capture(chunk=>{
      if (!this.armed) return
      this.forwarding=true
      this.send(chunk.buffer)
    },this.hostDevice(input))
  }
  async dictateForTV({id,input}) {
    const epoch=this.shareEpoch
    let mirrored=false
    const data=await this.collect(this.hostDevice(input),()=>{
      if(this.atlantis)this.send({type:'hostListening',id})
      mirrored=sameInput(this.stream?.getAudioTracks()[0],this.roomInput?.stream?.getAudioTracks()[0])
    })
    if (this.armed && epoch===this.shareEpoch) this.send({type:'hostDictation',id,data,mirrored})
  }
  async armRoom(enabled) {
    if (!this.tv) return
    const epoch=++this.roomEpoch
    if (enabled) {
      this.prepareInput()
      const stream=await navigator.mediaDevices.getUserMedia({audio:this.micId?{deviceId:{exact:this.micId}}:true})
      stream.getTracks().forEach(t=>t.stop())
      if (epoch!==this.roomEpoch || this.latestState?.replay || this.latestState?.status==='ended')return
    }
    this.roomArmed=enabled
    this.updateRecorder(this.latestState)
  }
  updateRecorder(state) {
    if (state?.replay || state?.status==='ended' || (state?.status==='lobby' && this.latestState?.game))
      this.roomEpoch++
    this.latestState=state
    if (!this.tv) return
    const active=this.roomArmed && state?.status==='running' && state.recording && !state.replay
    if (!active) {
      if (this.roomInput) {
        this.roomInput.stop()
        this.roomInput.ctx?.close().catch(()=>{})
        this.roomInput=null
        this.send({type:'roomMic',enabled:false})
      }
      if (state?.replay || state?.status==='ended' || (state?.status==='lobby' && this.recordedRoom)) {
        this.recordedRoom=this.roomArmed=false
      }
      return
    }
    if (this.roomInput) return
    const input=this.roomInput=new Radio(this.send,this.onError,()=>{})
    this.recordedRoom=true
    input.capture(chunk=>{
      if (!this.roomArmed || this.roomInput!==input) return
      if (this.forwarding && sameInput(this.stream?.getAudioTracks()[0],input.stream?.getAudioTracks()[0])) return
      const frame=new Uint8Array(1+chunk.byteLength)
      frame[0]=1
      frame.set(new Uint8Array(chunk.buffer),1)
      this.send(frame.buffer)
    },this.micId).then(()=>{
      if (this.roomInput===input) this.send({type:'roomMic',enabled:true})
    }).catch(error=>{
      if (this.roomInput!==input) return
      this.roomArmed=false
      this.updateRecorder(state)
      this.onError(error.message)
    })
  }
  async toggleLive() {
    if (this.live) { this.send({type:'liveStop'}); this.stop(); return }
    if (!this.tvMic) await this.capture(chunk=>{ if (this.live) this.send(chunk.buffer) })
    this.live=true
    this.send({type:'liveStart',tvMic:this.tvMic,input:this.hostIndex})
  }
  async collect(input,onStart) {
    const chunks=[]
    // A worklet packet is 50 ms. Keep brief pauses, then let go of the
    // microphone automatically. Always keep the 6.5 second hard limit.
    let voiced=0,quiet=0
    await this.capture(chunk=>{
      // Rendering can delay the wall timer. Bound the clip in samples too.
      if(chunks.length>=130)return
      chunks.push(chunk)
      if(chunks.length===130)this.endCollection?.()
      if(!this.atlantis)return
      let energy=0
      for(const sample of chunk)energy+=sample*sample
      if(energy>chunk.length*350**2){voiced++;quiet=0}
      else quiet++
      if(voiced>=4&&quiet>=16)this.endCollection?.()
    },input)
    onStart?.()
    const epoch=this.captureEpoch
    this.listening=true
    await new Promise(resolve=>{
      const timer=setTimeout(resolve,6500)
      this.endCollection=()=>{clearTimeout(timer);resolve()}
    })
    this.endCollection=null
    if (!this.listening || epoch!==this.captureEpoch) return ''
    this.stop()
    return chunks.length&&(!this.atlantis||voiced>=2)?wave(chunks):''
  }
  async recordedNote(file) {
    if(!file||file.size>4*1024*1024||!this.unlock())throw Error('Choose a short audio recording under 4 MB.')
    const clip=await this.ctx.decodeAudioData(await file.arrayBuffer())
    if(clip.duration>10||!clip.duration)throw Error('Record up to ten seconds.')
    const context=new OfflineAudioContext(1,Math.ceil(24000*clip.duration),24000)
    const source=context.createBufferSource()
    source.buffer=clip
    source.connect(context.destination)
    source.start()
    const mono=(await context.startRendering()).getChannelData(0)
    return wave([Int16Array.from(mono,v=>Math.max(-1,Math.min(1,v))*32767)])
  }
  async dictate(file,onPhase) {
    if (this.live) throw Error('End the live link before dictating a message.')
    const session=this.hailSession,tvMic=!file&&this.tvMic
    if(this.atlantis&&!file&&!tvMic)this.send({type:'startDeviceDictation',session})
    const data=tvMic ? undefined : file?await this.recordedNote(file):await this.collect(this.micId,()=>onPhase?.('listening'))
    if(file)await this.waitForComms?.(session)
    if(this.hailSession!==session)return ''
    if (!tvMic && !data)throw Error('No speech detected. Try again or type your message.')
    return new Promise((resolve,reject)=>{
      this.dictationPhase=onPhase
      const timeout=setTimeout(()=>{ this.finish=null;this.dictationPhase=null;reject(Error('Transcription timed out.')) },this.atlantis?57000:31000)
      this.finish=text=>{clearTimeout(timeout);this.finish=null;this.dictationPhase=null;resolve(text)}
      this.send({type:'dictate',tvMic,input:this.hostIndex,data,session})
    })
  }
}
