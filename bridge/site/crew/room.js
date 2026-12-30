import { validProjectionStyle } from '../../client/main-screen.js'
import { audioDefaults, isVolume } from '../../client/audio-settings.js'
import { crewRoleChangeError } from '../../client/crew-settings.js'
import { graphicsValidators } from '../../client/graphics-settings.js'
import { mapSelection } from '../../server/sim/classic-gm.js'
import { boardShip, stationChangeError } from '../../server/sim/mission-commands.js'
import { assignInvitedCrew, fleetAccessCodes, joinFleet, shipForInvite } from '../../server/sim/fleet-lobby.js'
import { stationViews, syncCrews } from '../../server/sim/observations.js'
import { displayScene } from '../../server/sim/screen-scene.js'
import { objectId } from '../../server/sim/rules.js'
import { ShipCalls } from '../../server/sim/ship-voice.js'
import { ScriptedSession } from '../scripted-session.js'
import { roles } from '../../client/ui/shared.js'
import { seatGraceMs, adminGraceMs } from '../../client/seat-memory.js'
import { castingPage, createPosting } from '../../server/cast.js'
import { morphs, npcChoices, npcKey, normalizeNPC } from '../../client/npc.js'

const maxCrew = 12
const checkpointVersion = 1
const adminActions = new Set(['select', 'start', 'pause', 'resume', 'lobby', 'settings', 'removeCrew', 'classicOption', 'classicMap', 'classicGM', 'classicChannel', 'classicGMClick', 'classicSpawn', 'classicObserve', 'classicTransfer',
  'prepareFleet'])
const record = value => value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype
const identifier = value => typeof value === 'string' && /^[A-Za-z0-9_-]{16,128}$/.test(value)
const validName = value => typeof value === 'string' && !!value.trim() && !/[\u0000-\u001f\u007f]/.test(value.trim())
const npcTextLimits={name:48,persona:320,goal:200,greeting:300}
const npcTextFields=new Set([...Object.keys(npcChoices),'character','ancestry','voice','skin','hairColor','eyes','cloth','trim'])
const validSeed=seed=>Number.isInteger(seed)&&seed>0&&seed<=2147483647
const castEncoder=new TextEncoder()

function validCast(action) {
  const rosterQuery=Object.hasOwn(action,'search')||Object.hasOwn(action,'offset')
  const contactQuery=Object.hasOwn(action,'contactSearch')||Object.hasOwn(action,'contactsOffset')
  if(rosterQuery&&contactQuery)return false
  return Object.entries(action).every(([key,value])=>{
    if(key==='type')return true
    if(key==='search'||key==='contactSearch')return typeof value==='string'&&value.length<=80
    if(key==='offset'||key==='contactsOffset')return Number.isSafeInteger(value)&&value>=0&&value<=8192
    return false
  })
}

function validPosting(action) {
  if(!Object.keys(action).every(key=>['type','npc','contactId'].includes(key))||!record(action.npc)||!validSeed(action.npc.seed))return false
  if(action.contactId!=null&&action.contactId!==''&&(typeof action.contactId!=='string'||!/^[a-z0-9_-]{1,80}$/i.test(action.contactId)))return false
  return Object.entries(action.npc).every(([key,value])=>{
    if(key==='seed')return true
    if(key==='version')return Number.isInteger(value)&&value>=1&&value<=128
    if(key==='scarSide'||morphs.includes(key))return Number.isFinite(value)
    if(key==='sex'&&value===null)return true
    if(Object.hasOwn(npcTextLimits,key))return typeof value==='string'&&value.length<=npcTextLimits[key]
    return npcTextFields.has(key)&&typeof value==='string'&&value.length<=80
  })
}

function rosterPage(engine,search='',offset=0) {
  search=search.trim()
  const term=search.toLowerCase(), seen=new Set(), roster=[]
  let skipped=0, bytes=0, more=false
  for(const object of engine.state.objects) {
    const npc=object.npc
    if(!validSeed(npc?.seed))continue
    const key=npcKey(npc)
    if(seen.has(key)||term&&![npc.name,npc.species,npc.sex,npc.voice].some(value=>typeof value==='string'&&value.toLowerCase().includes(term)))continue
    seen.add(key)
    if(skipped++<offset)continue
    const design=normalizeNPC(npc)
    const cost=castEncoder.encode(JSON.stringify(design)).length+1
    if(roster.length>=40||bytes+cost>24*1024){more=true;break}
    roster.push(design)
    bytes+=cost
  }
  return {search,offset,roster,more}
}

const isBoolean = value => typeof value === 'boolean'
const settingValidators = {
  projectionStyle: validProjectionStyle,
  qwenVoice:isBoolean, controllerAssist:isBoolean, lockCrewRoles:isBoolean,
  voice: isBoolean, frame: isBoolean, camera: value => ['bridge', 'chase'].includes(value), flightHud: isBoolean, reduced: isBoolean, rigged: isBoolean, klaxon: isBoolean,
  ...graphicsValidators,
  ...Object.fromEntries(Object.keys(audioDefaults).map(key => [key, isVolume])),
}

function validSettings(patch) {
  return record(patch) && Object.keys(patch).every(key =>
    Object.hasOwn(settingValidators, key) && settingValidators[key](patch[key]))
}

function savedSettings(settings) {
  return Object.fromEntries(Object.keys(settingValidators).filter(key=>settings[key]!==undefined).map(key => [key, settings[key]]))
}

function boundedPrimitive(value) {
  return value === null || isBoolean(value) || Number.isFinite(value) ||
    typeof value === 'string' && value.length <= 128
}

// All phone commands are small JSON records. The engine validates the fields
// and privileges for each station action before applying it to the ship.
function validAction(action) {
  if (!record(action) || !Object.hasOwn(action, 'type') || typeof action.type !== 'string' ||
      action.type.length > 32 || Object.keys(action).length > 12) return false
  if(action.type==='cast')return validCast(action)
  if(action.type==='posting')return validPosting(action)
  return Object.entries(action).every(([key, value]) => {
    if (key==='ids' && action.type==='classicMap')return mapSelection(value)
    if (key==='text' && ['classicSend','classicChannel'].includes(action.type)) return typeof value==='string' && value.length<=500
    if (key === 'patch' && action.type === 'settings') return validSettings(value)
    if (key === 'shape' && action.type === 'envelope') {
      return Array.isArray(value) && value.length === 4 && value.every(Number.isFinite)
    }
    return key.length <= 32 && !['__proto__', 'constructor', 'prototype'].includes(key) && boundedPrimitive(value)
  })
}

// One authoritative room runs entirely on the TV. The transport assigns
// opaque peer identifiers. Only the local adapter uses the reserved 'tv' ID.
export class BrowserRoom {
  constructor({ room = {}, emit = () => {}, error = () => {}, welcome = () => {}, shipLog = () => {}, shipVoice = () => {}, cast = () => {}, notice = () => {},
    clip = () => {}, silence = () => {}, now = () => Date.now(),
    token = () => globalThis.crypto.randomUUID(), reconnectGraceMs = seatGraceMs, adminTransferMs = adminGraceMs,
    scenario, settings, library, handheld=false } = {}) {
    this.library = library
    this.handheld = handheld
    this.emit = emit
    this.error = error
    this.welcome = welcome
    this.shipLog = shipLog
    this.cast = cast
    this.notice = notice
    this.clip = clip
    this.silence = silence
    this.now = now
    this.token = token
    this.reconnectGraceMs = reconnectGraceMs
    this.adminTransferMs = adminTransferMs
    this.room = { code: 'CREWROOM', url: '', address: '', local: '', qr: '' }
    for (const key of Object.keys(this.room)) {
      if (typeof room[key] === 'string') this.room[key] = room[key]
    }
    this.seats = new Map()
    this.peers = new Map()
    this.shipCalls=new ShipCalls((id,packet)=>{
      for (const [peer,seat] of this.peers) if (seat.id===id) shipVoice(peer,id,packet)
    })
    this.revoked = new Map()
    this.attach(new ScriptedSession({ scenario, settings, library, handheld }))
  }

  attach(session) {
    this.session = session
    session.roomCode=this.room.code
    if (this.handheld) session.localSeat=()=>this.peers.get(this.handheldPeer)?.id
    session.emit = snapshot => this.publish(snapshot)
    session.clip = this.clip
    session.silence = this.silence
  }

  admin() {
    return [...this.seats.values()].find(seat=>!seat.fleetGuest)
  }

  snapshot(state = this.session.snapshot()) {
    const admin=this.admin()
    const crew = [...this.seats.values()].map(seat => {
      const {id,name,role,peer}=seat
      return {id,name,role,admin:seat===admin,connected:peer!==null}
    })
    syncCrews(this.session.engine,crew)
    if(this.session.engine?.state.classicMulticrew) {
      let i=0
      for(const seat of this.seats.values())seat.role=crew[i++].role
    }
    return { ...state, browserCrew: true, me: null, tv: false, crew, room: { ...this.room } }
  }

  publish(state) {
    const snapshot=this.snapshot(state)
    const engine=this.session.engine
    this.shipCalls.prune(snapshot.status==='running'?engine:null)
    if (this.screenEngine!==engine) {
      this.screenEngine=engine
      this.screenMission=(this.screenMission??0)+1
    }
    const screens={mission:engine?this.screenMission:null,scenes:Object.fromEntries(
      (snapshot.status!=='lobby'&&engine?.state.classicMulticrew?this.screenShips??[]:[]).map(id=>[id,displayScene(engine,id)]))}
    this.emit(snapshot,stationViews(engine,snapshot.crew,snapshot.game,{instrumentsOnly:true}),screens,
      fleetAccessCodes(this.session.engine,snapshot.fleet?.planning))
  }

  requestScreens(ids) {
    this.screenShips=[...new Set(ids.filter(objectId))].slice(0,16)
    this.publish()
  }

  reject(peer, message) {
    this.error(peer, message)
    return { ok: false, error: message }
  }

  // Reserve a disconnected station for a short interval, so a page reload or
  // network handoff can reclaim its role and admin status.
  expire() {
    let changed = false
    const previousAdmin = this.admin()
    const now = this.now()
    for (const [token, entry] of this.revoked) if (now>=entry.expiresAt) this.revoked.delete(token)
    for (const [token, seat] of this.seats) {
      if (seat.peer === null && now >= seat.expiresAt) {
        this.seats.delete(token)
        changed = true
      }
    }
    if (!this.seats.has(previousAdmin?.token) || this.adminWaiting(now)) changed = this.transferAdmin() || changed
    if (changed) this.publish()
  }

  adminWaiting(now = this.now()) {
    const admin = this.admin()
    return admin?.peer === null && now >= admin.expiresAt - this.reconnectGraceMs + this.adminTransferMs
  }

  transferAdmin() {
    const next = [...this.seats.values()].find(seat => seat.peer !== null && !seat.fleetGuest)
    if (!next || next === this.admin()) return false
    const others = [...this.seats].filter(([token]) => token !== next.token)
    this.seats = new Map([[next.token, next], ...others])
    return true
  }

  uniqueIdentifier() {
    for (let attempt = 0; attempt < 8; attempt++) {
      const id = this.token()
      if (identifier(id) && !this.revoked.has(id) && ![...this.seats.values()].some(seat => seat.id === id || seat.token === id)) return id
    }
    return null
  }

  join(peer, action) {
    if (this.peers.has(peer)) return this.reject(peer, 'You already have a bridge station.')
    if (!validName(action.name) || !roles.includes(action.role)) return this.reject(peer, 'Choose a name and station.')
    if (this.seats.size >= maxCrew) return this.reject(peer, 'Bridge full.')
    const id = this.uniqueIdentifier(), token = this.uniqueIdentifier()
    if (!id || !token || id === token) return this.reject(peer, 'Unable to reserve a station. Try again.')
    const engine=this.session.engine
    const {ship,error}=action.fleet===true?
      joinFleet(engine,this.session.status==='lobby',action):shipForInvite(engine,action,this.room.code)
    if(error)return this.reject(peer,error)
    const seat = { id, token, name: action.name.trim().slice(0, 20), role:action.role, peer, expiresAt: null,
      fleetGuest:action.fleet===true||!!ship }
    this.seats.set(token, seat)
    this.peers.set(peer, seat)
    if(ship)assignInvitedCrew(this.session.engine,ship,seat)
    if (this.adminWaiting()) this.transferAdmin()
    this.welcome(peer, { id, token })
    this.publish()
    return { ok: true }
  }

  rejoin(peer, action) {
    const seat = this.seats.get(action.token)
    const current = this.peers.get(peer)
    if (current && current !== seat) return this.reject(peer, 'You already have a bridge station.')
    if (!seat) {
      const reason=this.revoked.get(action.token)?.reason || 'expired'
      this.welcome(peer, { id: null, token: '', reason })
      return this.reject(peer, reason==='removed'?'The bridge admin removed your station.':reason==='left'?'You left this station. Join the crew again.':'Your station reservation expired. Join the crew again.')
    }
    if (action.offlineOnly === true && seat.peer !== null && seat.peer !== peer) {
      this.welcome(peer, { id: null, token: '', reason: 'occupied' })
      return this.reject(peer, 'That station is already active in another tab.')
    }
    // The current token holder owns this seat. A stale socket from a previous
    // connection must lose access before its replacement can act.
    if (seat.peer !== null && seat.peer !== peer) {
      this.peers.delete(seat.peer)
      this.welcome(seat.peer, { id: null, token: '', reason: 'moved' })
    }
    seat.peer = peer
    seat.expiresAt = null
    this.peers.set(peer, seat)
    if (this.adminWaiting()) this.transferAdmin()
    this.welcome(peer, { id: seat.id, token: seat.token })
    this.publish()
    return { ok: true }
  }

  disconnect(peer) {
    const seat = this.peers.get(peer)
    if (!seat) return
    this.peers.delete(peer)
    seat.peer = null
    seat.expiresAt = this.now() + this.reconnectGraceMs
    this.afterDeparture()
  }

  afterDeparture() {
    // A whole crew can drop at once during a Wi-Fi handoff. Keep their
    // mission intact and require a deliberate resume once someone is back.
    if (!this.peers.size && this.session.status === 'running') {
      this.session.dispatch({ type: 'pause' })
    } else this.publish()
  }

  remove(seat, notice) {
    const wasAdmin = seat === this.admin()
    this.seats.delete(seat.token)
    const reason=notice?'removed':'left'
    this.revoked.set(seat.token,{reason,expiresAt:this.now()+this.reconnectGraceMs})
    if(this.revoked.size>64)this.revoked.delete(this.revoked.keys().next().value)
    if (wasAdmin) this.transferAdmin()
    if (seat.peer !== null) {
      this.peers.delete(seat.peer)
      this.welcome(seat.peer, { id: null, token: '', reason })
      if (notice) this.error(seat.peer, notice)
    }
    this.afterDeparture()
    return { ok: true }
  }

  manage(peer, action) {
    if (peer !== 'tv' && !this.peers.has(peer)) return this.reject(peer, 'Join the bridge first.')
    if (peer !== 'tv' && this.peers.get(peer) !== this.admin()) return this.reject(peer, 'Admin access required.')
    if (!this.peers.size && (action.type === 'start' || action.type === 'resume')) {
      return this.reject(peer, 'Have someone join the crew first.')
    }
    if (action.type === 'removeCrew') {
      const seat = [...this.seats.values()].find(member => member.id === action.id)
      if (!seat) return this.reject(peer, 'That station is no longer on the bridge.')
      return this.remove(seat, 'The bridge admin removed your station.')
    }
    if (action.type === 'settings' && !validSettings(action.patch)) return this.reject(peer, 'Invalid browser settings.')
    if (action.type === 'pause' && this.session.status !== 'running') return this.reject(peer, 'Mission is not running.')
    if (action.type === 'resume' && this.session.status !== 'paused' && !this.session.engine?.state.classicScriptPaused) return this.reject(peer, 'Mission is not paused.')
    this.session.activeSeats=[...this.peers.values()].map(({id,role})=>({id,role}))
    return this.report(peer, this.session.dispatch(action))
  }

  report(peer, result) {
    if (!result.ok) this.error(peer, result.error || 'Unable to perform that action.')
    return result
  }

  editCast(peer,action) {
    const seat=this.peers.get(peer), engine=this.session.engine
    if(peer!=='tv'&&(!seat||seat!==this.admin()))return this.reject(peer,'Admin access required.')
    if(!engine||!['running','paused'].includes(this.session.status)||engine.state.outcome)
      return this.reject(peer,'Start a live mission to assign a character.')
    if(action.type==='cast') {
      const contactQuery=action.contactSearch!==undefined||action.contactsOffset!==undefined
      const rosterQuery=action.search!==undefined||action.offset!==undefined
      const page=contactQuery?castingPage(engine,action):rosterQuery?rosterPage(engine,action.search,action.offset):
        {...castingPage(engine),...rosterPage(engine)}
      this.cast(peer,seat?.id,page)
      return {ok:true}
    }
    const result=createPosting(engine,action)
    if(!result.ok)return this.reject(peer,result.error)
    this.notice(peer,seat?.id,result.name+' is now aboard '+engine.getObject(result.id).name+'.')
    this.publish()
    return result
  }

  receive(peer, action) {
    if (typeof peer !== 'string' || !peer || peer.length > 128) return { ok: false, error: 'Invalid connection.' }
    this.expire()
    if (action?.type==='shipVoice') {
      const seat=this.peers.get(peer)
      if(!seat)return this.reject(peer,'Join a Comms station first.')
      const error=this.shipCalls.receive(this.session.status==='running'?this.session.engine:null,seat.id,action)
      return error?this.reject(peer,error):{ok:true}
    }
    if (!validAction(action)) return this.reject(peer, 'Invalid browser action or settings.')
    if(action.type==='cast'||action.type==='posting')return this.editCast(peer,action)
    if (action.type === 'shipLog') {
      const seat = this.peers.get(peer)
      if (!seat && peer !== 'tv') return this.reject(peer,'Join the bridge first.')
      const page = this.session.engine?.readShipLog(action,seat?.id)
      if (!page) return this.reject(peer,'That log is unavailable.')
      this.shipLog(peer,seat?.id,page)
      return {ok:true}
    }
    if (adminActions.has(action.type)) return this.manage(peer, action)
    if (peer === 'tv') {
      if (action.type==='view' || action.type==='combatStyle') return this.report(peer,this.session.command(action,{role:'captain',name:'TV'}))
      if (['clipEnd', 'envelope'].includes(action.type)) return this.session.dispatch(action)
      return this.reject(peer, 'This action must be sent from a crew station.')
    }
    if (action.type === 'join') return this.join(peer, action)
    if (action.type === 'restore') return this.rejoin(peer, action)
    const seat = this.peers.get(peer)
    if (!seat) return this.reject(peer, 'Join the bridge first.')
    if (action.type==='controllerFlight') {
      if (!this.handheld || seat!==this.admin()) return this.reject(peer,'The controller belongs to the local handheld.')
      return this.session.controller(action,seat)
    }
    if ((action.type==='view' || action.type==='combatStyle') && seat.role!=='captain' && seat===this.admin() && this.session.engine?.onTVBridge(seat.id)) {
      return this.report(peer,this.session.command(action,{role:'captain',name:seat.name}))
    }
    if (action.type === 'leave') return this.remove(seat)
    if (action.type === 'classicBoard') {
      const message=boardShip(this.session.engine,seat.id,action,this.session)
      if (message) return this.reject(peer,message)
      seat.role=this.session.engine.classicCrewSeat(seat.id).role
      this.publish()
      return {ok:true}
    }
    if (action.type === 'role') {
      if (!roles.includes(action.role)) return this.reject(peer, 'Select a valid crew role.')
      const role=this.session.engine?.classicCrewSeat(seat.id)?.role??seat.role
      const locked=crewRoleChangeError(this.session,role,action.role)
      if(locked)return this.reject(peer,locked)
      if (action.position!==undefined && !this.session.engine?.state.classicMulticrew)
        return this.reject(peer,'Choose a native console during a live mission.')
      if (this.session.engine?.state.classicMulticrew) {
        const message=stationChangeError(this.session.engine,seat.id,action.role,action.position)
        if (message) return this.reject(peer,message)
      }
      seat.role = action.role
      this.publish()
      return { ok: true }
    }
    // Use the sender's assigned station. The single-seat dispatch method is
    // reserved for room-level controls and cannot change this member's role.
    return this.report(peer, this.session.command(action, seat))
  }

  step(dtSeconds) {
    this.expire()
    this.session.step(dtSeconds)
  }

  checkpoint() {
    return {
      version: checkpointVersion, code: this.room.code, selected: this.session.selected,
      ...(this.library?.get(this.session.selected) && { options:this.library.options.get(this.session.selected),
        rules:this.library.rules.get(this.session.selected),corrected:this.library.corrected(this.session.selected),seed:this.library.seeds.get(this.session.selected) }),
      settings: savedSettings(this.session.settings),
      seats: [...this.seats.values()].map(({ id, token, name, role, expiresAt, fleetGuest }) => (
        {id,token,name,role,expiresAt,...(fleetGuest&&{fleetGuest})})),
      revoked:[...this.revoked].map(([token,entry])=>({token,...entry})),
      mission: this.session.checkpoint({ allowEnded: true }),
    }
  }

  restore(data) {
    if (this.session.started || this.seats.size || !record(data) || data.version !== checkpointVersion ||
        data.code !== this.room.code || !validSettings(data.settings) ||
        Object.keys(settingValidators).some(key => !['camera', 'flightHud', 'projectionStyle','qwenVoice','controllerAssist','lockCrewRoles'].includes(key) &&
          (key === 'quality' || !Object.hasOwn(graphicsValidators,key)) && !Object.hasOwn(data.settings,key)) ||
        !Array.isArray(data.seats) || data.seats.length > maxCrew) return false
    // Check mission and roster before committing either. Restored peers will
    // authenticate on new connections, never inherit a prior transport ID.
    if (this.library?.get(data.selected)) this.library.select(data.selected,data.options,data.rules,Number.isInteger(data.seed)&&data.seed>0&&data.seed<=2147483646?data.seed:undefined,data.corrected)
    const session = new ScriptedSession({ scenario: data.selected, settings: data.settings, library:this.library,handheld:this.handheld })
    if (session.selected !== data.selected) return false
    if (data.mission !== null && !session.restore(data.mission, { allowEnded: true })) return false
    if (Object.entries(data.settings).some(([key, value]) => session.settings[key] !== value)) return false
    const seats = new Map(), identifiers = new Set()
    const revoked = new Map()
    const now = this.now()
    for (const saved of data.seats) {
      if (!record(saved) || !identifier(saved.id) || !identifier(saved.token) || saved.id === saved.token ||
          identifiers.has(saved.id) || identifiers.has(saved.token) || !validName(saved.name) || saved.name.length > 20 ||
          !roles.includes(saved.role) || !(saved.expiresAt === null || Number.isFinite(saved.expiresAt)) ||
          (saved.fleetGuest!==undefined && typeof saved.fleetGuest!=='boolean')) return false
      identifiers.add(saved.id)
      identifiers.add(saved.token)
      if (saved.expiresAt !== null && saved.expiresAt <= now) continue
      const { id, token, name, role } = saved
      const expiresAt = Math.min(saved.expiresAt ?? Infinity, now + this.reconnectGraceMs)
      seats.set(token, { id, token, name, role, peer: null, expiresAt,fleetGuest:saved.fleetGuest===true })
    }
    if(data.revoked!==undefined) {
      if(!Array.isArray(data.revoked) || data.revoked.length>64)return false
      for(const entry of data.revoked) {
        if(!record(entry) || !identifier(entry.token) || identifiers.has(entry.token) || revoked.has(entry.token) ||
          !['removed','left'].includes(entry.reason) || !Number.isFinite(entry.expiresAt))return false
        if(entry.expiresAt>now)revoked.set(entry.token,{reason:entry.reason,expiresAt:Math.min(entry.expiresAt,now+this.reconnectGraceMs)})
      }
    }
    this.seats = seats
    this.revoked = revoked
    this.attach(session)
    this.publish()
    return true
  }
}
