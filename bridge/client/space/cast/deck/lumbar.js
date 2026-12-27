// Distribute twist between the lower ribs and pelvic crest. Each
// intermediate frame rotates a small part of the way round the spine.
// A straight blend between chest and hip pinches a turned torso.
import {Quaternion,Vector3} from 'three'
const {min,max,floor}=Math
const origin=new Vector3(),axis=new Quaternion(),tmp=new Vector3()
const count=5,low=.245,high=.403
export function cinch(r){
  const {body:m,hip,chest}=r
  const pelvis=hip.children.find(b=>b.name==='Waist')
  const frames=[chest]
  for(let i=1;i<count;i++)frames.push(r.joint(hip,'Lumbar.'+i,0,.49))
  frames.push(pelvis)
  r.lumbar=frames
  for(const b of m.blend){
    const p=b[0],j=4*p
    if(b[1]!==pelvis.slot||m.joints[j]!==chest.slot)continue
    const h=-m.xyz[3*p+1]
    // The belt already follows the pelvis. Keep the hem datum intact.
    if(h>=high){b[2]=1;continue}
    const u=min(1,max(0,(h-low)/(high-low)))
    const k=count*u,i=min(count-1,floor(k))
    m.joints[j]=frames[i].slot
    b[1]=frames[i+1].slot
    b[2]=k-i
  }
}
export function fitWaist({lumbar,spine,chest,fit}){
  axis.copy(spine.quaternion).multiply(chest.quaternion)
  origin.copy(chest.position).applyQuaternion(spine.quaternion).add(spine.position)
  // A deep forward bend draws in the belly while the lower back
  // lengthens. Spread the motion out near the compressed centre.
  const f=min(1,max(0,(2*(axis.x*axis.w+axis.y*axis.z)-0.173)/0.479))
  const fold=f*f*(3-2*f)
  const gather=.33+.67*min(1,max(0,(fit.belly-.086)/.098))
  for(let i=1;i<count;i++){
    const q=lumbar[i],u=i/count,h=low+(high-low)*u
    const ease=u+(1-.50*fold)*u*(1-u)*(2*u-1)
    const flex=4*u*(1-u)*fold*gather
    q.scale.z=1-0.202*flex
    q.quaternion.identity().slerp(axis,1-ease)
    q.position.set(0,-h,0).applyQuaternion(axis).add(origin)
    q.position.lerp(tmp.set(0,.49-h,0),ease)
    q.position.add(tmp.set(0,h+0.007*flex,(0.02+0.055*(.5-u))*flex).applyQuaternion(q.quaternion))
  }
}
