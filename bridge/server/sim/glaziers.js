import { glassRepairTime, remainingGlass } from '../../client/damage-zones.js'
import { success, failure } from './rules.js'

// Repair the pressure glass independently of the hull. It must be possible
// to replace the scars left behind by an earlier, partial hull repair.
const route=['port1','port2','port3','aft1','aft2','starboard3','starboard2','starboard1','forward1','forward2','forward3']
const approach=2.18, reposition=2.56
function available(player) {
  const pass=player.berth
  return pass?.phase==='parked' && pass.host===player.docked && pass.crew?.robots?.length &&
    player.hull>0 && player.glassRepair!==0
}
function panes(player,bridge,time) {
  if(!available(player))return []
  const zones=bridge.damageZones
  return route.map(k=>zones?.[k]).filter(z=>z && remainingGlass(z,time)>.00001)
}

export function glassOrder(player,bridge,time) {
  const list=panes(player,bridge,time)
  if(!list.length)return
  return {count:list.length,active:list.some(z=>z.serviceAt!=null)}
}

export function serviceGlass(engine,action,{player,bridge}) {
  const {time}=engine.state
  const list=panes(player,bridge,time)
  if(!list.length)return failure('No windows available for repair at this berth.')
  if(list.some(z=>z.serviceAt!=null))return failure('Window repair is already underway.')
  let arrival=time
  for(const z of list){
    z.glassBase=remainingGlass(z,time)
    z.serviceAt=time
    z.healingAt=arrival+approach
    z.healAmount=1
    arrival+=glassRepairTime+reposition
  }
  engine.log('Dock service dispatched a glass repair unit for '+list.length+
    (list.length===1?' window.':' windows.'),player)
  return success()
}

// Pause a weld in place if the ship launches. Finished work stays done
// until the next impact. A pending job cannot follow a ship to another dock.
export function leaveGlassService(ship,bridge,time) {
  if(available(ship) || !bridge.damageZones)return
  for(const zone of Object.values(bridge.damageZones)){
    if(zone.serviceAt==null)continue
    zone.glassBase=remainingGlass(zone,time)
    delete zone.serviceAt
    delete zone.healingAt
    delete zone.healAmount
  }
}
