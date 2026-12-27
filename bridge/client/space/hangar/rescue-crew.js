import {bodyRoll,handLoad,pushSurface} from './spill-dynamics.js'
import {ease,mix} from './choreography.js'

const {sin,cos,PI}=Math
const grips=new WeakMap(),surface={}
const stage=(t,a,b)=>ease((t-a)/(b-a))
export const stations=[
  // The driver pushes near the cab, the marshal and a passing rider
  // take separate spaces on the exposed floor of the loading bed.
  {x:-1.754,z:2.5,start:13.79,end:16.72},
  {x:1.678,z:3.741,start:12.67,end:16.52},
  {x:-.369,z:2.5,start:13.778,end:16.989},
]
function place(p,base,x,y,z){
  const s=sin(base.yaw),c=cos(base.yaw)
  p.x=base.x+c*x+s*z
  p.z=base.z+c*z-s*x
  p.y=base.y+y
}
export function pressTruck(p,job,t,index){
  const {x,z,start,end}=stations[index]
  const cab=index===1
  const a=bodyRoll(t,!!job.rider)
  const load=handLoad(t,a,cab)/380
  const {y:height,z:face}=pushSurface(cab,a,surface)
  const reach=stage(t,start,start+.365)*stage(a,cab?1.161:.93,cab?1.336:1.118)
  const follow=stage(t,end,end-(job.rider?.548:.294))
  const push=Math.min(1,(PI/2-a)/(cab?.398:.534))
  const step=push*follow
  const f=stage(t,start,start+.574)*stage(t,end,end-.308)
  p.prop=false
  p.ride=null
  p.time=t
  p.speed=0
  p.distance=0
  p.action='push'
  p.from=null
  p.blend=1
  p.yaw=job.base.yaw+PI
  const advance=(cab?.559:.704)*step
  const stance=z-advance
  place(p,job.base,x,0,stance)
  let rig=grips.get(p)
  if(!rig)grips.set(p,rig={left:{},right:{}})
  p.press=rig
  rig.angle=a
  rig.load=load
  rig.approach=reach
  rig.step=step
  rig.cab=cab
  rig.lower=0
  rig.set=f
  for(let i=0;i<2;i++){
    const side=i?1:-1
    const hand=i?rig.right:rig.left
    // The deck normal points out of the truck and turns upwards during
    // recovery. Leave space for the palm pads, never the whole wrist.
    const clearance=p.species==='ktlitan'?.055:.026
    place(hand,job.base,x+side*mix(.291,.207,reach),
      mix(1.007,height+clearance*cos(a),reach),
      mix(stance-.225,face+clearance*sin(a),reach))
  }
  p.left=rig.left
  p.right=rig.right
  return p
}
