import {objectId,plain,SYSTEMS} from './rules.js'
import { hangarView, observerBerth, exitView } from './hangar-view.js'
import { classicBridge, classicMultiCrew, classicObserverView, classicPlayerShips, primaryClassicShip } from './classic-crews.js'
import { classicVisibility } from './classic-science.js'

export function displayShips(engine) {
  if (!engine || !classicMultiCrew(engine)) return []
  const observing=engine.scenario.fleetRules?.enabled===false?primaryClassicShip(engine):null
  return classicPlayerShips(engine).filter(ship=>!observing||ship===observing).map(({id,name})=>({id,name}))
}

export function displayScene(engine, shipId = null) {
  if (!engine) return null
  const {state,projectiles}=engine
  if (!state.classic) return shipId===null?visualGame(state,state.player,state,projectiles):null
  const observer=shipId===null?primaryClassicShip(engine):engine.getObject(shipId)
  if (shipId!==null && (observer?.classicType!=='PlayerSpaceship' || observer.classicDestroyed || observer.hull<=0))
    return null
  const pilot=observer??classicObserverView(engine)
  const bridge=observer?classicBridge(engine,observer):state.classicWreck??{alert:'green'}
  return visualGame(state,pilot,bridge,projectiles,classicVisibility(engine,pilot))
}

const zoneNames=['port1','port2','port3','starboard1','starboard2','starboard3','aft1','aft2','forward1','forward2','forward3']
const numbers=(object,fields)=>Object.fromEntries(fields.filter(key=>Number.isFinite(object?.[key])).map(key=>[key,object[key]]))
const strings=(object,fields)=>Object.fromEntries(fields.filter(key=>typeof object?.[key]==='string').map(key=>[key,object[key]]))
const endpoint=object=>({id:object.id,...numbers(object,['x','y'])})
const hasPosition=object=>objectId(object?.id) && Number.isFinite(object.x) && Number.isFinite(object.y)
const vectors=(object,fields,max=8)=>Object.fromEntries(fields
  .filter(key=>Array.isArray(object?.[key]) && object[key].every(Number.isFinite))
  .map(key=>[key,object[key].slice(0,max)]))
const flagFields=(object,fields)=>Object.fromEntries(fields.filter(key=>typeof object?.[key]==='boolean').map(key=>[key,object[key]]))
const styleFields=object=>({
  ...strings(object,['shieldStyle','explosionStyle']),
  ...(object.classicEntityId && object.classicEntityId!==object.id && {classicEntityId:object.classicEntityId}),
})
const skyboxes=new Set(['default','green','purple','simulation','void'])
const backdrop=o=>o.classicType==='Planet'||o.classicType==='Nebula'||o.classicType==='WormHole'||
  o.classicType==='BlackHole'||(o.classicType==='Zone' && skyboxes.has(o.localSkybox))
const beamTexture=value=>typeof value==='string' && /^(?:texture\/)?beam_(?:orange|yellow|purple|green|blue)(?:\.png)?$/.test(value)

function nativeGeometry(object) {
  const visual={
    ...strings(object,['classicType','classicModel']),
    ...numbers(object,['z','radius','collisionRadius','spin','impulseActual','impulseMaxSpeed','cloudRadius','atmosphereRadius','axialRotationTime']),
    ...vectors(object,['collisionBox','classicShieldMax','classicShieldLevels','atmosphereColor']),
  }
  if(object.apronExit)visual.apronExit=exitView(object.apronExit)
  if(skyboxes.has(object.localSkybox))visual.localSkybox=object.localSkybox
  for(const key of ['surfaceTexture','cloudTexture','atmosphereTexture']) {
    if(typeof object[key]==='string' && /^planets\/[a-z0-9-]+\.png$/i.test(object[key]))visual[key]=object[key]
  }
  if(visual.localSkybox && Array.isArray(object.points)) {
    if(Number.isFinite(object.skyboxFadeDistance))visual.skyboxFadeDistance=object.skyboxFadeDistance
    visual.points=object.points.filter(p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y)).map(p=>numbers(p,['x','y']))
  }
  if(visual.classicType==='BeamEffect'||visual.classicType==='ExplosionEffect'||visual.classicType==='ElectricExplosionEffect') {
    Object.assign(visual,numbers(object,['lifetimeAt','lifetimeDuration']))
    if(visual.classicType==='BeamEffect') {
      for(const key of ['classicEffectSource','classicEffectTarget'])if(objectId(object[key]))visual[key]=object[key]
      if(beamTexture(object.classicEffectTexture))visual.classicEffectTexture=object.classicEffectTexture
      Object.assign(visual,vectors(object,['classicEffectSourceOffset','classicEffectTargetOffset'],3),flagFields(object,['classicEffectRing']))
    }
  }
  return visual
}

function visualContact(object,classic) {
  const item={...endpoint(object),...strings(object,['kind','model']),...numbers(object,['heading','hull','shields','shieldChangedAt']),
    ...flagFields(object,['shieldsUp']),...styleFields(object)}
  if (!classic && item.shieldsUp===undefined && object.shields>0) item.shieldsUp=true
  if(classic) {
    Object.assign(item,nativeGeometry(object))
    const speed=object.classicType==='PlayerSpaceship'?object.speed:object.velocity??object.speed
    if(Number.isFinite(speed))item.speed=speed
  }
  return item
}

// The auxiliary displays only need flight geometry and visual effects. Keep
// this allowlist independent of the crew snapshot, even for recorded games.
export function visualGame(game,p=game?.player,bridge=game,projectiles=game?.projectiles,canSee) {
  if (!p) return null
  const systems=Object.fromEntries(SYSTEMS.map(system=>[system,numbers(p.systems?.[system],['power','health'])]))
  const contacts=p===game.player?game.objects:[game.player,...game.objects]
  const hidden=new Set()
  for(const o of contacts) {
    if(o.id!==p.id && (o.outOfRange || o.internalDocked || o.classicDestroyed || (canSee && !canSee(o))))hidden.add(o.id)
  }
  const concealed=ref=>hidden.has(ref?.id??ref)
  const visible=o=>hasPosition(o) && !concealed(o) && !o.outOfRange && !o.internalDocked &&
    !concealed(o.classicEffectSource) && !concealed(o.classicEffectTarget)
  const objects=[]
  for(const object of contacts) {
    if(object.id===p.id || game.classic && object===game.player && !object.classicType)continue
    if(visible(object)) {
      const contact=visualContact(object,game.classic)
      if(object.hangar) Object.assign(contact,hangarView(game,object,p))
      const bay=object.berth?.host??object.apronFlight?.host??object.bayHost
      if(objectId(bay))contact.bayHost=bay
      objects.push(contact)
    }
    // The physical enclosure remains all around a ship in a blackout.
    // Transmit only its geometry and motion, never the hidden ship's stats.
    else if(game.classic && (p.berth?.host??p.apronFlight?.host)===object.id && object.hangar && hasPosition(object) && !object.classicDestroyed) {
      objects.push({...endpoint(object),...numbers(object,['heading','radius']),...hangarView(game,object,p)})
    }
    // Distant skyboxes and celestial scenery remain visible in 3D beyond
    // radar range. Never expose their private properties, affiliations,
    // shield state or related combat events through this exception.
    else if(game.classic && hasPosition(object) && !object.internalDocked && !object.classicDestroyed && backdrop(object)) {
      const {classicModel,classicShieldMax,classicShieldLevels,impulseActual,impulseMaxSpeed,...shape}=nativeGeometry(object)
      objects.push({...endpoint(object),...shape,...numbers(object,['heading'])})
    }
  }
  const types=game.classic?['fire','impact','destroy','explosion','collision','jump']:['fire','impact','destroy']
  const events=(game.events??[]).filter(event=>types.includes(event.type) && visible(event.from) && visible(event.to)).map(event=>{
    const item={...numbers(event,['id','time','heading','damage','absorbed','hullDamage','hull','shields','bearing','shieldCharge']),
      ...strings(event,['type','weapon','shieldStyle','explosionStyle']),from:endpoint(event.from),to:endpoint(event.to)}
    if(game.classic) {
      Object.assign(item,numbers(event,['x','y','tx','ty','radius','size','scale','speed','duration','shieldIndex']),
        vectors(event,['offset','targetOffset'],3),flagFields(event,['electrical','fireRing']))
      if(beamTexture(event.texture))item.texture=event.texture
    }
    return item
  })
  const damageZones=Object.fromEntries(zoneNames.filter(zone=>plain(bridge.damageZones?.[zone]))
    .map(zone=>{
      const source=bridge.damageZones[zone]
      const record=numbers(source,['damage','at','id','bearing','previous','seed','glassDamage','previousRadius','healingAt','healAmount','glassBase','serviceAt'])
      if(Array.isArray(source.repairs))record.repairs=source.repairs.slice(-3).map(r=>numbers(r,['at','level','heat']))
      return [zone,record]
    }))
  const panelBanks={}
  for(const key of ['port','starboard','aft','forward',...zoneNames]){
    const bank=bridge.panelBanks?.[key]
    if(!Array.isArray(bank?.trips) || !bank.trips.length)continue
    panelBanks[key]={...numbers(bank,['damage']),trips:bank.trips.slice(0,3).map(t=>numbers(t,['at','id','openedAt','closedAt','heat']))}
  }
  const visual={...numbers(game,['time']),...numbers(bridge,['alertSince']),alert:bridge.alert,player:{
    ...endpoint(p),...numbers(p,['heading','speed','throttle','impulse','hull','shields','energy','shieldChangedAt','shieldStrainAt','glassRepair']),
    ...styleFields(p),warp:!!p.warp,shieldsUp:!!p.shieldsUp,systems
  },objects,events,damageZones,panelBanks}
  // Receiver needs only the time of loss for the final fault animation.
  if(bridge.shipLoss && !p.hull) visual.shipLoss=numbers(bridge.shipLoss,['id','at'])
  if(game.classic) {
    visual.classic=true
    if(p.berth||p.apronFlight) visual.player.berth=observerBerth(p)
    if(p.hangar) Object.assign(visual.player,hangarView(game,p,p))
    if(skyboxes.has(game.skybox))visual.skybox=game.skybox
    Object.assign(visual.player,nativeGeometry(p),numbers(p,['warpLevel','jumpDelay','justJumped']))
    visual.legacyScenery=(game.legacyScenery??[]).filter(visible).map(object=>visualContact(object,true))
    visual.projectiles=(projectiles??[]).filter(o=>visible(o)&&!concealed(o.from)&&!concealed(o.to)).map(projectile=>({
      ...endpoint(projectile),...numbers(projectile,['heading','speed','scale']),...strings(projectile,['type'])
    }))
  }
  return visual
}
