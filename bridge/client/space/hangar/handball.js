import {Vector3} from 'three'
import {crowdAnchor} from './crowd.js'
import {clamp,ease} from './choreography.js'

// Metres, seconds. One unchanged velocity under gravity between palms.
// Draw back before the throw. On contact follow the incoming velocity
// down into a soft catch, then settle the hand for the return pass.
const g=9.81
const zero=new Vector3()
function between(a,b,u,out=new Vector3()){
  return out.lerpVectors(a,b,ease(u))
}
function swing(a,b,va,vb,span,t){
  const f=clamp(t/span)
  return between(a,b,f)
    .addScaledVector(va,span*f*(1-f)**2)
    .addScaledVector(vb,-span*f*f*(1-f))
}
function reach(p,x,y,z){
  return new Vector3(x*Math.cos(p.yaw)+z*Math.sin(p.yaw),y,z*Math.cos(p.yaw)-x*Math.sin(p.yaw))
}
function hands(actor){
  const p={...actor,right:null,action:'throw',throw:0}
  const rest=crowdAnchor(p).add(reach(p,0,0,.129))
  const wind=rest.clone().add(reach(p,-.092,-.051,-.237))
  const send=crowdAnchor({...p,throw:.62}).add(reach(p,0,-.207,-.109))
  const take=crowdAnchor({...p,action:'catch',throw:.48}).add(reach(p,-.086,-.029,-.092))
  return {rest,wind,send,take}
}
function match(job){
  const {cast,rounds,tracks}=job
  const handsAt=cast.map((actor,i)=>hands(tracks[i].pose(rounds[0].release,{...actor})))
  let spin=0
  for(const q of rounds){
    const from=handsAt[q.g],to=handsAt[q.h]
    const v=new Vector3().subVectors(to.take,from.send).divideScalar(q.air)
    v.y+=g*q.air*.5
    const incoming=v.clone()
    incoming.y-=g*q.air
    const omega=(q.g?1:-1)*(3.29+.74*v.length())
    const high=from.send.clone().addScaledVector(v,.042)
    const ready=to.take.clone().addScaledVector(incoming,-.025)
    const low=to.take.clone().addScaledVector(incoming,.076)
    Object.assign(q,{from,to,v,incoming,high,ready,low,spin,omega})
    spin+=omega*q.air
  }
  job.axis=cast[0].yaw
}

export function volley(job,t,gear){
  const {rounds,cast}=job
  if(!rounds.length||t<rounds[0].at||t>rounds.at(-1).end)return
  if(job.axis==null)match(job)
  const q=rounds.find(r=>r.end>=t)
  const {from,to,v,incoming,high,ready,low,release,received,span,air}=q
  const giver=cast[q.g],receiver=cast[q.h]
  const a=t-release,b=t-received
  giver.throw=clamp(.62+a/span)
  receiver.throw=clamp(.48+b/span)
  if(a<=.38*span) {
    giver.right=a<-.34?between(from.rest,from.wind,(t-q.at)/(.62*span-.34)):
      a<0?swing(from.wind,from.send,zero,v,.34,a+.34):
      a<.115?swing(from.send,high,v,zero,.115,a):
        between(high,from.rest,(a-.115)/(.38*span-.115))
  }
  if(b>=-.48*span){
    receiver.right=b<-.096?between(to.rest,ready,(b+.48*span)/(.48*span-.096)):
      b<0?swing(ready,to.take,zero,incoming,.096,b+.096):
      b<.19?swing(to.take,low,incoming,zero,.19,b):
        between(low,to.rest,(b-.19)/(.52*span-.19))
  }
  // Keep the stripe at the exact angle at which the catch arrested it.
  // This is the integral of airborne time only, even on a cold seek.
  const dt=Math.min(air,Math.max(a,0))
  const point=new Vector3()
  if(a<=0||b>=0){
    const owner=a<=0?giver:receiver
    // A pause between catches follows the same grasp. Replaying the
    // previous catch's empty-hand animation would pull it out of the palm.
    if(owner.from==='catch')owner.blend=1
    point.copy(owner.right)
    owner.ball=point
  }else{
    point.copy(from.send).addScaledVector(v,dt)
    point.y-=g*dt*dt*.5
  }
  point.y+=.09
  // Follow the arc with the eyes and chin. Ease out of the wind-up
  // and back to level as the ball settles into the waiting hand.
  const follow=ease((a+.21)/.27)*ease((.37-b)/.34)
  for(const p of cast){
    const distance=Math.hypot(point.x-p.x,point.z-p.z)
    p.trackBall=follow*Math.atan2(point.y-p.y-1.52,Math.max(.88,distance))
  }
  point.yaw=job.axis
  gear.ball(point,q.spin+q.omega*dt)
}
