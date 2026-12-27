import { seedOf } from '../../hangar-traffic.js'

// Vessel identity and cycle offsets are local to the berth. The painted
// hull and the recovery boat are authored in salvager.blend.
export function fleet(seed) {
  const id=seedOf('salvage',seed)
  return {id,name:['GANNET','DIVER','MAGNET'][id%3],number:String(100+id%900)}
}
