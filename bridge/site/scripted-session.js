import { audioDefaults, configureAudio } from '../client/audio-settings.js'
import { crewRoleChangeError } from '../client/crew-settings.js'
import { graphicsDefaults, graphicsValidators, configureGraphics } from '../client/graphics-settings.js'
import { maxChartZoom, radarView, defaultProjectionStyle, validProjectionStyle } from '../client/main-screen.js'
import { classicBridge, classicPlayerShips, primaryClassicShip } from '../server/sim/classic-crews.js'
import { primaryRadio } from '../server/radio-lines.js'
import { qwenCaller } from '../server/sim/qwen-cast.js'
import { missionCommand } from '../server/sim/mission-commands.js'
import { fleetLobby,prepareFleet } from '../server/sim/fleet-lobby.js'
import { Engine } from '../server/engine.js'
import { defaultMission } from '../client/mission-catalog.js'
import tutorial from '../scenarios/tutorial.js'
import dawn from '../scenarios/dawn.js'
import { recordings } from '../scenarios/recordings.js'
import { distress, distressLine } from '../scenarios/impact.js'
import { specialVoices } from '../client/peoples/catalog.js'
import { voiceOptions } from '../client/npc.js'
import { classicConsolePanels } from '../client/classic-roles.js'
import { explosionStyles, shieldStyles } from '../client/combat-styles.js'
import { KINDS, MODELS, ORDERS, RELATIONS, SYSTEMS } from '../server/sim/rules.js'

const missions = [tutorial, dawn]
const roles = ['captain', 'helm', 'weapons', 'engineering', 'science', 'comms']
const controllerActions = {
  course:'helm', throttle:'helm', warp:'helm', deckLift:'helm', boost:'helm', strafe:'helm', maneuver:'helm', dock:'helm', undock:'helm',
  missileAim:'weapons', target:'weapons', fire:'weapons', shields:'weapons', fireTube:'weapons', loadTube:'weapons',
}
const capabilities = ['gm', 'ships', 'duplex', 'voice', 'text']
const catalogue = missions.map(({ id, title, duration, description, ai }) => ({
  id, title, duration, description,
  ai: Object.fromEntries(capabilities.map(key => [key, Boolean(ai[key])])),
}))

const bank = new Map(Object.entries(recordings).flatMap(([voice, lines]) =>
  Object.entries(lines).map(([cue, line]) => [voice + '|' + line, '/assets/voice/' + voice + '-' + cue + '.mp3'])))
for (const voice of [...voiceOptions,...specialVoices]) bank.set(voice.id + '|' + voice.greeting, voice.sample)
for (const [speaker, variants] of Object.entries(distress)) {
  for (const [blame, line] of Object.entries(variants)) {
    bank.set(speaker + '|' + line, '/assets/voice/' + speaker + '-' + blame + '.mp3')
  }
}

const checkpointVersion = 1
const record = value => value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype
const text = value => typeof value === 'string'
const number = Number.isFinite
const integer = value => Number.isSafeInteger(value) && value >= 0
const boolean = value => typeof value === 'boolean'
const id = value => text(value) && /^[a-zA-Z0-9_-]{1,80}$/.test(value)
const oneOf = values => value => values.includes(value)
const nullable = valid => value => value === null || valid(value)
const optional = valid => value => value === undefined || valid(value)
const list = (valid, limit = 128) => value => Array.isArray(value) && value.length <= limit && value.every(valid)
const styleOverrides = {
  shieldStyle: optional(oneOf(['auto',...shieldStyles])),
  explosionStyle: optional(oneOf(['auto',...explosionStyles])),
}

// These checkpoints are JSON data from the current browser tab. Limit their
// structure, and reject special keys before assigning any engine properties.
function plainData(value, depth = 0) {
  if (value === null || boolean(value) || number(value)) return true
  if (text(value)) return value.length <= 5000
  if (depth >= 20) return false
  if (Array.isArray(value)) return value.length <= 1024 && Object.keys(value).length === value.length &&
    value.every(item => plainData(item, depth + 1))
  if (!record(value)) return false
  const entries = Object.entries(value)
  return entries.length <= 128 && entries.every(([key, item]) =>
    !['__proto__', 'constructor', 'prototype'].includes(key) && plainData(item, depth + 1))
}

function shape(value, example) {
  if (typeof example === 'function') return example(value)
  if (example === null) return value === null
  if (Array.isArray(example)) return Array.isArray(value)
  if (record(example)) return record(value) && Object.entries(example).every(([key, entry]) => shape(value[key], entry))
  return typeof value === typeof example
}

const matches = example => value => shape(value, example)
const logEntry = matches({time:number, text, id:optional(integer), category:optional(oneOf(['ship','comms','ai'])),
  direction:optional(oneOf(['in','out'])), speaker:optional(text), channel:optional(text), source:optional(text)})
const logBooks = optional(list(matches({shipId:id, pages:list(list(logEntry,64),512), chars:integer}),128))
const optionShape = matches({ id, label: text })
const position = { x: number, y: number }
const endpoint = matches({ id, ...position })
const attribution = matches({ id, player: boolean, sameFaction: boolean })
const impact = matches({
  id: integer, time: number, weapon: text, from: endpoint, to: endpoint, attacker: attribution,
  hull: number, shields: number, damage: number, absorbed: number, hullDamage: number, heading: number,
  shieldStyle: optional(oneOf(shieldStyles)), shieldCharge: optional(value => number(value) && value >= 0 && value <= 1),
})
const event = value => shape(value, { id: integer, time: number, from: endpoint, to: endpoint, weapon: value?.type==='collision'?optional(text):text,
  explosionStyle: optional(oneOf(explosionStyles)) }) &&
  ['fire', 'impact', 'destroy', 'collision'].includes(value.type) && (value.type !== 'impact' || impact(value))

function hailShape(hail) {
  if (!shape(hail, {
    id, session: integer, name: text, portrait: nullable(text), voice: nullable(text),
    ringing: boolean, onScreen: boolean, generic: boolean,
    lines: list(matches({ speaker: text, text }), 50), options: list(optionShape),
    lastCry: optional(number), listening: optional(matches({ at: number, tone: text })),
  })) return false
  if (hail.impact && !impact(hail.impact)) return false
  return hail.delivery === undefined || shape(hail.delivery, {
    at: number,
    marks: marks => Array.isArray(marks) && marks.length > 0 && marks.every(mark =>
      Array.isArray(mark) && [3, 4].includes(mark.length) && number(mark[0]) && text(mark[1]) && number(mark[2]) &&
      (mark.length === 3 || text(mark[3]))),
  })
}

const objectShape = matches({
  id, ...position, name: text, kind: oneOf(KINDS), model: oneOf(MODELS),
  faction: text, relation: oneOf(RELATIONS), description: text,
  heading: number, hull: number, shields: number, scanned: boolean, beamFrequency: number, shieldFrequency: number,
  ...styleOverrides, shieldsUp: optional(boolean), shieldChangedAt: optional(number),
  order: optional(oneOf(ORDERS)), target: optional(id), speed: optional(number), aggression: optional(number),
  damage: optional(number), fireRange: optional(number), scanRate: optional(number), shieldRegen: optional(number),
  portrait: optional(text), voice: optional(text), greeting: optional(text),
})
const zoneShape = matches({
  damage: number, previous: number, seed: number, bearing: number, at: number, id: integer,
  glassDamage: optional(number), healingAt: optional(number), healAmount: optional(number),
  glassBase: optional(number), serviceAt: optional(number),
  previousRadius: optional(number), repairs: optional(list(matches({ at: number, level: number, heat: number }))),
})
const bankShape = matches({
  damage: number, trips: list(matches({ at: number, id: integer, openedAt: number, closedAt: optional(number), heat: optional(number) }), 3),
})
const recordOf = valid => value => record(value) && Object.values(value).every(valid)
const runtimeShape = matches({
  cooldown: number, maxShields: number, lastHit: nullable(number), crippledUntil: optional(number),
  retreatAt: optional(number), departAt: optional(number),
})
const projectileShape = matches({
  fromId: id, toId: id, weapon: oneOf(['torpedo']), damage: number,
  origin: matches({ id, ...position, attacker: attribution }), emp: boolean, delay: number,
})

function stateShape(state, initial, allowEnded) {
  // Fields present in the engine's initial state stay required. Validate the
  // variable-length collections and nullable fields against their live types.
  const player = {
    ...initial.player,
    ...styleOverrides,
    destination: nullable(id), repairing: nullable(oneOf(SYSTEMS)), docked: nullable(id),
    ammo: oneOf(['homing', 'emp', 'heavy']), subsystem: oneOf(['hull', 'engines', 'weapons']),
    shieldStrainAt: optional(number), shieldChangedAt: optional(number),
  }
  if (!shape(state, {
    ...initial, time: value => number(value) && value >= 0, player,
    outcome: allowEnded ? nullable(matches({ title: text, text, success: boolean })) : null,
    objects: list(objectShape), target: nullable(id), camera: optional(nullable(oneOf(['bridge','chase']))),
    chartZoom: optional(zooms => record(zooms) && Object.entries(zooms).every(([view,z]) =>
      radarView(view) && number(z) && z>=1 && z<=maxChartZoom)),
    scan: nullable(matches({ id, progress: number, band: number })), hail: nullable(hailShape),
    choices: list(optionShape), probes: list(matches({ id, ...position, remaining: number })),
    waypoints: list(matches({ id, name: text, ...position }), 9),
    log: list(logEntry,80), logBefore:optional(boolean), events: list(event, 90),
    damageZones: recordOf(zoneShape),
  })) return false
  if (state.panelBanks !== undefined && !recordOf(bankShape)(state.panelBanks)) return false
  if (Object.keys(state.player.systems).length !== SYSTEMS.length) return false
  if (state.objects.some(object => object.id === 'player')) return false
  return new Set(state.objects.map(object => object.id)).size === state.objects.length
}

function storyShape(story, initial, mission) {
  if (mission === tutorial.id) return shape(story, {
    lesson: oneOf(['bridge', 'helm', 'survey', 'weapons', 'integrated', 'ready']),
    completed: list(text), skipped: integer,
  })
  const index = oneOf([0, 1, 2])
  if (!shape(story, {
    ...initial, act: oneOf(['arrival', 'investigation', 'collector', 'escort', 'hearing', 'finale']),
    evidence: list(id), contacts: list(id), tuned: list(id), isolated: list(id), destroyed: list(id),
    clampCut: list(id), permissions: list(id), milestones: list(number), escaped: list(index, 3),
    collected: index, leg: index, duration: value => number(value) && value > 0,
    finalChoice: nullable(oneOf(['public', 'protected', 'force', 'bargain', 'abstain'])),
    stance: oneOf(['investigate', 'protect', 'negotiate']), mode: oneOf(['tune', 'isolate']),
    activePatrol: optional(nullable(id)), attestSession: optional(nullable(integer)),
    tuningUnavailable: optional(boolean), anonymousRequested: optional(boolean), relayLost: optional(boolean),
    diplomacy: recordOf(value => boolean(value) || ['deploy', 'decline'].includes(value)),
  })) return false
  if (story.act === 'collector' && !shape(story, { calibration: number, inverted: boolean, attesting: boolean, attestProgress: number })) return false
  if (story.act === 'escort' && !shape(story, { escortProgress: number, escortReady: boolean, reefShifted: boolean })) return false
  if (story.act === 'finale') return story.finalChoice !== null &&
    (story.finalChoice === 'abstain' || shape(story, { finalHold: number, authorized: boolean }))
  return true
}

function frameShape(frame, engine, allowEnded) {
  if (!shape(frame, {
    state: state => stateShape(state, engine.state, allowEnded), story: story => storyShape(story, engine.story, engine.scenario.id),
    projectiles: list(projectileShape), eventId: integer, hailId: integer, markId: integer,
    lastPlayerHit: nullable(number), burst: nullable(matches({ vx: number, vy: number, left: number })),
    dockOffset: nullable(matches(position)), resupply: nullable(number),
  })) return false
  const objectIds = new Set(frame.state.objects.map(object => object.id))
  if (!list(entry => Array.isArray(entry) && entry.length === 2 && objectIds.has(entry[0]) && runtimeShape(entry[1]))(frame.npcs)) return false
  if (new Set(frame.npcs.map(([objectId]) => objectId)).size !== objectIds.size || frame.npcs.length !== objectIds.size) return false
  if (frame.state.player.docked && (!frame.dockOffset || frame.resupply === null)) return false
  return (!frame.state.hail || frame.state.hail.session <= frame.hailId) && frame.state.events.every(event => event.id <= frame.eventId)
}

// Classic state is loaded from the host's own transaction in IndexedDB.
// It contains mission-defined fields and arrays much larger than the TV
// tutorial, so validate its structural limits independently.
function classicCheckpoint(data, allowEnded) {
  const frame=data?.frame, game=frame?.state
  if (!game?.classic || !record(frame.story?.legacy) || !record(game.player) ||
      !number(game.time) || game.time<0 || !allowEnded && game.outcome ||
      !Array.isArray(game.objects) || game.objects.length>8192 || !game.objects.every(o=>id(o?.id)&&number(o.x)&&number(o.y)) ||
      !Array.isArray(game.legacyScenery) || game.legacyScenery.length>16384 ||
      !Array.isArray(frame.projectiles) || !Array.isArray(frame.npcs) ||
      !Array.isArray(data.classic?.lua?.tape)) return false
  const tracks=new Set(game.objects.map(o=>o.id))
  return tracks.size===game.objects.length && !tracks.has('player') &&
    frame.npcs.every(pair=>Array.isArray(pair) && tracks.has(pair[0]) && record(pair[1]))
}

// A single local crew seat can operate any of the production stations.
// The caller owns the clock, rendering and playback, so this session needs
// neither a connection nor any background timers.
export class ScriptedSession {
  constructor({ emit = () => {}, error = () => {}, clip = () => {}, silence = () => {},
    scenario, role = 'captain', name = 'Player', settings, library, handheld=false } = {}) {
    this.library = library
    this.handheld = handheld
    this.emit = emit
    this.error = error
    this.clip = clip
    this.silence = silence
    const fallback = library?.get(defaultMission) ? defaultMission : dawn.id
    this.selected = (missions.some(mission => mission.id === scenario) || library?.get(scenario)) ? scenario : fallback
    this.member = {
      id: 'local', name: typeof name === 'string' && name.trim() ? name.trim().slice(0, 20) : 'Player',
      role: roles.includes(role) ? role : 'captain', admin: true,
    }
    this.status = 'lobby'
    this.settings = {
      ai: false, gm: false, gmChat: false, ships: false, duplex: false, voice: true,
      wled: false, frame: true, projectionStyle: defaultProjectionStyle, camera: 'bridge', flightHud: false, rigged: true, tvMic: false, reduced: false, klaxon: true, lockCrewRoles: false,
      ...graphicsDefaults, ...audioDefaults, hasOpenAI: false, hasOpenRouter: false,
      hasKey: false, hasLiveKey: false, hasWled: false,
      ...(handheld&&{qwenVoice:false,controllerAssist:false}),
    }
    this.engine = null
    this.voiceLine = this.lastStrike = this.playing = null
    this.playCount = 0
    this.disposed = false
    this.started = false
    this.configure(settings)
  }

  // Follow the local console without reassigning the fleet's host ship,
  // changing its room code, or accepting an observer id from a station.
  localShipId() {
    if (!this.handheld || !this.engine?.state.classicMulticrew) return
    const seat=this.localSeat?.()
    const ship=seat && this.engine.classicCrewShip(seat)
    if (ship && ship!==this.engine.state.classicPrimaryShip) return ship
  }

  snapshot() {
    const game = this.status==='lobby'?null:this.engine?.snapshot(this.localShipId(),false,!!this.engine.state.classicMulticrew) || null
    if (game?.hail) game.hail.pending = false
    return {
      tv: false,
      ...(this.library?.public(this.selected, catalogue, this.status==='lobby') ?? {scenarios:structuredClone(catalogue)}), selected: this.selected, settings: { ...this.settings },
      status: this.status, notice: '', me: { ...this.member }, crew: [{ ...this.member }],
      room: { code: '', url: '', address: '', local: '', qr: '' },
      game, fleet:fleetLobby(this.engine,this.status==='lobby',this.roomCode), recording: false, roomMic: false, callMic: false,
    }
  }

  publish() {
    this.emit(this.snapshot())
  }

  reject(message) {
    this.error(message)
    return { ok: false, error: message }
  }

  configure(patch) {
    if (!patch || typeof patch !== 'object') return
    if (this.settings.voice && patch.voice === false && this.playing) this.stopPlayback()
    for (const key of ['voice', 'frame', 'flightHud', 'rigged', 'reduced', 'klaxon', 'lockCrewRoles']) {
      if (typeof patch[key] === 'boolean') this.settings[key] = patch[key]
    }
    if (this.handheld) {
      if (typeof patch.controllerAssist==='boolean') this.settings.controllerAssist=patch.controllerAssist
      if (typeof patch.qwenVoice==='boolean' && patch.qwenVoice!==this.settings.qwenVoice) {
        this.settings.qwenVoice=patch.qwenVoice
        if (this.engine) {
          this.stopPlayback()
          this.voiceLine=null
          this.configureQwen(this.engine)
        }
      }
    }
    if (['bridge', 'chase'].includes(patch.camera)) this.settings.camera = patch.camera
    configureGraphics(this.settings,patch)
    if (validProjectionStyle(patch.projectionStyle)) this.settings.projectionStyle = patch.projectionStyle
    configureAudio(this.settings,patch)
  }

  buildMission() {
    const scenario=missions.find(m=>m.id===this.selected)??this.library?.build(this.selected)
    if(!scenario)throw Error('Select a valid mission.')
    const engine=new Engine(scenario,{crew:this.activeSeats??this.crewRoles,multiCrew:!!this.activeSeats})
    this.configureQwen(engine)
    return engine
  }

  configureQwen(engine) {
    engine.qwenCast=this.settings.qwenVoice ? (engine.qwenAssignments??=new Map()) : null
  }

  discardFleet() {
    if(this.status!=='lobby' || !this.engine)return
    this.engine.scenario.dispose?.(this.engine)
    this.engine=null
  }

  start() {
    if (this.disposed) return { ok: false }
    if (this.status !== 'lobby') return this.reject('Return to the lobby to start a mission.')
    try {
      this.engine??=this.buildMission()
    } catch(error) { return this.reject(String(error.message).slice(0,600)) }
    this.status = 'running'
    this.started = true
    this.voiceLine = this.lastStrike = null
    this.update()
    return { ok: true }
  }

  // Mirrors the authoritative engine fields needed by the host's checkpoint
  // format, without its archive, history, or media. JSON stores the two
  // negative-infinity "never hit" timestamps as explicit null sentinels.
  checkpoint({ allowEnded = false } = {}) {
    const active = ['running', 'paused'].includes(this.status) && !this.engine.state.outcome
    if (this.disposed || (!active && !(allowEnded && this.status === 'ended'))) return null
    const { state, story, projectiles, eventId, hailId, markId, lastPlayerHit,
      burst, dockOffset, resupply, npcs } = this.engine
    return structuredClone({
      version: checkpointVersion, scenario: this.selected,
      member: { name: this.member.name, role: this.member.role }, settings: this.settings,
      ...(this.engine.scenario.legacy && {classic:{
        settings:this.engine.scenario.legacySettings,
        seed:this.engine.scenario.legacySeed,rules:this.engine.state.classicRules,corrected:this.engine.scenario.corrected,
        lua:this.engine.scenario.checkpoint(this.engine),
      }}),
      frame: {
        ...(this.engine.logBooks && {logBooks:this.engine.logBooks}),
        state, story, projectiles, eventId, hailId, markId, lastPlayerHit: number(lastPlayerHit) ? lastPlayerHit : null,
        burst: burst ?? null, dockOffset: dockOffset ?? null, resupply: resupply ?? null,
        npcs: [...npcs].map(([objectId, runtime]) => [
          objectId, { ...runtime, lastHit: number(runtime.lastHit) ? runtime.lastHit : null },
        ]),
      },
    })
  }

  restore(data, { allowEnded = false } = {}) {
    if (this.disposed || this.started || this.status !== 'lobby') return false
    let engine, saved
    try {
      const classic=!!this.library?.get(this.selected)
      if (!(classic ? classicCheckpoint(data,allowEnded) : plainData(data)) || !shape(data, {
        version: checkpointVersion, scenario: text, member: { name: value => text(value) && !!value.trim() && value.length <= 20, role: oneOf(roles) },
        settings: { voice: boolean, frame: boolean, rigged: boolean, reduced: boolean, klaxon: boolean,
          qwenVoice:optional(boolean),controllerAssist:optional(boolean),lockCrewRoles:optional(boolean),
          camera: optional(oneOf(['bridge', 'chase'])), projectionStyle: optional(validProjectionStyle), flightHud: optional(boolean), volume: number,
          musicVolume: optional(number), effectsVolume: optional(number), missionVolume: optional(number),
          ...Object.fromEntries(Object.entries(graphicsValidators).map(([key,valid])=>[key,key==='quality'?valid:optional(valid)])) },
      }) || data.version !== checkpointVersion || data.scenario !== this.selected) return false
      if (classic) {
        this.library.select(this.selected,data.classic.settings,data.classic.rules)
        engine = new Engine(this.library.build(this.selected,data.classic), { restoring:true })
      } else {
        engine = new Engine(missions.find(mission => mission.id === this.selected))
        if (!frameShape(data.frame, engine, allowEnded)) return false
      }
      if (!logBooks(data.frame.logBooks)) return false
      saved = structuredClone(data)
      const { frame } = saved
      if (frame.logBooks) engine.logBooks = frame.logBooks
      for (const key of ['state', 'story', 'projectiles', 'eventId', 'hailId', 'markId']) engine[key] = frame[key]
      engine.lastPlayerHit = frame.lastPlayerHit ?? -Infinity
      engine.npcs = new Map(frame.npcs.map(([objectId, runtime]) => [
        objectId, { ...runtime, lastHit: runtime.lastHit ?? -Infinity },
      ]))
      for (const key of ['burst', 'dockOffset', 'resupply']) {
        if (frame[key] !== null) engine[key] = frame[key]
      }
      if (classic) engine.scenario.restore(engine,saved.classic.lua)
    } catch {
      engine?.scenario.dispose?.(engine)
      return false
    }
    this.engine = engine
    this.member.name = saved.member.name
    this.member.role = saved.member.role
    this.configure(saved.settings)
    this.status = engine.state.outcome ? 'ended' : 'paused'
    this.started = true
    const hail = primaryRadio(engine)
    this.configureQwen(engine)
    this.lastStrike = hail?.impact?.id ?? null
    this.voiceLine = hail && !hail.ringing ? hail.lines.at(-1) : null
    this.publish()
    return true
  }

  dispatch(action) {
    if (this.disposed) return { ok: false }
    if (!action || typeof action.type !== 'string') return this.reject('Invalid action.')
    switch (action.type) {
      // The local Radio uses these packets as playback bookkeeping.
      case 'clipEnd':
        if (action.playId === this.playing) this.playing = null
        return { ok: true }
      case 'envelope':
        return { ok: true }
      case 'start':
        return this.start()
      case 'prepareFleet':
        if(this.status!=='lobby'||!this.activeSeats||!this.library?.fleetRules(this.selected).enabled)
          return this.reject('Select a mission that supports fleet setup.')
        try {this.engine??=prepareFleet(this.buildMission())}
        catch(error){return this.reject(String(error.message).slice(0,600))}
        break
      case 'pause':
        if (this.status === 'running') {
          this.status = 'paused'
          this.stopPlayback()
        }
        break
      case 'resume':
        if (this.status === 'paused') this.status = 'running'
        if (this.engine?.state.classicScriptPaused) this.engine.state.classicScriptPaused=false
        break
      case 'lobby':
      case 'leave':
        this.stopPlayback()
        this.engine?.scenario.dispose?.(this.engine)
        this.engine = null
        this.status = 'lobby'
        this.voiceLine = this.lastStrike = null
        break
      case 'classicOption':
        if (this.status!=='lobby' || !this.library || action.id!==this.selected) return this.reject('Choose that scenario first.')
        try { this.library.configure(action.id,action.key,action.value) }
        catch (error) {return this.reject(error.message)}
        this.discardFleet()
        break
      case 'classicMap': case 'classicGM': case 'classicChannel': case 'classicGMClick': case 'classicSpawn': case 'classicObserve': case 'classicTransfer': {
        if(!['running','paused'].includes(this.status))return this.reject('Start a mission first.')
        const message=missionCommand(this.engine,action)
        if(message)return this.reject(message)
        break
      }
      case 'select':
        if (this.status !== 'lobby') return this.reject('Return to the lobby to choose a mission.')
        if (this.library?.get(action.id)) {
          if(action.id!==this.selected)this.discardFleet()
          this.selected=this.library.select(action.id,this.library.options.get(action.id))
          break
        }
        if (!missions.some(mission => mission.id === action.id)) return this.reject('Select a valid mission.')
        if (action.mode !== undefined && action.mode !== 'scripted') return this.reject('Browser missions use scripted play.')
        if(action.id!==this.selected)this.discardFleet()
        this.selected = action.id
        break
      case 'restart':
        this.engine?.scenario.dispose?.(this.engine)
        this.engine=null
        this.stopPlayback()
        this.status = 'lobby'
        return this.start()
      case 'settings':
        this.configure(action.patch)
        if (['bridge','chase'].includes(action.patch?.camera)) this.engine?.useCameraPreference()
        if (typeof action.patch?.qwenVoice==='boolean' && this.status==='running' && this.handheld) {
          this.update()
          return {ok:true}
        }
        break
      case 'role': {
        if (!roles.includes(action.role)) return this.reject('Select a valid crew role.')
        const locked=crewRoleChangeError(this,this.member.role,action.role)
        if(locked)return this.reject(locked)
        this.member.role = action.role
        break
      }
      default:
        return this.command(action)
    }
    this.publish()
    return { ok: true }
  }

  controller({control,...payload},member) {
    const engine=this.engine
    if (!this.handheld || this.status!=='running' || !engine || engine.state.classicScriptPaused ||
        !Object.hasOwn(controllerActions,control)) return {ok:false}
    const seat=engine.classicCrewSeat(member.id)
    const shipId=engine.state.classicMulticrew ? engine.classicCrewShip(member.id) : undefined
    if (engine.state.classicMulticrew && (!shipId || seat?.connected===false)) return {ok:false}
    const role=controllerActions[control], ship=shipId?engine.getObject(shipId):engine.state.player
    const allowed=engine.state.classic ? classicConsolePanels(ship,member.role,seat?.classicConsole).includes(role) : member.role===role
    if (!allowed && !this.settings.controllerAssist) return {ok:false}
    const result=engine.act(role,{...payload,type:control},{shipId,...(seat?.role===role&&{seatId:member.id})})
    if (result.ok) this.update()
    return result
  }

  command(action, member = this.member) {
    if (this.status !== 'running') return this.reject('Mission is not running.')
    const role = this.engine.state.classicMulticrew && member.id ? this.engine.classicCrewSeat(member.id)?.role : member.role
    const shipId = this.engine.state.classicMulticrew && member.id ? this.engine.classicCrewShip(member.id) : undefined
    if (shipId===null) return this.reject('Select your player ship at the station menu.')
    if (role === 'comms' && classicBridge(this.engine,shipId).hail?.ringing && action.type === 'reply') {
      return this.reject('Answer the hail first.')
    }
    this.engine.operator = member.name
    let result
    try {
      result = this.engine.act(role, action, {shipId,seatId:member.id})
    } finally {
      this.engine.operator = null
    }
    if (!result.ok) return this.reject(result.error)
    this.update()
    return result
  }

  step(dt) {
    if (this.disposed || this.status !== 'running' || !Number.isFinite(dt) || dt <= 0) return
    const previous=this.engine
    // A handheld starts without Fleet Setup. Let its crew launch the first
    // ship before Lua can treat an empty initial roster as a defeat.
    if (this.handheld && previous.state.classic && previous.state.time===0 &&
      !classicPlayerShips(previous).length && previous.scenario.spawnableTemplates?.(previous).some(ship=>ship.id==='Atlantis')) return
    if (previous.state.classicScriptShutdown) {
      this.dispatch({type:'lobby'})
      return
    }
    if (previous.state.classicNextScenario) {
      try {
        const next=this.library.next(previous)
        const crew=previous.state.classicCrews?.map(({id,role,connected})=>({id,role,connected}))
        const engine=new Engine(next,{multiCrew:!!previous.state.classicMulticrew,crew})
        this.configureQwen(engine)
        this.stopPlayback()
        this.engine=engine
        previous.scenario.dispose?.(previous)
        this.selected=this.library.select(next.id,next.legacySettings,next.classicRules)
        this.voiceLine=this.lastStrike=null
      } catch(error) {
        previous.state.classicScriptError=String(error.message).slice(0,500)
        delete previous.state.classicNextScenario
        previous.setOutcome({title:'Mission change failed',success:false,text:previous.state.classicScriptError})
      }
    } else this.engine.tick(dt)
    this.update()
  }

  stopPlayback() {
    this.playing = null
    this.silence({ type: 'silence' })
  }

  // Keep recorded dialogue and combat reactions consistent with the host's
  // scripted dialogue. A silenced or unanswered call never speaks.
  checkAudio() {
    const local=this.localShipId()
    const channel = local ? classicBridge(this.engine,local).hail : primaryRadio(this.engine)
    if (!channel || channel.ringing) {
      if (this.voiceLine || this.playing) this.stopPlayback()
      this.voiceLine = null
      return
    }

    const hit = channel.impact
    if (hit && hit.id !== this.lastStrike) {
      this.lastStrike = hit.id
      if (this.engine.state.time - hit.time < .5) {
        const reaction = distressLine(channel, hit)
        if (reaction && (channel.lastCry == null || hit.time - channel.lastCry > 4)) {
          channel.lastCry = hit.time
          this.engine.addLine(channel.id, channel.name, reaction)
        }
      }
    }
    const line = channel.lines.at(-1)
    if (!line || line === this.voiceLine) return
    if (this.voiceLine) this.stopPlayback()
    this.voiceLine = line
    delete channel.delivery
    if (line.speaker === (local ? this.engine.getObject(local) : primaryClassicShip(this.engine))?.name) return
    const experimental=qwenCaller(this.engine,channel)
    if (!experimental && !this.engine.scenario.ai.voice) return

    const greeting = this.engine.scenario.greetings?.[channel.id]
    const url = greeting && line.text === greeting && ['voss', 'nera', 'sela'].includes(channel.voice)
      ? '/assets/voice/' + channel.voice + '.mp3'
      : bank.get(channel.voice + '|' + line.text)
    if (experimental && this.settings.voice) {
      this.playing='web-'+ ++this.playCount
      return {type:'qwen',speaker:experimental.speaker,text:line.text,session:channel.session,playId:this.playing,fallback:url}
    }
    if (!url) return
    const marks = this.engine.scenario.performances?.[url.split('/').at(-1).slice(0, -4)]
    if (marks) channel.delivery = { at: this.engine.state.time, marks }
    if (!this.settings.voice) return
    this.playing = 'web-' + ++this.playCount
    return { type: 'clip', url, session: channel.session, playId: this.playing }
  }

  update() {
    if (this.engine.state.outcome) {
      this.status = 'ended'
      this.stopPlayback()
      this.voiceLine = null
      this.publish()
      return
    }
    const packet = this.checkAudio()
    // Publish the active hail before playback so the UI and the local radio
    // use the same session and delivery clock.
    this.publish()
    if (packet && this.playing === packet.playId) this.clip(packet)
  }

  dispose() {
    if (this.disposed) return
    this.disposed = true
    this.engine?.scenario.dispose?.(this.engine)
    this.stopPlayback()
    this.engine = null
    this.status = 'lobby'
    this.voiceLine = this.lastStrike = null
  }
}
