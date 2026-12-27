import { forecourtSocket } from './forecourt.js'
import { steel,black,silver,safety,mint } from './assembly.js'
import { fittings } from './fittings.js'
import { offset } from './plan.js'

// Join a prefitted opening under the wing to the truck's coupler. The
// tanker's +Z is the direction in which it backs away from the socket.
export function refuellingPoint(slot){
  if(!slot.classicModel||slot.type==='express')return
  const points=fittings[slot.classicModel][2]
  if(!points)return
  const [x,y,z]=points[slot.seed%points.length]
  const s=Math.sign(x)
  const a=x-forecourtSocket[2]*s,b=z+forecourtSocket[0]*s
  if(Math.abs(a)+4.54>slot.w||Math.abs(b)+6.6>slot.d)return
  return {x,y,z,a,b,s}
}

export function refuel(y,slot,p,keel){
  const {x,y:height,z,s,a,b}=p
  const at=offset(slot,x,z),top=height+keel
  const low=forecourtSocket[1]
  const tube=(c,base,h,w,r=w)=>y.rod(c,[at.x,base,at.z],[at.x,h,at.z],w,r,9)
  tube(black,top-.21,top+.17,.525,.629)
  tube(steel,low+.157,top,.253,.386)
  tube(silver,low+.051,low+(top-low)*.46,.282)
  tube(safety,low,low+.129,.397)
  tube(mint,low+.16,low+.21,.354)
  return offset(slot,a,b,s*Math.PI/2)
}
