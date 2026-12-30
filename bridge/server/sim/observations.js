import {attachGMMap} from './classic-gm.js'
import {gmRadio} from './classic-comms.js'
import { classicAllowedRoles, classicBridge, classicObserverView, classicMultiCrew, classicPlayerShips, primaryClassicShip } from './classic-crews.js'
import { classicVisibility, classicScanState } from './classic-science.js'
import { canClassicDock } from './classic-flight.js'
import { clearance, inTransit, laneBusy } from './hangars.js'
import { hangarView, observerBerth, exitView } from './hangar-view.js'
import { glassOrder } from './glaziers.js'
import { fighterConsole } from '../../client/classic-roles.js'
import { driveSet } from '../../client/classic-rules.js'
const missileKinds = new Map([['HomingMissile','homing'],['Nuke','nuke'],['EMPMissile','emp'],['HVLI','hvli']])
// Scan availability is calculated in the same visibility pass as the radar.
// Keep it off TV snapshots and sparse fleet pips; the station projection
// enriches only its bounded full contact records.
const scannerViews=new WeakMap()

// Original mission scripts and NPC orders are private to the simulation.
// A TV needs visible meshes. A console only needs tracked sensor contacts.
function radarDimensions(item,o) {
  if(o.radarTraceRadius!==undefined)item.radarTraceRadius=o.radarTraceRadius
  if(o.radarTraceMinSize!==undefined)item.radarTraceMinSize=o.radarTraceMinSize
  if(o.radarTraceMaxSize!==undefined)item.radarTraceMaxSize=o.radarTraceMaxSize
}
const landmarkKeys=['radarBlockRadius','radarBlockBehind','classicShareRadar','collisionRadius','warpJammerRadius','localSkybox','points','surfaceTexture','cloudTexture','cloudRadius','atmosphereTexture','atmosphereRadius',
  'atmosphereColor','planetRadius','planetDistance','axialRotationTime','spin','zonePoints','zoneColor',
  'classicZone','gravityRadius','radarTrace','shortRangeRadarRange','longRangeRadarRange','scanLevel',
  'classicScanLevel','classicScannable','classicScanDescription','classicSignature','classicHackable',
  'skyboxFadeDistance','classicNebulaVariant','lifetimeAt','lifetimeDuration','classicEffectSource','classicEffectTarget',
  'classicEffectSourceOffset','classicEffectTargetOffset','classicEffectTexture','classicEffectRing','classicEffectRadar',
  'classicEffectSoundPower','classicEffectSound','color','radarScale','radarColor']
function contact(o,visible=true,observer,relation=o.relation,display=false) {
  const {id,name,kind,classicType,model,x,y,heading,faction,hull,shields,scanned}=o
  const item={id,name,kind,classicType,model,x,y,heading,relation,faction,hull,shields,scanned}
  for(const key of ['shieldStyle','explosionStyle','shieldsUp','shieldChangedAt'])if(o[key]!==undefined)item[key]=o[key]
  if(o.classicEntityId && o.classicEntityId!==id)item.classicEntityId=o.classicEntityId
  radarDimensions(item,o)
  if(o.z!==undefined)item.z=o.z
  if(display&&o.apronExit)item.apronExit=exitView(o.apronExit)
  if(o.classicModel)item.classicModel=o.classicModel
  if(o.radius)item.radius=o.radius
  if(o.speed!==undefined||o.velocity!==undefined)item.speed=o.classicType==='PlayerSpaceship'?o.speed:o.velocity??0
  if(!visible) item.outOfRange=true
  if(display && o.classicType==='CpuShip') {
    const scan=classicScanState(o,observer)
    item.scanned=scan==='simple'||scan==='full'
    item.classicScanLevel=scan
    // A TV renders ships and radar pips. Supply the expensive weapon,
    // scan and subsystem records only to the crew receiving those tracks.
    for(const key of ['classicShareRadar','radarTrace','radarBlockRadius','radarBlockBehind',
      'shortRangeRadarRange','warpJammerRadius','radarScale','radarColor','spin','collisionRadius']) {
      if (o[key]!==undefined)item[key]=o[key]
    }
    if(o.classicProperties?.shortRangeRadarRange!==undefined)item.shortRangeRadarRange=o.classicProperties.shortRangeRadarRange
    return item
  }
  if(o.classicType!=='Asteroid') {
    for(const key of landmarkKeys)if(o[key]!==undefined)item[key]=o[key]
    for (const key of ['shortRangeRadarRange','longRangeRadarRange']) if(o.classicProperties?.[key]!==undefined)item[key]=o.classicProperties[key]
    const scan=classicScanState(o,observer)
    item.classicScanLevel=scan
    item.scanned=scan==='simple'||scan==='full'
    item.classicScannable=scan!=='full' && (o.kind==='ship'||!!o.classicProperties?.scanningParameters)
    item.classicScanDescription=o.classicDescriptions?.[scan]??(item.scanned?o.description:'')
    if(o.classicProperties?.radarSignatureInfo)item.classicSignature=o.classicProperties.radarSignatureInfo
    if(o.classicSystems && (relation!=='ally'||scan==='none'))item.classicHackable=Object.keys(o.classicSystems)
      .filter(k=>o.classicSystems[k].canHack!==false)
    if((scan==='full'||relation==='ally')&&o.classicSystems) {
      const systems=Object.entries(o.classicSystems)
      item.classicSystemHealth=Object.fromEntries(systems.map(([key,system])=>[key,system.health]))
      item.classicHacked=Object.fromEntries(systems.map(([key,system])=>[key,system.hacked]))
    }
    if(item.scanned||relation==='ally') {
      for (const key of ['description','beamFrequency','shieldFrequency','classicTemplate','classicTypeName','classicHullMax','classicShieldMax',
        'classicShieldLevels','classicBeamWeapons','classicSystemHealth','fireRange','damage']) if(o[key]!==undefined)item[key]=o[key]
    }
  }
  return item
}

export function flightState(engine,shipId,stationOnly=false,display=false) {
  const {state}=engine
  const multi=classicMultiCrew(engine)
  const observer=multi && shipId ? engine.getObject(shipId) : primaryClassicShip(engine)
  const ship=observer??classicObserverView(engine)
  const bridge=classicBridge(engine,ship)
  const {classicProperties,classicStationState,classicScanStates,classicDescriptions,legacyOrder,classicComponents,
    hangarCrew,hangarVisits,hangarManualEntry,traffic,apronFlight,apronExit,berth,...player}=ship
  if(apronExit&&!stationOnly)player.apronExit=exitView(apronExit)
  if (apronFlight) {
    const {host,altitude,ceiling,ahead,vY,lift,lastHit}=apronFlight
    player.manual={host,altitude,ceiling,ahead,vY,lift}
    if(lastHit&&state.time-lastHit.at<4)player.manual.lastHit={label:lastHit.label,speed:lastHit.speed}
    if(!stationOnly)player.berth=observerBerth(ship)
  }
  if (berth) player.berth=stationOnly ? {host:berth.host,phase:berth.phase,lane:berth.lane,bay:berth.bay} : observerBerth(ship)
  if (berth?.phase==='parked') {
    const order=glassOrder(ship,bridge,state.time)
    if(order)player.berth.windows=order
  }
  if (berth?.phase==='parked' && inTransit(engine.getObject(berth.host))) player.berth.launchBlocked='Carrier in transit'
  else if (berth?.phase==='parked' && laneBusy(engine,{id:berth.host},berth.lane)) player.berth.launchBlocked='Approach in use'
  if (ship.hangar && !stationOnly) Object.assign(player,hangarView(state,ship,ship))
  if(classicProperties) {
    const {autoCoolant,autoRepair,maxCoolant,canScan,canHack,canDock,canCombatManeuver,canSelfDestruct,canLaunchProbe}=classicProperties
    player.classicProperties={autoCoolant,autoRepair,maxCoolant,canScan,canHack,canDock,canCombatManeuver,canSelfDestruct,canLaunchProbe}
    player.classicShortRange=(classicProperties.shortRangeRadarRange||5000)/100
    player.classicLongRange=(classicProperties.longRangeRadarRange||30000)/100
  }
  // A script can switch the player's faction in the middle of a call. A
  // faction with no balance starts at zero, regardless of the old account.
  player.classicReputation=engine.story.legacy ? engine.story.legacy.reputation?.['@'+player.faction]??0 : player.reputation??0
  player.reputation=player.classicReputation
  const canSee=classicVisibility(engine,ship)
  const scanMasks=new Map()
  const others=ship===state.player?state.objects:[state.player,...state.objects]
  const relation=faction=>engine.scenario.factionRelation?.(player.faction,faction,engine)
  const objects=[]
  const projectiles=engine.projectiles.map(({id,x,y,heading,type,from,to,speed,age,scale})=>({id,x,y,heading,type,from,to,speed,age,scale}))
  for(const o of others) {
    if(o===ship||o.internalDocked||o.classicDestroyed||o===state.player&&!o.classicType)continue
    const scannable=!!observer&&(o.kind==='ship'||!!o.classicProperties?.scanningParameters)
    const mask=scannable?canSee.scanMask(o):null
    const visible=mask===null?canSee(o):!!(mask&4)
    // Ship-only visible contacts already pass the range check on the client.
    // Record exceptions and, when a probe is linked, each scanner's result.
    if(visible&&mask!==null&&(canSee.linkedProbe||!(mask&1)))scanMasks.set(o.id,mask&3)
    const ownBay=berth?.host===o.id || apronFlight?.host===o.id
    if(stationOnly&&!visible&&!ownBay&&o.id!==bridge.hail?.id&&o.id!==ship.docked)continue
    // Lua can build a missile from components without ever using a tube.
    // It still produces the same trace, exhaust and radar blip.
    const missile=missileKinds.get(o.classicType)
    if(missile) {
      const {id,x,y,heading}=o
      projectiles.push({id,x,y,heading,type:missile,scale:1,age:o.classicAge??0,
        speed:o.classicMissileFlight?.speed??0,from:o.classicExplosionOnTouch?.owner??null,
        to:o.classicMissileHoming?.target??null})
      if(!o.classicModel)continue
    }
    const item=contact(o,visible,player.faction,multi?relation(o.faction):o.relation,display)
    if (o.hangar && (visible || ownBay || !stationOnly)) {
      if (!stationOnly) Object.assign(item,hangarView(state,o,ship))
      else item.hangar=o.hangar
      if (visible && item.relation!=='hostile' && !berth) item.bayRestriction=clearance(engine,ship,o).reason
    }
    if ((o.berth || o.apronFlight) && !stationOnly) item.bayHost=o.berth?.host??o.apronFlight.host
    if (visible && (o.kind==='ship' || o.kind==='station') && canClassicDock(engine,ship,o)) item.classicDockable=true
    if (o.classicType==='ScanProbe')item.classicCanLinkProbe=o.classicProbeOwner===ship.id || ship.classicRadarLink===o.id
    objects.push(item)
  }
  if(observer)scannerViews.set(ship,scanMasks)
  const legacyScenery=stationOnly?[]:(state.legacyScenery??[]).map(o=>{
    if(o.classicType!=='VisualAsteroid')return contact(o)
    const {id,x,y,z,radius,heading,classicModel,classicType,spin}=o
    return {id,x,y,z,radius,heading,classicModel,classicType,spin}
  })
  const classicDBChanges=engine.story.legacy?.database??{}
  const classicSpawnable=engine.scenario.spawnableTemplates?.(engine).map(({id,label,drives})=>({id,label,drives}))??[]
  const {classicCrews,classicCrew,classicObserverAnchor,classicWreck,classicHandover,classicNextScenario,classicScriptShutdown,...common}=state
  const view={...common,...(multi?bridge:{}),player,objects,legacyScenery,classicDBChanges,classicSpawnable,projectiles}
  if(multi) {
    // Older archives may carry a stale copy in the primary bridge.
    if(state.classicMessage)view.classicMessage=state.classicMessage
    view.classicGM={...state.classicGM,radio:gmRadio(engine)}
    attachGMMap(engine,view)
    view.classicPlayerShips=classicPlayerShips(engine)
      .filter(o=>engine.scenario.fleetRules?.enabled!==false || o===ship || o.id===state.classicPrimaryShip)
      .map(o=>({
      id:o.id,name:o.name,template:o.classicTemplate,faction:o.faction,locked:!!o.classicProperties?.controlCode,
      drives:driveSet(o.classicWarpDrive,o.classicJumpDrive),
      controlled:o.id===state.classicPrimaryShip,aboard:o===ship,
      ...(fighterConsole(o)&&{fighter:true}),
      ...(Array.isArray(o.classicAllowedPositions)&&{allowedRoles:classicAllowedRoles(o)}),
    }))
    view.classicControls=(state.classicControls??[]).filter(c=>c.entity===ship.id).map(c=>({...c,entity:'player'}))
    if (!observer) {
      view.classicWaiting=true
      if (classicWreck) Object.assign(view,classicWreck)
    } else if (!shipId && classicHandover) view.shipLoss=classicHandover
    if (state.outcome && state.classicWinningFaction) {
      const success=state.classicWinningFaction===ship.faction||relation(state.classicWinningFaction)==='ally'
      view.outcome={...state.outcome,success,title:success?'Mission complete':'Mission failed'}
    }
  }
  return view
}

// A crowded sector must never hide a visible ship. Keep full telemetry
// for nearby contacts and each role's selection. Other blips refresh at
// radar sweep cadence and can be promoted immediately by tapping them.
// A sweep stores geometry only. Removal and occlusion take effect now.
const sweeps=new WeakMap()
function sparseMarks(objects,pinned,player,time,engine) {
  const ship=engine?.getObject(player.id)
  let sweep=ship && sweeps.get(ship)
  const interval=Math.floor(time*2)
  if (!sweep || sweep.interval!==interval || time<sweep.time) {
    sweep={interval,time,positions:new Map()}
    if (ship)sweeps.set(ship,sweep)
  }
  const marks=[]
  for(const o of objects) {
    if(o.outOfRange || pinned.has(o.id))continue
    const relation=o.relation==='ally'||o.scanned||o.classicScanLevel==='fof'?o.relation:'unknown'
    let mark=sweep.positions.get(o.id)
    if(!mark || mark.relation!==relation || mark.kind!==o.kind) {
      mark={id:o.id,kind:o.kind,relation,x:Math.round(o.x*100)/100,y:Math.round(o.y*100)/100}
      radarDimensions(mark,o)
      if(o.kind==='ship')mark.heading=Math.round(o.heading??0)%360
      sweep.positions.set(o.id,mark)
    }
    marks.push(mark)
  }
  return marks
}

export function stationState(game,engine,{instrumentsOnly=false}={}) {
  if(!game?.classic)return game
  const {legacyScenery,objects,player,classicTracks,...rest}=game
  const pinned=new Set([game.target,player.destination,player.docked,player.manual?.host,player.classicRadarLink,game.scan?.id,game.hail?.id,game.hack?.id,
    ...Object.values(classicTracks??{})].filter(Boolean))
  const distance=o=>(player.x-o.x)**2+(player.y-o.y)**2
  // Keep mission targets and stations ahead of decorative terrain. Preserve
  // original order after limiting so small movements produce small deltas.
  const tracks=[], debris=[], features=[]
  for (const o of objects) {
    if (pinned.has(o.id)||o.outOfRange)continue
    if (o.classicCanLinkProbe || o.classicDockable) pinned.add(o.id)
    else if (o.classicType==='Zone'||o.classicType==='Nebula'||o.radarBlockRadius||o.localSkybox) features.push(o)
    else if (o.classicType==='Asteroid')debris.push(o)
    else tracks.push(o)
  }
  const nearest=(a,b)=>distance(a)-distance(b)
  if(features.length>96) features.sort(nearest).length=96
  for(const o of features)pinned.add(o.id)
  if(tracks.length>128) tracks.sort(nearest).length=128
  if(debris.length>96) debris.sort(nearest).length=96
  for(const o of tracks)pinned.add(o.id)
  for(const o of debris)pinned.add(o.id)
  let projectiles=(game.projectiles??[]).filter(o=>distance(o)<(player.classicShortRange??50)**2)
  // Phones draw the missile traces on radar. Only the exterior uses the
  // exhaust clock, which would otherwise change every missile every tick.
  if(instrumentsOnly)projectiles=projectiles.map(({age,...track})=>track)
  const visible=objects.filter(o=>pinned.has(o.id)&&!o.outOfRange)
  if(engine) for(let i=0;i<visible.length;++i) {
    const item=visible[i]
    if(item.classicType!=='CpuShip'||item.classicScanDescription!==undefined)continue
    const o=engine.getObject(item.id)
    if (!o)continue
    const details=contact(o,true,player.faction,item.relation)
    if(item.classicDockable)details.classicDockable=true
    if(item.hangar) { details.hangar=item.hangar; details.bayRestriction=item.bayRestriction }
    if(!details.scanned) {
      details.description='Unscanned contact.'
      delete details.beamFrequency
      delete details.shieldFrequency
    }
    // A contact report shows the number of mounts and integer readouts.
    // Never stream every NPC's changing mount cooldowns to every phone.
    // The ship being flown, exterior camera and simulation retain full data.
    if(details.classicBeamWeapons) {
      details.classicBeamCount=details.classicBeamWeapons.length
      delete details.classicBeamWeapons
    }
    if(Number.isFinite(details.shields))details.shields=Math.round(details.shields)
    if(details.classicShieldLevels)details.classicShieldLevels=details.classicShieldLevels.map(Math.round)
    if(details.classicSystemHealth) {
      const systems={}
      for (const key of Object.keys(details.classicSystemHealth))systems[key]=Math.round(details.classicSystemHealth[key])
      details.classicSystemHealth=systems
    }
    visible[i]=details
  }
  const scanMasks=engine&&scannerViews.get(engine.getObject(player.id))
  if(scanMasks?.size)for(let i=0;i<visible.length;i++) {
    const item=visible[i], mask=scanMasks.get(item.id)
    if(mask!==undefined&&item.classicScannable)visible[i]={...item,classicScanSources:mask}
  }
  // Do not spend each browser station's bandwidth on the audiovisual
  // effects of other ships exchanging fire. Keep all local ship events
  // and the independent hail.impact record used by the comms repeater.
  const events=(game.events??[]).filter(e=>e.from?.id===player.id || e.to?.id===player.id ||
    !instrumentsOnly && e.to && distance(e.to)<(player.classicShortRange??50)**2)
  const marks=visible.length<objects.length ? sparseMarks(objects,pinned,player,game.time,engine) : []
  return {...rest,player,projectiles,events,objects:visible,...(marks.length&&{classicMarks:marks})}
}

// An unassigned controller may see the roster, never a rival's electronics,
// log, targeting coordinates, self-destruct challenge, conference or controls.
function waiting(game) {
  const {classic,classicMulticrew,classicPlayerShips,classicPrimaryShip,classicGM,classicMap,classicSpawnable,classicCallbackErrors,
    time,phase,objective,outcome,classicScriptError,classicScriptPaused}=game
  return {classic,classicMulticrew,classicWaiting:true,classicPrimaryShip,classicGM,classicMap,classicSpawnable,classicCallbackErrors,
    classicPlayerShips:classicPlayerShips.map(s=>({...s,aboard:false})),time,phase,objective,outcome,classicScriptError,classicScriptPaused,
    player:{id:null,hull:0,energy:0,shields:0},objects:[],choices:[],log:[],events:[],alert:'green'}
}

export function syncCrews(engine,crew) {
  if (!engine?.state.classic) return
  if (!classicMultiCrew(engine)) {
    engine.state.classicCrew=crew.filter(c=>c.connected!==false).map(c=>c.role)
    return
  }
  engine.setClassicCrews(crew.map(({id,role,connected})=>({id,role,connected})))
  for (const seat of crew) {
    seat.shipId=engine.classicCrewShip(seat.id)
    const assignment=engine.classicCrewSeat(seat.id)
    seat.role=assignment?.role??seat.role
    if(assignment?.classicConsole) seat.classicConsole=assignment.classicConsole
    if(assignment?.returnStation) {
      const {shipId,role}=assignment.returnStation
      seat.returnStation={shipId,role}
    } else delete seat.returnStation
    if(assignment?.loss) seat.lossId=assignment.loss.id
    else delete seat.lossId
  }
}

export function streamId(seat) {
  return (seat.shipId??'unassigned')+(seat.admin?'/admin':'')+(seat.lossId?'/loss/'+seat.lossId:'')
}

// Generate at most one radar projection per occupied ship and tick. Only the
// primary TV needs full artwork. The keyed map stays inside the host.
export function stationViews(engine,crew,game,options) {
  if (!game?.classicMulticrew) return null
  const views={},cache=new Map()
  const live=new Set(classicPlayerShips(engine).map(o=>o.id))
  for (const seat of crew) {
    if(seat.connected===false)continue
    const key=streamId(seat)
    if(views[key])continue
    if(!cache.has(seat.shipId)) {
      const view=!live.has(seat.shipId) ? waiting(game) : stationState(
        seat.shipId===game.player.id ? game : engine.snapshot(seat.shipId,true,true),engine,options)
      cache.set(seat.shipId,view)
    }
    // An unassigned seat can belong to a different ship or be joining
    // for the first time. Never give it another crew's casualty report.
    const base=cache.get(seat.shipId)
    const loss=seat.lossId && engine.classicCrewSeat(seat.id)?.loss
    let view=base
    if(loss || base.shipLoss) {
      view={...base}
      if(loss)view.shipLoss=loss
      else delete view.shipLoss
    }
    if(seat.admin)views[key]=view
    else {
      const {classicGM,classicMap,classicSpawnable,classicCallbackErrors,classicScriptLog,...shared}=view
      views[key]=shared
    }
  }
  return views
}
