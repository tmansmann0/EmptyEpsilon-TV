import {missionEffects} from './mission-effects.js'

// Uses the TV's existing, user-unlocked context and volume. Only names
// selected from the bundled sound set can be requested by a scenario.
const launches = {homing:'rlaunch',nuke:'rlaunch',emp:'rlaunch',mine:'missile_launch',hvli:'hvli_fire'}
const effectName = file => /^sfx\/(button|emp_explosion|engine|engine_fighter|explosion|hvli_fire|laser|laser_fire|missile_launch|nuke_explosion|rlaunch|shield_down|shield_up|vocal_self_destruction)\.wav$/.exec(file)?.[1]
const scenarioClip = file => /^audio\/scenario\/\d{2}\/[a-zA-Z0-9_-]+(?:\.[a-zA-Z]{2})?\.ogg$/.test(file)

function impulse(ship) {
  const engine = ship.classicSystems?.impulse
  if (!engine) return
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
    document.addEventListener('visibilitychange',()=>{ if (document.hidden) this.stop() })
    window.addEventListener('pagehide',()=>this.stop())
    ctx.addEventListener('statechange',()=>{ if (ctx.state !== 'running') this.stop() })
  }

  load(name) {
    if (!this.cache.has(name)) {
      const clip = scenarioClip(name)
      const path = clip ? name : 'sfx/'+name+'.wav'
      const request = fetch('/classic/resources/'+path)
        .then(r=>{ if (r.ok) return r.arrayBuffer() })
        .then(data=>data && this.ctx.decodeAudioData(data))
        .catch(()=>null)
      // Narrative Ogg clips can be long and seldom repeat. Keep only
      // the short shared SFX resident across missions.
      if (clip) return request
      this.cache.set(name,request)
    }
    return this.cache.get(name)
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
    if (loop ? this.drive !== effect : ctx.currentTime-start > (scenarioClip(name)?5:.45) || this.active.size >= 12) return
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
    if (!g?.classic || state.status !== 'running' || state.replay?.hold ||
        document.hidden || this.ctx.state !== 'running') return this.stop()
    if (g.time < this.time || this.revision !== state.replay?.revision || this.ship !== g.player.id) this.stop()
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
    const requested = g.classicSound
    if (requested && requested.at!==this.cueTime && g.time-requested.at<.45) {
      this.cueTime=requested.at
      const name=effectName(requested.file) || (scenarioClip(requested.file) && requested.file)
      if (name) void this.play({name,level:.54})
    }
    const current = new Set()
    for (const e of missionEffects(g)) {
      current.add(e.id)
      if (this.scripted.has(e.id) || g.time-e.time>.35) continue
      const sound=cue(e,p)
      if (sound) void this.play(sound)
    }
    this.scripted = current
    for (const event of g.events) {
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
    if (this.time === undefined) return
    this.generation++
    this.time = undefined
    this.lastId = -Infinity
    this.scripted.clear()
    this.cueTime = undefined
    this.engine(null)
    for (const source of this.active) source.stop()
    this.active.clear()
    this.lastAt.clear()
  }
}
