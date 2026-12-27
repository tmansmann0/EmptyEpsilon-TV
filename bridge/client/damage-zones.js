// Damage is structural and remains on the same side of the ship after a turn.
// Keep the mapping here so live shots, saved missions and calibration agree.
const faces=['forward','starboard','aft','port']
const wrap=a=>(a%360+360)%360

export function impactBearing({from,to,heading,id,shieldIndex},target) {
  if (from) {
    const dx=from.x-to.x,dy=from.y-to.y
    if (Math.hypot(dx,dy)>=1e-5) return wrap(Math.atan2(dx,dy)*180/Math.PI-(heading??target?.heading??0))
    // Scatter area hazards consistently across the hull, damage and glass.
    if (Number.isFinite(id)) return wrap(id*137.508)
  }
  // Older captures may only have the index of the struck shield bank.
  return (shieldIndex||0)*360/(target?.classicShieldMax?.length||1)
}

export function damageLocation(bearing) {
  const angle=wrap(bearing+45)
  const side=faces[Math.floor(angle/90)]
  const x=(angle%90)/90
  const count=side==='aft'?2:3
  const i=Math.floor(x*count)
  const slot=side==='port'||side==='aft'?count-i:i+1
  return {side,slot,x,key:side+slot}
}

export function patternFor(key) {
  return [...key].reduce((sum,ch)=>Math.imul(sum,31)+ch.charCodeAt(0)|0,17)>>>0
}

// Both the optical damage pass and the welder must hit the same facet,
// including a dedicated slot display or an offset panoramic pane.
export function fracturePoint(zone,panes) {
  const {key,slot}=damageLocation(zone.bearing)
  const seed=zone.seed??patternFor(key)
  const i=Math.min(panes.length-1,Math.floor(zone.x*panes.length))
  const p=panes[i],along=zone.x*panes.length-i-.5,jitter=(seed%11-5)*.014
  const x=p.x+p.w*(p.shape==='long'?.934*along+.48*jitter:.64*along+jitter)
  const y=p.y+p.h*(seed%2?1:-1)*(.034+((seed>>>8)%170)*.00074)
  return {x,y,p,i,key,slot,seed}
}

// Damage required to trip a local breaker, then its two neighbours.
export const panelLevels=[7,26,45]
export const panelRepairTime=3.18
export const glassRepairTime=3.4
export const standardGlassRepair=.10

export function fractureExtent(zone) {
  const amount=zone.glassDamage??zone.damage
  return amount>0 ? .33+.91*Math.sqrt(Math.min(1,amount/30)) : 0
}

export function repairProgress(zone,time) {
  if(zone.healingAt==null)return 0
  const t=Math.min(1,Math.max(0,(time-zone.healingAt)/glassRepairTime))
  return t*t*(3-2*t)
}

export function remainingGlass(zone,time) {
  return (zone.glassBase??fractureExtent(zone))*(1-(zone.healAmount||0)*repairProgress(zone,time))
}

// Store the first opening separately from the latest fault. A new hit can
// rupture a repaired pipe without bringing the cover back to blow it off
// again. The two clocks also let a receiver join halfway through a replay.
function tripPanels(state,key,damage,event) {
  const banks=state.panelBanks??={}
  const bank=banks[key]??={damage:0,trips:[]}
  let start=event.time
  for(const [i,level] of panelLevels.entries()) {
    if(damage<level)break
    if(bank.damage<level) {
      const prior=bank.trips[i]
      bank.trips[i]={at:start,id:event.id,openedAt:prior?.openedAt??prior?.at??start}
      start+=.38
    } else start=Math.max(start,bank.trips[i].at+.38)
  }
  bank.damage=damage
}

function sideDamage(zones,side) {
  let amount=0
  for(const [key,zone] of Object.entries(zones))if(key.startsWith(side))amount+=zone.damage
  return amount
}

function closePanels(state,time) {
  for(const [key,bank] of Object.entries(state.panelBanks||{})){
    const current=state.damageZones[key]?.damage??sideDamage(state.damageZones,key)
    if(current===bank.damage)continue
    for(const [i,trip] of bank.trips.entries()) {
      const level=panelLevels[i]
      if(trip.closedAt!=null || current>=level)continue
      trip.closedAt=Math.max(time,trip.at+.46)
      trip.heat=bank.damage-level
    }
    bank.damage=current
  }
}

export function markHull(state,event,pattern,playerId='player') {
  if(event.to.id!==playerId||!(event.hullDamage>0))return
  const bearing=impactBearing(event)
  const {key,side}=damageLocation(bearing)
  const zones=state.damageZones??={}
  const old=zones[key]
  const previous=old?.damage||0
  const previousRadius=old?remainingGlass(old,event.time):0
  const glass=previousRadius>0?old:null
  // Only the host rolls a new pattern. Persist its seed and origin so a
  // second hit extends existing splits even after the chassis was repaired.
  const seed=glass?.seed ?? pattern ?? Math.floor(Math.random()*4294967296)
  const damage=Math.min(100,previous+event.hullDamage)
  const glassDamage=Math.min(100,(glass?.glassDamage??glass?.damage??0)+event.hullDamage)
  const zone=zones[key]={seed,bearing:glass?.bearing??bearing,previous,damage,previousRadius,glassDamage,
    at:event.time,id:event.id}
  tripPanels(state,key,damage,event)
  tripPanels(state,side,sideDamage(zones,side),event)
  // An interrupted repair must not reclose a breaker that has since tripped.
  if(old?.repairs)zone.repairs=old.repairs.filter(r=>damage<r.level && event.time-r.at<panelRepairTime)
}

// Docking and GM repairs are not targeted by compartment. Distribute the
// restored hull across breaches. Pressure glass retains independent scars.
export function mendHull(state,time=state.time) {
  if(!state.damageZones)return
  const zones=Object.values(state.damageZones)
  const remaining=Math.max(0,100-state.player.hull)
  const total=zones.reduce((sum,v)=>sum+v.damage,0)
  if(total<=remaining)return
  for(const v of zones) {
    if(!v.damage)continue
    const before=v.damage
    v.glassDamage??=before
    v.damage=before*remaining/total
    if(v.damage<.001)v.damage=0
    v.previous=Math.min(v.previous,v.damage)
    for(const level of panelLevels) {
      if(before<level || v.damage>=level)continue
      const repairs=v.repairs??=[]
      repairs.push({at:time,level,heat:before-level})
    }
    if(!v.damage && v.serviceAt==null) {
      v.healingAt=time
      const fraction=state.player.glassRepair
      v.healAmount=Number.isFinite(fraction)?Math.max(0,Math.min(1,fraction)):standardGlassRepair
    }
  }
  closePanels(state,time)
}
