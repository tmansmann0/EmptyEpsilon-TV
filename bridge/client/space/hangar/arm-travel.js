import {Quaternion,Vector3} from 'three'
import {solve} from '../cast/deck/ik.js'
import {rotateShoulder} from '../cast/deck/shoulders.js'

// Going from an overhead gesture to a low one can cross the half-turn
// where a shoulder or elbow slerp changes direction. Carry the wrist in
// front of the body and solve both links together. Each end is the FK
// result of the real clip on the current character, in chest space.
const pose=()=>({elbow:new Vector3(),wrist:new Vector3(),palm:new Quaternion()})
const from=Array.from({length:4},pose),to=Array.from({length:4},pose)
const elbow=new Vector3(),wrist=new Vector3(),palm=new Quaternion()
function capture(r,frame){
  if(r.floating)return
  for(let i=0;i<r.arms.length;i++){
    const {upper,lower,end}=r.arms[i]
    const {elbow,wrist,palm}=frame[i]
    elbow.copy(lower.position).applyQuaternion(upper.quaternion)
    palm.multiplyQuaternions(upper.quaternion,lower.quaternion)
    wrist.copy(end.position).applyQuaternion(palm).add(elbow)
    palm.multiply(end.quaternion)
  }
}

// Scratch is shared only within one synchronous two-pose evaluation.
export const armTravel={
  before:r=>capture(r,from),
  after:r=>capture(r,to),
  fit(r,f){
    if(r.floating)return
    for(let i=0;i<r.arms.length;i++){
      const a=r.arms[i],b=from[i],c=to[i]
      const arc=4*f*(1-f)*Math.min(1,b.wrist.distanceTo(c.wrist))
      wrist.lerpVectors(b.wrist,c.wrist,f).add(a.upper.position)
      wrist.z+=arc*.179
      wrist.x+=arc*a.side*.077
      elbow.lerpVectors(b.elbow,c.elbow,f)
      elbow.x+=arc*a.side*.182
      elbow.z-=arc*.112
      palm.slerpQuaternions(b.palm,c.palm,f)
      solve(a,wrist.x,wrist.y,wrist.z,elbow.x,elbow.y,elbow.z,palm)
      if(a.biceps)rotateShoulder(a)
    }
  },
}
