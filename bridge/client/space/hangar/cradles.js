import * as T from 'three'
import { berthDepths, pads, turnTime } from '../../hangars.js'
import { ground,unit,descent } from './parking.js'
import { serviceStop, serviceX } from '../../hangar-traffic.js'
import { groundShadows } from './ground-shadows.js'

// Same slot order as the physical field. Even a completely empty cradle
// stays below the shallowest keel as an arriving ship turns overhead.
export const rails=[-serviceX,pads[1],pads[0],pads[2],serviceX]
export const stopAt=x=>Math.abs(x)>7?serviceStop(Math.sign(x)):berthDepths[pads.indexOf(x)]
const {smoothstep}=T.MathUtils

export function extension(p,t) {
  if(!p)return 0
  if(p.secured!==undefined)return p.secured
  if(p.phase==='parked')return 1
  if(p.phase==='launch')return 1-smoothstep(t-p.at,.46,1.08)
  const elapsed=p.phase==='abort'?p.reverse-(t-p.at):t-p.at
  const remaining=p.align+p.flight+turnTime-elapsed
  return 1-smoothstep(remaining,0,1.45)
}

// One footprint per visiting ship, including the pilot. Keep the forward
// offset, angle and native proportions as the ship turns above the pad.
export function cradles(root,scale,wake) {
  const shadows=groundShadows(root,14,wake)
  const deck=(ground(scale)+.054*unit)/scale
  return (t,poses)=>{
    for(const p of poses) {
      if(!p)continue
      const weight=p.secured??descent(p,t)
      if(weight<=0)continue
      const yaw=-(p.yaw||0)*Math.PI/180
      shadows.hull(p,p.x,deck,p.depth,yaw,unit/scale,weight*weight)
    }
    shadows.finish()
  }
}
