import { audioLevel } from './audio-settings.js'
import { decodeResource, playlists } from './music.js'

// Scripts name resources, never URLs. Keep the name checks identical for
// local games, the browser TV and the older single-cue replay format.
export const effectName = file => /^sfx\/(button|emp_explosion|engine|engine_fighter|explosion|hvli_fire|laser|laser_fire|missile_launch|nuke_explosion|rlaunch|shield_down|shield_up|vocal_self_destruction)\.wav$/.exec(file)?.[1]
const musicFiles=new Set(Object.values(playlists).flat())
export function cueType(file) {
  if (typeof file!=='string' || file.length>180) return
  if (musicFiles.has(file)) return 'music'
  if (effectName(file) || /^audio\/scenario\/58\/sa_58_(?:goBeep|beep)\.ogg$/.test(file)) return 'effect'
  if (/^audio\/scenario\/\d{2}\/[a-zA-Z0-9_-]+(?:\.[a-zA-Z]{2})?\.ogg$/.test(file)) return 'voice'
}

// Keep script requests separate from the 3D weapon budget. A bank of lasers
// must never steal a line of mission dialogue. Dispatches are serialized,
// while beeps and sound effects can play immediately over speech.
export class MissionAudio {
  constructor(ctx,master) {
    this.ctx=ctx
    this.bus=ctx.createGain()
    this.bus.connect(master)
    this.effects=new Set()
    this.queue=[]
    this.lastId=0
  }
  get speaking() { return this.current?.type==='voice' }
  get music() { return this.current?.type==='music' }

  update(state,enabled=true) {
    const game=state.game
    if (!game?.classic || state.status==='lobby') return this.reset()
    const seek=this.time!=null && (game.time<this.time || this.revision!==state.replay?.revision)
    if (seek) this.reset()
    const visible=enabled && !document.hidden && this.ctx.state==='running'
    const level=audioLevel(state.settings,'missionVolume')
    const held=state.status==='paused' || !!state.replay?.hold
    const active=visible && level>0 && ['running','ended','paused'].includes(state.status)
    if (!active) this.stop()
    else if (held) this.pause()
    if (this.level!==level) {
      this.bus.gain.setTargetAtTime(level,this.ctx.currentTime,.015)
      this.level=level
    }
    this.held=held
    const fresh=this.time==null
    const cues=game.classicSoundCues ?? (game.classicSound ? [game.classicSound] : [])
    for (const cue of cues) {
      if (cue.id!=null) {
        if (cue.id<=this.lastId) continue
        this.lastId=cue.id
      } else {
        if (this.lastAt===cue.at && this.lastFile===cue.file) continue
        this.lastAt=cue.at
        this.lastFile=cue.file
      }
      // Never replay a backlog on unmute, tab return, seek or late join.
      if (!active || seek || game.time<cue.at || game.time-cue.at>(fresh?1.5:3) ||
          (fresh && state.status==='ended' && game.time>1.5)) continue
      const type=cueType(cue.file)
      if (!type) continue
      const item={file:cue.file,type,offset:0}
      if (!held && type==='effect') {
        if (this.effects.size<32) {
          this.effects.add(item)
          void this.play(item)
        }
      } else if (this.queue.length<32) this.queue.push(item)
    }
    this.time=game.time
    this.revision=state.replay?.revision
    if (active && !held) this.advance()
  }

  advance() {
    if (this.held || this.current || !this.queue.length) return
    this.current=this.queue.shift()
    void this.play(this.current)
  }

  async play(item) {
    const {ctx}=this, job=item.job=new AbortController()
    const finish=()=>{
      if (item.job!==job) return
      this.effects.delete(item)
      if (this.current===item) {
        this.current=null
        this.advance()
      }
    }
    try {
      const buffer=item.buffer ?? await decodeResource(ctx,item.file,job.signal)
      if (item.job!==job || job.signal.aborted) return
      if (document.hidden || ctx.state!=='running' || this.held || item.offset>=buffer.duration) return finish()
      const source=ctx.createBufferSource(), gain=ctx.createGain()
      source.buffer=buffer
      source.onended=finish
      gain.gain.value=item.type==='voice' ? .78 : item.type==='music' ? .47 : .54
      source.connect(gain).connect(this.bus)
      item.source=source
      item.buffer=buffer
      item.started=ctx.currentTime
      source.start(0,item.offset)
    } catch { finish() }
  }

  cancel(item) {
    item.job?.abort()
    item.job=null
    if (item.source) {
      item.source.onended=null
      item.source.stop()
      item.source=null
    }
  }

  pause() {
    for (const item of this.effects) this.cancel(item)
    this.effects.clear()
    if (this.current) {
      const item=this.current
      if (item.source) item.offset+=Math.max(0,this.ctx.currentTime-item.started)
      this.cancel(item)
      this.current=null
      this.queue.unshift(item)
    }
    this.held=true
  }

  stop() {
    this.pause()
    this.queue.length=0
  }

  reset() {
    this.stop()
    this.lastId=0
    this.time=this.revision=this.lastAt=this.lastFile=undefined
  }
}
