import {Euler,Quaternion,Vector3} from 'three'

const {sin,cos,sqrt,max,min,atan2,acos}=Math
const torso=new Quaternion(),inverse=new Quaternion(),forearm=new Quaternion(),grip=new Quaternion()
const shoulder=new Vector3(),axis=new Vector3(),down=new Vector3(0,-1,0),up=new Vector3(0,1,0)
const angles=new Euler(0,0,0,'YXZ')

// Swing in the direction of travel with a measured lateral excursion.
// Preserve each segment's length instead of stretching toward a target.
function swing(q,x,pitch){
  const reach=sqrt(1-x*x)
  axis.set(x,-reach*cos(pitch),reach*sin(pitch)).applyQuaternion(inverse)
  q.setFromUnitVectors(down,axis)
}

// Full cycle in radians, zero at right foot contact. Both arms see the
// same clock. The moving shoulder supplies the extra reach on the lead.
export function runArm(a,r,phase){
  const {upper,lower,end,side:s,A,B}=a
  const {shoulder:span,waist,hipWidth,build,osari}=r.fit
  const {weight}=build
  torso.multiplyQuaternions(r.hip.quaternion,r.spine.quaternion)
  shoulder.copy(r.spine.position).applyQuaternion(r.hip.quaternion)
  shoulder.add(axis.copy(r.chest.position).applyQuaternion(torso))
  torso.multiply(r.chest.quaternion)
  shoulder.add(axis.copy(upper.position).applyQuaternion(torso))
  inverse.copy(torso).invert()

  // A small residual nod just after impact. Leave the cervical lever
  // and head translation to the common pose pass after both arms.
  if(s<0){
    const nod=.029+.012*cos(2*phase-1.11)
    r.head.quaternion.setFromEuler(angles.set(nod,-.024*cos(phase-.13),.009*sin(phase+.22))).premultiply(inverse)
  }

  // The upper arm has already begun its return at heel contact. The
  // forearm folds a beat later and carries the hand up into the turn.
  const t=phase-(osari?.042:0)
  const drive=s*cos(t+.11),lag=s*cos(t-.078),turn=s*sin(t-.14)
  const force=1-.06*weight-(osari?.055:0)+s*.036*(build.shoulders-.5)
  const pitch=-.303+.655*force*drive-.018*cos(2*t-.33)
  const raise=1.50+.633*force*lag-.049*cos(2*t-.37)+(osari?.037:0)

  // Bring the knuckles inward on the upstroke and leave clearance for
  // the hip and folds of cloth as the trailing elbow drives backward.
  const skirt=r.look?.skirt&&!r.look.study
  const cloth=skirt?(osari?.115:.095):r.look?.study?.061:r.look?.073:.086
  const hip=max(.178,hipWidth)+cloth+.009*weight
  const padding=a.knit?.025:r.look?.id==='jacket'?.009*weight:r.look?0:.010
  const flare=max(.036+.011*weight,waist+.064-span)+padding
  const elbow=span+flare+.018*(1-drive)*.5+.004*turn
  const close=.098+.049*weight+.024*build.shoulders
  const inward=.5+.5*s*cos(t+.044)
  const wrist=hip+(close-hip)*inward*(.35+.65*inward)+.007*turn
  const drift=s*max(-.75,min(.75,(elbow-s*shoulder.x)/A))
  const cross=s*max(-.74,min(.74,(wrist-elbow)/B))
  swing(upper.quaternion,drift,pitch)
  swing(forearm,cross,raise)
  lower.quaternion.copy(upper.quaternion).invert().multiply(forearm)

  // Carry the palm along the forearm with a small amount of lag.
  // Pronation follows the arm plane so the thumb stays uppermost.
  const horizontal=sqrt(1-cross*cross)
  const yaw=atan2(cross,horizontal*sin(raise))
  const slope=acos(horizontal*cos(raise))
  grip.setFromEuler(angles.set(-slope-.059*turn+.031,yaw,.022*s))
  end.quaternion.setFromAxisAngle(up,-s*(1.40+.073*lag)).premultiply(grip)
    .premultiply(inverse).premultiply(forearm.invert())
  a.fingers.rotation.set(-1.29-.074*lag-.06*turn,0,.019*s)
}
