import { ThreatMusic } from './threat-music.js'
import { audioLevel } from './audio-settings.js'

// The native main screen chooses music/{ambient,combat}/*.ogg. Keep the
// entire resource catalogue out of the station bundles. A test compares
// these two short lists against the files in the installed and web packs.
export const playlists = {
  ambient:['GalacticTemple','Nebulous_0','OutThere','Please, answer me my friend','spacelifeNo14_0'],
  combat:['Dream Raid','Imminent Threat','Recall of the Shadows_0','Thrust Sequence','neocrey - Last Cyber Dance']
}
for (const [mode,list] of Object.entries(playlists))
  playlists[mode]=list.map(title=>'music/'+mode+'/'+title+'.ogg')

export function resourceURL(path) {
  return '/classic/resources/'+path.split('/').map(encodeURIComponent).join('/')
}

// Decode through Web Audio. An HTML player started asynchronously from a
// worker update would need a second autoplay permission on some displays.
export async function decodeResource(decoder,path,signal) {
  const response=await fetch(resourceURL(path),{signal})
  if (!response.ok) throw Error('Unavailable audio resource')
  const data=await response.arrayBuffer()
  signal?.throwIfAborted?.()
  return decoder.decodeAudioData(data)
}

const fadeTime=1.2
function silence(track,now,fade=0) {
  if (!track?.source) return
  const {source,gain}=track
  source.onended=null
  if (fade) {
    gain.gain.cancelScheduledValues(now)
    gain.gain.setValueAtTime(gain.gain.value,now)
    gain.gain.linearRampToValueAtTime(0,now+fade)
  }
  source.stop(now+fade)
  track.source=null
  return source
}

export class Music {
  constructor(ctx,master) {
    this.ctx=ctx
    this.bus=ctx.createGain()
    this.bus.connect(master)
    this.threat=new ThreatMusic()
    this.bags={}
    this.failed=new Set()
    this.playing=false
    // Long stereo tracks do not need a 96 kHz hardware sample rate.
    // A single resampling decoder keeps only the playing track plus the
    // incoming track during a transition. The audio device performs mixing.
    const Decoder=globalThis.OfflineAudioContext ?? globalThis.webkitOfflineAudioContext
    try { this.decoder=Decoder ? new Decoder(2,1,32000) : ctx }
    catch { this.decoder=ctx }
  }

  nextFile(mode) {
    let bag=this.bags[mode]
    if (!bag?.length) {
      bag=this.bags[mode]=playlists[mode].filter(file=>!this.failed.has(file))
      for (let i=bag.length-1;i>0;i--) {
        const j=Math.floor(Math.random()*(i+1))
        ;[bag[i],bag[j]]=[bag[j],bag[i]]
      }
      if (bag.length>1 && bag.at(-1)===this.lastFile) bag.unshift(bag.pop())
    }
    return bag.pop()
  }

  cancelLoad() {
    this.pending?.abort()
    this.pending=null
  }

  async transition(mode) {
    if (!this.playing || this.pending || this.ctx.currentTime<this.retryAt) return
    if (this.track?.mode===mode) {
      if (!this.track.source) this.start(this.track)
      return
    }
    const job=this.pending=new AbortController()
    // A bad download should advance to a different track, never spin on
    // the same resource every snapshot when a TV loses its connection.
    try {
      while (this.pending===job) {
        const file=this.nextFile(mode)
        if (!file) {
          this.retryAt=this.ctx.currentTime+30
          this.failed.clear()
          return
        }
        let buffer
        try { buffer=await decodeResource(this.decoder,file,job.signal) }
        catch {
          if (job.signal.aborted) return
          this.failed.add(file)
          continue
        }
        if (this.pending!==job || !this.playing || document.hidden || this.ctx.state!=='running') return
        this.start({file,mode,buffer,offset:0})
        return
      }
    } finally {
      if (this.pending===job) this.pending=null
    }
  }

  start(track) {
    const {ctx}=this, now=ctx.currentTime
    const source=ctx.createBufferSource(), gain=ctx.createGain()
    const previous=this.track
    source.buffer=track.buffer
    source.connect(gain).connect(this.bus)
    gain.gain.setValueAtTime(0,now)
    gain.gain.linearRampToValueAtTime(1,now+(previous?.source?fadeTime:.35))
    if (previous!==track) {
      this.fading?.stop()
      const fading=this.fading=silence(previous,now,fadeTime)
      if (fading) fading.onended=()=>{ if (this.fading===fading) this.fading=null }
    }
    this.track=track
    this.lastFile=track.file
    track.source=source
    track.gain=gain
    track.started=now
    source.onended=()=>{
      if (this.track!==track || source!==track.source) return
      this.track=null
      if (this.playing) void this.transition(this.mode)
    }
    source.start(now,track.offset)
  }

  pause() {
    this.playing=false
    this.fading?.stop()
    this.fading=null
    this.cancelLoad()
    const track=this.track
    if (track?.source) {
      const now=this.ctx.currentTime
      track.offset=(track.offset+now-track.started)%track.buffer.duration
      silence(track,now)
    }
  }

  stop() {
    this.pause()
    this.track=null
    this.threat.reset()
    this.revision=this.mode=this.level=undefined
    this.retryAt=0
    this.failed.clear()
  }

  update(state,{speaking=false,alarm=false,scriptMusic=false}={}) {
    if (!state.game || !['running','paused'].includes(state.status)) return this.stop()
    if (this.revision!==state.replay?.revision || state.game.time<this.threat.time) this.stop()
    this.revision=state.replay?.revision
    const mode=this.threat.update(state.game)
    if (mode!==this.mode) {
      this.cancelLoad()
      this.mode=mode
      this.retryAt=0
    }
    const level=audioLevel(state.settings,'musicVolume')
    if (!level || document.hidden || this.ctx.state!=='running' || state.status!=='running' ||
        state.replay?.hold || scriptMusic) return this.pause()
    const target=level*(speaking ? .24 : alarm ? .55 : 1)
    if (this.level!==target) {
      this.bus.gain.setTargetAtTime(target,this.ctx.currentTime,this.level==null ? .01 : target<this.level ? .06 : .45)
      this.level=target
    }
    this.playing=true
    if (this.track?.mode!==mode || !this.track?.source) void this.transition(mode)
  }
}
