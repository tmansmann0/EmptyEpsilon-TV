import {ScreenRegistry,metadata,screenActions,stored} from '../../server/sim/screen-registry.js'
import {visualGame} from '../../server/sim/screen-scene.js'
import {wallYaw} from '../../client/screens.js'
import {cameraPoint} from '../../client/screen-eye.js'
import {Frames,nonce,write} from '../crew/protocol.js'
import {congested} from '../crew/link.js'
import {memory} from '../crew/room-info.js'

const manager=state=>state?.crew?.find(member=>member.admin && member.connected!==false)?.id

// When an entire fleet fills one bearing, cap new rows at the precision
// used by the relay motion columns (10 cm, 0.1 degrees). Keep the observer,
// beam endpoints, sky geometry and the authoritative simulation exact.
function compactFleet(game) {
  if(game.objects.length+game.projectiles.length<=1000)return game
  const round=(n,k=1000)=>Math.round(n*k)/k
  function pose(o) {
    const item={...o,x:round(o.x),y:round(o.y)}
    for(const key of ['radius','speed'])if(Number.isFinite(o[key]))item[key]=round(o[key])
    for(const key of ['heading','hull','shields'])if(Number.isFinite(o[key]))item[key]=round(o[key],10)
    return item
  }
  return {...game,objects:game.objects.map(o=>o.kind==='ship'?pose(o):o),projectiles:game.projectiles.map(pose)}
}

// A relay shares the room's bandwidth with every console. Keep the whole
// sky and scenery, but in large battles skip moving objects behind this
// particular wall. Leave headroom for yaw changes and the edges of a hull.
export function projectScene(game,config) {
  if(!game?.classic)return game
  // Visual asteroids do not interact with physics. Carry their phase and
  // spin once, rather than replacing a whole belt for every tiny rotation.
  if(game.legacyScenery?.some(o=>o.classicType==='VisualAsteroid' && o.spin)) {
    const legacyScenery=game.legacyScenery.map(o=>{
      if(o.classicType!=='VisualAsteroid'||!o.spin||!Number.isFinite(o.heading))return o
      const {heading,...entry}=o
      const phase=Math.round((heading-o.spin*game.time)*10000)
      entry.spinPhase=((phase%3600000+3600000)%3600000)/10000
      return entry
    })
    game={...game,legacyScenery}
  }
  if(game.objects.length+game.projectiles.length<160)return game
  if(Math.abs(config.pitch)>30)return compactFleet(game)
  const p=game.player
  const eye=Number.isFinite(config.eyeFore)?cameraPoint(p,config):p
  const angle=(p.heading+wallYaw[config.side]+config.yaw)*Math.PI/180
  const sin=Math.sin(angle),cos=Math.cos(angle)
  const limit=Math.cos((config.fov*.5+12)*Math.PI/180)
  function inView(o) {
    const x=o.x-eye.x,y=o.y-eye.y,distance=Math.hypot(x,y)
    // A missile or fast ship can cross the edge in less than one
    // snapshot. Retain another half second of travel before it arrives.
    const margin=1.5*(o.radius||.5)+Math.abs(o.speed||0)*.5
    return distance<5 || sin*x+cos*y>=distance*limit-margin
  }
  const priority=new Set()
  for(const o of game.legacyScenery??[]) {
    if(o.classicType!=='BeamEffect')continue
    priority.add(o.classicEffectSource)
    priority.add(o.classicEffectTarget)
  }
  function crossing(a,b) {
    const left=cos*(a.x-eye.x)-sin*(a.y-eye.y),right=cos*(b.x-eye.x)-sin*(b.y-eye.y)
    if(left*right>0 || left===right)return false
    const t=left/(left-right)
    return sin*(a.x-eye.x+t*(b.x-a.x))+cos*(a.y-eye.y+t*(b.y-a.y))>0
  }
  const events=game.events.filter(e=>{
    const beam=e.type==='fire' && e.weapon==='beam'
    const local=e.from.id===p.id || e.to.id===p.id
    if(!local && !inView(e.from) && !inView(e.to) && !(beam && crossing(e.from,e.to)))return false
    if(beam || local) {priority.add(e.from.id);priority.add(e.to.id)}
    return true
  })
  const objects=game.objects.filter(o=>o.kind!=='ship' || inView(o) || priority.has(o.id))
  const projectiles=game.projectiles.filter(inView)
  return compactFleet({...game,objects,projectiles,events})
}

// Reserve small camera samples between large scene updates. They count
// against the same peer budget, and never change the delta's base frame.
function sendPose(viewer,state,budget) {
  const {game,status}=state, p=game?.player
  if(!viewer.revision || status!=='running' || viewer.base?.status!=='running' || !p ||
      viewer.base.selected!==state.selected || viewer.base.game?.player?.id!==p.id ||
      !(game.time>viewer.poseTime) || ![game.time,p.x,p.y,p.heading,p.speed].every(Number.isFinite))return
  const previous=viewer.base.game
  const packet={kind:'screenPose',base:viewer.revision,motion:[game.time,p.x,p.y,p.heading,p.speed]}
  if((previous.alert!==game.alert || previous.alertSince!==game.alertSince) &&
      ['green','yellow','red'].includes(game.alert) && Number.isFinite(game.alertSince??0))
    packet.alert=[game.alert,game.alertSince??0]
  if(previous.player.warpLevel!==p.warpLevel || previous.player.warp!==!!p.warp ||
      p.justJumped || previous.player.justJumped || p.jumpDelay || previous.player.jumpDelay) {
    const drive=[p.warpLevel||0,p.jumpDelay||0,p.justJumped||0,p.warp?1:0]
    if(drive.every(Number.isFinite))packet.drive=drive
  }
  const text=JSON.stringify(packet)
  const {link}=viewer.peer
  if(budget.take(link,text) && write(link,text))viewer.poseTime=game.time
}
const credentials={
  pick:n=>Math.floor(crypto.getRandomValues(new Uint32Array(1))[0]*n/2**32),
  token:()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join(''),
  id:nonce,
  // Like the room's resume key, browser pairings are scoped to the host
  // tab. Neither this key nor the registration records enter a game frame.
  key:token=>token,
}

// Projectors share the authenticated room link but never join the simulation
// as a seat. A connection remains either a controller or a receiver for life.
export class WebScreens extends ScreenRegistry {
  constructor({code,clients,budget,show,error,fleetCommand,requestShips=()=>{},address=new URL('../screen/',location.href).href,storage=memory}) {
    super({code,url:address,credentials,changed:()=>this.refresh()})
    Object.assign(this,{peers:clients,budget,show,error,storage,requestShips,fleetCommand})
    this.viewers=new Map()
    this.requestedShips=[]
    this.key='epsilon-tv:web-screens:1:'+code
    const records=storage.load(this.key)
    if (records) try { this.restore(records) } catch {
      this.devices.clear()
      this.warning='Saved layouts could not be read. Pair the displays again.'
    }
  }
  persist(records) {
    this.warning=this.storage.save(this.key,records.filter(device=>!device.fleetCode).map(stored))?undefined:
      'Tab storage unavailable. Pair again if the TV reloads.'
    return true
  }
  forget() {
    this.storage.save(this.key,null)
  }
  snapshot() {
    return {...super.snapshot(),roomCode:this.inviteCode}
  }
  admin(peer) {
    const authorized=!!peer.seat && peer.seat===manager(this.state)
    if (authorized || peer.hasScreens)
      peer.send({kind:'screenAdmin',screens:authorized?this.snapshot():null})
    peer.hasScreens=authorized
  }
  update(state,{mission,scenes}={}) {
    const previous=this.state
    const previousScenes=this.shipScenes
    this.state=state
    this.shipScenes=scenes
    this.updateInvitations(state.fleet,state.room,state.scenarios?.find(entry=>entry.id===state.selected)?.title)
    const fleetChanged=this.setFleet(mission,state.fleet?.ships??state.game?.classicPlayerShips??[])
    const calibrationEnded=previous?.status==='lobby' && state.game && this.endCalibration()
    if (fleetChanged || calibrationEnded) this.refresh()
    else if (manager(state)!==manager(previous)) {
      for(const peer of this.peers()) if(peer.seat)this.admin(peer)
    }
    if (this.frames && (state.game!==previous?.game || scenes!==previousScenes || state.status!==previous?.status ||
        state.settings.quality!==previous?.settings.quality || state.settings.reduced!==previous?.settings.reduced))
      this.dirty=true
  }
  refresh() {
    if (this.closed) return
    for (const peer of this.peers()) if(peer.seat)this.admin(peer)
    let active=false
    const ships=new Set()
    for (const device of this.devices.values()) {
      const viewer=device.client
      if (!viewer)continue
      active=true
      const {id,name,config,test,testAge,shipId,shipName}=metadata(device)
      if (shipId) ships.add(shipId)
      if (viewer.shipId!==shipId) {
        viewer.shipId=shipId
        viewer.base=null
        viewer.revision=0
        viewer.projected=false
        viewer.layoutChanged=true
      }
      if(viewer.config!==config) {
        viewer.config=config
        viewer.layoutChanged=true
      }
      viewer.peer.send({kind:'screenLayout',screen:{id,name,config,test,testAge,...(shipId&&{shipId,shipName})}})
    }
    if (active && !this.frames) { this.frames=new Frames();this.dirty=true }
    if (!active) this.frames=null
    if (ships.size!==this.requestedShips.length || this.requestedShips.some(id=>!ships.has(id))) {
      this.requestedShips=[...ships]
      this.requestShips(this.requestedShips)
    }
    this.show()
  }
  manage(action,peer) {
    if (!screenActions.has(action?.type))return false
    const error=peer?message=>peer.send({kind:'error',message}):this.error
    if (peer && (!peer.seat || manager(this.state)!==peer.seat))
      error('Admin access required.')
    else super.manage({error},action)
    return true
  }
  receive(id,peer,packet) {
    if (peer.projector) {
      if (packet.kind==='sync') {
        peer.projector.revision=0
        peer.projector.base=null
      } else if(packet.kind==='projector' && ['screenSize','screenFleet'].includes(packet.action?.type)) {
        super.receive(peer.projector,packet.action)
      } else peer.send({kind:'error',message:'Screens are display-only.'})
      return true
    }
    if (packet.kind==='projector') {
      if (peer.seat || peer.controller || packet.action?.type!=='screenHello') {
        peer.send({kind:'error',message:'Use a separate tab for a projector.'})
        return true
      }
      const viewer=peer.projector={
        peer,revision:0,base:null,
        send:message=>{
          if(message.type==='screenPending') {viewer.revision=0;viewer.base=viewer.stream=null}
          const {type,...data}=message
          peer.send({kind:type,...data})
        },
        close:()=>{
          viewer.base=viewer.stream=null
          peer.send({kind:'screenMoved'})
        },
        error:message=>peer.send({kind:'error',message})
      }
      this.viewers.set(id,viewer)
      this.attach(viewer)
      if(packet.action.fleetCode!==undefined && peer.code!==packet.action.fleetCode)
        viewer.send({type:'fleetUnavailable'})
      else super.receive(viewer,packet.action)
      return true
    }
    if (packet.kind==='command') {
      peer.controller=true
      return this.manage(packet.action,peer)
    }
    return false
  }
  detach(id) {
    const viewer=this.viewers.get(id)
    if (!viewer) return false
    this.viewers.delete(id)
    super.detach(viewer)
    viewer.base=viewer.stream=viewer.device=null
    return true
  }
  tick() {
    const frames=this.frames, state=this.state
    if (!frames || !state || this.closed)return
    const peers=[...this.peers()].filter(p=>p.ready && !p.link.direct && (p.seat||p.projector?.device)).length
    for(const viewer of this.viewers.values()) {
      const {peer}=viewer, {link}=peer
      if(!viewer.device || !peer.ready || congested(link))continue
      const shipId=viewer.device.shipId
      const shipGame=shipId && this.ships.has(shipId) ? this.shipScenes?.[shipId]??null : null
      const poseState=shipId?{...state,game:shipGame}:state
      if(!this.budget.ready(link,peers)) {
        sendPose(viewer,poseState,this.budget)
        continue
      }
      if(this.dirty) {
        const {settings,status,selected,game}=state
        frames.update({status,selected,settings:{quality:settings.quality,reduced:settings.reduced},
          game:status==='lobby'?null:visualGame(game)})
        this.dirty=false
      }
      if(viewer.lastScene===frames.revision && viewer.revision && !viewer.layoutChanged)continue
      // The filtered set depends on the bearing of this receiver. Its
      // deltas must always compare against its own last successful frame.
      const stream=viewer.stream??=new Frames()
      const snapshot=shipId?{...frames.current,game:shipGame}:frames.current
      if(!snapshot.game || viewer.base?.selected!==snapshot.selected)viewer.projected=false
      const encode=project=>{
        stream.update(project?{...snapshot,game:projectScene(snapshot.game,viewer.config)}:snapshot)
        return stream.wire(viewer.revision,true,viewer.base,project)
      }
      const projected=!link.direct || viewer.projected
      let payload=encode(projected)
      // Direct connections normally receive every bearing. Under the
      // hard message limit, prefer the same view-aware projection as the
      // relay to losing a whole screen in exceptionally dense missions.
      if(payload.length>256000 && !projected && snapshot.game?.classic) {
        viewer.projected=true
        payload=encode(true)
      }
      if(payload.length>256000) {
        if (!viewer.oversize)peer.send({kind:'error',message:'Too many objects for this browser display. Try a smaller mission.'})
        viewer.oversize=true
        continue
      }
      viewer.oversize=false
      if(!this.budget.take(link,payload)) {
        sendPose(viewer,poseState,this.budget)
        continue
      }
      if(write(link,payload)) {
        viewer.revision=stream.revision
        viewer.base=stream.current
        viewer.lastScene=frames.revision
        viewer.poseTime=stream.current.game?.time
        viewer.layoutChanged=false
      }
    }
  }
  close() {
    this.closed=true
    for (const viewer of this.viewers.values())viewer.base=viewer.stream=viewer.device=null
    this.viewers.clear()
    this.frames=this.state=null
    super.close()
  }
}
