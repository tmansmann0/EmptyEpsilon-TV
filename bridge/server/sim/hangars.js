import { hangars, mouth, pads, moorings, bayName, deckCoordinates, deckPoint, deckPose, launchTime, turnTime, hullSize, fitsApron } from '../../client/hangars.js'
import { classicWorldObjects, isClassicPlayer } from './classic-crews.js'
import { normalizeHeading } from './rules.js'
import { seedOf } from '../../client/hangar-traffic.js'
import { arrivalCrew } from './hangar-crew.js'

// Opt-in only. Preserve all ship systems and service settings of the Lua
// template. The physical hull and the rendered deck share these dimensions.
export function fitHangar(host, id, maxMetres) {
  if (!Object.hasOwn(hangars,id) || !['SpaceStation','CpuShip','PlayerSpaceship'].includes(host.classicType))
    throw Error('Use setHangar("orbital") or setHangar("carrier") on a station or ship.')
  if (host.apronFlight || host.berth || host.docked || host.docking) throw Error('Undock before fitting a hangar.')
  const {scale,width,limit} = hangars[id]
  if (maxMetres !== undefined && !(Number.isFinite(maxMetres) && maxMetres>0 && maxMetres<=limit))
    throw Error('Hangar limit must be positive and at most '+limit+' m.')
  host.hangar=id
  host.hangarLimit=maxMetres ?? limit
  host.classicDockBay ??= {}
  host.collisionBox = [2*mouth*scale,width*scale]
  host.collisionRadius = host.radius = Math.max(...host.collisionBox)/2
  host.avoidanceRadius = Math.hypot(...host.collisionBox)/2
  host.collidable=true
  host.sensor=false
}

export function shipSpan(ship) {
  // Native circle dimensions are radii. Rectangular bodies store full extents.
  return Math.ceil(100*Math.max(hullSize(ship).span,2*(ship.collisionRadius||0),2*(ship.radius||0),...(ship.collisionBox||[]))-1e-6)
}

export function hangarRestriction(ship,host) {
  if (ship===host || ship.hangar || !ship.classicDockPort || ship.classicProperties?.canDock===false ||
    !['PlayerSpaceship','CpuShip'].includes(ship.classicType)) return 'Incompatible hull'
  const span=shipSpan(ship)
  if (!(span>0 && span<=host.hangarLimit)) return 'Too large · '+host.hangarLimit+' m max'
  if (host.hangar==='carrier' && ship.classicDockPort.dock_class!=='Starfighter') return 'Fighters only'
  if (!fitsApron(hullSize(ship),moorings[host.hangar][0])) return 'Insufficient hull clearance'
  return ''
}

export function approachPoint(host, lane=0) {
  return deckPoint(host,pads[lane],-13)
}

export function deckBusy(engine,host) {
  return !!host.apronFlight || !!host.hangar && classicWorldObjects(engine).some(ship=>
    (ship.apronFlight?.host===host.id || ship.berth?.host===host.id && ship.berth.phase!=='parked') &&
    !ship.classicDestroyed && ship.hull>0)
}

export function inTransit(host) {
  return !!host && (host.warp || host.warpLevel>0 || host.jumpDelay>0)
}

export function laneBusy(engine,host,lane) {
  return classicWorldObjects(engine).some(o=>o.berth?.host===host.id && o.berth.lane===lane &&
    o.berth.phase!=='parked' && !o.classicDestroyed && o.hull>0)
}

// A rail can lead to many parking spots. Hold it only while a ship is
// moving through the field. The actual stand stays booked until clear.
export function freeBays(engine,ship,host,park=false) {
  if (ship.apronFlight || !host?.hangar || hangarRestriction(ship,host)) return []
  const taken=new Set(),busy=new Set()
  for(const o of classicWorldObjects(engine)){
    const b=o.berth
    if(b?.host!==host.id || o.classicDestroyed || o.hull<=0) continue
    taken.add(b.bay??b.lane+1)
    if(b.phase!=='parked') busy.add(b.lane)
  }
  const span=shipSpan(ship),size=hullSize(ship)
  return moorings[host.hangar].filter(b=>span<=b.limit && fitsApron(size,b) &&
    !taken.has(b.bay) && (park||!busy.has(b.lane)))
}

function nextBay(engine,host,ship,sites,park,x,depth) {
  const visits=ship.hangarVisits??0
  const tier=Math.min(...sites.map(b=>b.limit))
  const best=sites.filter(b=>b.limit===tier)
  if(best[0].kind==='heavy') {
    // Give a large, close approach the straightest free path.
    const preferred=park?0:depth<-6&&visits?pads[visits%pads.length]:x
    return best.reduce((a,b)=>Math.abs(pads[b.lane]-preferred)<Math.abs(pads[a.lane]-preferred)?b:a)
  }
  // Spread a group across open approaches first, then use the other
  // sockets on a shared rail. Cycle through each size class before reuse.
  const used=new Set()
  for(const o of classicWorldObjects(engine))
    if(o.berth?.host===host.id && !o.classicDestroyed && o.hull>0)used.add(o.berth.lane)
  const open=best.filter(b=>!used.has(b.lane))
  const options=open.length?open:best
  const short=depth>-5 && !park
  const tiers=moorings[host.hangar].filter(b=>b.limit===tier)
  const key=seedOf(host.traffic?.seed,host.id,ship.id,'stands')
  const rank=b=>{
    const i=tiers.indexOf(b),n=tiers.length
    const order=(i+n-(key+visits)%n)%n
    return short?Math.abs(pads[b.lane]-x)+order/(2*n):order
  }
  return options.reduce((a,b)=>rank(b)<rank(a)?b:a)
}

// Distinguish a closed, full or undersized port from one that's out of range.
// Called both by the helm projection and by the authority on receipt of a command.
export function clearance(engine,ship,host,park=false,requested) {
  const reason=hangarRestriction(ship,host)
  if (reason) return {reason}
  if (host.hull<=0 || host.classicDestroyed || host.internalDocked || inTransit(host) ||
      ship.hull<=0 || ship.classicDestroyed) return {reason:'Bay unavailable'}
  if (ship.docking || ship.docked || ship.berth || ship.apronFlight || inTransit(ship))
    return {reason:'Impulse only'}
  const {x,depth}=deckCoordinates(host,ship)
  if (!park && (depth>-.05 || Math.abs(x)>10 || depth< -24)) return {reason:'Approach bow'}
  const sites=freeBays(engine,ship,host,park)
  if(!sites.length)return {reason:freeBays(engine,ship,host,true).length?'Approach in use':'Bay full'}
  const spot=requested==null?nextBay(engine,host,ship,sites,park,x,depth):sites.find(b=>b.bay===requested)
  if(!spot)return {reason:'Bay unavailable'}
  return {lane:spot.lane,bay:spot.bay,x,depth}
}

function log(engine,ship,text) {
  if (isClassicPlayer(ship)) engine.log(text,ship)
}

export function enterHangar(engine,ship,host,park=false,requested) {
  const {reason,lane,bay,x,depth}=clearance(engine,ship,host,park,requested)
  if (reason) return false
  const at=engine.state.time
  const turn=normalizeHeading(ship.heading-host.heading)-180
  const align=Math.max(.65,Math.abs(turn)/47,Math.abs(x-pads[lane])*.43)
  const flight=4.6-depth*.29
  const phase=park?'parked':'enter'
  ship.berth={host:host.id,style:host.hangar,lane,bay,phase,at,crew:arrivalCrew(host,ship),
    ...(!park && {x,depth,turn,align,flight})}
  ship.destination=null
  ship.docking=park?null:host.id
  ship.docked=park?host.id:null
  ship.warp=false
  ship.warpRequest=0
  ship.throttle=ship.impulseActual=0
  if (ship.classicCombat) Object.assign(ship.classicCombat,{boostActive:0,boostRequest:0,strafeActive:0,strafeRequest:0})
  if (park) followHangar(engine,ship,host)
  log(engine,ship,host.name+' · '+bayName(ship.berth)+(park?' secured.':' cleared for approach.'))
  return true
}

export function departHangar(ship,time) {
  const pass=ship.berth
  if (!Number.isFinite(time)) return false
  if (pass.phase==='enter') {
    pass.reverse=Math.max(0,time-pass.at)
    pass.phase='abort'
  } else if (pass.phase==='parked') {
    pass.dockedAt=pass.at
    pass.phase='launch'
    if (ship.legacyOrder==='dock' && ship.legacyTarget===pass.host) ship.legacyOrder='idle'
  } else return false
  pass.at=time
  return true
}

export function releaseBerth(ship) {
  delete ship.berth
  ship.docking=ship.docked=null
  ship.internalDocked=false
  delete ship.dockOffset
}

// Run before and after contact resolution, just like external dock offsets.
// Keep attitude, the carrier's movement and the script's docking state tied
// to the same simulation clock. Hosts can be player ships, even in a replay.
export function followHangar(engine,ship,host) {
  const pass=ship.berth, now=engine.state.time
  const age=now-pass.at
  if (pass.phase==='enter' && age>=pass.align+pass.flight+turnTime) {
    ship.docked=host.id
    ship.docking=null
    pass.at+=pass.align+pass.flight+turnTime
    pass.phase='parked'
    log(engine,ship,'Docked at '+host.name+'. '+bayName(pass)+' secured.')
  }
  const pose=deckPose(pass,now)
  const pos=deckPoint(host,pose.x,pose.depth)
  ship.x=pos.x
  ship.y=pos.y
  ship.course=ship.heading=normalizeHeading(host.heading+pose.yaw)
  ship.angularVelocity=ship.velocityX=ship.velocityY=ship.velocity=ship.speed=0
  ship.throttle=ship.impulseActual=ship.warpLevel=ship.warpRequest=0
  ship.warp=false
  ship.internalDocked=pose.depth>=0
  const launch=pass.phase==='launch'
  if (launch && age>=launchTime || pass.phase==='abort' && age>=pass.reverse) {
    releaseBerth(ship)
    if (launch) {
      ship.throttle=50
      ship.impulseActual=.5
      ship.speed=ship.velocity=(ship.impulseMaxSpeed||0)*.5
    }
    log(engine,ship,(launch?'Launched from ':'Cancelled approach to ')+host.name+'.')
  }
}
