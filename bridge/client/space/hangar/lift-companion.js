import {launchFloor} from './cargo-launch.js'
import {movement,ease} from './choreography.js'
import {offset} from './plan.js'
import {localPoint} from './footways.js'
import {trolleyLane,loadingMark} from './freight-lanes.js'
import {resetGrip} from './lift-recovery.js'

const {PI,abs,max}=Math
const rear=6.58,edge=rear-2.4

// The second member of a bonded freight run boards and leaves the
// same launch as its operator. Even a hired lift has a home. Both
// workers use the ramp when collecting paperwork or returning aboard.
function gangway(job,flank,home){
  const {from:{pad},sa,trail}=job
  const {s,base}=pad
  const lock=offset(base,s*(rear+3.28),0,-s*PI/2)
  const facing=home?-sa:sa
  const start=offset(base,s*trolleyLane+flank*facing,sa*loadingMark-facing*trail,facing<0?PI:0)
  const points=[lock,offset(base,s*rear,0),offset(base,s*edge,0),
    offset(base,3.64*s,sa*2.21),offset(base,s*trolleyLane+flank*facing,sa*3.81),start]
  if(home)points.reverse()
  const [p,...rest]=points
  const line=movement([p.x,p.z,p.yaw])
  for(const q of rest)line.go(q.x,q.z,'walk',1.26)
  line.hold(.68,'idle',home?base.yaw+s*PI/2:start.yaw)
  return {length:line.at,pose(t,p){
    line.pose(t,p)
    const pos=localPoint(base,p),along=pos.x*s-edge
    if(abs(pos.z)<1.23&&along> -1.27){
      p.y=launchFloor(along)
      p.deckRamp={ramp:along,angle:p.yaw-base.yaw-PI*.5*s,surface:launchFloor}
    }
    p.time=p.seconds
  }}
}

function countAtDestination(job,flank){
  const {arrive,leave,to:{pad},sb,trail}=job
  const anchor=offset(pad.base,pad.s*trolleyLane,sb*loadingMark,sb>0?PI:0)
  const p=offset(anchor,flank,-trail)
  const line=movement([p.x,p.z,p.yaw])
  const under=offset(anchor,flank,-3.47)
  const shift=offset(anchor,flank,-5.32)
  const jobs=['inspect','scan','chat','stretch','game','point','scan','inspect','shrug','chat']
  let i=job.seed%jobs.length
  line.go(under.x,under.z)
  line.hold(2.14,'inspect',[anchor.x,anchor.z])
  while(line.at<leave-arrive-22){
    const q=i%3===1&&line.at>job.drop-arrive?shift:under
    line.go(q.x,q.z,'walk')
    line.hold(3.17+(i%5)*1.33,jobs[i++%jobs.length],[anchor.x,anchor.z])
  }
  line.go(under.x,under.z)
  line.until(leave-arrive-2.36,'scan',[anchor.x,anchor.z])
  line.go(p.x,p.z,'walk',1.37)
  line.until(leave-arrive,'idle',p.yaw)
  return line
}

export function liftCompanion(job,flank){
  const {depart,arrive,leave,returned,trail}=job
  const out=gangway(job,flank,false),back=gangway(job,flank,true)
  const count=countAtDestination(job,flank)
  const p={...job.mate}
  const first=depart-out.length,last=returned+back.length
  return (cart,t)=>{
    if(t<first||t>=last)return
    p.lift=p.serving=false
    resetGrip(p)
    p.deckRamp=p.turnStep=p.road=null
    if(t<depart)out.pose(t-first,p)
    else if(t>=returned)back.pose(t-returned,p)
    else if(t>=arrive&&t<leave){
      count.pose(t-arrive,p)
      p.time=p.seconds
    }else{
      Object.assign(p,offset(cart,flank,-trail))
      p.y=0
      p.speed=abs(cart.speed-flank*cart.turn)
      p.time=cart.distance/1.15
      p.distance=cart.distance
      p.action='walk'
      p.from='idle'
      p.fromTime=t-depart
      p.blend=ease(p.speed/.67)
    }
    return p
  }
}
