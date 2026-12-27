import {Euler,Quaternion,Vector3} from 'three'
import {tau} from './geometry.js'
import {solve} from './ik.js'

const {sin,cos,abs,min,max,sqrt,floor}=Math
const axes=new Euler(0,0,0,'YXZ'),attitude=new Quaternion(),inverse=new Quaternion()
const target=new Vector3(),pole=new Vector3(),anchor=new Vector3()
const unit=x=>min(1,max(0,x))
const smooth=x=>unit(x)**2*(3-2*unit(x))
const ease=(a,b,t)=>smooth((t-a)/(b-a))
const mix=(a,b,t)=>a+t*(b-a)

export const walkSpeeds=Object.freeze({stroll:.72,walk:1.15,hurry:1.65})
export const walking=action=>action==='walk'||action==='stroll'||action==='hurry'
export const urgency=action=>action==='stroll'?-1:action==='hurry'?1:0

// Constant ground speed for the director, individual step length for the rig.
// A heel has a shorter forward reach and needs a quicker transfer of weight.
export function makeGait(r){
  const scale=r.base.scale.z
  const heels=!!(r.look?.skirt&&!r.look.study)
  const os=!!r.fit?.osari
  const soft=r.fit?.build.weight??r.a.weight
  const wide=r.fit?.build.thigh??soft
  const stance=r.kr?.129:r.ex?.094:r.sk?.071:r.kt?0:
    (heels?.055:os?.063:r.fit?.female?.059:.069)+.023*(wide-.38)+.012*(soft-.37)
  const period=(r.kt?.844:r.kr?1.095:r.ex?.915:r.sk?1.009:os?1.119:heels?.999:1.062)
    *(1+.058*(r.a.extra-.5)+.063*(soft-.38))*scale**.74
  return {scale,heels,os,stance,soft,period,pace:0,distance:0,rate:0,cycle:0,speed:0,travel:0,plan:null}
}

export function tempo(g,pace){
  const speed=1.15+pace*(pace>0?.50:.43)
  return max((1+.202*pace+.024*pace*pace)/g.period,speed/(1.447*g.scale))
}

export function stepClock(r,t,pace,options){
  const g=r.gait,cycle=options?.cycle
  g.plan=options?.plan??null
  g.travel=options?.distance??0
  g.pace=pace
  g.speed=1.15+pace*(pace>0?.50:.43)
  g.rate=tempo(g,pace)
  g.distance=g.speed/(g.rate*g.scale)
  g.cycle=Number.isFinite(cycle)?cycle:(t+r.offset)*g.rate
  return tau*(g.cycle-floor(g.cycle))
}

// Height of the planted ankle and its forward displacement as the
// load rolls across the sole. Shared by walking and running.
export function support(r,leg,pitch){
  const front=pitch>0
  const pivot=r.sk?(front?.178:-.058):(front?.1834:-.0914)*leg.end.scale.z
  const depth=r.sk?.152:.087
  const c=cos(pitch),v=sin(pitch)
  let offset=pivot*(1-c)+depth*v
  let y=depth*c+pivot*v
  if(r.sk){
    y-=.065
    if(.012*v>.006*c){
      y+=.012*v-.006*c
      offset+=Math.hypot(.012,.006)-.012*c-.006*v
    }
  }
  if(front&&(r.ex||r.kr)){
    // The seven-sided spur ends .131 + .076 + .002*cos(π/7)
    // ahead of the ankle and .027 above the rubber sole.
    const ext=.208802*leg.end.scale.z-pivot,rise=.027
    if(ext*v>rise*c){
      y+=ext*v-rise*c
      offset+=Math.hypot(ext,rise)-ext*c-rise*v
    }
  }
  leg.y=y
  return offset
}

function foot(r,leg,cycle){
  const {pace,heels,stance,distance,os}=r.gait
  const s=leg.side,k=cycle+(s>0?.5:0),p=k-floor(k)
  const contact=.612-.022*pace+(r.kr?.014:r.ex?.006:0)
  const u=max(0,(p-contact)/(1-contact))
  const float=sin(Math.PI*u)**2
  // Resolve both support points. Keep the heel fixed as the shoe lowers.
  // Later the ball of the foot carries the load and the heel comes up.
  const land=(r.ex?0:heels?.124:r.kr?.123:.227)*(1+.24*pace)
  const toe=(heels?.631:r.kr?.544:r.ex?.561:.795)*(1+.123*pace)
  const raise=r.ex?.427:.362-.022*pace
  const roll=.494-.018*pace
  const begin=toe*(r.ex?.112:.166)
  const push=toe*(6.84+.53*pace)
  const peak=toe+.031*(push-1.55)
  // Two stages of push-off. Keep turning through the last planted
  // frame and let the heel follow through, without a second knee dip.
  const pitch=p<.112?-land*(1-ease(0,.112,p)):
    p<raise?0:p<roll?hermite(p,raise,roll,0,begin,0,2.97*toe):
    p<contact?hermite(p,roll,contact,begin,toe,2.97*toe,push):
    u<.133?hermite(u,0,.133,toe,peak,(1-contact)*push,0):
    u<.796?hermite(u,.133,.796,peak,-land,0,0):-land
  const yaw=s*((r.kr?.194:r.ex?.133:r.sk?.083:os?.06:heels?.048:.081)+.029*float)
  const offset=support(r,leg,pitch)
  let y=leg.y
  if(u>0){
    // Follow the ankle across the change in contact from toe to heel.
    // The sole is a lower bound, avoiding a V-shaped path at level pitch.
    support(r,leg,toe)
    const lift=leg.y
    support(r,leg,-land)
    const hit=leg.y
    const peakY=lift+.037+.006*pace
    const skim=hit+.009+.003*pace
    const carry=u<.26?hermite(u,0,.26,lift,peakY,.147,0):
      u<.676?hermite(u,.26,.676,peakY,skim,0,-.049):
      hermite(u,.676,1,skim,hit,-.049,0)
    const clearance=(.013+.002*pace)*float
    const delta=max(0,.012*float-abs(y+clearance-carry))
    y=max(y+clearance,carry)+(float>0?delta*delta/(.048*float):0)
  }
  const spread=(r.kr?.023:r.ex?.024:heels?.009:.014)*float
  const advance=u*u*(1-u)*(1-u)
  // Distance keys keep the same shoe on the same deck mark while
  // cadence changes. Its next support may be a different length away.
  const {plan,travel,scale}=r.gait
  const swing=smooth(u)+advance*(1.89-1.57*u)
  let track=distance*(.246-p+swing)
  if(plan){
    const mid=cycle-p+.246
    const at=plan.distanceAtCycle(mid)
    track=((swing?mix(at,plan.distanceAtCycle(mid+1),swing):at)-travel)/scale
  }
  const z=track+offset*cos(yaw)

  leg.x=s*(stance+spread)+offset*sin(yaw)
  leg.y=y
  leg.z=z
  leg.yaw=yaw
  leg.pitch=pitch
  anchor.copy(leg.upper.position).applyQuaternion(r.hip.quaternion)
  const dx=leg.x-anchor.x-r.hip.position.x,dz=z-anchor.z
  const span=leg.A+leg.B-.0021
  return y-anchor.y+sqrt(max(0,span*span-dx*dx-dz*dz))
}

// Smooth minimum avoids a visible catch as a leg reaches full extension.
function limit(y,cap){
  const d=max(0,.011-abs(cap-y))
  return min(y,cap)-d*d/.044
}

export function walkBody(r,phase,loaded,breath,watch){
  const {pace,os,heels,soft,cycle}=r.gait,{hip,spine}=r
  const transfer=sin(phase-.075),load=cos(2*phase-.51)
  const front=cos(phase-.084)
  const force=1+.211*pace
  const angle=(r.kr?.059:r.ex?.101:os?.094:heels?.089:.078)*force*front
  const roll=-(heels?.058:os?.054:r.kr?.031:.045)*sin(phase+.42)*(1-.081*pace)
  const shift=(r.kr?.041:r.ex?.033:heels?.028:.031)+.007*(soft-.39)-.004*pace
  const length=r.gait.distance
  const meet=.935-.5*(.246*length-.015)**2+(heels?.002:.007)-.006*max(0,length-1.18)
  const tall=.929-.003*pace
  const bob=(tall-meet)*.5
  const dip=(r.kr?.033:r.ex?.024:0)+(loaded?.011:0)
  hip.position.set(-shift*transfer,0,0)
  // S2's leg controller works in deck coordinates.
  if(!r.sk)hip.rotation.set(.017+.007*load,angle,roll,'YXZ')
  let height=tall-dip-bob*(1+cos(2*phase-.067))
  for(let i=0;i<r.legs.length;i++)height=limit(height,foot(r,r.legs[i],cycle))
  hip.position.y=height
  plant(r)
  // The thorax turns against the pelvis. The gaze rides a much smaller
  // arc and keeps the eyes on the direction of travel.
  const lean=(loaded?-.044:r.kr?.112:r.ex?.109:r.sk?.06:heels?.013:.037)
    +.032*pace+.017*max(0,pace)+.009*load+.005*breath
  const twist=-(loaded?.026:r.kr?.097:os?.061:.077)*force*cos(phase-.224)
  const bank=(r.kr?.056:r.ex?.036:.022)*sin(phase+.25)
  attitude.setFromEuler(axes.set(lean,twist,bank))
  spine.quaternion.copy(inverse).multiply(attitude)
  r.head.quaternion.setFromEuler(axes.set((loaded?.104:.018)+.015*watch+.008*load,
    (.081-.039*pace)*watch+.018*twist,.011*breath+.005*transfer))
    .premultiply(attitude.invert())
}

// At rest the pelvis settles over one planted foot. The free knee
// softens, and the shoulder line counters the tilt instead of tipping
// the entire figure to one side. Place shoes in deck coordinates.
export function stand(r,t,breath,watch){
  const {fit,hip,spine,gait:g}=r
  const side=r.a.seed&1?-1:1
  const shift=(fit.female?.035:.027)+.006*sin(.57*t)
  const roll=(fit.female?.063:.047)+.011*sin(.57*t-.32)
  const lead=(fit.female?.107:.087)+.009*r.a.extra
  const span=max(fit.female?.071:.092,g.stance+.020)+.016*fit.build.weight
  hip.rotation.set(.025,side*(.068+.018*watch),side*roll,'YXZ')
  // Put the pelvis over the supporting heel. The former fixed pelvis
  // height bent both knees, especially on short and narrow stances.
  let height=.941
  for(const l of r.legs){
    const s=l.side
    anchor.copy(l.upper.position).applyQuaternion(hip.quaternion)
    const dx=s*span-side*shift-anchor.x,dz=(side===s?-.045:lead)+.008-anchor.z
    const length=l.A+l.B-.00086
    height=min(height,.087+sqrt(length*length-dx*dx-dz*dz)-anchor.y)
  }
  hip.position.set(side*shift,height-.00049*(1+breath)-.00065*fit.build.weight,-.008)
  inverse.copy(hip.quaternion).invert()
  for(let i=0;i<2;i++){
    const l=r.legs[i],s=l.side,base=side===s
    const yaw=s*(base?.093:.188)
    target.set(s*span,.087,base?-.045:lead).sub(hip.position).applyQuaternion(inverse)
    pole.set(s*(base?.108:.178),0,1).applyQuaternion(inverse)
    attitude.setFromEuler(axes.set(0,yaw,0)).premultiply(inverse)
    solve(l,target.x,target.y,target.z,pole.x,pole.y,pole.z,attitude)
  }
  attitude.setFromEuler(axes.set(-.004+.009*breath,-.072*side+.044*watch,-.77*side*roll+.009*breath))
  spine.quaternion.copy(inverse).multiply(attitude)
}

function plant(r){
  const {hip}=r
  inverse.copy(hip.quaternion).invert()
  for(let i=0;i<r.legs.length;i++){
    const l=r.legs[i]
    target.set(l.x,l.y,l.z).sub(hip.position).applyQuaternion(inverse)
    pole.set(l.side*(r.kr?.29:r.ex?.24:r.sk?.148:.046),0,1).applyQuaternion(inverse)
    attitude.setFromEuler(axes.set(l.pitch,l.yaw,0)).premultiply(inverse)
    solve(l,target.x,target.y,target.z,pole.x,pole.y,pole.z,attitude)
  }
}

// Contact profiles are tabulated once in metres and radians. Adjacent
// sections share tangents so the heel follows through each key without
// holding, then travels back at deck speed before it touches down.
function hermite(t,a,b,p,q,dp,dq){
  const h=b-a,x=(t-a)/h,u=1-x
  return mix(p,q,x*x*(3-2*x))+h*x*u*(u*dp-x*dq)
}

function runFoot(r,l,cycle,distance){
  const s=l.side,k=cycle+(s>0?.5:0),p=k-floor(k)
  const {heels,os}=r.gait
  const push=.348
  const lead=.119*distance
  const land=r.ex?0:heels?-.064:-.119
  const toe=heels?.671:r.kr||r.ex?.704:.846
  const pitch=p<.078?hermite(p,0,.078,land,0,0,0):
    p<.161?0:p<push?hermite(p,.161,push,0,toe,0,6.1*toe):
    p<.512?hermite(p,push,.512,toe,1.147,6.1*toe,0):
    p<.916?hermite(p,.512,.916,1.147,land-.036,0,0):
    hermite(p,.916,1,land-.036,land,0,0)
  const stance=s*(r.kr?.132:r.ex?.094:r.sk?.073:heels?.053:os?.066:.068)
  const yaw=s*(r.kr?.142:r.ex?.113:heels?.044:.061)
  let x=stance,z
  if(p<=push){
    const offset=support(r,l,pitch)
    x+=sin(yaw)*offset
    z=lead-p*distance+cos(yaw)*offset
  }else{
    // Fold the knee as the thigh swings forward. Do not add the toe
    // displacement to the swing arc, which would lengthen the stride.
    const lift=support(r,l,toe),start=l.y
    const heel=support(r,l,land),hit=l.y
    const end=lead+heel*cos(yaw)
    const low=heels?.035:r.kr?.026:0
    const reach=heels?.354:.397
    const launch=lead-push*distance+cos(yaw)*lift
    const apex=reach-low
    const back=min(-.362,launch-.053)
    z=p<.482?hermite(p,push,.482,launch,back,-distance+toe*1.14,0):
      p<.64?hermite(p,.482,.64,back,-.218,0,2.09):
      p<.773?hermite(p,.64,.773,-.218,.116,2.09,2.25):
      p<.909?hermite(p,.773,.909,.116,end+.066,2.25,0):
      hermite(p,.909,1,end+.066,end,0,-distance)
    const y=p<.45?hermite(p,push,.45,start,.293-low*.65,.418,1.38):
      p<.606?hermite(p,.45,.606,.293-low*.65,apex,1.38,0):
      p<.77?hermite(p,.606,.77,apex,.228-low*.37,0,-1.154):
      p<.91?hermite(p,.77,.91,.228-low*.37,hit+.039,-1.154,-.397):
      hermite(p,.91,1,hit+.039,hit,-.397,0)
    const offset=support(r,l,pitch)
    l.y=max(l.y,y)
    const pass=sin(Math.PI*(p-push)/(1-push))
    x+=offset*sin(yaw)+s*(r.kr?.038:.016)*pass*pass
  }
  l.x=x;l.z=z;l.pitch=pitch;l.yaw=yaw
  anchor.copy(l.upper.position).applyQuaternion(r.hip.quaternion)
  const dx=x-anchor.x-r.hip.position.x,dz=z-anchor.z
  const span=l.A+l.B-.003
  return l.y-anchor.y+sqrt(max(0,span*span-dx*dx-dz*dz))
}

export function runBody(r,cycle,distance){
  const phase=tau*(cycle-floor(cycle)),load=cos(2*(phase-.128*tau))
  const {hip,spine}=r
  hip.position.set(-.021*sin(phase+.54),0,0)
  if(!r.sk)hip.rotation.set(.031+.012*load,.109*cos(phase+.103),-.051*sin(phase+.67),'YXZ')
  let height=.901-.031*load-(r.kr?.028:r.ex?.018:0)
  for(let i=0;i<r.legs.length;i++)height=limit(height,runFoot(r,r.legs[i],cycle,distance))
  hip.position.y=height
  plant(r)
  attitude.setFromEuler(axes.set((r.kr||r.ex?.214:.143)+.019*load,-.158*cos(phase+.102),.044*sin(phase)))
  spine.quaternion.copy(inverse).multiply(attitude)
}
