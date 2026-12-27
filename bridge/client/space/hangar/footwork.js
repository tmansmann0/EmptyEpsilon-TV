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
export function plantHiveFeet(r,step){
  inv.copy(r.hip.quaternion).invert()
  for(const leg of r.tarsi){
    const foot=hiveStep(step,leg.s,leg.row,leg.x,leg.z,r.gait.scale,foothold)
    v.set(foot.x,foot.y,foot.z).sub(r.hip.position).applyQuaternion(inv)
    attitude.setFromEuler(rot.set(-.11*foot.lift,foot.yaw,0)).premultiply(inv)
    solve(leg,v.x,v.y,v.z,leg.px+leg.s*.026*foot.lift,leg.py,leg.pz,attitude)
  }
}
export function stepAround(r,step){
  if(step.sidestep)return shuffle(r,step)
  const {progress,angle}=step
  if(r.kt){
    r.head.rotation.y+=Math.sign(angle)*.205*sin(PI*progress)
    plantHiveFeet(r,step)
    return
  }
  if(!r.legs.length||r.floating)return
  const n=step.footfalls??5,rate=progress*n
  const weight=smooth(progress,0,step.settle??.12)*(1-smooth(progress,.78,1))
  const sign=Math.sign(angle),arc=smooth(progress,0,1)
  r.head.rotation.y+=sign*.36*sin(PI*progress)
  r.spine.rotation.y+=sign*.17*sin(PI*progress)
  r.hip.position.x+=sign*.031*sin(PI*rate)*weight
  r.hip.position.y-=.035*weight
  for(const leg of r.legs){
    const s=leg.side,lead=s===sign?0:1
    const index=Math.floor((rate-lead)/2)*2+lead
    const f=max(0,min(1,rate-index))
    const lo=smooth((index-.44)/n,0,1),hi=smooth((index+1.56)/n,0,1)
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

// Work sideways behind a counter. Each boot stays on its own mark
// until the other one has landed. The arms can serve a guest or put
// away a scanner without restarting either leg's clock.
function shuffle(r,step){
  const {left,right,speed,weight}=step
  r.head.rotation.y+=step.look
  r.spine.rotation.y+=step.turn??step.look*.47
  r.head.rotation.x+=step.pitch??0
  r.spine.rotation.z+=step.bank??0
  if(step.height)r.hip.position.y+=step.height/r.base.scale.y
  if(step.drift)r.hip.position.z+=step.drift/r.base.scale.y
  if(!r.legs.length&&!r.kt)return
  const scale=r.base.scale.y
  r.hip.position.y-=speed*.055
  r.hip.position.x+=weight*.049
  inv.copy(r.hip.quaternion).invert()
  for(const leg of r.tarsi??r.legs){
    const s=r.kt?leg.s:leg.side
    const mark=(r.kt&&leg.row%2?-s:s)>0?left:right
    const x=r.kt?leg.x:s*.193
    const z=r.kt?leg.z:s*.078-.012
    const y=r.kt?.035:.087
    v.set(x+mark.x/scale,y+mark.up,z+mark.z/scale)
      .sub(r.hip.position).applyQuaternion(inv)
    attitude.setFromEuler(rot.set(-.74*mark.up,r.kt?0:s*.093,0)).premultiply(inv)
    if(r.kt)solve(leg,v.x,v.y,v.z,leg.px,leg.py,leg.pz,attitude)
    else solve(leg,v.x,v.y,v.z,s*.22,0,1,attitude)
  }
}
