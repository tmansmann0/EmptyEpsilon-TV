import {AlertSound} from './klaxon.js'

function requireMic() {
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia)
    throw Error('Microphone access requires HTTPS or localhost. Use text on this connection.')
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
    this.playing=new Set()
    this.volume=0.75
    this.next=0
    this.generation=0
  }
  unlock() {
    if (!this.ctx) {
      this.ctx=new AudioContext()
      this.gain=this.ctx.createGain()
      this.meter=this.ctx.createAnalyser()
      this.meter.fftSize=2048
      this.master=this.ctx.createGain()
      this.gain.connect(this.meter).connect(this.master).connect(this.ctx.destination)
      if (this.tv) this.alert=new AlertSound(this.ctx,this.master)
      this.setVolume(this.volume)
    }
    if (this.ctx.state!=='running') this.ctx.resume().catch(()=>{})
  }
  setVolume(level) {
    this.volume=level
    if (this.master) this.master.gain.value=this.muted?0:level
  }
  updateTV(state) {
    const game=state.status==='running' && state.settings.klaxon ? state.game : null
    if (game?.alert==='red' && !this.ctx) this.unlock()
    this.alert?.update(game,this.playing.size>0 || !!game?.hail?.onScreen)
  }
  mute(value) { this.muted=value; this.setVolume(this.volume) }
  silence() {
    this.generation++
    for (const src of this.playing) src.stop()
    this.playing.clear()
    this.next=0
  }
  async play(packet) {
    this.unlock()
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
    const start=Math.max(this.next,ctx.currentTime+0.015)
    if (packet.type==='pcm' && start-ctx.currentTime>2) return
    src.start(start)
    this.next=start+buffer.duration
    src.onended=()=>this.playing.delete(src)
    this.playing.add(src)
    if (!this.frame) this.measure()
  }
  measure() {
    const samples=new Float32Array(this.meter.fftSize)
    const draw=()=>{
      this.meter.getFloatTimeDomainData(samples)
      this.onAudio(this.playing.size ? samples : null)
      this.frame=this.playing.size?requestAnimationFrame(draw):null
    }
    draw()
  }
  setMic(value) { this.micId=value; localStorage.setItem('epsilon-mic',value) }
  async devices() {
    requireMic()
    const stream=await navigator.mediaDevices.getUserMedia({audio:true})
    stream.getTracks().forEach(t=>t.stop())
    return (await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audioinput')
  }
  async capture(consume) {
    requireMic()
    if (this.stream || this.acquiring) throw Error('The microphone is already in use.')
    this.unlock()
    this.acquiring=true
    const generation=this.captureEpoch || 0
    try {
      this.worklet ||= this.ctx.audioWorklet.addModule('/mic.js')
      await this.worklet
      const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,
        ...(this.micId && {deviceId:{exact:this.micId}})}})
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
    finally { this.acquiring=false }
  }
  stop() {
    this.captureEpoch=(this.captureEpoch||0)+1
    this.live=false
    this.confirmed=false
    this.listening=false
    this.stream?.getTracks().forEach(t=>t.stop())
    this.stream=null
    this.source?.disconnect()
    this.processor?.disconnect()
    this.processor?.port.close()
  }
  async armTVMic(enabled) {
    if (!this.tv) return
    if (enabled) {
      requireMic()
      const stream=await navigator.mediaDevices.getUserMedia({audio:this.micId?{deviceId:{exact:this.micId}}:true})
      stream.getTracks().forEach(track=>track.stop())
    } else this.stop()
    this.armed=enabled
    this.send({type:'armTV',enabled})
  }
  async captureForTV() {
    await this.capture(chunk=>{ if (this.armed) this.send(chunk.buffer) })
  }
  async toggleLive() {
    if (this.live) { this.send({type:'liveStop'}); this.stop(); return }
    if (!this.tvMic) await this.capture(chunk=>{ if (this.live) this.send(chunk.buffer) })
    this.live=true
    this.send({type:'liveStart',tvMic:this.tvMic})
  }
  async dictate() {
    const chunks=[]
    await this.capture(chunk=>chunks.push(chunk))
    this.listening=true
    await new Promise(resolve=>setTimeout(resolve,6500))
    if (!this.listening) return ''
    this.stop()
    return new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>{ this.finish=null; reject(Error('Transcription timed out.')) },23000)
      this.finish=text=>{ clearTimeout(timeout); this.finish=null; resolve(text) }
      this.send({type:'dictate',data:wave(chunks)})
    })
  }
}
