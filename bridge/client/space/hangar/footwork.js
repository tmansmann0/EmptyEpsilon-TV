import {Vector3,Quaternion,Euler,MathUtils} from 'three'
import {solve} from '../cast/deck/ik.js'
import {hiveStep} from './tread.js'

const {min,max,sin,cos,PI}=Math
const smooth=MathUtils.smoothstep
const v=new Vector3(),q=new Quaternion(),inv=new Quaternion(),shin=new Quaternion()
const rot=new Euler(0,0,0,'ZXY'),attitude=new Quaternion()

// The pelvis turns continuously but a boot changes its bearing only
// during its swing. Five alternating steps keep a half-turn off the heels.
const foothold={}
export function stepAround(r,step){
  const {progress,angle}=step
  if(r.kt){
    r.head.rotation.y+=Math.sign(angle)*.205*sin(PI*progress)
    inv.copy(r.hip.quaternion).invert()
    for(const leg of r.tarsi){
      const foot=hiveStep(step,leg.s,leg.row,leg.x,leg.z,r.gait.scale,foothold)
      v.set(foot.x,foot.y,foot.z).sub(r.hip.position).applyQuaternion(inv)
      attitude.setFromEuler(rot.set(-.11*foot.lift,foot.yaw,0)).premultiply(inv)
      solve(leg,v.x,v.y,v.z,leg.px+leg.s*.026*foot.lift,leg.py,leg.pz,attitude)
    }
    return
  }
  if(!r.legs.length||r.floating)return
  const rate=progress*5
  const weight=smooth(progress,0,.12)*(1-smooth(progress,.78,1))
  const sign=Math.sign(angle),arc=smooth(progress,0,1)
  r.head.rotation.y+=sign*.36*sin(PI*progress)
  r.spine.rotation.y+=sign*.17*sin(PI*progress)
  r.hip.position.x+=sign*.031*sin(PI*rate)*weight
  r.hip.position.y-=.035*weight
  for(const leg of r.legs){
    const s=leg.side,lead=s===sign?0:1
    const index=Math.floor((rate-lead)/2)*2+lead
    const f=max(0,min(1,rate-index))
    const lo=smooth((index-.44)/5,0,1),hi=smooth((index+1.56)/5,0,1)
    const a=(lo+(hi-lo)*smooth(f,0,1)-arc)*angle
    const width=.138*s
    const height=.087+.083*sin(PI*f)**2
    v.set(width*cos(a)-.048*sin(a),height,-width*sin(a)-.048*cos(a))
      .sub(r.hip.position).applyQuaternion(inv.copy(r.hip.quaternion).invert())
    attitude.setFromEuler(rot.set(0,a+s*.112,0)).premultiply(inv)
    q.copy(leg.upper.quaternion)
    shin.copy(leg.lower.quaternion)
    inv.copy(leg.end.quaternion)
    solve(leg,v.x,v.y,v.z,s*.29+.57*sin(a),0,cos(a),attitude)
    leg.upper.quaternion.slerp(q,1-weight)
    leg.lower.quaternion.slerp(shin,1-weight)
    leg.end.quaternion.slerp(inv,1-weight)
  }
}
