import {shipDestroyed} from './ship-loss.js'
import {missionEffects} from './mission-effects.js'
import {effectName} from './mission-audio.js'
import {decodeResource} from './music.js'

// Uses the TV's existing, user-unlocked context and volume. Only names
// selected from the bundled sound set can be requested by a scenario.
const launches = {torpedo:'rlaunch',homing:'rlaunch',nuke:'rlaunch',emp:'rlaunch',mine:'missile_launch',hvli:'hvli_fire'}

function impulse(ship) {
  const engine = ship.classicSystems?.impulse
  if (!engine) {
    const system=ship.systems?.engines
    if (!system || ship.classicType) return
    const ability=Math.min(2,Math.max(0,system.power*system.health/10000))
    if (!(ability>0)) return
    const speed=ship.impulseSpeed ?? ship.speed ?? 0
    const maximum=(speed<0 ? ship.reverseMaxSpeed : ship.impulseMaxSpeed) || 2
    const drive=Math.min(1.6,Math.abs(speed)/maximum+.46*(ship.warpLevel||0))
    return {name:'engine',level:.05*ability,rate:Math.max(.35,.7*ability,drive+.2*ability)}
  }
  const health = ship.classicSystemDamage === false ? 1 - engine.heat/100 : engine.health/100
  const available = Math.max(0,(engine.power-.75*(engine.hacked||0))/100)
  const ability = Math.min(health*available,engine.power/100)
  if (!(ability > 0)) return
  // See ImpulseSound::update. The native engine preference defaults to 50%.
  const drive = Math.abs(ship.impulseActual || 0), floor = Math.max(.1,ability)
  const fighter = ship.classicImpulseSound === 'sfx/engine_fighter.wav' ||
    (!ship.classicImpulseSound && ship.classicTemplate === 'MP52 Hornet')
  return {
    name:fighter ? 'engine_fighter' : 'engine',
    level:.05*Math.max(ability,drive*floor),
    rate:Math.max(.7*ability,drive+.2*floor)
  }
}

function cue(event,player) {
  let name, rate = 1, level = .3
  if (event.type === 'fire') {
    if (event.weapon === 'beam') {
      const power = Math.max(.5,Math.min(2,(event.damage || 6)/6))
      name = effectName(event.sound) || 'laser_fire'
      rate = 1/power + ((Number(event.id)||0)*71%101-50)/500
      level = .22*(.5+.75*power)
    } else if (Object.hasOwn(launches,event.weapon)) name = launches[event.weapon]
  } else if (event.type === 'explosion' || event.type === 'destroy') {
    name = effectName(event.sound) || (event.electrical || event.weapon === 'emp' ? 'emp_explosion' : event.weapon === 'nuke' ? 'nuke_explosion' : 'explosion')
  }
  if (!name) return
  const at = event.type === 'fire' ? event.from : event.to
  if(!at || !Number.isFinite(at.x) || !Number.isFinite(at.y))return
  const x = at.x-player.x, y = at.y-player.y, range = Math.hypot(x,y)
  // Original SfxSystem reference distance is 400 m with rolloff 0.6.
  const distance = Math.max(4,range)
  const heading = player.heading*Math.PI/180
  const pan = (x*Math.cos(heading)-y*Math.sin(heading))/distance
  level *= 4/(4+.6*(distance-4))
  if (level > .012) return {name,rate,level,pan}
}

export class FlightSound {
  constructor(ctx,master) {
    this.ctx = ctx
    this.bus = ctx.createGain()
    this.bus.connect(master)
    this.cache = new Map()
    this.scripted = new Set()
    this.active = new Set()
    this.lastAt = new Map()
    this.generation = 0
    this.lastId = -Infinity
  }

  load(name) {
    const previous=this.cache.get(name)
    if (previous) return previous
    const request=decodeResource(this.ctx,'sfx/'+name+'.wav').catch(()=>{
      // Retry transient failures later. Never spin on a missing file.
      setTimeout(()=>{
        if (this.cache.get(name)===request) this.cache.delete(name)
        if (this.drive?.name===name && !this.drive.source) this.drive=null
      },5000)
      return null
    })
    this.cache.set(name,request)
    return request
  }

  async play(effect,loop=false) {
    const {name} = effect
    const {ctx,generation} = this
    const start = ctx.currentTime
    if (!loop) {
      // Simultaneous beams in a bank share one onset. Limit stale cues
      // after a cold fetch and never queue a volley while the TV is muted.
      if (start-this.lastAt.get(name) < .04 || this.active.size >= 12) return
      this.lastAt.set(name,start)
    }
    const buffer = await this.load(name)
    if (!buffer || generation !== this.generation || ctx.state !== 'running' || document.hidden) return
    if (loop ? this.drive !== effect : ctx.currentTime-start > .45 || this.active.size >= 12) return
    const source = ctx.createBufferSource(), gain = ctx.createGain()
    source.buffer = buffer
    source.loop = loop
    source.playbackRate.value = effect.rate || 1
    gain.gain.value = effect.level
    source.connect(gain)
    if (effect.pan && ctx.createStereoPanner) {
      const panner = ctx.createStereoPanner()
      panner.pan.value = Math.max(-1,Math.min(1,effect.pan))
      gain.connect(panner).connect(this.bus)
    } else gain.connect(this.bus)
    if (loop) Object.assign(effect,{source,gain})
    else {
      this.active.add(source)
      source.onended = ()=>this.active.delete(source)
    }
    source.start()
  }

  engine(next) {
    if (this.drive?.name !== next?.name) {
      this.drive?.source?.stop()
      this.drive = next
      if (next) void this.play(next,true)
    } else if (next) {
      Object.assign(this.drive,next)
      const {source,gain} = this.drive, now = this.ctx.currentTime
      source?.playbackRate.setTargetAtTime(next.rate,now,.08)
      gain?.gain.setTargetAtTime(next.level,now,.08)
    }
  }

  update(state,duck) {
    const g = state.game
    if (!g?.player || state.replay?.hold || document.hidden || this.ctx.state !== 'running') return this.stop()
    // The last hit often changes status before the normal event pass. Cut
    // the engine and give this TV one low hull impact, even at mission end.
    // Never replay that impact on reload, seek, or returning from mute.
    if (shipDestroyed(g) && (state.status==='running' || state.status==='ended')) {
      const {id,at}=g.shipLoss
      if(this.terminal===id && this.revision===state.replay?.revision)return
      const fresh=this.ship===g.player.id && this.revision===state.replay?.revision &&
        at>=this.time && g.time-this.time<=1 && g.time-at<=.45
      this.stop()
      if (fresh) {
        this.terminal=id
        void this.play({name:'explosion',rate:.67,level:.37})
      }
      return
    }
    if (g.classicWaiting || state.status !== 'running') return this.stop()
    if (this.terminal!=null || g.time < this.time || this.revision !== state.replay?.revision || this.ship !== g.player.id) this.stop()
    const p = g.player, countdown = p.classicSelfDestruct?.countdown > 0
    if (duck !== this.duck) {
      this.bus.gain.setTargetAtTime(duck ? .24 : 1,this.ctx.currentTime,.06)
      this.duck = duck
    }
    this.engine(impulse(p))
    const first = this.time === undefined
    if (!first && this.shields !== p.shieldsUp)
      void this.play({name:p.shieldsUp ? 'shield_up' : 'shield_down',level:.35})
    if (!first && !this.countdown && countdown)
      void this.play({name:'vocal_self_destruction',level:.5})
    const current = new Set()
    for (const e of missionEffects(g)) {
      current.add(e.id)
      if (this.scripted.has(e.id) || g.time-e.time>.35) continue
      const sound=cue(e,p)
      if (sound) void this.play(sound)
    }
    this.scripted = current
    for (const event of g.events||[]) {
      if (event.id <= this.lastId) continue
      this.lastId = event.id
      if (first || g.time-event.time > .35) continue
      const sound = cue(event,p)
      if (sound) void this.play(sound)
    }
    this.time = g.time
    this.ship = p.id
    this.revision = state.replay?.revision
    this.shields = p.shieldsUp
    this.countdown = countdown
  }

  stop() {
    if (this.time === undefined && this.terminal==null) return
    this.terminal=undefined
    this.generation++
    this.time = undefined
    this.lastId = -Infinity
    this.scripted.clear()
    this.engine(null)
    for (const source of this.active) source.stop()
    this.active.clear()
    this.lastAt.clear()
  }
}
