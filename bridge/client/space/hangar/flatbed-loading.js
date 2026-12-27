import {ease} from './choreography.js'
import {sideSteps} from './tread.js'
import {offset} from './plan.js'
import {localPoint} from './footways.js'
import {enter} from './transfer-party.js'
import {handleCase,releasedCase} from './shift-gear.js'
import {caseSize} from './lift-load.js'
import {bedX} from './road-freight.js'
import {carriage} from './departures.js'

// The painted deck on the stock tow tractor ends at 1.207 m. The road
// surface is 67 mm above the apron. Keep the box on the same contact
// patch as the cab, including the grade at both ends of a flyover.
const {PI,atan2}=Math
const level=.067
// Keep the same outside margin for all sizes. The broad hamper
// sits farther inboard while the porter's boots stay off the road.
const lipOf=job=>1.146-caseSize(job.kind)[2]
const topOf=job=>1.207+caseSize(job.kind)[1]
const reach=3.64,release=reach+2.39
const approach=1.68,stepIn=.788

export function truckParcel(job,t,roads){
  const take=job.pickup.time+release,give=job.drop.time+reach
  if(t<take||t>=give)return
  const {car,truck}=job
  const {x,y,z,c,s,cosine:l,sine:k}=carriage(roads,truck.run-car.offset,car.span??4.82)
  const v=lipOf(job),top=topOf(job)
  const u=bedX*l-top*k
  return {kind:job.kind,x:x+c*u+s*v,y:y+level+top*l+k*bedX,z:z-s*u+c*v,
    yaw:atan2(s,c)+PI,roll:-atan2(k,l)}
}

// These records are sampled by the same crowd pass that fills the
// porters' instance buffers, after the traffic queue has been resolved.
export function loadBeds(traffic,orders,staff,props){
  staff.scheduled({sample(_,t){
    if(!props.gear)return false
    for(const job of orders.waybills(t)){
      const pose=truckParcel(job,t,traffic.roads)
      if(pose&&(!props.eye||props.eye.sample(pose.x,pose.y,pose.z,2)>1.31))
        props.gear.parcel(pose,job.lot)
    }
    return false
  }})
}

// The porter comes down the ramp, waits on the safe side of the kerb
// and only reaches over the bed after the assigned lorry has braked.
export function flatbedCall(ctx,order){
  const {pad,person,rear,hatch,rampPass,connections}=ctx
  const {job,load,stop}=order.part
  const {curb}=stop
  const who=person('hold','porter')
  const wide=who.species==='ktlitan'
  const time=stop.time-stop.w.down
  const p=enter(ctx,who,0,[rear+3.48,0,-PI/2])
  p.path.start.y=.62
  const out=load?'serve':'walk',back=load?'walk':'serve'
  const carry=load?'tray':'idle'
  // Step in for a deeper box. Leave clearance for the vehicle sill
  // and the Ktlitan's forward feet even with the widest hamper.
  const kerb=offset(curb.edge,0,stepIn+(wide?1.92:1.644)-Math.max(0,caseSize(job.kind)[2]-.17))
  const rest=offset(curb.edge,0,lipOf(job),PI)
  rest.y=level+topOf(job)
  const onward=(pt,action)=>{
    const q=localPoint(pad.base,pt)
    p.walk(q.x*pad.s,q.z,action)
  }
  const stock=.5
  p.pause(stock,carry)
  p.walk(rear,0,out,.62)
  p.walk(rear-2.4,0,out,.02)
  p.walk(3.91,0,out)
  onward(curb.exit,out)
  onward(curb.wait,out)
  p.face((curb.edge.yaw+PI-pad.base.yaw)*pad.s,carry)
  const start=time-3.68-p.age
  p.pause(3.73,load?'tray':'inspect')
  onward(kerb,out)
  const hand=time+reach
  p.until(hand-start,carry)
  p.pause(release-reach,'tray')
  // Step back with the case held high. Turning beside the wheel would
  // swing a long load straight through the side of the truck.
  p.pause(approach,load?'idle':'tray')
  onward(curb.wait,back)
  onward(curb.exit,back)
  p.walk(3.91,0,back)
  p.walk(rear-2.4,0,back,.02)
  p.walk(rear,0,back,.62)
  p.walk(rear+3.48,0,back,.62)
  p.pause(stock,load?'idle':'tray')
  const end=p.leave(false,false)+start
  p.trip.at+=start
  p.trip.until+=start
  const pose=p.trip.pose
  p.trip.pose=(out,t)=>pose(out,t-start)
  rampPass(p.trip,false,start,time)
  rampPass(p.trip,true,time,end)
  hatch(start-2.47,start+13.8)
  hatch(end-15.71,end+2.64)
  const forward=hand-approach,backward=time+release
  const steps=sideSteps((foot,t)=>{
    foot.x=0
    foot.z=stepIn*ease((Math.min(t-forward,backward+approach-t)-.253)/(approach-.506))
  },.261)
  p.during(forward,backward+approach,(pose,age)=>{
    const step=pose.turnStep=steps(age)
    pose.x+=step.z*Math.sin(pose.yaw)
    pose.z+=step.z*Math.cos(pose.yaw)
  })
  p.during(load?start:hand,load?time+release:end,(pose,age,kit,gear)=>{
    // Lift on the clear side of the sill and lower only once clear.
    const raised=ease((load?age-forward+1.12:backward+approach+.99-age)/1.04)
    const point=handleCase(pose,rest,age,load?hand:hand-20,load?hand+20:backward,true,job.kind,raised)
    // A short hovering chassis can rise to a high cargo bed. The handles
    // and sealed load stay in deck space while the operator reaches up.
    if(pose.species==='ghost')pose.y+=.173*raised*(pose.parcelGrip??1)
    if(job.kind)point.kind=job.kind
    gear?.parcel(point,job.lot)
  })
  if(load)p.during(time+release,time+release+1.12,releasedCase)
  order.events=[{task:load?'load flatbed':'collect from flatbed',who,start,end,seal:job.lot}]
  connections.push({at:load?hand:start,step:load?start+8.5:end-8.5,board:!load,
    who,lot:job.lot,haul:true,returning:true})
}
