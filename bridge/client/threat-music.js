// Threat estimate from src/threatLevelEstimate.cpp. Flight coordinates are
// in units of 100 metres, while Classic hull and shield strength is in points.
const RANGE = 70
const DROP_OFF = 20
const HIGH = 700
const LOW = 300
const WEAPON_EFFECT = 5000
const missiles = new Set(['HomingMissile','Nuke','EMPMissile','HVLI'])
const missileTracks = new Set(['homing','nuke','emp','hvli'])
const points = (value,fallback=0) => Number.isFinite(value) ? Math.max(0,value) : fallback
const sum = values => values.reduce((total,value)=>total+points(value),0)
const position = o => Number.isFinite(o?.x) && Number.isFinite(o?.y)
const present = o => o && !o.classicDestroyed && !o.internalDocked && o.classicHasTransform!==false
const alive = o => o && !o.classicDestroyed && (o.classicHasHull===false || o.hull!==0)
const near = (a,b) => Math.abs(a.x-b.x)<=RANGE && Math.abs(a.y-b.y)<=RANGE

function classicArmed(ship) {
  const components = ship.classicECSComponents
  const beams = components?.beam_weapons!==undefined ? components.beam_weapons!==null :
    !!(ship.classicSystems?.beamweapons || ship.classicBeamWeapons?.length || ship.classicBeamCount || ship.fireRange>0)
  const tubes = components?.missile_tubes!==undefined ? components.missile_tubes!==null :
    !!(ship.classicSystems?.missilesystem || ship.classicWeaponTubes?.length)
  if (beams || tubes) return true
  // Older, compact TV snapshots lack CPU and secondary player armaments.
  // Current hosts supply the scalar estimate using full simulation objects.
  return ship.classicHasHull===undefined && !components && !ship.classicSystems && !ship.classicBeamWeapons && !ship.classicWeaponTubes &&
    (ship.classicType==='CpuShip' || ship.classicType==='PlayerSpaceship')
}

function shieldCapacity(ship,classic,isPlayer=false) {
  if (classic && ship.classicHasShields===false) return 0
  if (classic && Array.isArray(ship.classicShieldMax)) return sum(ship.classicShieldMax)
  return isPlayer || ship.shields>0 ? 100 : 0
}

function personalThreat(ship,classic) {
  const hull = classic && ship.classicHasHull===false ? 0 : points(ship.classicHullMax,100)
  const strength = shieldCapacity(ship,classic,true)
  const shieldLoss = classic && Array.isArray(ship.classicShieldLevels) ? strength-sum(ship.classicShieldLevels) :
    strength*(1-points(ship.shields,100)/100)
  const hasShields = !classic || (ship.classicHasShields ?? strength>0)
  return Math.max(0,hull*(1-points(ship.hull,100)/100)) + Math.max(0,shieldLoss) + (ship.shieldsUp && hasShields ? 200 : 0)
}

function armedThreat(ship,classic,hit) {
  const hull = classic && ship.classicHasHull===false ? 0 : points(ship.classicHullMax,100)
  const shields = shieldCapacity(ship,classic)
  const count = classic ? Math.max(1,ship.classicShieldMax?.length ?? 1) : 1
  return 200+hull+2*shields/count+(hit ? 500 : 0)
}

// The native collision query looks at a square extending 7,000 metres on
// either axis. A single player scan is cheap. Use a local grid when several
// player ships share a sector, so distant fleets are visited only once.
function nearby(candidates,players) {
  if (players.length<2) return ()=>candidates
  const cells = new Map()
  for (const candidate of candidates) {
    const key = Math.floor(candidate.at.x/RANGE)+':'+Math.floor(candidate.at.y/RANGE)
    if (!cells.has(key)) cells.set(key,[])
    cells.get(key).push(candidate)
  }
  return ship=>{
    const x = Math.floor(ship.x/RANGE), y = Math.floor(ship.y/RANGE), result = []
    for (let dx=-1; dx<=1; dx++) for (let dy=-1; dy<=1; dy++) {
      const cell = cells.get((x+dx)+':'+(y+dy))
      if (cell) result.push(...cell)
    }
    return result
  }
}

// Full simulation callers may supply a per-faction relation function and
// the current projectile array. Only the final scalar needs to reach the TV.
export function estimateMusicThreat(game,{projectiles=game?.projectiles,relation}={}) {
  if (!game?.player) return 0
  const classic = !!game.classic
  const objects = [game.player,...(game.objects??[])]
  const players = objects.filter(o=>alive(o) && (classic ? o.classicType==='PlayerSpaceship' ||
    (o===game.player && !game.classicMulticrew && !game.classicWaiting) : o===game.player))
  if (!players.length) return 0
  const hit = new Set(), candidates = [], rawMissiles = new Set()
  const effects = at=>{ if(position(at)) candidates.push({at,score:WEAPON_EFFECT}) }
  let byId
  const getObject = id=>{
    byId ??= new Map(objects.map(o=>[o.id,o]))
    return byId.get(id)
  }
  const beamEffect = object=>{
    if (object.lifetimeAt===undefined || object.lifetimeAt>game.time) effects(getObject(object.classicEffectSource)??object)
  }
  for (const event of game.events??[]) {
    const age = game.time-event.time
    if (age<0) continue
    if (event.type==='impact' && age<1 && event.absorbed>0 && event.shields>0) hit.add(event.to?.id)
    if (event.type==='fire' && event.weapon==='beam' && age<1) effects(event.from)
    // Modern torpedoes have a delayed impact instead of a moving Classic
    // track. The fire event is the best location available in old snapshots.
    if (!classic && event.type==='fire' && event.weapon==='torpedo' && age<1 && !projectiles) effects(event.from)
  }
  for (const object of objects) {
    if (!present(object)) continue
    if (classic && object.classicType==='BeamEffect') {
      beamEffect(object)
      continue
    }
    if (classic && missiles.has(object.classicType)) {
      rawMissiles.add(object.id)
      const components = object.classicECSComponents
      const explosive = object.classicRawEntity ? components?.explode_on_touch!=null : components?.explode_on_touch!==null
      if (explosive && !object.classicExplosionDisabled && !object.classicFlightDisabled && components?.missile_flight!==null) effects(object)
      continue
    }
    if (!alive(object) || !position(object)) continue
    const armed = classic ? object.collidable!==false && classicArmed(object) : (object.kind==='ship' || object.kind==='station') && object.aggression!==0 && object.fireRange!==0 && object.damage!==0
    if (armed) candidates.push({at:object,ship:object,score:armedThreat(object,classic,hit.has(object.id))})
  }
  for (const effect of game.legacyScenery??[]) {
    if (effect.classicType==='BeamEffect') beamEffect(effect)
  }
  for (const projectile of projectiles??[]) {
    if (classic) {
      // Raw scripted missiles may already be in objects and projected into
      // the display's projectile array. Count each physical shot once.
      if ((missileTracks.has(projectile.type) || missiles.has(projectile.classicType)) && !rawMissiles.has(projectile.id) &&
        !projectile.classicFlightDisabled && !projectile.classicExplosionDisabled) effects(projectile)
    } else if (projectile.weapon==='torpedo') {
      const from = projectile.origin??getObject(projectile.fromId), to = getObject(projectile.toId)
      if (position(from) && position(to) && Number.isFinite(projectile.delay)) {
        const duration = Math.max(.2,Math.hypot(to.x-from.x,to.y-from.y)/38)
        const elapsed = Math.max(0,Math.min(1,1-projectile.delay/duration))
        effects({x:from.x+(to.x-from.x)*elapsed,y:from.y+(to.y-from.y)*elapsed})
      } else effects(from)
    }
  }
  const range = nearby(candidates,players)
  let maximum = 0
  for (const player of players) {
    let threat = personalThreat(player,classic)
    if (player.classicHasTransform!==false && position(player)) for (const candidate of range(player)) {
      if (!near(player,candidate.at)) continue
      if (candidate.ship) {
        const sameFaction = player===candidate.ship || player.faction && player.faction===candidate.ship.faction
        const withoutFaction = classic && (player.classicHasFaction===false || candidate.ship.classicHasFaction===false)
        const hostility = withoutFaction ? 'neutral' : relation?.(player,candidate.ship) ?? (classic && sameFaction ? 'ally' : candidate.ship.relation)
        // Keep the Classic branch as written in the supplied native game:
        // only armed non-enemies contribute their hull/shield score. Modern
        // missions instead use nearby hostile contacts to signal danger.
        if (classic ? hostility==='hostile' : hostility!=='hostile') continue
      }
      threat += candidate.score
    }
    maximum = Math.max(maximum,threat)
  }
  return maximum
}

export class ThreatMusic {
  constructor() { this.reset() }

  reset() {
    this.time = undefined
    this.smoothedThreat = 0
    this.mode = 'ambient'
  }

  update(game) {
    if (!Number.isFinite(game?.time)) {
      this.reset()
      return this.mode
    }
    if (game.time<this.time) this.reset()
    const delta = this.time===undefined ? 0 : game.time-this.time
    this.time = game.time
    if (delta>0) {
      const threat = Number.isFinite(game.musicThreat) ? Math.max(0,game.musicThreat) : estimateMusicThreat(game)
      // Continuous equivalent of the native frame-wise delta/20 blend.
      // Simulation time freezes during pause and keeps relay cadence from
      // changing the decay or producing an unstable blend after a long gap.
      this.smoothedThreat += (threat-this.smoothedThreat)*(-Math.expm1(-delta/DROP_OFF))
      if (this.mode==='ambient' && this.smoothedThreat>HIGH) this.mode='combat'
      else if (this.mode==='combat' && this.smoothedThreat<LOW) this.mode='ambient'
    }
    return this.mode
  }
}
