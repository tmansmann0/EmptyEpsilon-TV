import {Euler,MathUtils,Matrix4,Quaternion,Vector3} from 'three'
import {solve} from '../cast/deck/ik.js'
import {rotateShoulder} from '../cast/deck/shoulders.js'

const {clamp,smoothstep}=MathUtils
const {min,max,atan2,hypot,sin,sqrt,PI}=Math
const up=new Vector3(0,1,0),forward=new Vector3(0,0,1),down=new Vector3(0,-1,0)
const identity=new Quaternion(),angles=new Euler(),matrix=new Matrix4()
const chestQ=new Quaternion(),inv=new Quaternion(),q=new Quaternion()
const hips=new Vector3(),chest=new Vector3(),mid=new Vector3(),v=new Vector3(),u=new Vector3()
const pole=new Vector3(),side=new Vector3(),aim=new Vector3(),normal=new Vector3()
const feet=Array.from({length:8},()=>({point:new Vector3(),rest:new Quaternion()}))
const hands=[-1,1].map(()=>({
  target:new Vector3(),axis:new Vector3(),shoulder:new Vector3(),
  wrist:new Vector3(),hand:new Quaternion(),pole:new Vector3()
}))
const read=(v,p)=>p.x==null?v.fromArray(p):v.copy(p)

// Save the incoming walk or idle contact in actor space. The hips may
// follow a tool around, but the operator's planted feet shouldn't follow.
function support(r,legs){
  for(let i=0;i<legs.length;i++){
    const {upper,lower,end}=legs[i],{point,rest}=feet[i]
    rest.multiplyQuaternions(r.hip.quaternion,upper.quaternion)
    point.copy(upper.position).applyQuaternion(r.hip.quaternion).add(r.hip.position)
      .add(v.copy(lower.position).applyQuaternion(rest))
    rest.multiply(lower.quaternion)
    point.add(v.copy(end.position).applyQuaternion(rest))
    rest.multiply(end.quaternion)
  }
}

function settle(r,legs,transfer){
  // Preserve a bend in the elbow. Small workers reach forward, tall
  // workers bend their knees, hovering workers can adjust their height.
  for(let pass=0;pass<4;pass++){
    for(let i=0;i<2;i++){
      const {target,shoulder}=hands[i],{A,B}=r.arms[i]
      v.copy(target).sub(hips).sub(shoulder)
      const d=v.length()
      const reach=A+B+(transfer?.027:.053)
      if(d>reach)hips.addScaledVector(v,1-reach/d)
    }
    if(r.ar)hips.y=max(.78,hips.y)
    for(let i=0;i<legs.length;i++){
      const {upper,A,B}=legs[i],p=feet[i].point
      const x=p.x-hips.x-upper.position.x,z=p.z-hips.z-upper.position.z
      const h=p.y-upper.position.y
      hips.y=min(hips.y,h+sqrt(max(0,(A+B-.002)**2-x*x-z*z)))
      if(r.kt)hips.y=max(hips.y,h+sqrt(max(0,(B-A+.008)**2-x*x-z*z)))
    }
  }
}

function plant(r,legs,blend){
  inv.copy(r.hip.quaternion).invert()
  for(let i=0;i<legs.length;i++){
    const leg=legs[i],{point,rest}=feet[i]
    v.copy(point).sub(r.hip.position).applyQuaternion(inv)
    q.multiplyQuaternions(inv,rest)
    pole.copy(leg.lower.position).applyQuaternion(leg.upper.quaternion).normalize()
    if(r.kt)pole.lerp(u.set(leg.px,leg.py,leg.pz),blend)
    else pole.lerp(u.set(.22*leg.side,0,1),blend)
    solve(leg,v.x,v.y,v.z,pole.x,pole.y,pole.z,q)
  }
}

// The grip lies 9 cm beyond the wrist, 3.7 cm off the palm. Roll the
// hand around the actual handle to point the fingers along the forearm.
// Axis can turn with a ratchet. A loose part is cradled from underneath.
function fit(a,arm,cradle){
  const {axis,target,shoulder,wrist,hand}=a,{A,B,side:s}=arm
  aim.copy(target).sub(shoulder)
  const d=max(.0001,aim.length())
  aim.divideScalar(d)
  const fore=hypot(B+.09,.037)
  const h=(A*A-fore*fore+d*d)/(2*d)
  const radius=sqrt(max(.0001,A*A-h*h))
  pole.set(s*.4,-1,-.35)
  if(!cradle){
    // Tilt the elbow out as the grip rotates so the wrist doesn't
    // have to compensate for all the rotation about the ratchet head.
    const angle=aim.dot(axis)
    u.copy(axis).addScaledVector(aim,-angle)
    const length=u.length()
    if(length>.001){
      u.divideScalar(length)
      side.crossVectors(u,aim).multiplyScalar(s)
      const slope=clamp(.4+.85*(target.y-shoulder.y),-.27,.56)
      const drop=clamp(((d-h)*angle-B*slope)/(radius*length),-.956,.67)
      pole.copy(u).multiplyScalar(drop).addScaledVector(side,sqrt(1-drop*drop))
    }
  }
  pole.addScaledVector(aim,-aim.dot(pole)).normalize()
  // Bound the elbow on the outside of the rib cage. Projecting its
  // limit onto the circle of valid positions keeps both bone lengths.
  const out=side.set(s,0,0).addScaledVector(aim,-s*aim.x)
  const room=out.length()
  if(room>.001){
    out.divideScalar(room)
    const limit=(-.012-s*aim.x*h)/(radius*room)
    const x=min(.95,limit)
    if(pole.dot(out)<x)pole.crossVectors(out,aim).multiplyScalar(s*sqrt(1-x*x)).addScaledVector(out,x)
  }
  a.pole.copy(pole).multiplyScalar(radius).addScaledVector(aim,h)
  if(cradle){
    v.copy(target).sub(shoulder).sub(a.pole)
    a.pitch=clamp(atan2(v.y-.037,hypot(v.x,v.z)),-.10,.24)
    hand.setFromEuler(angles.set(-PI/2-a.pitch,-s*.19,0,'YXZ'))
  }else{
    v.copy(target).sub(shoulder).sub(a.pole)
    v.addScaledVector(axis,-axis.dot(v))
    if(v.lengthSq()<1e-6)v.copy(forward)
    const correction=s*atan2(.037,v.length())
    v.normalize().applyAxisAngle(axis,correction)
    side.copy(axis).multiplyScalar(s)
    normal.crossVectors(v,side)
    hand.setFromRotationMatrix(matrix.makeBasis(side,v.negate(),normal))
  }
  wrist.copy(target).sub(v.set(0,-.09,.037).applyQuaternion(hand))
}

function grasp(r,a,i,blend,effort,cradle,trigger=false){
  const arm=r.arms[i],mix=smoothstep(blend,i?.065:0,i?1:.955)
  a.shoulder.copy(arm.upper.position).applyQuaternion(chestQ).add(chest)
  fit(a,arm,cradle)
  const {wrist,hand}=a
  wrist.sub(chest).applyQuaternion(inv)
  hand.premultiply(inv)
  pole.copy(a.pole).applyQuaternion(inv)
  if(mix<1){
    v.copy(arm.lower.position).applyQuaternion(arm.upper.quaternion)
    pole.lerp(v,1-mix)
    q.multiplyQuaternions(arm.upper.quaternion,arm.lower.quaternion)
    v.add(arm.upper.position).add(u.copy(arm.end.position).applyQuaternion(q))
    wrist.lerp(v,1-mix)
    wrist.y+=.065*sin(PI*mix)
    wrist.x+=arm.side*.046*sin(PI*mix)
    hand.slerp(q.multiply(arm.end.quaternion),1-mix)
  }
  solve(arm,wrist.x,wrist.y,wrist.z,pole.x,pole.y,pole.z,hand)
  if(mix<1){
    v.copy(down).applyQuaternion(arm.end.quaternion)
    q.setFromUnitVectors(v,down).slerp(identity,1-.85*sin(PI*mix)**2)
    arm.end.quaternion.premultiply(q)
  }
  const grip=-(r.fit?1.79:r.sk?1.68:r.ghost||r.kt?1.97:1.92)-.054*effort
  // Counter the tilt of the palm at the knuckles. The contact is the
  // bottom of the part, so a short worker mustn't tip a digit through it.
  let curl=grip
  if(cradle){
    const offset=r.fit?-.09:r.kr?-.246:r.ex?.07:r.ar?-.063:-.015
    curl=r.sk?1.82*a.pitch-.221:offset+.895*a.pitch
  }
  const fingers=arm.fingers.rotation,closing=smoothstep(mix,.54,1)
  fingers.x+=(curl-fingers.x)*closing
  if(trigger&&arm.index){
    const index=arm.index.rotation
    index.x+=(.43*(1-effort)-index.x)*closing
  }
  if(cradle&&arm.palm)fingers.z+=(.068-fingers.z)*smoothstep(mix,.4,1)
  if(arm.biceps)rotateShoulder(arm)
  else if(arm.cap){
    arm.cap.quaternion.identity().slerp(arm.upper.quaternion,.225)
    arm.cap.position.y=arm.upper.position.y+.029*(arm.upper.quaternion.x**2+arm.upper.quaternion.z**2)
  }
}

function look(r,b,lit,blend,effort){
  if(b.focus)read(v,b.focus).divideScalar(r.base.scale.y)
  else v.copy(mid)
  v.sub(chest).applyQuaternion(inv).sub(r.head.position)
  const yaw=atan2(v.x,v.z),pitch=atan2(-v.y,hypot(v.x,v.z))
  const turn=clamp(.84*yaw,-.78,.78),nod=clamp(.77*pitch,-.45,.69)
  q.setFromEuler(angles.set(nod,turn,-.075*turn,'YXZ'))
  r.head.quaternion.slerp(q,blend)
  if(r.pivot)r.head.position.copy(r.lever).applyQuaternion(r.head.quaternion).add(r.pivot)
  const d=lit?.morphTargetDictionary,w=lit?.morphTargetInfluences
  if(!d||!w)return
  const awake=1-(w[d.Blink]??0)
  if(d.Brow!=null)w[d.Brow]+=blend*(-.12-.29*effort-w[d.Brow])
  if(d.Focus!=null)w[d.Focus]+=blend*(awake*(.52+.25*effort)-w[d.Focus])
  if(d.GazeX!=null)w[d.GazeX]+=blend*(awake*clamp(2.2*(yaw-turn),-.7,.7)-w[d.GazeX])
  if(d.GazeY!=null)w[d.GazeY]+=blend*(awake*clamp(2.2*(nod-pitch),-.85,.6)-w[d.GazeY])
}

// All positions in metres relative to the worker's origin at deck level.
// +Z forward, right hand -X. Supply a custom axis for a moving grip.
// The overlay samples absolute time and retains the base action's gait.
export function applyService(r,p,lit){
  const b=p.service
  if(!b?.right||!b.left||r.floating)return
  const blend=clamp(b.blend??1,0,1),effort=clamp(b.effort??0,0,1)
  if(!blend)return
  const legs=r.tarsi??r.legs,k=r.base.scale.y
  const camera=b.mode==='camera',transfer=b.mode==='transfer',check=b.mode==='check'
  const stride=p.action==='walk'?.67:.16
  const breath=sin(2.1*(p.time??0)+r.offset)
  support(r,legs)
  read(hands[0].target,b.right).divideScalar(k)
  read(hands[1].target,b.left).divideScalar(k)
  mid.copy(hands[0].target).lerp(hands[1].target,.5)
  // The Arlenian's trailing vanes limit its descent. Bow instead of
  // pulling the part upward when the recipient is considerably shorter.
  const bow=r.ar?.205*(1-smoothstep(mid.y,.79,.96)):0
  // Let the shoulders and pelvis follow the stride under the load.
  // For a close inspection, incline the head over the working hand.
  const lean=(camera?.052:transfer?.071:check?.218:.148+.099*effort)+.012*breath+bow
  const twist=(camera||transfer?0:check?-.126:-.048)+.054*mid.x+.46*stride*r.spine.rotation.y
  const roll=.012*breath+.42*stride*r.spine.rotation.z+(check?.043:0)
  chestQ.setFromEuler(angles.set(r.kt?-.12+.35*lean:lean,twist,roll,'YXZ'))
  for(let i=0;i<2;i++){
    const a=hands[i]
    read(a.axis,(i?b.leftAxis:b.rightAxis)??up)
    if(!a.axis.lengthSq())a.axis.copy(up)
    a.axis.normalize()
    a.shoulder.copy(r.arms[i].upper.position).add(r.chest.position)
      .applyQuaternion(chestQ).add(r.spine.position)
  }
  v.copy(hands[0].shoulder).lerp(hands[1].shoulder,.5)
  const altitude=mid.y+(camera?.15:transfer?.337:.277)-v.y
  const height=clamp(altitude,r.kt?.786:.66,r.ghost?1.22:r.y-.012)
  const reach=.455-.36*bow+clamp((mid.y-v.y-height)*.44,0,.09)
  hips.set(.21*mid.x,height,clamp(mid.z-v.z-reach,r.kt?-.319:-.115,.095))
  hips.x+=stride*r.hip.position.x
  hips.y+=stride*(r.hip.position.y-r.y)
  settle(r,legs,transfer)
  r.hip.position.lerp(hips,blend)
  r.hip.quaternion.slerp(identity,blend)
  r.spine.quaternion.slerp(chestQ,blend)
  r.chest.quaternion.slerp(identity,blend)
  plant(r,legs,blend)
  chestQ.multiplyQuaternions(r.hip.quaternion,r.spine.quaternion)
  chest.copy(r.chest.position).applyQuaternion(chestQ)
    .add(v.copy(r.spine.position).applyQuaternion(r.hip.quaternion)).add(r.hip.position)
  chestQ.multiply(r.chest.quaternion)
  inv.copy(chestQ).invert()
  look(r,b,lit,blend,effort)
  grasp(r,hands[0],0,blend,effort,transfer&&!b.rightAxis,camera||b.mode==='driver')
  grasp(r,hands[1],1,blend,effort,transfer&&!b.leftAxis)
}
