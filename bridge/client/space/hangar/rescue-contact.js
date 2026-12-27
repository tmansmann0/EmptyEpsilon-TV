import {Euler,MathUtils,Quaternion,Vector3} from 'three'
import {solve} from '../cast/deck/ik.js'
import {rotateShoulder} from '../cast/deck/shoulders.js'

const {sin,cos,PI,min,max,sqrt,floor,round,ceil,abs,hypot,atan2,acos}=Math
const smooth=MathUtils.smoothstep
const cycle=n=>n-floor(n)
const saturate=n=>max(0,min(1,n))

// Phase counts complete strokes. Pause against the relief valve at full
// travel, then allow the spring to return the handle before the next push.
export function rescueStroke(phase){
  const u=cycle(phase)
  return smooth(u,.056,.533)*(1-smooth(u,.63,1))
}

// Metres in apron space. The two grips and the lever share one transform.
// For a trolley pass distance along +Z and optionally the whole travel.
// Increasing and decreasing distance both sample the same planted steps.
export function rescueGrip(p,{mode='jack',load=1,grip=1,phase=(p.time??0)/1.46,
  distance=0,travel=0,reverse=false,side=-1,height=1.02,depth=.60}={}){
  const b=p.rescue??={left:new Vector3(),right:new Vector3()}
  const c=cos(p.yaw??0),s=sin(p.yaw??0)
  b.mode=mode
  b.u=cycle(phase)
  b.load=saturate(load)
  b.grip=saturate(grip)
  b.distance=distance
  b.travel=abs(travel)
  b.reverse=reverse
  b.side=side<0?-1:1
  b.pump=mode==='jack'?rescueStroke(phase):0
  b.x=(p.x??0)+depth*s
  b.y=(p.y??0)+height-.32*b.pump
  b.z=(p.z??0)+depth*c
  p.right=b.right.set(b.x-.212*c,b.y,b.z+.212*s)
  p.left=b.left.set(b.x+.212*c,b.y,b.z-.212*s)
  return b
}

const axes=new Euler(0,0,0,'ZXY')
const desired=new Quaternion(),inverse=new Quaternion(),rotation=new Quaternion()
const offset=new Vector3(),point=new Vector3(),pole=new Vector3(),hip=new Vector3()
const origin=new Vector3(),identity=new Quaternion(),down=new Vector3(0,-1,0)
const toes=Array.from({length:8},()=>new Vector3())
const rests=toes.map(()=>new Quaternion())
const arms=[-1,1].map(()=>({
  shoulder:new Vector3(),handle:new Vector3(),wrist:new Vector3(),
  pole:new Vector3(),hand:new Quaternion()
}))

// Fit complete strides to the route, keeping the starting lead foot.
// At a stop, both soles match the pumping stance, even on a short push.
// Between stops the stance foot stays fixed as the trolley moves.
function footing(r,b,feet){
  const k=r.base.scale.y
  const stride=r.kt?.52:.68,travel=b.travel/k
  const count=max(1,round(travel/stride),ceil(travel/(1.15*stride)))
  const span=travel?travel/count:stride
  const turns=b.mode==='push'||b.mode==='haul'?b.distance/(k*span):0
  const rise=min(1,span/.46)
  for(let i=0;i<feet.length;i++){
    const leg=feet[i],s=leg.side??leg.s,foot=toes[i]
    // The pair at opposite handles start on opposite feet.
    const lead=r.kt?(leg.row+(s!==b.side?1:0))%2:s===b.side
    const t=cycle(turns+(lead?.5:0)),swing=smooth(t,.57,1)
    const lifted=sin(PI*swing)**2*rise
    if(r.kt)foot.set(leg.x,.035,leg.z)
    else foot.set(s*.152,.087,0)
    foot.z+=(lead?-.25:.25)*stride+span*(swing-t+(lead?.5:0))
    foot.y+=.076*lifted
    rotation.setFromEuler(axes.set(.24*lifted*cos(PI*swing),s*(r.kt?.078:.13),0,'YXZ'))
    const mix=smooth(b.grip,lead?0:.35,lead?.35:.70)
    if(mix<1){
      const q=rests[i].multiplyQuaternions(r.hip.quaternion,leg.upper.quaternion)
      point.copy(leg.upper.position).applyQuaternion(r.hip.quaternion).add(r.hip.position)
        .add(offset.copy(leg.lower.position).applyQuaternion(q))
      q.multiply(leg.lower.quaternion)
      point.add(offset.copy(leg.end.position).applyQuaternion(q))
      foot.add(origin).lerp(point,1-mix).sub(origin)
      foot.y+=.061*sin(PI*mix)
      rotation.slerp(q.multiply(leg.end.quaternion),1-mix)
    }
    rests[i].copy(rotation)
  }
  return -b.side*sin(2*PI*turns)*rise
}

// Work in the vertical plane of each grip. Pick the outward elbow flare
// first, then project the two actual bone lengths into that plane. The
// forearm continues 9 cm through the palm to a grip 3.7 cm below it.
function prepare(r,p,i){
  const arm=r.arms[i],a=arms[i],h=i?p.left:p.right
  const dx=h.x-(p.x??0),dz=h.z-(p.z??0),c=cos(p.yaw??0),s=sin(p.yaw??0)
  const handle=a.handle.set(dx*c-dz*s,h.y-(p.y??0),dz*c+dx*s)
    .divideScalar(r.base.scale.y).sub(origin)
  const shoulder=a.shoulder.copy(arm.upper.position).add(r.chest.position)
    .applyQuaternion(desired).add(r.spine.position)
  const width=max(abs(shoulder.x+hip.x),abs(handle.x))
  const flare=.05-.025*smooth(r.base.scale.y,1.05,1.21)
  a.x=arm.side*(width+flare)-hip.x-shoulder.x
  a.A=sqrt(max(.001,arm.A**2-a.x**2))
  const fore=sqrt(max(.001,arm.B**2-(handle.x-hip.x-shoulder.x-a.x)**2))
  a.B=hypot(fore+.09,.037)
  a.pitch=atan2(.037,fore+.09)
}

// Make room for the handle by shifting the pelvis and bending the
// knees. A shorter worker reaches forward, a taller one sits back.
// The reach limit leaves a slight bend in the elbows even under load.
function settle(r,feet,reach){
  for(let pass=0;pass<4;pass++){
    for(const a of arms){
      const y=a.handle.y-a.shoulder.y-hip.y,z=a.handle.z-a.shoulder.z-hip.z
      const d=hypot(y,z),limit=a.A+a.B-.012
      const shift=(.22*(d-min(limit,reach))+.78*max(0,d-limit))/max(.001,d)
      hip.y+=y*shift
      hip.z+=z*shift
    }
    if(r.ar)hip.y=max(hip.y,.78)
    for(let i=0;i<feet.length;i++){
      const leg=feet[i],f=toes[i],p=leg.upper.position
      const x=f.x-p.x-hip.x,z=f.z-p.z-hip.z
      hip.y=min(hip.y,f.y-p.y+sqrt(max(0,(leg.A+leg.B-.004)**2-x*x-z*z)))
      if(r.kt)hip.y=max(hip.y,f.y-p.y+sqrt(max(0,(leg.B-leg.A+.008)**2-x*x-z*z)))
    }
  }
}

function plant(r,b,feet){
  inverse.copy(r.hip.quaternion).invert()
  for(let i=0;i<feet.length;i++){
    const leg=feet[i],s=leg.side??leg.s
    point.copy(toes[i]).add(origin).sub(r.hip.position).applyQuaternion(inverse)
    rotation.multiplyQuaternions(inverse,rests[i])
    if(r.kt)pole.set(leg.px,leg.py,leg.pz)
    else pole.set(s*.25,0,1)
    if(b.grip<1&&!r.kt)pole.lerp(offset.copy(leg.lower.position).applyQuaternion(leg.upper.quaternion).normalize(),1-b.grip)
    solve(leg,point.x,point.y,point.z,pole.x,pole.y,pole.z,rotation)
  }
}

// Solve the shoulder/elbow/handle triangle. Rolling the hand around the
// bar with the forearm avoids a bent-back wrist at the bottom of a stroke.
function grasp(r,b,i){
  const a=arms[i],arm=r.arms[i]
  point.copy(a.handle).sub(hip).sub(a.shoulder)
  const d=hypot(point.y,point.z)
  const angle=atan2(point.y,point.z)+acos(MathUtils.clamp((d*d+a.B*a.B-a.A*a.A)/(2*d*a.B),-1,1))
  a.hand.setFromEuler(axes.set(angle+a.pitch-PI/2,0,PI,'ZXY'))
  a.pole.set(a.x,point.y-sin(angle)*a.B,point.z-cos(angle)*a.B)
  a.wrist.copy(a.handle).sub(offset.set(0,-.09,.037).applyQuaternion(a.hand))

  const mix=smooth(b.grip,i?.16:.08,i?1:.92)
  point.copy(a.wrist).add(origin).sub(r.hip.position).applyQuaternion(inverse)
  point.sub(r.spine.position).applyQuaternion(desired).sub(r.chest.position)
  const q=rotation.copy(a.hand).premultiply(inverse).premultiply(desired)
  pole.copy(a.pole).applyQuaternion(inverse).applyQuaternion(desired)
  if(mix<1){
    offset.copy(arm.lower.position).applyQuaternion(arm.upper.quaternion)
    pole.lerp(offset,1-mix)
    a.hand.multiplyQuaternions(arm.upper.quaternion,arm.lower.quaternion)
    offset.add(arm.upper.position).add(a.wrist.copy(arm.end.position).applyQuaternion(a.hand))
    point.lerp(offset,1-mix)
    point.y+=.115*sin(PI*mix)
    q.slerp(a.hand.multiply(arm.end.quaternion),1-mix)
  }
  solve(arm,point.x,point.y,point.z,pole.x,pole.y,pole.z,q)
  if(mix<1){
    // During the free reach follow the forearm's changing direction.
    // Roll onto the grip axis only as the fingers close around the bar.
    const hand=arm.end.quaternion
    offset.copy(down).applyQuaternion(hand)
    rotation.setFromUnitVectors(offset,down).slerp(identity,1-.72*sin(PI*mix)**2)
    hand.premultiply(rotation)
  }
  const curl=(r.fit?1.79:r.sk?1.68:r.ghost||r.kt?1.97:1.92)+.054*b.load
  arm.fingers.rotation.x+=(-curl-arm.fingers.rotation.x)*smooth(mix,.64,1)
  if(arm.biceps)rotateShoulder(arm)
  else if(arm.cap){
    arm.cap.quaternion.identity().slerp(arm.upper.quaternion,.225)
    arm.cap.position.y=arm.upper.position.y+.029*(arm.upper.quaternion.x**2+arm.upper.quaternion.z**2)
  }
}

// Keep the authored blink. Watch the lever during a stroke and look up
// along the route while pushing a trolley.
function effort(lit,b,strain){
  const d=lit?.morphTargetDictionary,w=lit?.morphTargetInfluences
  if(!d||!w)return
  const awake=1-(w[d.Blink]??0)
  const g=b.grip
  if(d.Smile!=null)w[d.Smile]+=g*(-.085-.34*strain-w[d.Smile])
  if(d.Brow!=null)w[d.Brow]+=g*(-.17-.26*strain-w[d.Brow])
  if(d.Focus!=null)w[d.Focus]+=g*(awake*(.44+.35*strain)-w[d.Focus])
  if(d.GazeY!=null){
    const gaze=b.mode==='jack'?-.44-.14*b.pump:-.44+.31*strain
    w[d.GazeY]+=g*(awake*gaze-w[d.GazeY])
  }
}

export function applyRescue(r,p,lit){
  const b=p.rescue
  if(!b||!b.grip||r.floating)return
  const k=r.base.scale.y,feet=r.tarsi??r.legs
  const jack=b.mode==='jack',haul=b.mode==='haul',reverse=!jack&&b.reverse
  // Brace slightly before the downstroke and release on the spring return.
  const strain=b.load*(jack?smooth(b.u,.005,.24)*(1-smooth(b.u,.52,.71)):1)
  const breath=sin(2.28*(p.time??0)+r.offset)
  effort(lit,b,strain)
  // Keep the Ktlitan's long thorax and the tallest Kraylor's plated
  // knees clear of the mechanism. The bar stays at the same height.
  const room=r.kt?.245:r.kr?.127*smooth(k,1.015,1.255):0
  origin.set(0,0,-room/k)
  const stride=footing(r,b,feet)
  const push=reverse?-strain:strain
  // An Arlenian cannot shorten the long trailing vanes by crouching.
  const bow=r.ar?.22*smooth(k,1.00,1.235):0
  const lean=(haul?.123-.341*strain+.044*stride:jack?.168+(.235+bow)*b.pump+.102*strain:.168+.17*push+.026*stride)*(r.kt?.69:1)
  const twist=-.061*stride,roll=.034*stride
  const drop=r.kt?.026+.046*b.pump:.031+(haul?.124:.055)*strain+.134*b.pump
  const height=r.y-drop+.008*breath
  hip.set(-.018*stride,height,jack?-.02-.06*b.pump+.016*strain:haul?-.021-.111*strain:-.02-.063*strain)
  desired.setFromEuler(axes.set(lean,twist,roll,'ZXY'))
  for(let i=0;i<2;i++)prepare(r,p,i)
  settle(r,feet,jack?.541+.077*b.pump+.028*strain:.541+.09*strain)
  r.hip.position.lerp(point.copy(hip).add(origin),b.grip)
  r.hip.quaternion.slerp(identity,b.grip)
  r.spine.quaternion.slerp(desired,b.grip)
  r.chest.quaternion.identity()
  const nod=(haul?.189:.325)-.8*lean+.044*breath-(jack?0:.217*strain)
  rotation.setFromEuler(axes.set(nod,-twist*.66,-roll*.56,'YXZ'))
  r.head.quaternion.slerp(rotation,b.grip)
  if(r.pivot)r.head.position.copy(r.lever).applyQuaternion(r.head.quaternion).add(r.pivot)
  plant(r,b,feet)
  desired.copy(r.spine.quaternion).invert()
  for(let i=0;i<2;i++)grasp(r,b,i)
}
