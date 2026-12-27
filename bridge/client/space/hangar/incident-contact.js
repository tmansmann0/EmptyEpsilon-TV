import {Euler,MathUtils,Quaternion,Vector3} from 'three'
import {solve} from '../cast/deck/ik.js'
import {rotateShoulder} from '../cast/deck/shoulders.js'
import {support} from '../cast/deck/gait.js'

const {sin,cos,atan2,hypot,sqrt,PI,min,max,floor}=Math
const {clamp,smoothstep:smooth,lerp}=MathUtils
const half=PI/2
const unit=t=>clamp(t,0,1)
const cycle=t=>t-floor(t)
const axes=new Euler(),rotation=new Quaternion(),inverse=new Quaternion(),spine=new Quaternion()
const recline=new Quaternion()
const identity=new Quaternion(),rest=new Quaternion(),down=new Vector3(0,-1,0)
const hip=new Vector3(),chest=new Vector3(),v=new Vector3(),u=new Vector3()
const hand=new Vector3(),pole=new Vector3(),direction=new Vector3(),elbow=new Vector3(),touch=new Vector3()
const feet=Array.from({length:8},()=>({point:new Vector3(),orientation:new Quaternion()}))
const frame={},other={}
const oldUpper=new Quaternion(),oldLower=new Quaternion(),oldHand=new Quaternion()
const tailBend=[1.29,1.71,2.17,2.71,3.03,3.164,3.22]
const backs=new WeakMap()

// The rear belt, jacket pack and hair vary separately with the outfit
// and build. Read their joint-local support points once per casualty.
// Keep just the rearmost head sample in each 2 cm square.
function backFit(r,lit){
  if(!r.pivot||!lit||r.kt||r.ar||r.ghost)return null
  let fit=backs.get(r)
  if(fit)return fit
  const {position:p,skinIndex:ids}=lit.geometry.attributes
  let seat=0,back=0
  const samples=new Map()
  for(let i=0;i<p.count;i++){
    const id=ids.getX(i),z=p.getZ(i)
    if(z>=0)continue
    if(id===r.hip.slot)seat=max(seat,-z)
    if(id===r.chest.slot)back=max(back,-z)
    if(id!==r.head.slot)continue
    const x=p.getX(i),y=p.getY(i),cell=floor(x*50)+64*floor(y*50)
    const prior=samples.get(cell)
    if(!prior)samples.set(cell,new Vector3(x,y,z))
    else if(z<prior.z)prior.set(x,y,z)
  }
  if(r.kr)seat=.186 // the armour plates at the base of the tail
  fit={seat:seat+.003,rise:Math.asin((back-seat+.002)/r.chest.position.y),head:[...samples.values()]}
  backs.set(r,fit)
  return fit
}

// Derive both partners' shoulders from the same two footsteps. Changing
// speed or seeking back through a carry cannot accumulate sliding.
function pair(o,limp,s,k,w,ramp){
  const wave=sin(2*PI*w),load=.5+.5*cos(2*PI*(w-.23))
  const stagger=limp?.065:.019
  o.x=s*((limp?.037:.016)+.023*wave)
  o.y=(limp?.844:.88)-stagger*load
  // As the lead boot climbs, let the trailing knee retain a bend. The
  // worker's hand follows the same shift in the companion's shoulder.
  if(!limp&&ramp!=null)o.y-=(responseFloor(ramp)-responseFloor(ramp-.315))/k
  o.z=limp?-.046:.008
  o.lean=limp?.203+.132*load:.096+.058*load
  o.twist=s*(limp?.084:-.056)+.035*sin(2*PI*w)
  o.roll=-s*((limp?.123:.064)+.034*load)
  o.k=k
}

function body(r,b,w,t,breath,s){
  const mode=b.mode,k=r.base.scale.y
  const o=frame
  o.x=o.z=o.lean=o.twist=o.roll=o.recline=o.jump=o.sink=o.auxSink=0
  o.y=r.y-.027
  if(mode==='fall'||mode==='patient'){
    const seat=smooth(t,.12,.635),lay=smooth(t,.49,.918)
    const shock=b.rising?0:sin(PI*smooth(t,.596,.76))
    const tuck=sin(PI*smooth(t,.06,.81))
    // As the beveled shoes meet, the central keel of a hard suit
    // settles into their 22 mm channel. A flat jacket bridges it.
    const settled=(b.settled??0)/k
    const hipDrop=r.sk?.006*settled+.012*smooth(k,1.04,1.11)/k:settled*(r.kr?.004:r.ex?.003:0)
    o.sink=settled*(r.kr||r.ex?.016:r.sk?.005:0)
    const cushion=(o.fit?.seat??(r.sk?.081:.17))-hipDrop
    o.y=lerp(.916,cushion,seat)+.018*shock+.036*sin(PI*lay)
    o.z=-.139*tuck
    o.x=s*.053*tuck
    o.recline=lay
    const offset=(hipDrop-o.sink)/(r.sk?.35:r.chest.position.y)
    o.auxSink=hipDrop+.26*offset
    o.lean=.405*tuck+((r.sk?.026:o.fit?.rise??.087)+offset)*lay+.003*breath
    o.twist=-s*.136*tuck
    o.roll=s*(.106*tuck+.009*lay)
  }else if(mode==='aid'){
    const press=sin(PI*t)**4
    // Knee guards sit 4–5 cm farther from the joint than bare skin.
    o.y=r.sk?.48:r.kr||r.ex?.535:.525
    o.lean=.585+.112*press+.016*breath+.18*smooth(k,1.055,1.26)
    o.twist=s*.077
    o.z=-.014+.023*press
  }else if(mode==='duck'||mode==='leap'){
    const leap=mode==='leap'
    const air=leap?sin(PI*unit((t-.16)/.69))**2:0
    const dip=leap?1-air:1
    o.y=leap?.748-.173*dip:.539+.012*breath
    o.z=-.137*dip
    o.x=s*(leap?.018:.055)
    o.jump=air
    o.lean=leap?.504-.273*air:.663+.016*breath
    o.roll=-s*(leap?.121+.131*air:.163)
    o.twist=s*(leap?.243:-.157)
    if(b.shield){
      o.y=lerp(o.y,.884-(b.recoil??0)*.52,b.shield)
      o.lean=lerp(o.lean,.108,b.shield)
      o.z*=1-b.shield
    }
  }else if(mode==='litter'){
    // Long arms hang straighter under load. The tallest bearer squats
    // when both ends of the frame are still near the deck.
    const h=(b.height??.87)/k
    const squat=1-smooth(h,.31,.81)
    o.x=.025*sin(2*PI*w)
    o.z=-.035-.086*squat
    o.lean=.091+.35*squat+.009*breath
    o.y=min(.916,h+.057+.062*smooth(k,.75,.96))-.013*cos(2*PI*w)**2
    o.twist=.021*cos(2*PI*w)
    o.roll=-.024*sin(2*PI*w)
  }else pair(o,mode==='limp',s,k,w,b.ramp)
  if(r.kt){
    // Keep the abdomen upright. The long tibiae fold by spreading the
    // tarsi and pitching the forebody toward the deck.
    o.y=clamp(o.y,.682,.832)
    o.lean=min(.84,o.lean+.73*o.recline)
    o.z-=mode==='litter'?.235:mode==='aid'?.092:0
    o.recline=0
  }else if(r.ar||r.ghost){
    o.y=max(o.y,r.ar?.743:.47)
    if(r.ghost&&mode==='litter')o.y-=.025
    if(r.ghost&&mode==='aid')o.z+=.057
    if(r.ar&&mode==='aid')o.lean=1.49
    if(r.ar&&mode==='litter'){
      const stoop=1-smooth((b.height??.87)/k,.32,.726)
      o.lean+=1.013*stoop
      o.z-=.293*stoop
    }
    o.lean+=.57*o.recline
    o.roll+=s*.118*o.recline
    o.recline=0
  }
  hip.set(o.x,o.y,o.z)
}

// Threshold-relative ramp profile. Model and foot solver sample the
// same surface, even when only the toe has reached a change of slope.
export const responseFloor=z=>z<0?.035*unit(1+z/.31):.035+.145*unit(z/1.15)

// Carry the existing walk or hurry over the ramp. Work relative to the
// door, not world yaw, so an ambulance can stop at any deck bearing.
export function rampFeet(r,b){
  const surface=b.surface??responseFloor
  if(!r.legs?.length||r.kt||r.ar||r.ghost||r.floating)return
  const k=r.base.scale.y,s=sin(b.angle),c=cos(b.angle)
  const root=r.hip.position
  hip.copy(root)
  for(let i=0;i<r.legs.length;i++){
    const {upper,lower,end,A,B}=r.legs[i]
    const {point:f,orientation:q}=feet[i]
    q.multiplyQuaternions(r.hip.quaternion,upper.quaternion)
    f.copy(upper.position).applyQuaternion(r.hip.quaternion).add(hip)
      .add(v.copy(lower.position).applyQuaternion(q))
    q.multiply(lower.quaternion)
    f.add(v.copy(end.position).applyQuaternion(q))
    q.multiply(end.quaternion)
    const z=b.ramp+(c*f.z-s*f.x)*k
    const lo=surface(z-.145*k),hi=surface(z+.145*k)
    const pitch=-atan2(hi-lo,.29*k)
    const y=max(surface(z),.5*(lo+hi))-surface(b.ramp)
    rotation.setFromAxisAngle(v.set(c,0,s),pitch)
    q.premultiply(rotation)
    f.add(v.set(0,f.y,0).applyQuaternion(rotation).sub(u.set(0,f.y,0)))
    f.y+=y/k
    const mount=v.copy(upper.position).applyQuaternion(r.hip.quaternion).add(root)
    const x=f.x-mount.x,d=f.z-mount.z
    const reach=sqrt(max(0,(A+B-.002)**2-x*x-d*d))
    root.y+=min(0,f.y+reach-mount.y)
  }
  inverse.copy(r.hip.quaternion).invert()
  for(let i=0;i<r.legs.length;i++){
    const leg=r.legs[i],{point:f,orientation:q}=feet[i]
    f.sub(root).applyQuaternion(inverse)
    pole.set(leg.side*(r.kr?.29:r.ex?.24:r.sk?.148:.046),0,1).applyQuaternion(inverse)
    solve(leg,f.x,f.y,f.z,pole.x,pole.y,pole.z,q.premultiply(inverse))
  }
}

// Stance and swing are parameterised by travelled metres. The injured
// foot leaves the floor early, while the partner takes the longer load.
function step(r,leg,w,span,weak,foot,ramp){
  const s=leg.side
  const phase=cycle(w+(s===1?.5:0))
  const swing=smooth(phase,weak?.5:.63,1)
  const rise=sin(PI*swing)
  const pitch=(weak?.13:.31)*rise*cos(PI*swing)
  const yaw=.094*s
  const offset=support(r,leg,pitch)
  const base=span*(.25-phase+swing)
  foot.point.set(s*(weak?.163:.13)+offset*sin(yaw),leg.y+rise*(weak?.034:.067),base+offset*cos(yaw))
  foot.orientation.setFromEuler(axes.set(pitch,yaw,0,'YXZ'))
  if(ramp>-.97&&ramp<1.83){
    const k=r.base.scale.y,z=ramp+base*k
    const heel=.096*k,toe=.19*k
    const back=responseFloor(z-heel),front=responseFloor(z+toe)
    const slope=(front-back)/(heel+toe)
    const height=max(responseFloor(z),back+slope*heel)-responseFloor(ramp)
    const angle=-atan2(slope,1)
    rotation.setFromEuler(axes.set(angle,0,0,'XYZ'))
    foot.point.z-=base
    foot.point.applyQuaternion(rotation)
    foot.point.z+=base
    foot.point.y+=height/k
    foot.orientation.premultiply(rotation)
  }
}

function biped(r,b,w,t,s,leg,foot){
  const mode=b.mode,sign=leg.side,near=s===sign
  const o=frame
  if(mode==='litter'||mode==='limp'||mode==='steady'){
    const span=(mode==='litter'?.81:.69)/r.base.scale.y
    step(r,leg,w,span,near&&mode==='limp',foot,b.ramp)
    return
  }
  let pitch=0,x=.165,y=0,z=.067*sign
  if(mode==='fall'||mode==='patient'){
    const slide=smooth(t,near?.243:.323,near?.821:.926)
    pitch=-1.357*smooth(t,.435,.877)
    x+=.035*sin(PI*slide)-.031*slide
    z=lerp(z,near?.802:.742,slide)
    y=near?.029*sin(PI*smooth(t,.23,.48))**2:.017*sin(PI*smooth(t,.49,.73))**2
  }else if(mode==='aid'){
    pitch=near?1.26:0
    z=near?-.386:.361
    x=.194
  }else if(mode==='leap'){
    x=.175+.041*o.jump
    y=(near?.329:.172)*o.jump
    z=near?.103+.145*o.jump:-.102-.263*o.jump
    pitch=(near?.34:1.02)*o.jump
  }
  support(r,leg,pitch)
  if(o.recline){
    // Unfold from the hip. Keep each heel on the same plane as the
    // back, allowing slight asymmetry without leaving a knee raised.
    const reach=leg.A+leg.B-(near?.003:.009)
    const dx=sign*x-leg.upper.position.x,dy=o.y-leg.y
    const length=min(1.055/r.base.scale.y-(r.sk?.147:.077),
      sqrt(max(0,reach*reach-dx*dx-dy*dy)))
    z=lerp(z,o.z+length,o.recline)
  }
  foot.point.set(sign*x,leg.y+y,z)
  foot.orientation.setFromEuler(axes.set(pitch,.123*sign,0,'YXZ'))
}

function tarsus(r,b,w,leg,foot){
  const mode=b.mode
  const spread=1-smooth(hip.y,.682,.816)
  const stride=mode==='litter'?.81:mode==='limp'||mode==='steady'?.69:0
  const p=cycle(w+leg.delay)
  const swing=smooth(p,.644,1)
  const lift=sin(PI*swing)
  const x=leg.x+leg.s*(leg.row<2?.269:.407)*spread
  const z=leg.z+stride*(.25-p+swing)/r.base.scale.y
  foot.point.set(x,.035+(stride?.063*lift:0)+frame.jump*.119,z)
  foot.orientation.identity()
}

function stance(r,b,w,t,s,blend){
  const legs=r.tarsi??r.legs
  const angle=-(r.sk?1.72:half)*frame.recline
  const turn=r.sk&&angle!==0
  for(let i=0;i<legs.length;i++){
    const leg=legs[i],foot=feet[i]
    if(r.kt)tarsus(r,b,w,leg,foot)
    else biped(r,b,w,t,s,leg,foot)
    const {upper,lower,end,A,B}=leg
    const f=foot.point
    const x=f.x-hip.x-upper.position.x,z=f.z-hip.z-upper.position.z
    if(!r.kt&&!turn)hip.y=min(hip.y,f.y+sqrt(max(0,(A+B-.002)**2-x*x-z*z)))
    if(blend<1){
      rest.multiplyQuaternions(r.hip.quaternion,upper.quaternion)
      v.copy(upper.position).applyQuaternion(r.hip.quaternion).add(r.hip.position)
        .add(u.copy(lower.position).applyQuaternion(rest))
      rest.multiply(lower.quaternion)
      v.add(u.copy(end.position).applyQuaternion(rest))
      f.lerp(v,1-blend)
      if(b.mode==='aid')f.y+=.089*sin(PI*blend)
      foot.orientation.slerp(rest.multiply(end.quaternion),1-blend)
    }
  }
  // The S2 retargeter copies the pelvis translation and spine angle
  // but leaves its belt upright. Rotate the entire local rig instead.
  // Transport yaw and the world origin still belong to closeActor.
  if(turn){
    r.root.rotation.x=angle*blend
    recline.setFromAxisAngle(v.set(1,0,0),-r.root.rotation.x)
    hip.y+=.074
    hip.applyQuaternion(recline)
    hip.y-=.074
    for(let i=0;i<legs.length;i++){
      const {point,orientation}=feet[i]
      // S2's ankles and hip are 65 and 74 mm above the control rig.
      point.y+=.065
      point.applyQuaternion(recline)
      point.y-=.065
      orientation.premultiply(recline)
    }
  }
  rotation.setFromEuler(axes.set(r.sk?0:angle,0,0,'XYZ'))
  r.hip.position.lerp(hip,blend)
  r.hip.quaternion.slerp(rotation,blend)
  inverse.copy(r.hip.quaternion).invert()
  for(let i=0;i<legs.length;i++){
    const leg=legs[i],foot=feet[i]
    v.copy(foot.point).sub(r.hip.position).applyQuaternion(inverse)
    rotation.multiplyQuaternions(inverse,foot.orientation)
    if(r.kt)pole.set(leg.px,leg.py,leg.pz)
    else if(b.mode==='aid'&&leg.side===s)pole.set(.058*s,-.41,.026)
    else pole.set(leg.side*.185,-sin(angle),cos(angle)).applyQuaternion(turn?recline:inverse)
    if(blend<1)pole.lerp(u.copy(leg.lower.position).applyQuaternion(leg.upper.quaternion).normalize(),1-blend)
    solve(leg,v.x,v.y,v.z,pole.x,pole.y,pole.z,rotation)
  }
  const o=frame
  rotation.setFromEuler(axes.set(o.lean,o.twist,o.roll,'XYZ'))
  r.spine.quaternion.slerp(rotation,blend)
  r.chest.quaternion.identity()
  if(o.fit&&o.recline){
    // Pivot at the waist to lay the pack level. Tilting the whole back
    // to clear one corner of it arches the neck above the mattress.
    r.chest.rotation.x-=o.lean*o.recline*blend
  }
  spine.multiplyQuaternions(r.hip.quaternion,r.spine.quaternion)
  chest.copy(r.chest.position).applyQuaternion(spine)
    .add(u.copy(r.spine.position).applyQuaternion(r.hip.quaternion)).add(r.hip.position)
  spine.multiply(r.chest.quaternion)
  if(turn){
    recline.invert()
    spine.premultiply(recline)
    chest.applyQuaternion(recline)
  }
  inverse.copy(spine).invert()
}

// Rotate around the longitudinal rail rather than bending the wrist
// backwards. Find the elbow on the intersection of two reach spheres.
function rail(r,b,arm){
  const s=arm.side,{A,B}=arm
  hand.set(s*(b.span??.37),b.height??.87,b.depth??0).divideScalar(r.base.scale.y)
  v.copy(arm.upper.position).applyQuaternion(spine).add(chest)
  direction.copy(hand).sub(v)
  const d=max(.001,direction.length())
  direction.divideScalar(d)
  const h=(d*d+A*A-(B+.09)**2-.037**2)/(2*d)
  const radius=sqrt(max(.0001,A*A-h*h))
  const axis=u.set(0,0,1).addScaledVector(direction,-direction.z)
  const len=max(.001,axis.length())
  axis.divideScalar(len)
  const angle=clamp(.775+.143*direction.z,-.35,.808)
  const bend=clamp(((d-h)*direction.z-angle*B)/(radius*len),-.94,.67)
  pole.crossVectors(axis,direction).multiplyScalar(s*sqrt(1-bend*bend)).addScaledVector(axis,bend)
  elbow.copy(v).addScaledVector(direction,h).addScaledVector(pole,radius)
  v.copy(hand).sub(elbow)
  const turn=atan2(v.x,-v.y)+s*atan2(.037,hypot(v.x,v.y))
  rotation.setFromEuler(axes.set(0,-s*half,turn,'ZYX'))
}

// A partner's local +X is parallel to ours. Work in metres before
// converting to rig units so companions of different stature can touch.
function assist(r,b,w,s,limp){
  const k=b.partnerScale??1
  pair(other,!limp,-s,k,w,b.ramp)
  const o=other
  rotation.setFromEuler(axes.set(o.lean,o.twist,o.roll,'XYZ'))
  if(limp)hand.set(-s*.162,.46,.043)
  else hand.set(-s*.061,.217,-.195)
  hand.applyQuaternion(rotation).add(v.set(o.x,o.y+.068,o.z)).multiplyScalar(k)
  hand.x+=s*(b.gap??.66)
  hand.divideScalar(r.base.scale.y)
  if(limp)rotation.setFromEuler(axes.set(half,-s*.23,PI,'YXZ'))
  else rotation.setFromEuler(axes.set(0,0,s*1.17,'XYZ'))
  pole.set(s*.33,limp?.141:-.54,-1)
}

function posture(r,b,arm,s,t,w){
  const a=arm.side,mode=b.mode
  const near=a===s,brace=mode==='duck'||mode==='leap'
  let curl=.44,local=true
  pole.set(a*.77,-.81,-.57)
  if(arm.aux){
    hand.set(a*.254,-.525,.203)
    rotation.setFromEuler(axes.set(-.66,-a*1.16,-a*.115,'XYZ'))
  }else if(mode==='litter'){
    rail(r,b,arm)
    local=false
    curl=r.fit?1.82:r.sk?1.67:1.96
  }else if((mode==='limp'||mode==='steady')&&near){
    assist(r,b,w,s,mode==='limp')
    local=false
    curl=.22
  }else if(mode==='aid'){
    const h=b.height??.34
    const point=a<0?b.right:b.left
    if(point)point.x==null?hand.fromArray(point):hand.copy(point)
    else hand.set(a*.134,h+(near?.072*sin(PI*t)**2:0),.582+(near?.05:-.029))
    hand.divideScalar(r.base.scale.y)
    rotation.setFromEuler(axes.set(half+.352,-a*.29,PI,'YXZ'))
    pole.set(a*.78,-.17,-1)
    local=false
    curl=.117
  }else if(brace){
    const lift=frame.jump
    const reach=near?lift:0
    const wide=r.kr||r.ex||r.kt
    hand.set(a*((wide?.177:.138)+.433*reach),.393-(near?0:.05)-.623*reach,
      (wide?.227:.126)+.098*reach+.18*sin(PI*reach))
    pole.set(a*1.16,-.35,.698-.91*reach)
    rotation.setFromEuler(axes.set(-3.376+2.564*reach,-a*1.109,-a*.24,'YXZ'))
    if(b.shield){
      const guard=b.shield
      // Turn the palms outward in the path of a descending wing.
      v.set(a*.156,(b.overhead-(b.recoil??0))/r.base.scale.y-.115,.22).sub(chest).applyQuaternion(inverse)
      hand.lerp(v,guard)
      pole.lerp(v.set(a*.89,.18,.33),guard)
      rest.setFromEuler(axes.set(-2.38,-a*.82,-a*.32,'YXZ')).premultiply(inverse)
      rotation.slerp(rest,guard)
    }
    curl=.101
  }else if(mode==='fall'||mode==='patient'){
    const flinch=(b.rising?(near?.23:.69):1)*sin(PI*smooth(t,.06,.83))
    const down=frame.recline
    const guard=near&&!r.kt
    hand.set(a*((guard?.058:.279)+.214*flinch),
      (guard?-.283:-.638)+.264*flinch,
      (guard?.248:.119)+.144*flinch+(r.kt?.18:0))
    pole.set(a*(guard?.513:.294),-.707,-.48+.211*down)
    rotation.setFromEuler(axes.set(guard?-1.58:-.331,-a*(guard?1.01:1.24),-a*.19,'XYZ'))
    curl=.341+.523*flinch
    if(down&&!r.sk){
      // Settle one palm on the tunic, the other along the edge of the
      // mattress. The free elbow must clear both the shoe and its rim.
      if(guard){
        const fit=r.fit?.build
        const surface=fit?.119+.038*fit.weight+.025*fit.belly+.018*fit.waist:
          r.kr?.179:.15
        hand.lerp(v.set(a*.038,-.289,surface),down)
        rest.setFromEuler(axes.set(0,PI,-a*half,'ZYX'))
      }else{
        const lift=(b.handLift??0)/r.base.scale.y
        const inset=r.kr?smooth(r.base.scale.y,1,1.24):0
        const level=.061+.004*inset-(frame.fit?.seat??.15)-.422*sin(frame.fit?.rise??.07)+lift+frame.sink
        hand.lerp(v.set(a*(.279-.067*inset),-.671,level),down)
        pole.lerp(v.set(a*(.45-.3*inset),-.707,.188+.2*inset),down)
        rest.setFromEuler(axes.set(0,-a*half,0,'XYZ'))
        // The heavy shoulder plate on a large Kraylor is wider than
        // the rail channel. Roll it forward with the second forearm
        // laid across the belt instead of leaving it over the edge.
        const fold=r.kr&&r.base.scale.y>1.135?down:0
        if(fold){
          hand.lerp(v.set(a*.061,-.468,.187+.12*sin(PI*fold)),fold)
          pole.lerp(v.set(a*.37,-.8,.36),fold)
          rest.slerp(oldHand.setFromEuler(axes.set(0,PI,-a*half,'ZYX')),fold)
        }
      }
      rotation.slerp(rest,down)
      curl=lerp(curl,.213,down)
    }
  }else if(mode==='limp'){
    hand.set(a*.036,-.263,.226)
    rotation.setFromEuler(axes.set(-1.548,-a*1.19,-a*.245,'XYZ'))
  }else{
    hand.set(a*.341,-.543,.156+.141*sin(2*PI*w))
    rotation.setFromEuler(axes.set(-.624,-a*1.23,-a*.16,'XYZ'))
  }
  if(r.sk&&frame.recline){
    // High hands rest across the tunic. The lower arms have their own
    // shoulder mounts and shorter reach, and settle beside the thighs.
    const d=frame.recline
    if(arm.aux){
      const lift=(b.handLift??0)/r.base.scale.y+.053*sin(PI*d)+frame.auxSink
      hand.lerp(v.set(a*.289,-.785,-.123+lift),d)
      rest.setFromEuler(axes.set(0,-a*half,0,'XYZ'))
    }else{
      hand.lerp(v.set(a*.053,near?-.294:-.411,.135),d)
      rest.setFromEuler(axes.set(0,PI,-a*half,'ZYX'))
    }
    rotation.slerp(rest,d)
    curl=lerp(curl,.242,d)
  }
  if(!local){
    hand.sub(chest).applyQuaternion(inverse)
    pole.applyQuaternion(inverse)
    rotation.premultiply(inverse)
  }
  hand.sub(v.set(0,-.09,.037).applyQuaternion(rotation))
  return curl
}

function arms(r,b,s,t,w,blend){
  const shield=b.mode==='duck'||b.mode==='leap'
  for(const arm of r.arms){
    const curl=posture(r,b,arm,s,t,w)
    const linked=(b.mode==='limp'||b.mode==='steady')&&arm.side===s&&!arm.aux
    const contact=!arm.aux&&b.support?.[arm.side]
    if(linked&&contact)touch.copy(hand).add(v.set(0,-.09,.037).applyQuaternion(rotation))
    if(shield&&blend<1){
      // The forearm sweeps up through a half-turn. Blending the two
      // wrist endpoints would send its palm backwards through the elbow.
      oldUpper.copy(arm.upper.quaternion)
      oldLower.copy(arm.lower.quaternion)
      oldHand.copy(arm.end.quaternion)
    }else if(blend<1){
      v.copy(arm.lower.position).applyQuaternion(arm.upper.quaternion)
      rest.multiplyQuaternions(arm.upper.quaternion,arm.lower.quaternion)
      pole.lerp(u.copy(v).normalize(),1-blend)
      v.add(arm.upper.position).add(u.copy(arm.end.position).applyQuaternion(rest))
      hand.lerp(v,1-blend)
      hand.x+=arm.side*.06*sin(PI*blend)
      rotation.slerp(rest.multiply(arm.end.quaternion),1-blend)
    }
    // A hand taking weight must remain planted while the rest of the
    // skeleton changes from kneeling to standing. Solve after blending.
    const grip=contact?unit(contact.weight):0
    if(grip){
      const a=arm.side
      const patient=b.mode==='fall'||b.mode==='limp'
      if(patient)rest.setFromEuler(axes.set(-1.127,-a*.724,-a*.275,'XYZ'))
      else rest.setFromEuler(axes.set(half+.352,-a*.29,PI,'YXZ'))
      rest.premultiply(inverse)
      rotation.slerp(rest,grip)
      pole.lerp(v.set(a*.58,-.86,-.54).applyQuaternion(inverse),grip)
      v.fromArray(contact.point).divideScalar(r.base.scale.y).sub(chest).applyQuaternion(inverse)
      if(linked)v.lerp(touch,1-grip)
      hand.lerp(v.sub(u.set(0,-.09,.037).applyQuaternion(rotation)),linked?1:grip)
    }
    const coupled=linked?1:grip
    if(coupled)touch.copy(hand).add(v.set(0,-.09,.037).applyQuaternion(rotation))
    solve(arm,hand.x,hand.y,hand.z,pole.x,pole.y,pole.z,rotation)
    if((b.mode!=='litter'&&b.mode!=='aid')||blend<1){
      // A free hand follows the elbow. Retain the touch point on
      // handles once the carrier has closed both hands around them.
      v.copy(down).applyQuaternion(arm.end.quaternion)
      const follow=b.mode==='litter'||b.mode==='aid'?.8*sin(PI*blend)**2:shield?.72:(.72-.57*frame.recline)*blend
      rotation.setFromUnitVectors(v,down).slerp(identity,1-follow)
      arm.end.quaternion.premultiply(rotation)
    }
    if(shield&&blend<1){
      arm.upper.quaternion.slerp(oldUpper,1-blend)
      arm.lower.quaternion.slerp(oldLower,1-blend)
      arm.end.quaternion.slerp(oldHand,1-blend)
    }
    if(coupled){
      // Preserve the companion's shoulder or back contact while the
      // fingers settle in the direction of the loaded forearm.
      rotation.copy(arm.upper.quaternion).multiply(arm.lower.quaternion).multiply(arm.end.quaternion)
      touch.sub(v.set(0,-.09,.037).applyQuaternion(rotation))
      hand.lerp(touch,coupled)
      solve(arm,hand.x,hand.y,hand.z,pole.x,pole.y,pole.z,rotation)
    }
    arm.fingers.rotation.x=lerp(lerp(arm.fingers.rotation.x,-curl,blend),-.76,grip)
    if(arm.biceps)rotateShoulder(arm)
    else if(arm.cap){
      arm.cap.quaternion.identity().slerp(arm.upper.quaternion,.225)
      arm.cap.position.y=arm.upper.position.y+.029*(arm.upper.quaternion.x**2+arm.upper.quaternion.z**2)
    }
  }
}

// Top profile of the two halves of ScoopRest. The outside rolls up
// slightly to cup the head. A broad ear can be outside the bolster.
function pad(x,z){
  if(z>.156)return 0
  const t=max(0,z-.092)/.064
  const w=.2-.008*min(1,z/.092)-.037*t
  if(x>w)return 0
  const h=.146-.02*min(1,z/.092)-.108*t
  return h*(1+.14*unit((x-.084)/(w-.115))-.27*unit((x-w+.031)/.031))
}

function supportHead(r,b,amount){
  const k=r.base.scale.y
  const fill=(b.cushion??0)/k
  const anchor=b.head??0
  const shoe=(b.shoe??0)/k
  const head=u.copy(r.head.position).applyQuaternion(spine).add(chest)
  rotation.multiplyQuaternions(spine,r.head.quaternion)
  let low=Infinity
  for(const point of frame.fit.head){
    v.copy(point).applyQuaternion(rotation).add(head)
    let height=fill?fill*pad(Math.abs(v.x*k),Math.abs(v.z*k-anchor)):0
    if(shoe){
      // The Osari ear fins can encounter the bevel before the torso.
      const across=Math.abs(v.x*k)-b.split
      const edge=shoe+clamp(across-.064,-.063,0)*(.022/.063)/k
      height=max(height,edge*smooth(across,-.048,.001))
    }
    low=min(low,v.y-height)
  }
  if(Number.isFinite(low)){
    // Compression of the collar, measured along the mattress normal.
    v.set(0,1,0).applyQuaternion(inverse)
    r.head.position.addScaledVector(v,amount*clamp(.004-low,-.111,.06))
  }
}

function attend(r,b,lit,t,breath,s,blend){
  const mode=b.mode
  const fallen=mode==='patient'||mode==='fall'
  let pitch=.087,yaw=.034*breath,roll=0
  if(fallen){
    pitch=.19+.127*sin(PI*t)
    yaw=-s*(.25+.071*breath)
    roll=.071*s
    if(frame.recline){
      const k=r.base.scale.y
      const pad=(b.cushion??0)/k
      const tall=smooth(k,1.04,1.11),settled=b.settled??0
      const rest=r.sk?.394+1.8*pad+.052*settled*(1-tall)-.08*(1-settled)*tall:
        r.kr?-.327+.55*pad:r.ex?-.364+.65*pad:-.297+.59*pad
      pitch=lerp(pitch,rest,frame.recline)
      yaw=lerp(yaw,-s*(.083+.017*breath),frame.recline)
      roll*=1-.78*frame.recline
    }
  }else if(mode==='aid'){
    pitch=.387+.091*sin(2*PI*t)
    yaw=.13*s*cos(2*PI*t)
  }else if(mode==='steady'){
    yaw=s*(.348+.152*breath)
    pitch=.17
  }else if(mode==='limp'){
    roll=-s*.155
    pitch=.222+.086*breath
  }else if(mode==='duck'||mode==='leap'){
    yaw=-s*.211
    pitch=.26-.311*frame.jump
  }
  rotation.setFromEuler(axes.set(pitch,yaw,roll,'YXZ'))
  r.head.quaternion.slerp(rotation,blend)
  if(b.look){
    rotation.setFromEuler(axes.set(b.look.pitch,b.look.yaw+.026*breath,0,'YXZ'))
    r.head.quaternion.slerp(rotation,b.look.weight)
  }
  if(r.pivot)r.head.position.copy(r.lever).applyQuaternion(r.head.quaternion).add(r.pivot)
  if(fallen&&frame.fit&&frame.recline)supportHead(r,b,frame.recline**4*blend)
  const d=lit?.morphTargetDictionary,a=lit?.morphTargetInfluences
  if(!a||!d)return
  const hurt=fallen||mode==='limp'
  if(d.Smile!=null)a[d.Smile]=lerp(a[d.Smile],hurt?-.62:-.24,blend)
  if(d.Brow!=null)a[d.Brow]=lerp(a[d.Brow],hurt?.27:-.31,blend)
  if(d.Blink!=null&&fallen)a[d.Blink]=max(a[d.Blink],blend*smooth(t,.28,.66)*(.8+.085*breath))
}

// Absolute 0..1 phase. Fall ends in precisely the patient pose. The
// caller moves the root through space, including all airborne height.
// Distance is measured in metres along +Z. Side points at the companion.
export function applyIncident(r,p,lit){
  const b=p.incident
  if(!b)return
  if(b.mode==='ramp')return rampFeet(r,b)
  const mode=b.mode,s=b.side<0?-1:1,t=mode==='patient'?1:unit(b.phase??0)
  const blend=unit(b.blend??1)*(mode==='fall'?smooth(t,0,.154):1)
  const breath=sin((p.time??0)*2.49+r.offset)
  if(!blend&&!b.support){
    if(b.look)attend(r,b,lit,t,breath,s,0)
    return
  }
  const span=mode==='litter'?.81:.69
  const w=b.distance==null?t:cycle(b.distance/span)
  frame.fit=mode==='patient'||mode==='fall'?backFit(r,lit):null
  body(r,b,w,t,breath,s)
  if(r.floating){
    const fallen=mode==='fall'||mode==='patient'
    hip.y=fallen?lerp(.69,-.581,smooth(t,.09,.75)):hip.y-.224
    r.hip.position.lerp(hip,blend)
  }else{
    stance(r,b,w,t,s,blend)
    if(r.tail&&(mode==='patient'||mode==='fall')){
      const lay=smooth(t,.245,.481)*blend
      // Keep the long coat and tail on top of the deck during the
      // backward roll. The hem sweeps back before the body settles.
      // Each armoured segment sweeps around the hip towards the feet.
      // Convert the deck-space curve into the joints' parent frames.
      rest.copy(r.hip.quaternion)
      for(let i=0;i<=(r.caudal?.length??0);i++){
        const part=i?r.caudal[i-1]:r.tail
        const pitch=r.kr?.42+.47*sin(.73*i):1.34
        rotation.setFromEuler(axes.set(pitch,r.kr?-s*tailBend[i]:0,0,'YXZ'))
        part.quaternion.slerp(rest.invert().multiply(rotation),lay)
        rest.copy(rotation)
      }
    }
    arms(r,b,s,t,w,blend)
  }
  attend(r,b,lit,t,breath,s,blend)
}
