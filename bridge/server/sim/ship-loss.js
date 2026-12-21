import {markHull} from '../../client/damage-zones.js'

// The terminal hit and a Lua transfer may happen inside one step. Capture
// this before callbacks release the physical ship or recycle player slots.
// No cargo, orders, channel, helm state or contact data belongs to a wreck.
export function recordShipLoss(engine, ship, bridge, event, observing, marked) {
  const {state} = engine
  const loss = {id:event.id, at:event.time, name:ship.name || 'Epsilon', weapon:event.weapon || 'impact'}
  // Direct destruction (singularities and reactor failures) skips the
  // ordinary hull hit. Give it one permanent fracture at the source bearing.
  if (!marked) {
    markHull(bridge,{...event,heading:ship.heading,hullDamage:45},undefined,ship.id)
  }
  const hit=Object.values(bridge.damageZones||{}).find(zone=>zone.at===event.time)
  if(hit?.seed!=null)loss.seed=hit.seed
  bridge.shipLoss=loss
  engine.log(`${loss.name} destroyed. Hull integrity lost.`,ship)
  engine.record('shipLoss', {shipId:ship.id,...loss})
  if (!state.classicMulticrew) return
  for (const seat of state.classicCrews??[]) {
    if (seat.shipId===ship.id) seat.loss=loss
  }
  if (observing) {
    state.classicWreck={
      shipLoss:loss,alert:'green',alertSince:event.time,
      damageZones:structuredClone(bridge.damageZones||{}),panelBanks:structuredClone(bridge.panelBanks||{})
    }
  }
}

// Automatic transfers can complete before the next TV packet. Leave a
// brief notice in that case, but never put a dead ship's damage on a live one.
export const lossNoticeSeconds = 6
export function updateLoss(loss, aboard, time) {
  if (!loss) return
  if (loss.relievedAt == null) return aboard ? {...loss,relievedAt:time} : loss
  if (time < loss.relievedAt + lossNoticeSeconds) return loss
}
