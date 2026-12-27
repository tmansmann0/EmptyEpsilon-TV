import { trafficModes, trafficTypes, seedOf, randomUnit } from '../../client/hangar-traffic.js'
import { deckPoint } from '../../client/hangars.js'
import { dockingStyle } from './collisions.js'
import { relation } from './classic-ai.js'
import { distance } from './rules.js'

function interval(value,defaults) {
  if (value===undefined) return defaults
  const range=typeof value==='number' ? [value,value] : Object.values(value??{})
  if (range.length!==2 || !range.every(Number.isFinite) || range[0]<0 || range[0]>range[1] || range[1]>86400)
    throw Error('Expected seconds or {min, max} between 0 and 86400.')
  return range
}
const pick=(rng,list)=>list[Math.floor(randomUnit(rng)*list.length)]
const seconds=(rng,[a,b])=>a+(b-a)*randomUnit(rng)
const live=o=>o && !o.classicDestroyed && o.hull>0

export function managedShips(world,host) {
  return world.engine.state.objects.filter(o=>o.itinerary?.home===host.id && live(o))
}

// Only the two explicitly simulated modes assign AI orders. All random state
// lives in the save, independently of mission math.random and combat targeting.
export function setHangarTraffic(world,host,mode,options={}) {
  if (!host.hangar || !trafficModes.includes(mode)) throw Error('Hangar traffic must be transit, parked, scheduled or autonomous.')
  if (!options || typeof options!=='object') throw Error('Expected traffic options.')
  const allowed={transit:['seed','stay','gap'],parked:['seed'],scheduled:['seed','stay'],autonomous:['seed','stay','count','destinations']}
  for (const key of Object.keys(options)) if (!allowed[mode].includes(key)) throw Error('Unknown '+mode+' traffic option: '+key)
  const {engine}=world
  const seed=options.seed??seedOf(engine.scenario.legacySeed,host.id,host.hangar)
  if (!Number.isSafeInteger(seed)) throw Error('Traffic seed must be an integer.')
  const config={mode,seed:seed>>>0,limit:host.hangarLimit,at:engine.state.time,
    stay:interval(options.stay,[9,29]),gap:interval(options.gap,[3,13])}
  if (managedShips(world,host).length) throw Error('Release existing routes with cancelHangarRoute() before changing modes.')
  if (mode==='autonomous') {
    const count=options.count??2
    if (!Number.isInteger(count) || count<1 || count>12) throw Error('Use 1 to 12 autonomous ships per port.')
    const points=Object.values(options.destinations??{}).map(id=>world.object(id))
    if (points.length>16 || points.some(o=>!live(o) || o===host || !['ship','station'].includes(o.kind)))
      throw Error('Expected up to 16 other valid stations or ships.')
    const types=trafficTypes(host.hangar,host.hangarLimit)
    if (!types.length) throw Error('No automatic template fits this hangar.')
    const random={seed:config.seed}
    for (let i=0;i<count;i++) {
      const ship=world.object(world.spawn('CpuShip'))
      world.template(ship,pick(random,types)[0])
      ship.faction=host.faction
      world.setRelation(ship)
      ship.name='Port '+host.name+' / '+(i+1)
      const start=deckPoint(host,(i%3-1)*5,-10-Math.floor(i/3)*9)
      Object.assign(ship,start,{heading:(host.heading+180)%360,legacyOrder:'dock',legacyTarget:host.id})
      ship.itinerary={home:host.id,seed:seedOf(config.seed,i),destinations:points.map(o=>o.id),leg:{dock:host.id,stay:config.stay}}
    }
  }
  host.traffic=config
}

export function scheduleShip(world,host,ship,stops) {
  if(host.traffic?.mode!=='scheduled' || !host.hangar) throw Error('Select scheduled traffic first.')
  if (!live(ship) || ship.classicType!=='CpuShip' || ship.hangar || ship.itinerary)
    throw Error('Choose a free, live NPC for this route.')
  const points=Object.values(stops)
  if (points.length<2 || points.length>32) throw Error('Use 2 to 32 stops for a repeating route.')
  const route=points.map(stop=>{
    const stay=interval(stop.stay,host.traffic.stay)
    if (stop.dock) {
      const port=world.object(stop.dock)
      if (!live(port) || !dockingStyle(ship,port) || relation(world.engine,ship,port)==='hostile')
        throw Error('Route includes an unavailable or incompatible dock.')
      return {dock:port.id,stay}
    }
    if (![stop.x,stop.y].every(v=>Number.isFinite(v) && Math.abs(v)<=1e8)) throw Error('Use a dock or x and y at each stop.')
    return {x:stop.x/100,y:-stop.y/100,stay}
  })
  if (!route.some(leg=>leg.dock===host.id) || route.every(leg=>leg.dock===host.id))
    throw Error('Include the home hangar and at least one other destination.')
  ship.itinerary={home:host.id,seed:seedOf(host.traffic.seed,ship.id),route,index:0,leg:route[0]}
}

// A pilot can visit a named port, escort a ship, patrol a point near the
// route or survey the open sector. Every excursion ends back at base.
function newJob(engine,ship,home,plan) {
  const stay=home.traffic.stay
  const targets=plan.destinations.map(id=>engine.getObject(id)).filter(o=>live(o)&&relation(engine,ship,o)!=='hostile')
  const target=targets.length && pick(plan,targets)
  const goals=['patrol','survey']
  if (target && dockingStyle(ship,target)) goals.push('courier','courier')
  if (target && target.kind==='ship') goals.push('escort')
  if (target) goals.push('inspect')
  const job=pick(plan,goals)
  if (job==='courier') return {dock:target.id,job,stay}
  if (job==='escort') return {escort:target.id,job,stay}
  const point=job==='inspect'?target:home
  const a=randomUnit(plan)*Math.PI*2, radius=(point.radius||1)+12+randomUnit(plan)*52
  return {job,x:point.x+radius*Math.sin(a),y:point.y+radius*Math.cos(a),stay}
}

export function cancelRoute(ship) {
  delete ship.itinerary
  ship.legacyOrder='idle'
  delete ship.legacyTarget
  delete ship.legacyDestination
}

export function runItinerary(engine,ship,undock) {
  const plan=ship.itinerary, home=engine.getObject(plan.home)
  if (!live(home) || !home.hangar) return cancelRoute(ship)
  if (ship.docking || ship.berth && ship.berth.phase!=='parked') return
  const now=engine.state.time
  let leg=plan.leg
  const target=engine.getObject(leg.dock??leg.escort)
  const gone=(leg.dock || leg.escort) && (!live(target) || relation(engine,ship,target)==='hostile' ||
    leg.dock && !dockingStyle(ship,target))
  const arrived=leg.dock ? ship.docked===leg.dock : leg.escort ? distance(ship,target??ship)<40 :
    distance(ship,leg)<Math.max(1.5,ship.radius+.5)
  if (arrived && plan.until===undefined) plan.until=now+seconds(plan,leg.stay)
  if (gone || now>=plan.until) {
    if(gone && leg.dock===home.id) return cancelRoute(ship)
    delete plan.until
    if (plan.route) {
      plan.index=(plan.index+1)%plan.route.length
      leg=plan.leg=plan.route[plan.index]
    } else {
      leg=plan.leg=leg.dock===home.id ? newJob(engine,ship,home,plan) : {dock:home.id,stay:home.traffic.stay}
    }
  }
  if (ship.docked && ship.docked!==leg.dock) {
    undock(ship,now,engine.getObject(ship.docked),engine)
    return
  }
  if (leg.dock || leg.escort) {
    ship.legacyOrder=leg.dock?'dock':'defendTarget'
    ship.legacyTarget=leg.dock??leg.escort
    delete ship.legacyDestination
  } else {
    ship.legacyOrder=plan.until===undefined?'flyTowardsBlind':leg.job==='patrol'?'defendLocation':'idle'
    ship.legacyDestination={x:leg.x,y:leg.y}
    delete ship.legacyTarget
  }
}
