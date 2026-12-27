// Eight rigid femur/tibia chains settle on the deck or the individual
// shoe cups. They never use a human spine roll or a two-boot gait.
import {Euler,Quaternion,Vector3} from 'three'
import {solve} from '../cast/deck/ik.js'
import {ease,clamp,mix} from './choreography.js'
import {responseFloor} from './incident-contact.js'
import {restHeight,footholds,patientLeg} from './hive-transport.js'

const {sin,cos,PI,floor}=Math
const inverse=new Quaternion(),turn=new Quaternion(),end=new Quaternion()
const upper=new Quaternion(),lower=new Quaternion(),palm=new Quaternion()
const offset=new Vector3()
const p=new Vector3(),pole=new Vector3(),rot=new Euler()
const sweep=(t,a,b)=>ease((t-a)/(b-a))

// Group rows on the wounded side first, then the opposite side. Each
// sequence keeps the load between four or five planted feet even when a
// corner is missing. -1 is the protected foot and never takes a step.
const groups=[
  [-1,2,0,1,0,1,2,0],
  [2,-1,0,1,0,2,1,0],
  [2,0,-1,1,1,2,1,0],
  [0,1,2,-1,1,0,2,0]
]
const strideLength=.469
// The two longest tibiae need extra fore/aft room when folded. Keep
// separate knee lanes so a raised rear foot cannot fold through its neighbour.
const laneBias=[.218,.204,-.192,-.353]

// A short uneven scuttle. Seven feet take turns in three groups while
// the damaged leg remains off the floor. The support interval moves
// back by exactly the distance travelled by the body during that step.
function placement(leg,state,k,down,out){
  const {steps=0,travel=0,ramp=0,row,side,legs,raised=0}=state
  const [x,z]=footholds[leg.row]
  const i=leg.row+(leg.s>0?4:0)
  const weak=patientLeg(leg.row,leg.s,state)
  const seat=legs?.[i]
  const group=groups[row][leg.row+(leg.s===side?0:4)]
  const phase=travel/strideLength+group/3
  const u=phase-floor(phase)
  const swing=sweep(u,.67,1)
  const stride=weak?0:(.335-u+swing)*strideLength*steps/k
  const spread=mix(weak?.59:.218,1,down)
  const tip=mix(leg.z,z,spread)+stride
  const grade=state.ride?0:responseFloor(ramp+tip*k)-responseFloor(ramp)
  const lift=weak?.15+.017*sin(phase*2*PI):.082*sin(PI*swing)*steps
  const y=seat?(seat.sole-raised)/k:mix(lift+grade/k,weak?.171/k:0,down)
  return out.set(mix(leg.x,leg.s*x,spread),.035+y,tip)
}

export function hiveContact(r,person){
  const state=person.incident,k=r.base.scale.y
  const {phase=1,side,stand=0,steps=0,travel=0,clock=person.time}=state
  const a=clamp(phase),on=sweep(a,0,.79)
  const low=on*(1-stand),blend=sweep(a,0,.34)
  const pulse=sin(clock*3.14+r.offset),catchLeg=sin(PI*sweep(a,.22,.92))
  const wobble=sin(2*PI*travel/strideLength)*steps
  const list=side*(-.046*stand-.114*catchLeg-.018*wobble)
  const h=mix(.81+.014*wobble,restHeight,low)-.019*catchLeg
  r.hip.position.lerp(p.set(-side*.042*stand,h,0),blend)
  turn.setFromEuler(rot.set(.032*stand,0,list,'ZXY'))
  r.hip.quaternion.slerp(turn,blend)
  // Hinge at the thorax. The abdomen stays upright on its own pad.
  turn.setFromEuler(rot.set(.117+.29*low+.112*catchLeg+.018*pulse,.054*side,-.023*side,'ZXY'))
  r.spine.quaternion.slerp(turn,blend)
  turn.setFromEuler(rot.set(.096+.087*low-.036*pulse,-side*.198+.078*sin(.87*clock),.039*side,'ZXY'))
  r.head.quaternion.slerp(turn,blend)
  inverse.copy(r.hip.quaternion).invert()
  for(const leg of r.tarsi){
    const settle=sweep(a,.018*leg.row,.384+.015*leg.row)
    placement(leg,state,k,settle*(1-stand),p)
    if(a<1){
      const foot=state.side===leg.s&&state.row===leg.row
      p.y=.035+(foot?.171/k*sweep(a,0,.51):.032*sin(PI*settle))
    }
    p.sub(r.hip.position).applyQuaternion(inverse)
    // Preserve the lateral knee pole of each pair even when the foot is
    // offloaded. A nearly straight first segment must never flip inwards.
    pole.set(leg.px+leg.s*.053*low,leg.py,mix(leg.pz,laneBias[leg.row],.3+.7*low)).applyQuaternion(inverse)
    end.copy(inverse)
    solve(leg,p.x,p.y,p.z,pole.x,pole.y,pole.z,end)
  }
  for(const arm of r.arms){
    const s=arm.side,brace=s===side
    const lock=.018*sin(2*clock+s)
    turn.setFromEuler(rot.set(-.71+.12*low,-s*1.13,-s*.21,'ZXY'))
    upper.copy(arm.upper.quaternion)
    lower.copy(arm.lower.quaternion)
    palm.copy(arm.end.quaternion)
    solve(arm,s*(brace?.182:.251),-.367+.041*low+lock,brace?.238:.319,
      s*.82,-.95,-.76,turn)
    arm.upper.quaternion.slerp(upper,1-blend)
    arm.lower.quaternion.slerp(lower,1-blend)
    arm.end.quaternion.slerp(palm,1-blend)
    if(arm.fingers)arm.fingers.rotation.x=mix(arm.fingers.rotation.x,-.84+.066*pulse,blend)
  }
  r.root.rotation.x=state.pitch??0
}

// Deflect the front legs and fold the feelers away from the wing. The
// simulation already moves the root ballistically. Compress for takeoff
// and landing and draw the feet up only while the body is in the air.
export function hiveEvasion(r,state){
  const s=state.side<0?-1:1,blend=state.blend??1
  const jump=state.mode==='leap',t=jump?clamp((state.phase-.16)/.69):0
  const airborne=sin(PI*t),crouch=blend*(1-.12*airborne)
  if(!blend)return
  r.hip.position.lerp(p.set(-s*.053,.48+.187*airborne,0),blend)
  turn.setFromEuler(rot.set(-.086*airborne,0,-s*.088,'ZXY'))
  r.hip.quaternion.slerp(turn,blend)
  turn.setFromEuler(rot.set(.643-.186*airborne,s*.089,-s*.071,'ZXY'))
  r.spine.quaternion.slerp(turn,blend)
  turn.setFromEuler(rot.set(.26,-s*.261,0,'ZXY'))
  r.head.quaternion.slerp(turn,blend)
  inverse.copy(r.hip.quaternion).invert()
  for(const leg of r.tarsi){
    const [x,z]=footholds[leg.row]
    const lateral=mix(leg.x,leg.s*x,.92*crouch+.12*airborne)
    p.set(lateral,.035+airborne*(.11+.028*(3-leg.row)),
      mix(leg.z,z,.91*crouch)+airborne*(.04-.044*leg.row))
    p.sub(r.hip.position).applyQuaternion(inverse)
    pole.set(leg.px+leg.s*.043,leg.py,mix(leg.pz,laneBias[leg.row],crouch)).applyQuaternion(inverse)
    solve(leg,p.x,p.y,p.z,pole.x,pole.y,pole.z,inverse)
  }
  for(const arm of r.arms){
    const a=arm.side
    upper.copy(arm.upper.quaternion)
    lower.copy(arm.lower.quaternion)
    palm.copy(arm.end.quaternion)
    // Cup the sides of the head. The forearms pass in front of the
    // mandibles and stay inside the foremost femurs during the tuck.
    turn.setFromEuler(rot.set(-2.56+.19*airborne,-a*1.03,a*.16,'ZXY'))
    solve(arm,a*(.259+.014*airborne),.266-.041*airborne,.168+.034*airborne,
      a*.31,-.74,.91,turn)
    arm.upper.quaternion.slerp(upper,1-blend)
    arm.lower.quaternion.slerp(lower,1-blend)
    arm.end.quaternion.slerp(palm,1-blend)
  }
}

// The escort still uses the species' normal gait. Only the threshold
// changes, so preserve each swing and solve the local floor offset.
export function hiveRamp(r,state){
  const k=r.base.scale.y,c=cos(state.angle),s=sin(state.angle)
  const surface=state.surface??responseFloor
  const floor=surface(state.ramp)
  inverse.copy(r.hip.quaternion).invert()
  for(const leg of r.tarsi){
    const a=leg.upper,b=leg.lower,f=leg.end
    upper.multiplyQuaternions(r.hip.quaternion,a.quaternion)
    lower.multiplyQuaternions(upper,b.quaternion)
    end.multiplyQuaternions(lower,f.quaternion).premultiply(inverse)
    p.copy(a.position).applyQuaternion(r.hip.quaternion).add(r.hip.position)
      .add(offset.copy(b.position).applyQuaternion(upper))
      .add(offset.copy(f.position).applyQuaternion(lower))
    p.y+=(surface(state.ramp+(p.z*c-p.x*s)*k)-floor)/k
    p.sub(r.hip.position).applyQuaternion(inverse)
    pole.copy(b.position).applyQuaternion(a.quaternion)
    solve(leg,p.x,p.y,p.z,pole.x,pole.y,pole.z,end)
  }
}
