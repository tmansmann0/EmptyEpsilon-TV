import * as T from 'three'
import {createDeckActor,deckActions} from '../cast/deck/index.js'
import {useEquipment} from '../cast/deck/utensils.js'
import {solve} from '../cast/deck/ik.js'
import {rotateShoulder} from '../cast/deck/shoulders.js'
import {groundShadows} from './ground-shadows.js'
import {actorShadow} from './actor-shadow.js'
import {crowdAnchor,shoulderRoll} from './crowd.js'
import {handheldDeck} from '../mobile-graphics.js'
import {crewDetail,rigPixels,fullPixels} from './crew-detail.js'
import {taxiContact} from './taxi-contact.js'
import {stepAround,plantHiveFeet} from './footwork.js'
import {armTravel} from './arm-travel.js'
import {hiveContact,hiveEvasion,hiveRamp} from './hive-contact.js'
import {applyIncident,rampFeet} from './incident-contact.js'
import {applyService} from './service-contact.js'
import {applyRescue} from './rescue-contact.js'
import {gripX,gripZ,gripHeight} from './rider.js'

const {sin,cos,PI,min,max}=Math
const smooth=T.MathUtils.smoothstep
const v=new T.Vector3(),q=new T.Quaternion(),palm=new T.Vector3()
const rot=new T.Euler(0,0,0,'ZXY'),attitude=new T.Quaternion()
const plateAxes=new T.Euler(0,0,0,'YXZ'),target=new T.Vector3()
const levelHand=new T.Quaternion(),inv=new T.Quaternion(),upright=new T.Quaternion()
const alias={diag:'scan',wave:'greet',game:'inspect',rush:'hurry',catchFire:'panic',
  chat:'negotiate',show:'inspect',stretch:'cheer',laugh:'cheer',shrug:'negotiate'}
const supported=new Set(deckActions)
const custom=new Set(['drink','crossleg','lounge','lean','perch','serve','tray','stoop','push',
  'kneel','point','hug','throw','catch','protest','cling','camera','selfie','chat','laugh','shrug','stretch','console'])
const carry=name=>name==='haul'||name==='carry'
const wideReach=new Set(['applaud','cheer','selfie','greet','wave','guide','dance','hug','shrug','point','salute','panic'])
function overlay(fn,p){
  fn.baseAction=p.lift?(p.speed>.002&&!p.turnStep?.sidestep?'walk':'idle'):p.action==='serve'?'walk':(p.cups||p.keepGrip)&&['walk','hurry','stroll'].includes(p.action)?p.action:
    p.deckRamp||p.incident?.mode==='ramp'?p.action:p.incident?'idle':p.service&&p.action==='walk'?'walk':
    p.road&&p.action==='hurry'?'hurry':p.action==='push'&&p.speed>0?'walk':
    carry(p.action)?p.action:'idle'
  fn.grasp=!!(p.action==='drink'||p.incident||p.service||p.food||p.serving||p.parcel||p.right||p.left||p.action==='tray'||p.action==='serve')
  fn.seated=p.action==='lounge'||p.action==='crossleg'||p.action==='perch'
  return fn
}

// The rider faces the cab. Tilt the rig with the deck, and solve each
// limb against physical points on it instead of playing a standing loop.
function braceRider(r,b){
  const k=r.base.scale.y
  const hip=r.hip.position
  r.hip.quaternion.identity()
  hip.set(0,r.y-b.dip,0)
  for(const leg of r.legs){
    const s=leg.side,x=(s*.195+b.x)/k
    const z=(b.z-(s<0?b.rightZ:b.leftZ))/k-.051
    const y=((s<0?b.rightY:b.leftY)-b.y)/k+.087
    const side=x-leg.upper.position.x
    hip.y=min(hip.y,y+Math.sqrt(max(0,(leg.A+leg.B-.008)**2-side*side-z*z)))
  }
  for(const leg of r.legs){
    const s=leg.side,x=(s*.195+b.x)/k
    const z=(b.z-(s<0?b.rightZ:b.leftZ))/k-.051
    const y=((s<0?b.rightY:b.leftY)-b.y)/k+.087
    attitude.setFromEuler(rot.set(0,s*.124,0))
    solve(leg,x,y-hip.y,z,s*.53,0,1,attitude)
  }
  r.spine.rotation.set(b.lean,b.turn*.28,0)
  r.chest.rotation.set(0,0,0)
  const flare=(b.annoyed||0)*(1-smooth(b.progress,0,.14))
  r.head.rotation.set(.055+.29*sin(PI*b.progress)-.19*flare,b.turn*.87,-.048*b.turn)
  inv.copy(r.spine.quaternion).invert()
  for(const a of r.arms){
    if(a.aux)continue
    const s=a.side,release=s<0?b.releaseRight:b.releaseLeft
    const h=gripHeight(s<0,k)
    v.set((s*gripX+b.x)/k,(h-b.y)/k,(b.z-gripZ)/k)
      .sub(hip).sub(r.spine.position).applyQuaternion(inv).sub(r.chest.position)
    palm.set(s*.319,-.568,.074+.137*sin(PI*release))
    v.lerp(palm,release)
    attitude.setFromEuler(rot.set(-PI*.5,0,s*PI*.5)).premultiply(inv)
    attitude.slerp(levelHand.setFromEuler(rot.set(-.24,-s*1.19,0)),release)
    // Keep the high rail grip. The other hand comes off the rail to
    // signal down the queue, then finds its original grip again.
    if(s>0&&flare>0){
      const reach=Math.sqrt(flare)
      v.lerp(palm.set(.41-.53*flare,.02+.253*flare,.413),reach)
      attitude.slerp(levelHand.setFromEuler(rot.set(-2.64,-1.19,-.38)),reach)
    }
    v.sub(palm.set(0,-.09,.037).applyQuaternion(attitude))
    solve(a,v.x,v.y,v.z,s*.846,-1,-.33,attitude)
    a.fingers.rotation.set(-1.72+1.14*release,0,0)
    if(a.biceps)rotateShoulder(a)
  }
}

// A wrist that rolls palm-down as the elbow bends can cross the
// quaternion half-turn in forearm space. Keep a continuous palm heading
// in chest space through both raising and lowering the hands.
const fold=new T.Vector3(),reach=new T.Vector3(),restHand=new T.Quaternion()
function grip(r,a,p){
  const s=a.side
  const key=s<0?'right':'left'
  const sit=r.sk&&(p.action==='lounge'||p.action==='crossleg'||p.action==='perch')
  const brace=sit&&a.aux
  if(brace) v.set(s*.326,p.bench==null?.022:(p.drop+.03)/r.base.scale.y,-.106)
  else if(sit&&s>0&&!p.left)v.set(.281,.313,.308)
  else{
    if(p[key])v.copy(p[key])
    else crowdAnchor(p,key,v)
    const x=v.x-p.x,z=v.z-p.z,c=cos(p.yaw),u=sin(p.yaw)
    v.set(x*c-z*u,v.y-p.y,z*c+x*u).divideScalar(r.base.scale.y)
    if(p.cabinPitch||p.cabinBank){
      v.applyQuaternion(q.setFromEuler(plateAxes.set(p.cabinPitch,0,p.cabinBank)).invert())
    }
  }
  // Both the cheap and skinned rigs reach for the same world-space
  // point. Convert it into the parent's local space before solving.
  for(const bone of [r.hip,r.spine,r.chest]){
    v.sub(bone.position).applyQuaternion(q.copy(bone.quaternion).invert())
  }
  const serving=p.serving||p.action==='serve'||p.action==='tray'
  const food=s<0&&p.food
  const cup=p.cups?.[key]
  let curl=p.action==='protest'?1.55:.88
  let pole=-.7
  if(p.tapping){
    // Fingertips touch the back of the brewer rather than the palm.
    inv.copy(r.hip.quaternion).multiply(r.spine.quaternion).multiply(r.chest.quaternion).invert()
    attitude.setFromEuler(plateAxes.set(-PI*.5,-.32,0)).premultiply(inv)
    pole=-.45
    curl=.031
  }else if(p.desk){
    // The targets are finger pads. Roll the palm face down, with a small
    // pitch at the wrist so the palm heel stays above the control surface.
    inv.copy(r.hip.quaternion).multiply(r.spine.quaternion).multiply(r.chest.quaternion).invert()
    attitude.setFromEuler(plateAxes.set(PI*.5+.193,-s*.16,PI)).premultiply(inv)
    pole=-.47
    curl=.06
  }else if(p.lift){
    inv.copy(r.hip.quaternion).multiply(r.spine.quaternion).multiply(r.chest.quaternion).invert()
    attitude.setFromEuler(plateAxes.set(-PI*.5,0,PI)).premultiply(inv)
    pole=-.48
    curl=.19+p.grip*1.06
  }else if(p.press){
    inv.copy(r.hip.quaternion).multiply(r.spine.quaternion).multiply(r.chest.quaternion).invert()
    attitude.setFromEuler(plateAxes.set(PI*.5-p.press.angle,0,PI)).premultiply(inv)
    pole=-.21
    curl=.087
  }else if(brace){
    inv.copy(r.hip.quaternion).multiply(r.spine.quaternion).multiply(r.chest.quaternion).invert()
    attitude.setFromEuler(plateAxes.set(PI*.5,-s*1.9,0)).premultiply(inv)
    pole=-.67
    curl=.23
  }else if(cup){
    // The takeaway cup is upright in deck space, even when the guest
    // turns or leans. The elbow bends out to clear the ribs on the lift.
    const {up,pitch}=cup
    const room=r.fit?smooth(r.fit.chestFront,.119,.226):0
    const scale=r.base.scale.y
    inv.copy(r.hip.quaternion).multiply(r.spine.quaternion).multiply(r.chest.quaternion).invert()
    if(up>0){
      target.set(0,r.kit.y,r.kit.z).applyQuaternion(r.head.quaternion).add(r.head.position)
      palm.set(0,-cup.height+.068*cos(pitch),cup.depth+.068*sin(pitch)).divideScalar(scale).applyQuaternion(inv)
      v.lerp(target.add(palm),up)
    }
    palm.set(cup.slide?.04:.022*s,-.005,0).applyQuaternion(inv)
    v.add(palm)
    if(cup.slide)levelHand.setFromEuler(plateAxes.set(-1.11,-.90,0))
    else levelHand.setFromEuler(rot.set(-1.89-(1.02+.27*room)*up+pitch,-s*PI*.5,s*.21*up))
    attitude.multiplyQuaternions(inv,levelHand)
    curl=.49+.82*(cup.touch??1)
    pole=cup.slide?-.17:-.58+(.93+.86*room)*up
  }else if(food||(serving&&!p.parcel)){
    // Invert the complete thorax orientation. A bent spine mustn't roll
    // a serving tray, and the finger pads belong below the bun.
    inv.copy(r.hip.quaternion).multiply(r.spine.quaternion).multiply(r.chest.quaternion).invert()
    if(food){
      const {lift,depth,height}=food
      const u=p.bite||0,t=p.time,scale=r.base.scale.y
      const low=p.action==='lounge'||p.action==='crossleg'
      const x=low?-.342:-.232
      target.set(0,r.kit.y,r.kit.z).applyQuaternion(r.head.quaternion).add(r.head.position)
      // Hold the near edge at the actual muzzle. Clear the chest and
      // lifted knee on the way up, then draw the hand back in.
      palm.set(-.014,-height+.007,(r.sk?.019:.005)+depth).divideScalar(scale).applyQuaternion(inv)
      target.add(palm)
      palm.set(x+.021*sin(t*1.45),-.155+.023*sin(t*1.58),
        (r.kt?.426:.362)+.026*cos(t*1.2)).lerp(target,u)
      palm.z+=.108*sin(PI*u)
      v.lerp(palm,lift)
      curl=.48+.37*(1-food.amount)
    }else curl=.24
    levelHand.setFromEuler(plateAxes.set(-PI*.5-(food?.pitch||0),-s*(food ? .57+.37*p.bite : .63),0))
    attitude.multiplyQuaternions(inv,levelHand)
    pole=-.27
  }else if(s<0&&(p.ball||p.action==='throw'||p.action==='catch')){
    inv.copy(r.hip.quaternion).multiply(r.spine.quaternion).multiply(r.chest.quaternion).invert()
    attitude.setFromEuler(plateAxes.set(-PI*.5,.42,0)).premultiply(inv)
    curl=p.ball?.65:.22
  }else if(p.parcel){
    // A parcel stays level while its carrier bends. A palm should
    // still face the box when the spine turns down to the floor.
    inv.copy(r.hip.quaternion).multiply(r.spine.quaternion).multiply(r.chest.quaternion).invert()
    attitude.setFromEuler(rot.set(-PI*.5,-s*PI*.5,0)).premultiply(inv)
    curl=1.38
  }else if(p.action==='protest'){
    const age=p.time
    const pump=.5+.5*sin(age*9.9-.8)
    if(s<0){
      v.set(-.328+.047*pump,.234+.189*pump,(r.kt?.32:.245)+.121*(1-pump))
      attitude.setFromEuler(rot.set(-2.89,-.7,.35))
      curl=1.81
    }else{
      v.set(.333,-.179+.075*pump,r.kt?.401:.296)
      attitude.setFromEuler(rot.set(-1.77,-.95,-.63))
    }
    pole=-.44
  }else if(p.action==='stretch'){
    // Solve from this rig's shoulder and arm length. Scaled head, shell
    // and antenna attachments are all above this relaxed arc.
    const open=shoulderRoll(p.time,s)
    const lift=sin(PI*open)
    const clearance=r.sk?.189:r.kr?.139:r.kt?.124:.094
    v.copy(a.upper.position)
    v.x+=s*(clearance+.042*lift-.025*open)
    v.y+=-.575+.109*open+.038*lift
    v.z+=(r.kt?.296:.129)+.077*lift+.068*open
    attitude.setFromEuler(rot.set(-.29-.213*lift,-s*(1.37-.13*open),-s*(.094+.083*lift)))
    pole=-.91
    curl=.68-.25*open
  }else if(p.action==='laugh'){
    const beat=sin(12*p.time+r.offset)
    v.set(s*(s<0?.167:.304),s<0?-.146+.026*beat:-.255+.035*beat,
      (r.kt?.455:r.kr?.347:.314)+.023*beat)
    attitude.setFromEuler(rot.set(-1.81,-s*1.26,-s*.35))
    pole=-.13
  }else{
    const pitch=-.91-1.08*smooth(v.y,-.024,.258)
    attitude.setFromEuler(rot.set(pitch,-s*1.5,-s*.36))
  }
  const mix=p.desk?p.blend:p.lift?p.grip:(p.parcelGrip??cup?.touch??p.handWeight??1)
  if(mix<=0)return
  if(p.tapping)palm.set(0,-.158,.038)
  else if(p.desk)palm.set(0,-.151,r.fit?.033:.03)
  else palm.set(0,-.09,.037)
  v.sub(palm.applyQuaternion(attitude))
  const flare=cup?.slide?1.21:s*(cup ? .87+.44*cup.up : p.action==='stretch'?.44:.97)
  const down=cup?.slide?-.64:-.86
  if(mix<1){
    // Blend the wrist position and the plane of the elbow, never the
    // angles of two individually valid but opposite IK solutions.
    restHand.multiplyQuaternions(a.upper.quaternion,a.lower.quaternion)
    fold.copy(a.lower.position).applyQuaternion(a.upper.quaternion)
    reach.copy(a.end.position).applyQuaternion(restHand).add(fold)
    restHand.multiply(a.end.quaternion)
    attitude.slerp(restHand,1-mix)
    v.lerp(reach.add(a.upper.position),1-mix)
    if(cup?.slide){
      const lift=smooth(mix,0,.4)*(1-smooth(mix,.45,1))
      v.addScaledVector(palm.set(.12,.226,-.119).applyQuaternion(inv),lift)
    }
    else v.y+=.083*sin(PI*mix)
    fold.normalize().lerp(palm.set(flare,down,pole),mix)
    solve(a,v.x,v.y,v.z,fold.x,fold.y,fold.z,attitude)
    curl=curl*mix-(1-mix)*(a.fingers?.rotation.x??0)
  }else solve(a,v.x,v.y,v.z,flare,down,pole,attitude)
  a.fingers?.rotation.set(-curl,0,0)
  if(a.biceps)rotateShoulder(a)
}

function restLegs(r,p,lower){
  const mode=p.action
  const seated=mode==='lounge'||mode==='perch'||mode==='crossleg'
  const bend=mode==='kneel'||mode==='stoop'
  const f=p.reach??1
  const seat=mode==='perch'
  const sit=p.bench??1
  const hip=r.hip.position
  const breathing=.009*sin(p.time*2.27)
  const level=seated?(r.sk ? .057 : r.fit?.seatHeight??.112):mode==='lean'?.853:bend?.914-f*(mode==='stoop'?.508:.47):.914
  const retrieving=p.reloading&&mode==='stoop'
  const hover=retrieving&&(r.ar||r.ghost)
  const bank=hover?(r.ar?1.035:.69)*f:0
  if(hover){
    // Tip the floating chassis before descending, so the rear fins and
    // trailing vanes clear the ground at the bottom of the reach.
    hip.set(0,r.y-(r.y-(r.ar?.563:.509))*f*f,-.037*f)
    r.hip.rotation.x=bank
  }
  if(r.tarsi&&bend){
    // The lower section alone is longer than the standing hip height.
    // Brace in two alternating groups of four *before* pitching forward.
    // A human squat would drive the eight knees through each other.
    const settle=smooth(f,.43,.96)
    hip.set(0,r.y-.13*settle,0)
    for(const foot of r.tarsi){
      const b=(foot.row+(foot.s>0?1:0))%2
      const step=smooth(f,.015+.195*b,.214+.195*b)
      const x=foot.x+foot.s*(foot.row<2?.265:.415)*step
      const y=.035+.057*sin(PI*step)
      solve(foot,x,y-hip.y,foot.z,foot.px,foot.py,foot.pz,upright)
    }
  }
  if(r.legs.length){
    const resting=seat&&p.bench!=null?level+p.drop/r.base.scale.y:level
    hip.set(0,r.y+(resting-r.y)*sit+breathing*.26,0)
    for(const leg of r.legs){
      const s=leg.side
      let x=.174*s,y=.087,z=.062*s,pole=s*.21,angle=0
      if(seat&&p.bench!=null){
        x=.139*s
        z=.448*sit/r.base.scale.y-.05*s
      }else if(seat){
        y-=min(.4,(p.drop??.39)/r.base.scale.y)
        z=.43+.06*sin(p.time*2.47+s)
      }else if(mode==='lounge'){
        z=s<0?(r.sk?.622:.467):.791
        x=s*(r.sk?.20:.174)
        if(r.sk&&s>0)y-=.013
        angle=s<0?0:-1.1
      }else if(mode==='crossleg'){
        x=-s*.158
        y+=s<0?.027:.117
        z=.394
        pole=s*3.56
        angle=-.89
      }else if(mode==='lean'){
        z=s<0?.193:.323
      }else if(bend){
        z=s<0?-.22*f:.28*f
        x=.22*s
        if(mode==='kneel'&&s<0){z=-.467;y=.173;angle=1.2}
      }
      attitude.setFromEuler(rot.set(angle,mode==='crossleg'?-s*1.9:s*.11,0))
      solve(leg,x,y-hip.y,z,pole,seated?.86:0,mode==='crossleg'?.1:1,attitude)
    }
  }
  if(r.tail&&seated)r.tail.rotation.x=.96
  const tilt=mode==='lean'||mode==='lounge'?-.21:lower?(r.tarsi?1.104:hover?1.258:retrieving?.983:.53)*f:seat?.083:.06
  r.spine.rotation.x=tilt-bank+breathing+.267*sin(PI*sit)
  r.head.rotation.x=-tilt*.65+(lower?.28:.03)-.196*sin(PI*sit)
}

// Stagger the boots, load the rear leg and step under the bed as it
// rises. The palms stay in the moving panel's frame until it rolls free.
function braceLoad(r,b){
  const {load,approach,step,set}=b
  const hip=r.hip.position
  const k=r.base.scale.y
  r.hip.quaternion.identity()
  const crouch=(.081*set+.086*load)*(1-.81*step)*smooth(k,.68,1.02)
  const reach=(.142*approach+.012*load)*(1-.32*step)
  hip.set(0,r.y-crouch,reach)
  if(r.legs.length){
    // Bring the rear boot under the pelvis first. At least one sole
    // stays down throughout the lift, including on shorter rigs.
    const stride=(b.cab?.559:.704)/k
    for(const leg of r.legs){
      const s=leg.side
      const shift=s<0?smooth(step,.01,.493):smooth(step,.507,.99)
      const x=s*(.149+.056*set)
      const z=.143*s*set+stride*(shift-step)-.045-reach
      const y=.087+.099*sin(PI*shift)
      ;(s<0?palm:target).set(x,y,z)
      const dx=x-leg.upper.position.x
      hip.y=min(hip.y,y+Math.sqrt(max(.01,(leg.A+leg.B-.003)**2-dx*dx-z*z)))
    }
    for(const leg of r.legs){
      const s=leg.side,{x,y,z}=s<0?palm:target
      attitude.setFromEuler(rot.set(0,s*.15,0))
      solve(leg,x,y-hip.y,z,s*.52,0,1,attitude)
    }
  }else if(r.tarsi){
    for(const foot of r.tarsi){
      const alt=(foot.row+(foot.s>0?1:0))%2
      const shift=smooth(step,.392*alt,.608+.392*alt)
      solve(foot,foot.x+.08*foot.s*set,.035+.064*sin(PI*shift)-hip.y,
        foot.z+.52*(shift-step)-reach,foot.px,foot.py,foot.pz,upright)
    }
  }
  const lean=(.395*approach+.132*load)*(1-.62*step)
  r.spine.rotation.set(lean,0,0)
  r.chest.rotation.set(.071*load,0,0)
  r.head.rotation.set(-lean*.63+.157*approach-.326*step,0,0)
}

// Shorter crew plant lower on the same panel. Keep that local point
// fixed under both palms throughout the truck's rotation.
function fitGrip(p,stature){
  const b=p.press
  const lower=Math.min(.225,Math.max(-.06,((p.species==='ktlitan'?1.014:.952)-stature)*1.01))*b.approach
  const gap=lower-b.lower
  if(!gap)return
  b.lower=lower
  for(const h of [p.left,p.right]){
    h.x-=gap*cos(b.angle)*sin(p.yaw)
    h.z-=gap*cos(b.angle)*cos(p.yaw)
    h.y-=gap*sin(b.angle)
  }
}

// A break on the apron has no stool. Keep the normal load-bearing
// stance and the idle free arm. Only the mug and the drinking hand
// borrow the bar pose's measured muzzle contact.
function takeDrink(r,time){
  const phase=time%5.2
  const sip=smooth(phase,.65,1.92)*(1-smooth(phase,3.02,4.33))
  r.head.rotation.set(.142-.278*sip,.117*(1-sip)*sin(time),.018*cos(time*1.27),'YXZ')
  if(r.pivot)r.head.position.copy(r.lever).applyQuaternion(r.head.quaternion).add(r.pivot)
  useEquipment(r,'eat',time,(a,x,y,z,roll,pitch,turn,curl,flare,forward)=>{
    if(a!==r.arms[0])return
    attitude.setFromEuler(rot.set(pitch,turn,roll,'ZXY'))
    v.set(0,-.09,.037).applyQuaternion(attitude)
    solve(a,x-v.x,y-v.y,z-v.z,a.side*flare,-.93,forward,attitude)
    a.fingers.rotation.set(-curl,0,0)
    if(a.biceps)rotateShoulder(a)
  })
}

function gesture(r,lit,p) {
  const {action,time}=p
  if(p.deckRamp){
    if(r.kt)hiveRamp(r,p.deckRamp)
    else rampFeet(r,p.deckRamp)
    // A hand-carried case has its own grip targets. Solve those after
    // planting the feet, since the change in slope also moves the hips.
    if(!p.parcel&&!p.lift)return
  }
  if(r.kt&&(p.incident?.mode==='duck'||p.incident?.mode==='leap'))return hiveEvasion(r,p.incident)
  if(r.kt&&p.incident?.mode==='hive')return hiveContact(r,p)
  if(r.kt&&p.incident?.mode==='ramp')return hiveRamp(r,p.incident)
  if(p.incident)return applyIncident(r,p,lit)
  if(r.floating)return
  if(action==='drink')return takeDrink(r,time)
  if(p.service)return applyService(r,p,lit)
  if(p.rescue)return applyRescue(r,p,lit)
  if(p.ride)return braceRider(r,p.ride)
  if(action==='cling'&&p.previousRide)return braceRider(r,p.previousRide)
  if(p.feet?.cab&&r.legs.length)return taxiContact(r,p.feet)
  if(p.feet&&r.legs.length){
    const f=p.feet,scale=r.base.scale.y
    r.hip.position.set(0,r.y-(f.bend??.07)/scale,0)
    for(const leg of r.legs){
      const s=leg.side,i=s<0?0:2
      solve(leg,.13*s,(f[i+1]-f.y)/scale+.087-r.hip.position.y,
        (f.x-f[i])/scale-.052,.13*s,0,1,upright)
    }
    r.spine.rotation.x=.14
    return
  }
  if(p.desk){
    const {lower,look}=p.desk
    const tilt=(r.kt?.424:.26)+.13*lower+max(0,r.base.scale.y-1)*1.06
    r.spine.quaternion.slerp(q.setFromEuler(rot.set(tilt,look*.08,.013*sin(time*1.9))),p.blend)
    r.head.quaternion.slerp(q.setFromEuler(rot.set(.059+.31*lower-tilt*.48,look*.189,.024*sin(time*1.72))),p.blend)
  }else if(carry(action)){
    // The actual case is shared with the ground and the cargo hold.
    r.crate.scale.setScalar(0)
  }else if(['lean','lounge','crossleg','perch','kneel','stoop'].includes(action)){
    restLegs(r,p,action==='kneel'||action==='stoop')
  }else if(action==='stretch'){
    const open=shoulderRoll(time)
    const roll=sin(time*3.21)*open
    r.spine.rotation.x=-.089*open
    r.spine.rotation.z=.045*roll
    r.chest.rotation.y=.101*roll
    r.chest.rotation.x=-.082*open
    r.head.rotation.x=-.048*open
    r.head.rotation.z=-.11*roll
  }else if(action==='laugh'){
    r.spine.rotation.x=-.133+.067*sin(time*12)
    r.head.rotation.x=-.19+.092*sin(time*12)
  }else if(action==='protest'){
    r.spine.rotation.x=.089+.07*cos(time*9.9)
    r.spine.rotation.y=-.117*sin(time*9.9)
    r.head.rotation.x=-.22+.083*cos(time*9.9)
  }else if(action==='throw'||action==='catch'){
    const phase=p.throw??0
    r.spine.rotation.y=(action==='throw'?-.27:.14)*sin(phase*2*PI)
    r.head.rotation.x=-.71*(p.trackBall??0)-.071*sin(PI*phase)
  }else if(action==='push'){
    if(p.press)braceLoad(r,p.press)
    else{
      r.spine.rotation.x=p.lift?.18*p.grip:.21
      r.head.rotation.x=-r.spine.rotation.x*.5
    }
  }
  if(p.road){
    const {startle,look}=p.road
    r.spine.rotation.y+=look*.38
    r.head.rotation.y=look*.62
    r.head.rotation.x-=.2*startle
    r.spine.rotation.x-=.342*startle
    if(action==='hurry'||action==='idle'){
      if(startle>0)for(const a of r.arms)if(!a.aux){
        const s=a.side
        // Hands fly outward to balance a backwards scramble.
        attitude.copy(a.upper.quaternion)
        v.set(.49*s,.014,r.kt?.432:.34)
        q.copy(a.lower.quaternion)
        inv.copy(a.end.quaternion)
        solve(a,v.x,v.y,v.z,s,-.6,-.6,levelHand.setFromEuler(rot.set(-1.91,s*.5,0)))
        a.upper.quaternion.slerp(attitude,1-startle)
        a.lower.quaternion.slerp(q,1-startle)
        a.end.quaternion.slerp(inv,1-startle)
        if(a.biceps)rotateShoulder(a)
      }
      return
    }
  }
  if(p.reachAcross){
    r.spine.rotation.x+=p.reachAcross*.152
    r.head.rotation.x+=min(.47,p.reachAcross*.16)
  }
  if(p.bench!=null){
    const attention=1-(p.bite||0),speak=p.reply*attention
    r.spine.rotation.y+=.384*p.gaze*attention
    r.spine.rotation.x+=.083*speak+.042*sin(time*9.5)*p.chuckle
    r.head.rotation.x+=.062*sin(3.88*time)*speak-(.19+.051*sin(time*10.5))*p.chuckle
    r.head.rotation.z+=.072*cos(time*1.82)*speak
  }
  if(p.gaze!=null)r.head.rotation.y+=p.gaze
  if(p.bite){
    r.head.rotation.x+=p.bite*.17
    r.head.rotation.y*=1-p.bite
  }
  for(const a of r.arms){
    if(a.aux&&!(r.sk&&['lounge','crossleg','perch'].includes(action)))continue
    // Preserve the free arm's actual resting pose and gait. A reaching
    // hand must not send its partner to an unrelated crowd anchor.
    if((p.cups||p.handWeight!=null)&&!custom.has(action)&&!(a.side<0?p.right:p.left))continue
    grip(r,a,p)
  }
  // Re-use the embossed tablet as a camera body. Actual strobes remain
  // in the shared street prop batch.
  if(action==='selfie'||action==='camera'){
    const a=r.arms[0]
    v.set(0,-.094,.055).applyQuaternion(a.end.quaternion).add(a.end.position)
      .applyQuaternion(a.lower.quaternion).add(a.lower.position)
      .applyQuaternion(a.upper.quaternion).add(a.upper.position)
    r.pad.position.copy(v)
    r.pad.scale.set(.48,.8,.67)
    r.pad.rotation.set(.033,.07,PI*.5)
  }
}

export function closeActor(person) {
  const rig=createDeckActor({species:person.species,faction:person.faction,
    seed:person.seed,form:person.form??'full',role:person.role??'idle',outfit:person.outfit,
    sex:person.sex,build:person.build})
  const {root}=rig
  const detail=crewDetail(root)
  const thorax=root.getObjectByName('Thorax')
  const cast=actorShadow(root,root)
  const nozzle=root.getObjectByName('Foam nozzle')
  const contact=root.getObjectByName('Handoff')
  const palms=[root.getObjectByName('Hand.R')??root.getObjectByName('Hand.High.R'),
    root.getObjectByName('Hand.L')??root.getObjectByName('Hand.High.L')]
  const hand=root.getObjectByName('Forearm.L')??root.getObjectByName('Forearm.High.L')
  let pose,prior={},resetChest=false,poseKey,poseAction
  function customPose(r,lit){gesture(r,lit,pose)}
  function priorPose(r,lit){gesture(r,lit,prior)}
  function plant(r){plantHiveFeet(r,pose.turnStep)}
  function turning(r,lit){
    if(pose.turnStep.sidestep||pose.parcel)stepAround(r,pose.turnStep)
    if(turning.extra)turning.extra(r,lit)
    if(!pose.turnStep.sidestep&&!pose.parcel)stepAround(r,pose.turnStep)
  }
  function turningFrom(r,lit){
    if(pose.turnStep.sidestep||pose.parcel)stepAround(r,pose.turnStep)
    if(turningFrom.extra)turningFrom.extra(r,lit)
    if(!pose.turnStep.sidestep&&!pose.parcel)stepAround(r,pose.turnStep)
  }
  function turn(action,fn){
    fn.baseAction=action.baseAction??action
    fn.extra=typeof action==='function'?action:null
    fn.grasp=action.grasp
    return fn
  }
  function which(name){return alias[name]??(supported.has(name)?name:'idle')}
  return {root,cast,dispose:rig.dispose,locate(p,inverse){
    if(p.ball&&contact){
      v.set(0,0,0).applyMatrix4(contact.matrixWorld).applyMatrix4(inverse)
      p.ball.copy(v)
      p.ball.y+=.09
    }
    if(p.cups)for(let i=0;i<2;i++){
      const cup=p.cups[i?'left':'right']
      if(!cup?.held||!palms[i])continue
      const w=min(1,4*cup.lift),k=root.userData.stature
      v.set(0,-.09,.037).applyMatrix4(palms[i].matrixWorld).applyMatrix4(inverse)
      const x=(i?-1:1)*.022*k,z=-.068*sin(cup.pitch),c=cos(p.yaw),s=sin(p.yaw)
      cup.x+=(v.x+x*c+z*s-cup.x)*w
      cup.y+=(v.y+.005*k-.068*cos(cup.pitch)-cup.y)*w
      cup.z+=(v.z-x*s+z*c-cup.z)*w
    }
    if(p.food&&contact){
      const food=p.food
      const weight=min(1,food.lift*4)
      v.set(0,.008,-.01).applyMatrix4(contact.matrixWorld).applyMatrix4(inverse)
      food.x+=(v.x-food.offset*sin(p.yaw)-food.x)*weight
      food.y+=(v.y-food.y)*weight
      food.z+=(v.z-food.offset*cos(p.yaw)-food.z)*weight
    }
    if(!p.socket)return
    const spray=p.socket.name==='nozzle'
    const bone=spray?nozzle:hand
    if(!bone||spray&&p.action!=='spray')return
    p.socket.point.set(0,spray?0:-.155,0).applyMatrix4(bone.matrixWorld).applyMatrix4(inverse)
  },show(p,size=Infinity) {
    if(resetChest)thorax?.quaternion.identity()
    resetChest=!!p.incident
    pose=p
    root.userData.onCarrier=!!p.cabin||(p.incident?.mode==='patient'||p.incident?.mode==='hive')&&p.y>.02
    if(p.press)fitGrip(p,root.userData.stature)
    detail(size)
    root.visible=true
    root.position.set(p.x,p.y,p.z)
    root.rotation.set(p.cabinPitch||0,p.yaw,p.cabinBank||-(p.ride?.pitch||0),'YXZ')
    // At a distance fingers move only a fraction of a pixel per frame.
    // Keep roots, yaw and custom contact work live, and stagger small
    // joint solves across the fleet. The clock is absolute so sampling a
    // secondary lens never advances a gait or consumes a frame of it.
    const simple=size<32 && !p.incident && !p.service && !p.deckRamp && !p.turnStep && !p.ride && !p.feet &&
      !p.food && !p.parcel && !p.socket && !p.ball && !p.left && !p.right && !p.press &&
      !p.bite && !p.serving && !p.road && !(p.from&&p.blend<1)
    if(simple){
      const hz=size<10?15:size<17?24:30
      const tick=Math.floor((p.time??0)*hz+(p.seed%257)/257)
      const key=tick*64+hz
      if(poseAction===p.action&&key===poseKey)return
      poseAction=p.action
      poseKey=key
    }else poseKey=undefined
    let cue=which(p.action)
    if(p.incident||p.deckRamp||p.service||custom.has(p.action)||p.left||p.right||p.bite||p.food||p.road||p.feet)cue=overlay(customPose,p)
    if(p.ride)cue.grasp=true
    let blend
    if(p.from&&p.blend<1&&!p.desk){
      const from=p.cups||p.keepGrip||p.incident?.previous||custom.has(p.from)||p.parcel&&carry(p.from)?priorPose:which(p.from)
      if(from===priorPose){
        Object.assign(prior,p,{action:p.from,time:p.fromTime,incident:p.incident?.previous??null,service:null,left:null,right:null,
          reach:p.fromReach??(p.from==='stoop'?1:undefined),bite:0,serving:false,food:null,road:null})
        if(p.lift&&p.from==='push'){
          prior.speed=0
          prior.road=p.road
          prior.left=p.left
          prior.right=p.right
        }
        if(p.release&&p.from==='push'){
          prior.road=p.release
          prior.lift=true
          prior.grip=0
        }
        if(p.cups||p.keepGrip){prior.left=p.left;prior.right=p.right;prior.bite=p.bite}
        if(p.parcel&&(carry(p.from)||p.from==='serve'||p.from==='tray'||p.from==='stoop')){
          prior.left=p.left;prior.right=p.right
          prior.reach=p.reach
        }
        overlay(priorPose,prior)
      }
      blend={from,fromTime:p.fromTime,blend:p.blend}
      if((wideReach.has(p.from)||wideReach.has(p.action))&&!p.left&&!p.right&&!p.bite&&!p.food&&
        !p.incident&&!p.service&&!p.rescue&&!p.ride&&!p.feet&&!p.deckRamp&&!p.road)
        blend.armTravel=armTravel
    }
    if(p.turnStep){
      cue=turn(cue,turning)
      if(blend)blend.from=turn(blend.from,turningFrom)
      if(blend&&p.species==='ktlitan')blend.plant=plant
    }
    rig.update(p.action==='push'&&!p.turnStep?.sidestep?p.distance/1.15:p.time??0,cue,blend)
  }}
}

// Retain recently seen actors across adjacent lenses. A convoy passing
// through the frame must not leave its entire wardrobe in GPU memory.
export function apronDetail(parent,wake,handheld=handheldDeck){
  // A sweep across the apron can bring hundreds of different people into
  // frame. Keep the nearest eight detailed on mobile and batch the rest.
  // Emergency responders need joint targets even at a distance.
  const middleSeats=handheld?8:48
  const shade=new T.Group()
  parent.add(shade)
  const marks=groundShadows(shade,middleSeats*64,wake)
  const inverse=new T.Matrix4()
  const residents=new Map(),candidates=[]
  const pool=new T.Group()
  // Three descends through invisible parents for their matrix updates.
  // There may be several cameras' worth of sleeping rigs in this pool.
  // Update each visible, fully posed actor during the shadow pass instead.
  const updatePool=pool.updateMatrixWorld
  pool.updateMatrixWorld=function(force){
    const held=this.children
    const live=liveRigs
    live.length=0
    for(const actor of held)if(actor.visible)live.push(actor)
    this.children=live
    try{updatePool.call(this,force)}finally{this.children=held}
  }
  const liveRigs=[]
  pool.name='Nearby deckhands'
  parent.add(pool)
  let pending=false,pass=0,capacity=middleSeats*2
  function begin(){
    pass++
    candidates.length=0
    for(const a of residents.values())a.root.visible=false
  }
  function offer(p,size) {
    if(!Number.isFinite(size)||size<rigPixels||p.seed==null||!p.species)return false
    const key=[p.seed,p.species,p.form??'full',p.faction,p.role,p.outfit,p.sex].join(':')
    const priority=p.incident?size+1e5:size>=fullPixels?size+.35:size+(residents.has(key)?.35:0)
    candidates.push({p,size,key,priority})
    return true
  }
  function finish(crowd,opening=false) {
    pending=false
    let built=0,middle=0
    if(candidates.length){
      pool.updateWorldMatrix(true,false)
      inverse.copy(pool.matrixWorld).invert()
      candidates.sort((a,b)=>b.priority-a.priority)
    }
    for(let i=0;i<candidates.length;i++) {
      const {p,size,key}=candidates[i]
      let a=residents.get(key)
      const spare=handheld ? p.incident||i<middleSeats : size>=fullPixels||middle++<middleSeats
      if(!spare||a?.root.visible||!a&&built>=(opening?24:2)){
        if(spare&&!a)pending=true
        if(!p.incident)crowd.add(p,size*2)
        continue
      }
      if(a)residents.delete(key)
      else {
        a=closeActor(p)
        built++
        pool.add(a.root)
      }
      residents.set(key,a)
      a.lastPass=pass
      a.show(p,size)
      a.cast(marks,inverse)
      a.locate(p,inverse)
    }
    marks.finish()
    // Protect the last sweep so the other two lenses cannot evict a
    // newly warmed rig before it is seen a second time. Size the cache
    // for the sightlines visited during the initial camera passes.
    if(opening)capacity=Math.min(middleSeats*6,Math.max(capacity,residents.size+middleSeats/2))
    while(residents.size>capacity) {
      const key=residents.keys().next().value
      const oldest=residents.get(key)
      if(oldest.lastPass>=pass-2)break
      oldest.dispose()
      residents.delete(key)
    }
    if(pending)wake?.()
    return pending
  }
  return {begin,offer,finish,dispose(){
    for(const actor of residents.values())actor.dispose()
    residents.clear()
    pool.removeFromParent()
    for(const o of shade.children){o.geometry.dispose();o.material.dispose()}
    shade.removeFromParent()
  }}
}
