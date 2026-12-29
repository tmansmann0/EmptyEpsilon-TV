import { classicBridge } from './classic-crews.js'
import { serviceGlass } from './glaziers.js'
import { relation } from './classic-ai.js'
import { clamp, distance, efficiency, failure, inRange, RANGES, success, SYSTEMS } from './rules.js'
import { collisionRadius, dockOffset, dockingStyle, followDocked } from './collisions.js'
import { clearance, inTransit, laneBusy } from './hangars.js'
import { abortClassicDock, abortClassicJump, driveBlockReason, requestClassicDock, serviceClassicDock, setClassicManeuver, startClassicJump, undockClassic } from './classic-flight.js'
import { classicAutomatic, classicCoolant, classicCoolantReserve, classicRepair } from './classic-systems.js'
import { cancelClassicScan, clickClassicHack, closeClassicHack, launchClassicProbe, linkClassicProbe, resetClassicHack, startClassicHack, tuneClassicScan } from './classic-science.js'
import { addClassicWaypoint, moveClassicWaypoint, classicWaypointLabel, removeWaypointAt } from './classic-waypoints.js'

export const stationFields={
  serviceGlass:[],
  waypoint:['x','y'],moveWaypoint:['id','x','y'],removeWaypoint:['id'],probe:['x','y'],
  frequency:['system','value'],subsystem:['value'],load:['ammo'],tune:['value'],
  strafe:['direction'],boost:[],maneuver:['boost','strafe'],dock:['id'],undock:[],jump:['distance'],abortJump:[],coolant:['system','value'],
  coolantReserve:['value'],autoCoolant:['enabled'],autoRepair:['enabled'],moveRepair:['crew','x','y'],
  scanTune:['index','value'],scanCancel:[],linkProbe:['id'],hack:['id','system','game'],hackCell:['x','y','flag'],hackReset:[],hackClose:[],
  selfDestructActivate:[],selfDestructCancel:[],selfDestructConfirm:['index','code']
}

export const inSensorRange=(state,target)=>
  [state.player,...state.probes].some(from=>distance(from,target)<=RANGES.scan)

export function bandOf(id,offset=0) {
  return 1+([...id].reduce((sum,char)=>sum+char.codePointAt(0),offset)%5)
}

function place(engine,a,{player,bridge}) {
  const {probes,waypoints}=bridge
  if (a.type==='probe'&&engine.scenario.legacy) return launchClassicProbe(engine,a.x,a.y,player)
  const limit=engine.state.classic?1000000:5000
  if (!inRange(a.x,-limit,limit) || !inRange(a.y,-limit,limit)) return failure('Invalid map position.')
  if (a.type==='moveWaypoint') {
    const waypoint=waypoints.find(w=>w.id===a.id)
    if (!waypoint) return failure('Unknown waypoint.')
    if (engine.state.classic) moveClassicWaypoint(bridge,classicWaypointLabel(waypoint),a.x,a.y)
    else Object.assign(waypoint,{x:a.x,y:a.y})
    engine.log('Relay moved '+waypoint.name+'.',player)
  } else if (a.type==='probe') {
    if (!player.probes) return failure('No probes left. Dock to resupply.')
    if (distance(player,a)>200) return failure('Probe range is 200 km.')
    player.probes--
    probes.push({id:'probe-'+ ++engine.markId,x:a.x,y:a.y,remaining:150})
    engine.log('Relay probe deployed. Remote scans available within 35 km.',player)
  } else {
    if (waypoints.length>=9) return failure('Remove a waypoint before adding another.')
    let waypoint
    if (engine.state.classic) waypoint=addClassicWaypoint(bridge,a.x,a.y)
    else {
      const n=++engine.markId
      waypoint={id:'wp-'+n,name:'WP '+n,x:a.x,y:a.y}
      waypoints.push(waypoint)
    }
    if (!waypoint) return failure('Remove a waypoint before adding another.')
    engine.log('Relay plotted '+waypoint.name+'.',player)
  }
  return success()
}

function removeWaypoint(engine,{id},{player,bridge}) {
  const {waypoints}=bridge
  const i=waypoints.findIndex(w=>w.id===id)
  if (!removeWaypointAt(bridge,player,i)) return failure('Unknown waypoint.')
  return success()
}

function maneuver(engine,a,{player:p}) {
  const side=a.type==='strafe'
  if (side && ![-1,1].includes(a.direction)) return failure('Select port or starboard.')
  if (engine.scenario.legacy) {
    if (!p.classicCombat) return failure('This ship has no combat maneuvering thrusters.')
    if (a.type==='maneuver') {
      if (a.boost!==undefined&&!inRange(a.boost,0,1) || a.strafe!==undefined&&!inRange(a.strafe,-1,1)) return failure('Invalid maneuver request.')
      p.classicCombatPulse=0
      setClassicManeuver(p,a)
    } else {
      setClassicManeuver(p,{boost:side?0:1,strafe:side?a.direction:0})
      p.classicCombatPulse=.7
    }
    return success()
  }
  if (a.type==='maneuver') return failure('Continuous combat maneuvering is available on original ship templates.')
  if (p.maneuver<25 || p.energy<3 || p.warp || p.warpLevel>0 || efficiency(p.systems.engines)<.15)
    return failure('Maneuver requires impulse power and 25% thruster charge.')
  const angle=(p.heading+(side?90*a.direction:0))*Math.PI/180
  p.maneuver-=25
  p.energy-=3
  const speed=side?p.combatStrafeSpeed??4:p.combatBoostSpeed??7
  engine.burst={vx:Math.sin(angle)*speed,vy:Math.cos(angle)*speed,left:.7}
  return success()
}

function dock(engine,a,{player:p}) {
  if (a.type==='undock') {
    if (engine.scenario.legacy) {
      if (p.docked && p.classicProperties?.canDock === false) return failure('Undocking is disabled.');
      const host=engine.getObject(p.docked)
      if (p.berth?.phase==='parked' && inTransit(host)) return failure('Wait for the carrier to return to impulse.')
      if (p.berth?.phase==='parked' && host && laneBusy(engine,host,p.berth.lane)) return failure('Wait for traffic to clear the launch lane.')
      return (abortClassicDock(p,engine.state.time)||undockClassic(p,engine.state.time,host,engine))?success():failure('No docking maneuver is active or impulse power is unavailable.')
    }
    if (p.docking) {
      p.docking=null
      p.throttle=0
      return success()
    }
    p.docked=null
    return success()
  }
  const o=engine.getObject(a.id)
  const affiliation=o&&(engine.state.classic?relation(engine,p,o):o.relation)
  if (!o || o===p || (o.kind!=='station' && !(o.kind==='ship' && (engine.state.classic || affiliation==='ally'))) || affiliation==='hostile')
    return failure('Choose a compatible, non-hostile docking bay.')
  if (engine.scenario.legacy && o.hangar) {
    const {reason}=clearance(engine,p,o)
    if (reason) return failure(o.name+' · '+reason)
  }
  if (engine.scenario.legacy && !dockingStyle(p,o)) return failure('This docking bay does not accept your ship class.')
  if (engine.scenario.legacy) return requestClassicDock(engine,p,o)?success():failure('Approach within docking range on impulse.')
  const range=Math.max(10,collisionRadius(o)+collisionRadius(p)+1)
  if (distance(o,p)>range || p.warp || p.warpLevel>0 || p.jumpDelay>0) return failure('Approach within docking range on impulse.')
  engine.dockOffset=dockOffset(p,o)
  engine.burst=null
  engine.resupply=0
  Object.assign(p,{docked:o.id,throttle:0,speed:0,impulseSpeed:0,warp:false,warpRequest:0,warpLevel:0,destination:null})
  followDocked(engine)
  engine.log('Docked at '+o.name+'. Restoring hull, reserves and ammunition.',p)
  return success()
}

function coolant(engine,{system,value},{player,bridge}) {
  const {coolantBudget}=bridge
  if (engine.scenario.legacy) return classicCoolant(player,{system,value})
  if (!SYSTEMS.includes(system) || !inRange(value,0,10)) return failure('Invalid coolant allocation.')
  const used=SYSTEMS.reduce((sum,key)=>sum+(key===system?value:player.systems[key].coolant),0)
  if (used>coolantBudget) return failure('Release coolant from another system first.')
  player.systems[system].coolant=value
  return success()
}

function jump(engine,a,{player:p}) {
  if (!engine.scenario.legacy || !p.classicJumpDrive) return failure('This ship has no jump drive.')
  if (a.type==='abortJump') return abortClassicJump(p)?success():failure('No jump is in progress.')
  const reason=driveBlockReason(engine,p,'jump')
  if (reason) return failure(reason+'.')
  if (!inRange(a.distance,0,100000)) return failure('Select a valid jump distance.')
  if (!startClassicJump(engine,p,a.distance*100)) return failure('Jump drive is not fully charged or already in use.')
  p.destination=null
  return success()
}

function frequency(engine,a,{player:p}) {
  if (!Number.isInteger(a.value) || !inRange(a.value,1,5)) return failure('Select a band from 1 to 5.')
  if (a.type==='tune') p.sensorBand=a.value
  else if (a.system==='beam') p.beamFrequency=a.value
  else if (a.system==='shield') p.shieldFrequency=a.value
  else return failure('Unknown frequency control.')
  return success()
}

function load(engine,{ammo},{player:p}) {
  if (!['homing','emp','heavy'].includes(ammo) || !p.torpedoes || p.loadTime>0) return failure('Tube unavailable.')
  if (p.ammo!==ammo) {
    p.ammo=ammo
    p.loadTime=ammo==='heavy'?5:2
  }
  return success()
}

function subsystem(engine,{value},{player}) {
  if (!['hull','engines','weapons'].includes(value)) return failure('Unknown beam target.')
  player.subsystem=value
  return success()
}

export const stations={
  comms:{serviceGlass,waypoint:place,moveWaypoint:place,probe:place,removeWaypoint,
    linkProbe:(engine,a,{player})=>engine.scenario.legacy?linkClassicProbe(engine,a.id,{ship:player}):failure('Radar links require original scan probes.'),
    hack:(engine,a,{player})=>engine.scenario.legacy?startClassicHack(engine,a,player):failure('Hacking requires an original ship template.'),
    hackCell:(engine,a,{player})=>clickClassicHack(engine,a,player),hackReset:(engine,a,{player})=>resetClassicHack(engine,player),hackClose:(engine,a,{player})=>closeClassicHack(engine,player)},
  helm:{boost:maneuver,strafe:maneuver,maneuver,dock,undock:dock,jump,abortJump:jump},
  science:{tune:frequency,scanTune:(engine,a,{player})=>tuneClassicScan(engine,a,player),scanCancel:(engine,a,{player})=>cancelClassicScan(engine,player),
    linkProbe:(engine,a,{player})=>engine.scenario.legacy?linkClassicProbe(engine,a.id,{ship:player}):failure('Radar links require original scan probes.')},engineering:{coolant,
    serviceGlass,
    coolantReserve:(engine,a,{player})=>engine.scenario.legacy?classicCoolantReserve(player,a.value):failure('Reserve control requires an original ship template.'),
    autoCoolant:(engine,a,{player})=>engine.scenario.legacy?classicAutomatic(player,a):failure('Automatic coolant requires an original ship template.'),
    autoRepair:(engine,a,{player})=>engine.scenario.legacy?classicAutomatic(player,a):failure('Automatic repair requires an original ship template.'),
    moveRepair:(engine,a,{player})=>engine.scenario.legacy?classicRepair(player,a):failure('Repair crew movement requires an original ship template.')},weapons:{frequency,subsystem,load}
}

export function auxTick(engine,dt,p=engine.state.player) {
  const {probes}=classicBridge(engine,p)
  if (!engine.scenario.legacy) for (let i=probes.length-1;i>=0;i--) if ((probes[i].remaining-=dt)<=0) probes.splice(i,1)
  if (!engine.scenario.legacy) {
    p.loadTime=Math.max(0,p.loadTime-dt)
    p.maneuver=clamp(p.maneuver+dt*4*efficiency(p.systems.engines))
  }
  if (!engine.scenario.legacy && engine.burst) {
    const b=engine.burst
    const seconds=Math.min(dt,b.left)
    p.x+=b.vx*seconds
    p.y+=b.vy*seconds
    if ((b.left-=seconds)<=0) engine.burst=null
  }
  if (p.docked) {
    const o=engine.getObject(p.docked)
    if (!o || o.classicDestroyed || o.hull<=0 || o.relation==='hostile'&&!engine.scenario.legacy) {
      if (!p.internalDocked || !engine.scenario.legacy) { p.docked=null; p.internalDocked=false }
    }
    else {
      const classic=engine.scenario.legacy
      if (classic) {
        serviceClassicDock(p,o,dt)
      } else {
        if (o.sharesEnergy!==false) p.energy=clamp(p.energy+dt*3)
        if (o.repairsDocked!==false) p.hull=clamp(p.hull+dt*.65)
        engine.resupply+=dt
        if (engine.resupply>=15) {
          engine.resupply-=15
          p.torpedoes=Math.min(10,p.torpedoes+1)
          p.probes=Math.min(4,p.probes+1)
        }
      }
    }
  }
  if (engine.scenario.legacy) return
  for (const [key,sys] of Object.entries(p.systems)) {
    const heating=(sys.power-100)*.024+(key==='engines' && p.warp?.65:0)
    sys.heat=clamp(sys.heat+(heating-.24*sys.coolant)*dt)
    if (sys.heat>=99) sys.health=clamp(sys.health-.45*dt)
  }
}
