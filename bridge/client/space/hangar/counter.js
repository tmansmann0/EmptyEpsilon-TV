import {Quaternion,Euler,Vector3} from 'three'
import {solve} from '../cast/deck/ik.js'
const mix=(a,b,u)=>a+(b-a)*u,ease=t=>t*t*(3-2*t)

// The counter starts at z -8.59. Each cushion is 30 cm in radius,
// centred .65 m from the counter. Boots go in the gap before hips sit.
export const stools=[5.16,6.76],seatZ=-7.94
export const usesSeat=species=>!['ktlitan','arlenian','ghost'].includes(species)
const {PI,sin}=Math
const stand=seatZ-.373
const aisle=.80
const inv=new Quaternion(),orient=new Quaternion(),angles=new Euler(),v=new Vector3()

// Enter through a clear aisle, sidestep facing the bar, lower the hips,
// then reverse the transfer before turning to leave. The open counter is
// reserved for guests whose anatomy cannot use a stool.
export function counterVisit(track,place,guest){
  const x=stools[place],sitting=usesSeat(guest?.species)
  const append=(u,z,seconds,action,stage)=>{
    track.go(u,z,action,Math.hypot(u-track.end.x,z-track.end.z)/(seconds-.188))
    const piece=track.end
    piece.yaw=PI
    piece.counter=stage
  }
  if(sitting){
    track.go(x-aisle,-6.31).go(x-aisle,-7.41).hold(.38,'idle',PI)
    append(x-aisle,stand,1.45,'idle','in')
    append(x,stand,1.52,'idle','across')
    append(x,seatZ,1.04,'eat','sit')
  }else{
    track.go(x,-6.31).go(x,seatZ).hold(.73,'handoff',PI)
  }
  const at=track.at
  track.hold(10.4,'eat',PI)
  if(sitting){
    append(x,stand,.94,'idle','rise')
    append(x-aisle,stand,1.53,'idle','aside')
    append(x-aisle,-7.41,1.39,'idle','out')
    track.hold(2.07,'idle',0).end.counter='pivot'
    track.go(x-aisle,-6.31)
  }else{
    track.hold(.66,'relief',PI)
    // Clear the counter before the rear pair of legs swings past it.
    append(x,-6.31,2.08,'idle','retreat')
    track.hold(3.16,'idle',0).end.counter='pivot'
  }
  return at
}

export function counterPose(out,stage,progress){
  out.yaw=PI
  out.seconds=0
  out.fromTime=0
  const u=ease(progress)
  if(stage==='pivot'||stage==='retreat'){
    const pivot=stage==='pivot'
    out.blend=1
    out.yaw=pivot?PI*(1-u):PI
    if(!pivot)out.z=mix(seatZ,-6.31,u)
    out.turnStep={angle:pivot?-PI:0,progress,travel:pivot?0:seatZ+6.31}
  }else if(stage==='sit'||stage==='rise'){
    out.z=mix(stand,seatZ,stage==='sit'?u:1-u)
    out.blend=u
    out.from=stage==='sit'?'idle':'eat'
  }else{
    out.blend=1
    out.counter=stage
    out.progress=progress
    out.stride=stage==='in'?-7.41-stand:stage==='out'?stand+7.41:stage==='across'?-aisle:aisle
  }
}

// Plant alternating feet in world space, letting the trailing foot join
// before turning or sitting. The root still follows the measured route.
export function counterStep(r,p){
  if(!r.legs?.length)return
  const {counter,progress,stride}=p
  const lateral=counter==='across'||counter==='aside'
  const scale=r.gait.scale,lead=Math.sign(stride),n=4
  const u=progress*n
  const lean=sin(PI*progress)
  r.hip.position.y-=.042*lean
  r.spine.rotation.x+=.082*lean
  inv.copy(r.hip.quaternion).invert()
  for(const leg of r.legs){
    const s=leg.side,first=lead===s?0:1
    const i=Math.floor((u-first)/2)*2+first
    const swing=Math.min(1,Math.max(0,u-i))
    const at=j=>lateral?(j<=1?0:j>=n?1:.5):j<=1?0:j>=n?1:(j-.5)/n
    const f=mix(at(i),at(i+2),ease(swing))
    const delta=stride*(f-progress)/scale
    const x=s*(r.kr?.182:.136)+(lateral?delta:0)
    const z=(lateral?0:delta)-.01
    v.set(x,.087+.077*sin(PI*swing)**2,z).sub(r.hip.position).applyQuaternion(inv)
    orient.setFromEuler(angles.set(0,s*.112,0)).premultiply(inv)
    solve(leg,v.x,v.y,v.z,s*.25,0,1,orient)
  }
}
