import { clamp, distance, efficiency, failure, inRange, RANGES, success, SYSTEMS } from './rules.js'

export const stationFields={
  waypoint:['x','y'],removeWaypoint:['id'],probe:['x','y'],
  frequency:['system','value'],subsystem:['value'],load:['ammo'],tune:['value'],
  strafe:['direction'],boost:[],dock:['id'],undock:[],coolant:['system','value']
}

export const inSensorRange=(state,target)=>
  [state.player,...state.probes].some(from=>distance(from,target)<=RANGES.scan)

export function bandOf(id,offset=0) {
  return 1+([...id].reduce((sum,char)=>sum+char.codePointAt(0),offset)%5)
}

function place(engine,a) {
  const {player,probes,waypoints}=engine.state
  if (!inRange(a.x,-5000,5000) || !inRange(a.y,-5000,5000)) return failure('Invalid map position.')
  if (a.type==='probe') {
    if (!player.probes) return failure('No probes left. Dock to resupply.')
    if (distance(player,a)>200) return failure('Probe range is 200 km.')
    player.probes--
    probes.push({id:'probe-'+ ++engine.markId,x:a.x,y:a.y,remaining:150})
    engine.log('Relay probe deployed. Remote scans available within 35 km.')
  } else {
    if (waypoints.length>=9) return failure('Remove a waypoint before adding another.')
    const n=++engine.markId
    waypoints.push({id:'wp-'+n,name:'WP '+n,x:a.x,y:a.y})
    engine.log('Relay plotted WP '+n+'.')
  }
  return success()
}

function removeWaypoint(engine,{id}) {
  const {player,waypoints}=engine.state
  const i=waypoints.findIndex(w=>w.id===id)
  if (i===-1) return failure('Unknown waypoint.')
  waypoints.splice(i,1)
  if (player.destination===id) Object.assign(player,{destination:null,throttle:0,warp:false})
  return success()
}

function maneuver(engine,a) {
  const p=engine.state.player
  const side=a.type==='strafe'
  if (side && ![-1,1].includes(a.direction)) return failure('Select port or starboard.')
  if (p.maneuver<25 || p.energy<3 || p.warp || efficiency(p.systems.engines)<.15)
    return failure('Maneuver requires impulse power and 25% thruster charge.')
  const angle=(p.heading+(side?90*a.direction:0))*Math.PI/180
  p.maneuver-=25
  p.energy-=3
  const speed=side?4:7
  engine.burst={vx:Math.sin(angle)*speed,vy:Math.cos(angle)*speed,left:.7}
  return success()
}

function dock(engine,a) {
  const p=engine.state.player
  if (a.type==='undock') {
    p.docked=null
    return success()
  }
  const o=engine.getObject(a.id)
  if (!o || a.id==='player' || (o.kind!=='station' && !(o.kind==='ship' && o.relation==='ally')) || o.relation==='hostile')
    return failure('Select a friendly ship or non-hostile station.')
  if (distance(o,p)>10 || p.warp) return failure('Approach within 10 km on impulse.')
  engine.dockOffset={x:p.x-o.x,y:p.y-o.y}
  engine.burst=null
  engine.resupply=0
  Object.assign(p,{docked:o.id,throttle:0,speed:0,warp:false,destination:null})
  engine.log('Docked at '+o.name+'. Restoring hull, reserves and ammunition.')
  return success()
}

function coolant(engine,{system,value}) {
  const {player,coolantBudget}=engine.state
  if (!SYSTEMS.includes(system) || !inRange(value,0,10)) return failure('Invalid coolant allocation.')
  const used=SYSTEMS.reduce((sum,key)=>sum+(key===system?value:player.systems[key].coolant),0)
  if (used>coolantBudget) return failure('Release coolant from another system first.')
  player.systems[system].coolant=value
  return success()
}

function frequency(engine,a) {
  if (!Number.isInteger(a.value) || !inRange(a.value,1,5)) return failure('Select a band from 1 to 5.')
  const p=engine.state.player
  if (a.type==='tune') p.sensorBand=a.value
  else if (a.system==='beam') p.beamFrequency=a.value
  else if (a.system==='shield') p.shieldFrequency=a.value
  else return failure('Unknown frequency control.')
  return success()
}

function load(engine,{ammo}) {
  const p=engine.state.player
  if (!['homing','emp','heavy'].includes(ammo) || !p.torpedoes || p.loadTime>0) return failure('Tube unavailable.')
  if (p.ammo!==ammo) {
    p.ammo=ammo
    p.loadTime=ammo==='heavy'?5:2
  }
  return success()
}

function subsystem(engine,{value}) {
  if (!['hull','engines','weapons'].includes(value)) return failure('Unknown beam target.')
  engine.state.player.subsystem=value
  return success()
}

export const stations={
  comms:{waypoint:place,probe:place,removeWaypoint},
  helm:{boost:maneuver,strafe:maneuver,dock,undock:dock},
  science:{tune:frequency},engineering:{coolant},weapons:{frequency,subsystem,load}
}

export function auxTick(engine,dt) {
  const {player:p,probes}=engine.state
  for (let i=probes.length-1;i>=0;i--) if ((probes[i].remaining-=dt)<=0) probes.splice(i,1)
  p.loadTime=Math.max(0,p.loadTime-dt)
  p.maneuver=clamp(p.maneuver+dt*4*efficiency(p.systems.engines))
  if (engine.burst) {
    const b=engine.burst
    const seconds=Math.min(dt,b.left)
    p.x+=b.vx*seconds
    p.y+=b.vy*seconds
    if ((b.left-=seconds)<=0) engine.burst=null
  }
  if (p.docked) {
    const o=engine.getObject(p.docked)
    if (!o || o.relation==='hostile' || distance(o,p)>12) p.docked=null
    else {
      p.x=o.x+engine.dockOffset.x
      p.y=o.y+engine.dockOffset.y
      p.energy=clamp(p.energy+dt*3)
      p.hull=clamp(p.hull+dt*.65)
      engine.resupply+=dt
      if (engine.resupply>=15) {
        engine.resupply-=15
        p.torpedoes=Math.min(10,p.torpedoes+1)
        p.probes=Math.min(4,p.probes+1)
      }
    }
  }
  for (const [key,sys] of Object.entries(p.systems)) {
    const heating=(sys.power-100)*.024+(key==='engines' && p.warp?.65:0)
    sys.heat=clamp(sys.heat+(heating-.24*sys.coolant)*dt)
    if (sys.heat>=99) sys.health=clamp(sys.health-.45*dt)
  }
}
