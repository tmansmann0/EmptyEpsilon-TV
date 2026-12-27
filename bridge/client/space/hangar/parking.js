import { hullSize, turnTime } from '../../hangars.js'
import { ease } from './choreography.js'

// World and model coordinates are in hundreds of metres. Everything on
// the apron, from a technician to a docked freighter, uses this same metre.
export const unit=.01
export const floor=-2.247
export const bed=-2.219
export const reach=32.5
export const roadOffset=4.47
export const standOff=reach-roadOffset
export const deckOffset=.09
export function dimensions(ship) {
  const {wing,nose,tail}=hullSize(ship)
  const eye=v=>v/unit+1.62
  return {span:eye(wing),back:eye(tail),bow:eye(nose)}
}

export function landingAge(pass,t) {
  if(pass.phase==='launch')return pass.dockedAt===0?Infinity:t-pass.dockedAt
  if(pass.phase==='parked')return pass.at===0?Infinity:t-pass.at
  const age=t-pass.at
  return (pass.phase==='abort'?pass.reverse-age:age)-pass.align-pass.flight-turnTime
}
export function descent(pass,t) {
  if(!pass||pass.phase==='manual')return 0
  // Follow the turn down to the ground and climb above the equipment
  // before accelerating. The abort path is the exact reverse.
  const lift=pass.phase==='launch'?1-ease((t-pass.at-.48)/2.06):1
  return ease((landingAge(pass,t)+turnTime)/turnTime)*lift
}
export function moored(ship,scale) {
  return bed*scale+hullSize(ship).keel
}
export function bridgeLevel(ship) {
  return .1*ship.radius
}
export function ground(scale) {
  return floor*scale+deckOffset*unit
}
export function reachHeight(ship,scale) {
  return (moored(ship,scale)+bridgeLevel(ship)-ground(scale))/unit
}
