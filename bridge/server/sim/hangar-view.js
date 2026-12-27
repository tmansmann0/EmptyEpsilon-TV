import { isVisitingShip, fleetLimit } from '../../client/visiting-ships.js'
import { hangars, pads, fieldStyles, bayCount, moorings, levelOff, deckCoordinates } from '../../client/hangars.js'
import { faces, stories } from '../../client/port-stories.js'
import { trafficModes } from '../../client/hangar-traffic.js'
import { factionBy, raceBy } from '../../client/peoples/catalog.js'

import {seedOf} from '../../client/hangar-traffic.js'
import {buildKeys,acceptsOutfit} from './hangar-crew.js'

const phases = ['enter','abort','parked','launch']

// Project only the physical pass and this ship's reception party. A berth
// silhouette has no contact ID, callsign, cargo, mission state or dialogue.
function motion(data) {
  if (!data || !phases.includes(data.phase) || !Number.isInteger(data.lane) ||
    data.lane<0 || data.lane>=pads.length || !Number.isFinite(data.at)) return
  const record={lane:data.lane,phase:data.phase,at:data.at}
  if(Number.isInteger(data.bay) && Object.hasOwn(moorings,data.style) &&
    moorings[data.style][data.bay-1]?.lane===data.lane) {
    record.bay=data.bay
    record.style=data.style
  }
  for (const key of ['x','depth','turn','align','flight','reverse','dockedAt'])
    if (Number.isFinite(data[key])) record[key]=data[key]
  return record
}

// Manual motion never grants a berth. TV packets only need the transform
// and a short history of physical contacts, never a collision target ID.
function flightPass(raw) {
  if(!raw || raw.phase!=='manual' || !Object.hasOwn(hangars,raw.style))return
  const record={phase:'manual',style:raw.style}
  for(const key of ['x','y','depth','yaw','pitch','roll','lane','at','thrust']){
    if(!Number.isFinite(raw[key]))return
    record[key]=raw[key]
  }
  if(!Number.isInteger(record.lane)||record.lane<0||record.lane>=pads.length)return
  if(Number.isInteger(raw.track))record.track=raw.track
  if(raw.outbound===true)record.outbound=true
  if(raw.wreck){
    const {at,vx,vy,vz,wx,wy,wz}=raw.wreck
    if([at,vx,vy,vz,wx,wy,wz].every(Number.isFinite)){
      const stops=[]
      if(Array.isArray(raw.wreck.stops)){
        for(const row of raw.wreck.stops.slice(0,24)){
          if(Array.isArray(row)&&row.length===7&&row.every(Number.isSafeInteger))stops.push(row.slice())
        }
      }
      record.wreck={at,vx,vy,vz,wx,wy,wz,stops}
    }
  }
  if(Array.isArray(raw.hits)){
    record.hits=[]
    for(const hit of raw.hits.slice(-4)){
      if(!hit)continue
      const {at,x,y,z,nx,ny,nz,force,slide}=hit
      if([at,x,y,z,nx,ny,nz,force,slide].every(Number.isFinite))
        record.hits.push({at,x,y,z,nx,ny,nz,force,slide})
    }
  }
  return record
}

export function exitView(arc){
  if(!arc||!Object.hasOwn(hangars,arc.style))return
  const {style,host,at,duration,y,vY,pitch,roll}=arc
  if(typeof host==='string'&&duration>0&&duration<=21&&[at,duration,y,vY,pitch,roll].every(Number.isFinite))
    return {style,host,at,duration,y,vY,pitch,roll}
}

export function observerBerth(ship) {
  const flight=ship.apronFlight??ship.berth
  if(flight?.phase==='manual'){
    const record=flightPass(flight)
    if(record && typeof flight.host==='string')record.host=flight.host
    return record
  }
  const pass=motion(ship.berth)
  if (!pass) return
  const {host,crew}=ship.berth
  if (typeof host==='string') pass.host=host
  if (crew && factionBy(crew.faction) && Array.isArray(crew.species) && Array.isArray(crew.robots)) {
    pass.crew={faction:crew.faction,seed:crew.seed>>>0,activity:crew.activity,
      species:crew.species.filter(raceBy).slice(0,8),robots:crew.robots.filter(id=>typeof id==='string').slice(0,5),
      staff:Array.isArray(crew.staff)?crew.staff.filter(raceBy).slice(0,5):[]}
    if (crew.scenes) {
      pass.crew.scenes={}
      for (const side of faces) {
        const list=crew.scenes[side]
        if (Array.isArray(list)) pass.crew.scenes[side]=list.filter(id=>stories.includes(id)).slice(0,32)
      }
    }
    if (Array.isArray(crew.actors)) pass.crew.actors=crew.actors.slice(0,8).map(actor=>{
      const spec={}
      for(const key of ['species','sex','faction','form','action']) if(typeof actor[key]==='string') spec[key]=actor[key]
      if(Number.isFinite(actor.seed)) spec.seed=actor.seed>>>0
      if(acceptsOutfit(spec.species,actor.outfit))spec.outfit=actor.outfit
      if(actor.build) {
        const fit={}
        for(const key of buildKeys) {
          const size=actor.build[key]
          if(spec.species==='kraylor'&&key!=='waist')continue
          if(Number.isFinite(size) && size>=0 && size<=1)fit[key]=size
        }
        spec.build=fit
      }
      return spec
    })
  }
  return pass
}

// Public work crews have no ship IDs, named guests, dialogue or mission
// orders. The same allowlist handles an already-filtered projector snapshot.
function publicShift(data,seed) {
  const f=factionBy(data.faction)??factionBy('independent')
  const cast=data.species??data.actors?.map(a=>a.species)??[f.primary,...(f.members??[])]
  return {
    faction:f.id,seed:seed>>>0,
    species:cast.filter(raceBy).slice(0,8),
    ...(Array.isArray(data.fleet) && {fleet:data.fleet.filter(isVisitingShip).slice(0,fleetLimit)}),
    robots:(data.robots??['tug','sweeper']).filter(r=>['sweeper','tug','loader','escort','attendant'].includes(r)).slice(0,5),
  }
}

export function hangarShift(host) {
  const options=host.groundCrew??host.hangarCrew??{}
  return publicShift({...options,faction:options.faction??host.faction},
    options.seed??seedOf(host.traffic?.seed,host.id,'ground'))
}

export function hangarView(game,host,observer) {
  if (!Object.hasOwn(hangars,host.hangar)) return
  const view={hangar:host.hangar,hangarField:fieldStyles.includes(host.hangarField)?host.hangarField:'phase',deck:[]}
  const traffic=host.traffic
  if (traffic && trafficModes.includes(traffic.mode)) {
    const {mode,seed,limit,at,stay,gap}=traffic
    if ([at,limit].every(Number.isFinite) && [stay,gap].every(range=>Array.isArray(range) &&
        range.length===2 && range.every(n=>Number.isFinite(n)&&n>=0)))
      view.traffic={mode,seed:seed>>>0,limit,at,stay,gap}
    if(view.traffic&&mode==='transit'&&Number.isSafeInteger(traffic.revision)&&Array.isArray(traffic.events)){
      view.traffic.revision=traffic.revision
      view.traffic.events=traffic.events.slice(0,12).map(e=>{
        const cue={kind:e.kind}
        for(const key of ['at','start','end','until','key','x','z','yaw','lane','turn','site','truck','sign','replaces'])
          if(Number.isFinite(e[key]))cue[key]=e[key]
        return cue
      })
    }
  }
  if (Math.hypot(host.x-observer.x,host.y-observer.y)>74) return view
  view.groundCrew=hangarShift(host)
  // Browser projectors receive an already pruned TV snapshot. LAN displays
  // and the TV start with the actual scene. Both must produce the same pass.
  function include(craft) {
    const arc=craft.apronExit?.host===host.id&&levelOff(craft.apronExit,game.time)
    const raw=arc?{phase:'wake',...deckCoordinates(host,craft),y:arc.y}:craft.apronFlight??craft.berth??craft
    // Continue the exiting disturbance until the trailing wave clears the
    // opening. The craft itself is already rendered in ordinary space.
    const pass=raw.phase==='wake' && raw.depth<0&&raw.depth> -6.68&&
      [raw.x,raw.y,raw.depth].every(Number.isFinite)?
      {phase:'wake',outbound:true,x:raw.x,y:raw.y,depth:raw.depth}:
      flightPass(raw)??motion(raw)
    if (!pass) return
    if (craft.own || craft.id===observer.id) pass.own=true
    if (Number.isFinite(craft.radius)) pass.radius=craft.radius
    if (typeof craft.classicModel==='string') pass.classicModel=craft.classicModel
    const shift=raw.crew??raw.team
    if(shift&&!pass.own&&pass.phase!=='manual'&&pass.phase!=='wake') {
      pass.team=publicShift(shift,shift.seed)
      if(['inspection','reception','honours','freight','maintenance'].includes(shift.activity))pass.team.activity=shift.activity
    }
    view.deck.push(pass)
  }
  if (Array.isArray(host.deck)) {
    for (const craft of host.deck.slice(0,bayCount+16)) include(craft)
  } else {
    const visit=craft=>{
      if ((craft.apronFlight?.host===host.id || craft.berth?.host===host.id || craft.apronExit?.host===host.id) && craft.hull>0 && !craft.classicDestroyed) include(craft)
    }
    visit(game.player)
    for (const craft of game.objects) visit(craft)
  }
  return view
}
