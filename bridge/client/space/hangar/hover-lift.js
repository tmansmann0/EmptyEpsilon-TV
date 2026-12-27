import {seedOf} from '../../hangar-traffic.js'
import {offset} from './plan.js'
import {localPoint} from './footways.js'
import {drive,turnLift} from './lift-route.js'
import {bed,handle,railHeight,gripX} from './lift-load.js'
import {liftCompanion} from './lift-companion.js'
import {rescueMotion,resetGrip} from './lift-recovery.js'
import {launchFloor} from './cargo-launch.js'
import {loadingMark,trolleyLane} from './freight-lanes.js'
import {delta,ease,movement} from './choreography.js'

const {atan2,cos,sin,PI,abs,min,max}=Math
const rear=6.58
export {bed,handle,railHeight}
const edge=rear-2.4
const fromHold=3.35,intoHold=3.28
const side=(base,s,u,z)=>offset(base,u*s,z)
// The tail and its starter position are measured at the loading lip,
// rather than at the centre of the ship. Include room for the driver.
function turn(p,sign,arriving,hire){
  const {base,s}=p
  if(hire){
    const bend=sign<0?-4.54:-6.72
    const path=[offset(base,0,arriving?-13.39:-12.86),offset(base,0,bend),
      side(base,s,trolleyLane,bend),side(base,s,trolleyLane,sign*loadingMark)]
    return arriving?path.reverse():path
  }
  const u=rear+(arriving?intoHold:fromHold)
  const points=[side(base,s,u,0),side(base,s,trolleyLane,0),
    side(base,s,trolleyLane,sign*loadingMark)]
  return arriving?points.reverse():points
}

export function liftCrew(seed,crew){
  const key=seedOf(seed,'driver')
  return {seed:key,role:'porter',form:'full',faction:crew.faction,species:crew.species[key%crew.species.length]}
}

function deck(pad,cart,p){
  const pos=localPoint(pad.base,p)
  const along=pad.s*pos.x-edge
  if(abs(pos.z)>1.23||along< -1.27)return 0
  if(p!==cart){
    const ramp=p.deckRamp={ramp:along,angle:p.yaw-pad.base.yaw-PI*.5*pad.s,surface:launchFloor}
    return launchFloor(ramp.ramp)
  }
  return launchFloor(along)
}

// The driver lets go after parking, checks the seals and makes a count
// alongside the loading team. Walk back to the same handrail to leave.
function inventory(pad,sign,load,seed,trail,period,order){
  const {base,s}=pad
  const front=load?sign:-sign
  const home=side(base,s,trolleyLane,sign*loadingMark-front*trail)
  const heading=base.yaw+(front>0?0:PI)
  const path=movement([home.x,home.z,heading],'push')
  const turns=[]
  let yaw=heading
  function face(angle){
    const turn=delta(yaw,angle)
    if(abs(turn)<.001)return
    const at=path.at
    path.timedTurn(.22+abs(turn)*.686,'idle',angle)
    turns.push({at,yaw,turn,d:path.at-at})
    yaw=angle
  }
  function walk(q){
    face(atan2(q.x-path.end.x,q.z-path.end.z))
    path.go(q.x,q.z,'walk',.931)
  }
  const desk=side(base,s,2.12,sign*(loadingMark+(load?-1:1)*trail))
  const away=side(base,s,1.816,sign*(loadingMark+(load?1:-1)*1.18))
  function look(){face(base.yaw+halfSign+s*(load?-.48:.48)*sign)}
  const halfSign=s*PI/2
  path.hold(.72,'idle')
  walk(desk)
  look()
  if(!load){
    const {receive,arrive,meet,drop}=order
    const begin=meet-arrive+(receive==='late'?drop-meet-18:13)
    if(begin>path.at+6){
      path.hold(4.12,'inspect')
      if(begin>path.at+10)path.hold(5.58,'game')
      if(begin>path.at+12)path.hold(4.31,'stretch').hold(3.47,'scan')
      if(begin>path.at+10)path.until(begin-7,'game')
      path.until(begin,'inspect')
    }
    if(receive!=='signed'){
      face(halfSign+base.yaw-s*sign*.826)
      path.hold(2.75,'greet').hold(2.63,'show').hold(2.1,'chat')
      if(receive==='dispute'){
        path.hold(2.77,'protest').hold(4.51,'point').hold(3.74,'shrug')
        path.hold(5.13,'negotiate').hold(4.39,'scan').hold(2.45,'protest')
        path.hold(2.92,'point').hold(3.9,'chat').hold(2.62,'relief')
      }else if(receive==='inspection'){
        path.hold(4.54,'scan').hold(3.23,'show').hold(3.1,'chat')
      }else path.hold(2.33,'shrug')
      path.until(drop-arrive-3.71,'idle')
      path.hold(1.84,'salute')
      look()
    }
  }
  const jobs=['scan','point','inspect','scan','idle','inspect','scan','stretch','inspect','chat']
  let j=seed%jobs.length
  while(path.at<period-23){
    const choice=jobs[j++%jobs.length]
    path.hold(min(period-22-path.at,2.72+(seed+j*13)%33*.116),choice)
    if(j%12===1&&period-path.at>42){
      walk(away)
      face(base.yaw+halfSign+s*(load?.46:-.46)*sign)
      path.hold(4.32,'scan')
      path.hold(2.67,'point')
      path.hold(4.71,'camera')
      walk(desk)
      look()
    }
  }
  path.until(period-10.1,'inspect')
  path.until(period-5.76,'scan')
  walk(home)
  face(heading)
  path.until(period,'idle')
  const stride={travel:0}
  return (p,age)=>{
    path.pose(age,p)
    p.time=p.seconds
    p.lift=false
    p.left=p.right=null
    p.grip=0
    if(age<.62||period-age<.8){
      p.action='push'
      p.from=null
      p.speed=0
      p.lift=true
      p.grip=1-ease(min(age/.62,(period-age)/.8))
    }
    for(const q of turns)if(age>=q.at&&age<q.at+q.d){
      stride.progress=(age-q.at)/q.d
      stride.angle=q.turn
      p.turnStep=stride
      p.yaw=q.yaw+q.turn*ease(stride.progress)
      break
    }
  }
}

export function liftMotion(order,crew){
  const {seed,from,to,loadAt,depart,arrive,leave,returned,sa,sb,hire,trail,out,home}=order
  const who=order.who??liftCrew(seed,crew)
  const a=turn(from.pad,sa,false,hire),b=turn(from.pad,sa,true,hire)
  const rollout=drive(a,trail),park=drive(b,trail)
  const bedPose={},left={},right={},driver={...who}
  const steps=loadAt+(hire?22.5:18.04)
  const end=returned+(hire?22.35:19.71)
  const atSource=inventory(from.pad,sa,true,seed,trail,depart-steps,order)
  const atDest=inventory(to.pad,sb,false,seed>>>3,trail,leave-arrive,order)
  const unloading=side(to.pad.base,to.pad.s,trolleyLane,sb*loadingMark)
  const approach=to.pad.base.yaw+(sb>0?PI:0)
  const rescue=out.impact&&rescueMotion(order,bed)
  const partner=rescue&&liftCompanion(order,rescue.flank)
  function at(t){
    const cart=bedPose
    cart.bank=0
    cart.loose=null
    resetGrip(driver)
    cart.road=null
    let apron
    if(t<depart){
      rollout.pose(cart,t-loadAt-3.4,steps-loadAt-3.4,1.61)
      if(!hire)apron=from.pad
    }else if(t<leave){
      out.pose(cart,t)
    }else if(t<leave+6.4){
      // Steer around the outside of the loading lane, clear of the ramp.
      turnLift(cart,unloading,approach,to.pad.s*sb,trail,t-leave,6.4)
    }else if(t<returned){
      home.pose(cart,t)
      cart.distance+=PI*trail
    }else{
      park.pose(cart,t-returned,end-returned-1.93,1.6)
      cart.distance+=PI*trail+home.feet
      if(!hire)apron=from.pad
    }
    const custom=rescue?.move(cart,t)
    const c=cos(cart.yaw),s=sin(cart.yaw)
    const p=driver
    p.x=cart.x-trail*s
    p.z=cart.z-trail*c
    p.yaw=cart.yaw
    p.deckRamp=null
    p.y=apron?deck(apron,cart,p):0
    const y=apron?deck(apron,cart,cart):0
    const shift=cart.speed*cart.speed
    const air=.018*sin(t*4.04+seed%93)+.009*sin(t*6.17+seed%9)
    if(!custom){
      cart.y=bed+y+shift*air
      cart.pitch=atan2(p.y-y,trail)+shift*.0054*sin(t*3.03+seed%7)
    }
    const h=cart.y+railHeight*cos(cart.pitch)-handle*sin(cart.pitch)
    const z=handle*cos(cart.pitch)+railHeight*sin(cart.pitch)
    for(let i=0;i<2;i++){
      const hand=i?right:left,x=i?-gripX:gripX
      hand.x=cart.x+c*x+s*z
      hand.y=h
      hand.z=cart.z-s*x+c*z
    }
    p.action='push'
    p.turnStep=null
    p.lift=true
    p.grip=1
    p.road=cart.road
    p.time=t-loadAt
    p.distance=cart.distance
    p.speed=cart.speed
    p.blend=1
    p.from=null
    if(t>=steps&&t<depart)atSource(p,t-steps)
    if(t>=arrive&&t<leave)atDest(p,t-arrive)
    if(p.lift){p.left=left;p.right=right}
    cart.mate=partner?.(cart,t)
    if(custom)rescue.people(cart,p,cart.mate,t)
    // Brake into the stop on the last stride. Both lower-body samples
    // hold the same handle, so easing the legs never releases the lift.
    if(p.lift&&p.action==='push'&&!p.turnStep){
      p.time=t-loadAt
      p.from='push'
      p.fromTime=p.time
      p.blend=ease(p.speed/.64)
    }
    return cart
  }
  return {at,driver,first:loadAt,end,run:out}
}
