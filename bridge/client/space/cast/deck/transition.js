import {fitWaist} from './lumbar.js'
import {walking,tempo,urgency} from './gait.js'
import {Quaternion,Vector3} from 'three'
import {fitHem} from './hems.js'
import {fitSleeves} from './equipment.js'
import {solve} from './ik.js'
import {perform} from './motion.js'

const vec=new Vector3(),quat=new Quaternion()
const grip=new Vector3(),turn=new Quaternion(),other=new Vector3(),otherTurn=new Quaternion()

// These props are aimed in thorax space during a task. When only one
// endpoint uses the prop, interpolating toward its parked transform would
// send it through the body. Preserve the hand-relative grip during a cut.
function palm(arm,pos,q){
  const {upper,lower,end}=arm
  q.copy(upper.quaternion).multiply(lower.quaternion).multiply(end.quaternion)
  pos.copy(end.position).applyQuaternion(lower.quaternion).add(lower.position)
    .applyQuaternion(upper.quaternion).add(upper.position)
  pos.add(vec.set(0,-.09,.037).applyQuaternion(q))
}

function toolGrip(r,bone,side){
  const pos=new Vector3(),rotation=new Quaternion()
  let source,dest
  function frame(){
    palm(r.arms[side??0],grip,turn)
    if(side===null){
      palm(r.arms[1],other,otherTurn)
      grip.lerp(other,.5)
      turn.identity()
    }
  }
  function save(){
    frame()
    turn.invert()
    pos.copy(bone.position).sub(grip).applyQuaternion(turn)
    rotation.multiplyQuaternions(turn,bone.quaternion)
  }
  return {
    before(){
      source=bone.scale.x>0
      if(source)save()
    },
    after(){
      dest=bone.scale.x>0
      if(!source&&dest)save()
    },
    fit(){
      if(source===dest)return
      frame()
      bone.position.copy(pos).multiplyScalar(bone.scale.x).applyQuaternion(turn).add(grip)
      bone.quaternion.multiplyQuaternions(turn,rotation)
    }
  }
}

// Interpolating the knee rotation can drive a planted sole through the
// floor. Keep the blended tilt and lateral position and lift the ankle
// only by the missing clearance. Solve along the original bend plane.
const knee=new Vector3(),ankle=new Vector3(),up=new Vector3(),vertical=new Vector3()
function ground(r,leg){
  const {upper,lower,end}=leg
  knee.copy(lower.position).applyQuaternion(upper.quaternion)
  turn.multiplyQuaternions(upper.quaternion,lower.quaternion)
  ankle.copy(end.position).applyQuaternion(turn).add(knee).add(upper.position)
  turn.multiply(end.quaternion)
  // The pelvis banks toward the supporting leg. Use deck vertical in
  // the pelvis frame, then in the sole frame, for both support and lift.
  vertical.set(0,1,0).applyQuaternion(quat.copy(r.hip.quaternion).invert())
  up.copy(vertical).applyQuaternion(quat.copy(turn).invert()).multiply(end.scale)
  const x=Math.abs(up.x),y=up.y,z=up.z
  let height=.087*y+.071*x+Math.max(.0914*z,-.1834*z)
  if(r.kt)height=.035*y+.03*x+.046*Math.abs(z)
  if(r.sk)height=.152*y+.078*x+Math.max(.058*z,-.178*z,-.190*z-.006*y)-.065
  if(r.ex||r.kr){
    height=Math.max(height,.060*y+.061*x-.208802*z)
  }
  const lift=height-ankle.dot(vertical)-r.hip.position.y
  if(lift<=0)return
  // Project before lifting, so a nearly straight knee keeps its bend.
  up.subVectors(ankle,upper.position).normalize()
  knee.addScaledVector(up,-knee.dot(up))
  ankle.addScaledVector(vertical,lift)
  solve(leg,ankle.x,ankle.y,ankle.z,knee.x,knee.y,knee.z,turn)
}

// Explicit action clocks allow the TV to seek directly into a transition.
// Pose storage is per actor. The common non-blended path samples just once.
// Neither snapshot includes the Group owned by the caller.
export function animator(r,lit,secondary,fullRig){
  const skin=fullRig?.mesh
  const bones=skin?lit.skeleton.bones.concat(skin.skeleton.bones):lit.skeleton.bones
  const weights=skin?.morphTargetInfluences??lit.morphTargetInfluences
  const grips=r.floating?[]:[toolGrip(r,r.kit.cup,0),toolGrip(r,r.kit.tank,0),
    toolGrip(r,r.pad,1),toolGrip(r,r.crate,null)]
  const size=bones.length*10
  const saved=new Float64Array(size+(weights?.length??0))

  const passing={cycle:0,pace:0,face:null}
  function sample(t,action,options){
    // Authoring tools can pose the joints before the usual cloth pass.
    const pose=typeof action==='function'
    // A custom grip can ride an authored gait. Run the full species pass
    // (including the eight tarsi) once, before posing the upper body.
    perform(r,lit,secondary,t,pose?(action.baseAction??'idle'):action,options)
    if(pose)action(r,lit,t)
    fitSleeves(r)
    if(r.fit)fitHem(r,action==='eat'?1:0)
    if(r.lumbar)fitWaist(r)
    fullRig?.update(t,action)
  }

  return (seconds,action,transition)=>{
    if(!transition?.from||!Number.isFinite(transition.blend)||transition.blend>=1){
      sample(seconds,action,transition)
      return
    }
    const mix=transition.blend
    const t0=Number.isFinite(transition.fromTime)?transition.fromTime:seconds
    // Never cross-fade a left step onto a right step. Interpolate a
    // single clock on its nearest revolution and pose the whole body.
    // Hover jets bank on a longer, non-periodic wave. Skipping a gait
    // revolution would move their entire chassis at the end of a blend.
    if(mix>0&&!r.ar&&!r.ghost&&walking(transition.from)&&walking(action)){
      const from=urgency(transition.from),to=transition.pace??urgency(action)
      const a=(t0+r.offset)*tempo(r.gait,from)
      const b=transition.cycle??(seconds+r.offset)*tempo(r.gait,to)
      passing.cycle=a+mix*(b-a-Math.round(b-a))
      passing.pace=from+(to-from)*mix
      passing.face=transition.face
      sample(seconds,action,passing)
      passing.face=null
      return
    }
    // An explicit expression is independent of either body's pose.
    // Apply it on both samples, including the hovering gait blend.
    sample(t0,transition.from,transition.face?{face:transition.face}:undefined)
    if(mix<=0)return
    const arms=transition.armTravel
    arms?.before(r)
    for(let k=0;k<grips.length;k++)grips[k].before()
    for(let i=0,j=0;i<bones.length;i++,j+=10){
      const bone=bones[i]
      bone.position.toArray(saved,j)
      bone.quaternion.toArray(saved,j+3)
      bone.scale.toArray(saved,j+7)
    }
    if(weights)saved.set(weights,size)
    sample(seconds,action,transition)
    arms?.after(r)
    for(let k=0;k<grips.length;k++)grips[k].after()
    for(let i=0,j=0;i<bones.length;i++,j+=10){
      const bone=bones[i]
      bone.position.lerp(vec.fromArray(saved,j),1-mix)
      bone.quaternion.slerp(quat.fromArray(saved,j+3),1-mix)
      bone.scale.lerp(vec.fromArray(saved,j+7),1-mix)
    }
    arms?.fit(r,mix)
    // A path may own precise stance marks. Interpolating the leg
    // rotations alone would move those marks on a rotating pelvis.
    transition.plant?.(r)
    const legs=r.tarsi||r.legs
    for(let i=0;i<legs.length;i++)ground(r,legs[i])
    fullRig?.ground()
    fitSleeves(r)
    if(r.fit){
      const seat=(transition.from==='eat'?1-mix:0)+(action==='eat'?mix:0)
      fitHem(r,seat)
    }
    if(r.lumbar)fitWaist(r)
    for(let k=0;k<grips.length;k++)grips[k].fit()
    if(weights){
      for(let i=0;i<weights.length;i++){
        const a=saved[size+i]
        weights[i]=a+(weights[i]-a)*mix
      }
      fullRig?.apply()
    }
  }
}
