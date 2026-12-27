import {airframe} from './skid-airframes.js'
import {Vector3 as V} from 'three'
import {ease} from './choreography.js'

// A pair of downward-facing lift jets carries the scout into the final
// flare. A blown supply rail kills one immediately. The other still
// carries load while the pilot isolates it. The nose retros have their
// own circuit. They can lose a nozzle separately in a hull strike.
const arm=new V(),axis=new V()
const g=9.81
export function inletLoss(slot,side,speed,course,mass){
  const short=slot.z<260
  const lead=short?.47:.85
  const velocity=Math.min(104,speed)
  const alt=short?10.7:16.63
  const sink=short?5.15:4.3
  const {engineScale,jet:[x,y,z]}=airframe(slot)
  const full=.5*126000*g*engineScale
  const load=Math.min(full*1.19,mass*.5*g)
  const power=t=>1-ease((t-.129)/.254)
  const liveArm=new V(-side*x,y,z)
  function kick(body,t,dt){
    if(t>.383)return
    axis.set(0,1,0).applyQuaternion(body.q)
    arm.copy(liveArm).applyQuaternion(body.q)
    body.kick(arm,axis,dt*load*power(t))
  }
  return {side,lead,alt,sink,load,liveArm,power,kick,
    dx:-velocity*lead*Math.sin(course),dz:-velocity*lead*Math.cos(course)}
}
