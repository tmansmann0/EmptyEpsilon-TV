// Authoring exercises for the common Human and Osari rig. Each target
// is in the actor's own bind frame, with the same ankle and wrist joints
// and the same cloth and muscle deformation as ordinary deck actions.
import {Euler,Quaternion,Vector3} from 'three'
import {solve} from '../../../client/space/cast/deck/ik.js'
import {rotateShoulder} from '../../../client/space/cast/deck/shoulders.js'

const {PI,sin,cos,min,max}=Math
const angles=new Euler(0,0,0,'YXZ')
const turn=new Quaternion(),hipSpace=new Quaternion(),chestSpace=new Quaternion()
const target=new Vector3(),pole=new Vector3(),normal=new Vector3()
const frame=(q,x,y,z)=>q.setFromEuler(angles.set(x,y,z))
const unit=x=>max(0,min(1,x))
const ease=x=>unit(x)**2*(3-2*unit(x))

function foot(r,leg,x,z,yaw,forward=0,up=0,pitch=0){
  const s=leg.side
  target.set(x,.087+up,z).sub(r.hip.position).applyQuaternion(hipSpace)
  pole.set(s*(.19+forward),0,1).applyQuaternion(hipSpace)
  frame(turn,pitch,yaw,0).premultiply(hipSpace)
  solve(leg,target.x,target.y,target.z,pole.x,pole.y,pole.z,turn)
}

// Find the wrist by angling the upper arm, then swinging the forearm
// through a measured bend. No sliding wrist or shoulder shortening.
function hinge(a,dx,dy,dz,fx,fy,fz,angle,px,py,pz,curl=.17,tilt=0){
  target.set(dx,dy,dz).normalize()
  pole.set(fx,fy,fz)
  pole.addScaledVector(target,-target.dot(pole)).normalize()
  const back=normal.copy(target)
  target.multiplyScalar(a.A+a.B*cos(angle)).addScaledVector(pole,a.B*sin(angle)).add(a.upper.position)
  solve(a,target.x,target.y,target.z,back.x,back.y,back.z)
  // Align the palm around the forearm. Only the small final tilt occurs
  // at the wrist. Supination belongs to the radius, including in gloves.
  turn.copy(a.upper.quaternion).multiply(a.lower.quaternion).invert()
  normal.set(px,py,pz).applyQuaternion(turn)
  a.end.quaternion.setFromEuler(angles.set(tilt,Math.atan2(normal.x,normal.z),0))
  a.fingers.rotation.set(-curl,0,0)
  if(a.index)a.index.rotation.set(0,0,0)
  if(a.biceps)rotateShoulder(a)
}

// Reach in a shallow arc out of the lap, then gather the hands in
// front of the sternum. The tips point forward and slightly up. Keeping
// the elbow pole behind the wrist makes it travel below the shoulder.
function gather(a,progress,sway,fit){
  const {armSpan,build}=fit
  const spread=.244+.077*build.weight+.024*build.hips
  const s=a.side,loose=1-progress,pass=progress*loose
  const wrist=s*(spread*loose+.081*progress+.09*pass)
  const drop=-.579*loose-(.091-.004*s)*progress
  const reach=.077*loose+(.354-.005*s)*progress+.664*pass
  turn.copy(chestSpace).invert()
  target.set(wrist,drop,reach).applyQuaternion(turn)
  // A jacket has more ease than the bare arm. Apply the same reach
  // relative to the underlying joint so changing the outfit keeps the pose.
  target.x+=a.upper.position.x-s*armSpan
  target.y+=a.upper.position.y+.035-.009*build.shoulders
  pole.set(s*(.21+.262*progress),-.81,-.81).applyQuaternion(turn)
  solve(a,target.x,target.y,target.z,pole.x,pole.y,pole.z)
  turn.copy(a.upper.quaternion).multiply(a.lower.quaternion).invert()
  normal.set(-s,.046+.13*progress,.205-.274*progress).applyQuaternion(turn)
  a.end.quaternion.setFromEuler(angles.set((-.127+.028*s)*progress,Math.atan2(normal.x,normal.z),.041*s*progress))
  a.fingers.rotation.set(-.24-.33*progress+.025*s*sway,0,0)
  if(a.index)a.index.rotation.set(0,0,0)
  if(a.biceps)rotateShoulder(a)
}

function study(r,lit,t,id){
  const {hip,spine,head,chest,fit}=r
  const phase=PI*t/3,breath=sin(phase*2)
  // Pause at the most informative angle on entry and between repetitions.
  const sweep=sin(phase),lifting=id==='squat'
  const f=lifting?.5+.5*cos(phase):ease(.5+.62*cos(phase))
  const broad=fit.build.weight,spread=fit.female?.105:.132
  let x=0,y=.923,z=0,pitch=0,yaw=0,roll=0,bend=0,twist=0,tilt=0
  let width=spread,depth=.028,toe=.116,knee=.06
  if(id==='stance'){
    x=-.050+.010*sweep;roll=-.075;yaw=-.16;twist=.19;tilt=.063
    depth=.092;width=.104
  }else if(id==='arc'){
    bend=-.023*f;twist=.06*sweep
  }else if(id==='reach'){
    x=-.036*f;tilt=.208*f;twist=.169*f;roll=-.055*f
    width=.18;depth=.073;y=.917
  }else if(id==='rotate'){
    yaw=-.181*sweep;twist=.545*sweep;tilt=-.056*sweep;depth=.031;width=.198
    y=.90;toe=.224
  }else if(id==='balance'){
    x=-.104;y=.921;roll=.043*f;tilt=-.035;twist=-.071;pitch=-.066*f;z=-.029*f
  }else if(id==='lunge'){
    width=.144;depth=.288;x=.039*f;y=.868-.176*f;pitch=.068*f
    z=.095*f;yaw=.12;twist=-.24*f;bend=.095+.215*f;toe=.164
  }else if(id==='squat'){
    // Shift the seat back before the shins travel. The shoulders
    // counterbalance over the middle of the foot, without locking out.
    width=(fit.female?.173:.188)+.027*broad
    y=.935-(.386-.026*broad)*f
    z=.003-.152*f-.058*f*(1-f)
    toe=.145+.049*broad;knee=.11-.045*f+.039*broad+.129*(1-f)**8;depth=0
    pitch=.045+.272*f
    bend=.036+.514*f+.16*f*(1-f)
  }else if(id==='arch'){
    width=.19;y=.914;x=.024*f;roll=.036*f;tilt=-.14*f
    bend=-.207*f;twist=-.126*f
  }
  y-=(lifting?.00041:.0018)*breath
  hip.position.set(x,y,z)
  frame(hip.quaternion,pitch,yaw,roll)
  hipSpace.copy(hip.quaternion).invert()
  frame(chestSpace,bend+.008*breath,twist,tilt)
  spine.quaternion.copy(hipSpace).multiply(chestSpace)
  chest.quaternion.identity()
  frame(head.quaternion,-.46*bend-(id==='reach'?.29*f:.028),id==='rotate'?twist*.61:id==='reach'?-.28*f:.08*sweep,-.36*tilt)
  if(lifting)frame(head.quaternion,-.83*bend-.037,.019*sweep,-.006*breath)
  head.position.copy(r.lever).applyQuaternion(head.quaternion).add(r.pivot)
  lit.morphTargetInfluences[0]=0
  for(const leg of r.legs){
    const s=leg.side
    if(id==='balance'){
      if(s<0)foot(r,leg,-.081,0,-.046)
      else foot(r,leg,.103,.184+.184*f,.107,-.042,.080+.388*f,.336+.229*f)
    }else foot(r,leg,s*width,s*depth,s*toe,knee)
  }
  for(const a of r.arms){
    const s=a.side,left=s>0,room=max(0,fit.hipWidth+.05-fit.shoulder)
    const slack=.104+room/.39+.091*broad
    if(id==='arc'){
      // One forearm turns up while the other demonstrates the outside.
      hinge(a,s*.47,-.89,.08,0,.1,1,.09+2.069*f,-.46*s,1,.14,.11+.25*f,-.042)
    }else if(id==='reach'&&left){
      const ang=.28+2.49*f
      hinge(a,s*sin(ang),-cos(ang),.183,-.61,.5,.56,.29+.17*f,-s,.11,.43,.103,-.13)
    }else if(id==='rotate'){
      hinge(a,s,-.105,.146,-.04,.14,1,.21+.27*(sweep*s+1),0,-1,.18,.092)
    }else if(id==='balance'){
      hinge(a,s,-.64-.31*s,.13,-.03,.2,1,.32+.24*f,0,-1,.34,.08,-.19)
    }else if(id==='lunge'){
      hinge(a,s*.54,-.79,-.39*s,.05,.21,1,left?.37:1.34+.46*f,-s,.08,.15,.21)
    }else if(id==='squat'){
      const collect=ease(1.33*f)
      gather(a,collect,sweep,fit)
    }else if(id==='arch'){
      const angle=.43+1.78*f
      hinge(a,s*sin(angle),-cos(angle),-.21,.10,.7,.76,.32+.37*f,0,.22,1,.094)
    }else{
      const advance=left&&id==='stance'
      hinge(a,s*(slack+(advance?.098:0)),-1,advance?-.18:-.14,-s*.44,.15,1,
        (advance?.742:.32)+.041*sweep,-s,.03,.26,.28+.035*breath,-.071)
    }
  }
}

export const exercises=Object.freeze([
  ['stance','Weight shift'],['arc','Elbow flexion'],['reach','Overhead reach'],
  ['rotate','Torso turn'],['balance','One-leg balance'],['lunge','Forward lunge'],
  ['squat','Squat'],['arch','Open chest']
].map(([id,label])=>Object.freeze({id,label,pose:(r,lit,t)=>study(r,lit,t,id)})))

export const poseFor=Object.fromEntries(exercises.map(o=>[o.id,o.pose]))
export function addExercises(menu){
  const group=document.createElement('optgroup')
  group.label='Exercises'
  for(const {id,label} of exercises)group.append(new Option(label,id))
  menu.append(group)
}
