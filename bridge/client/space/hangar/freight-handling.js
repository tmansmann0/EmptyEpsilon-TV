import {handleCase,releasedCase} from './shift-gear.js'
import {enter} from './transfer-party.js'
import {trolleyLane,loadingMark} from './freight-lanes.js'
import {bed} from './hover-lift.js'
import {cargoList,rollerX,rollerLift} from './lift-load.js'
export {cargoList,rollerX,rollerLift} from './lift-load.js'

const {PI,sin,cos}=Math
const half=PI*.5

// Same stowage coordinates on the road, at the stand and in the hands
// of either team. The porters own both short handle-release intervals.
export function stowedCargo(job,cargo,cart,t,gear){
  const a=cos(cart.yaw),b=sin(cart.yaw),c=cos(cart.pitch),s=sin(cart.pitch)
  for(const item of cargo){
    if(t<item.take+2.39||t>=item.give)continue
    const spilled=cart.loose?.get(item.lot)
    if(spilled){gear.parcel(spilled,item.lot);continue}
    const x=rollerX(job,item,t)
    const h=item.size[1]+rollerLift(job,item,t),z=c*item.z+s*h
    const face=job.sa*job.from.pad.s*(t>=item.reset&&item.reverse?-1:1)
    gear.parcel({kind:item.kind,x:cart.x+x*a+z*b,y:cart.y+c*h-s*item.z,
      z:cart.z+z*a-x*b,yaw:cart.yaw-half*face,roll:-cart.pitch*face},item.lot)
  }
}

export function handleFreight(ctx,order){
  const {pad,world,person,rear,hatch,rampPass,connections}=ctx
  const {job,load}=order.part
  const {count,seed}=job
  const sign=load?job.sa:job.sb
  const list=cargoList(job)
  // Give the driver and loaders distinct silhouettes when the local
  // roster permits it. On a single-species station they keep their seeds.
  const team=[]
  function assign(key){
    let member=person(key,'porter')
    for(const other of ['deck hand','cargo chief','relief loader']){
      if(member.species!==job.who.species&&!team.some(p=>p.species===member.species))break
      const q=person(other,'porter')
      if(q.species!==job.who.species&&!team.some(p=>p.species===q.species))member=q
    }
    team.push(member)
  }
  assign('hold')
  if(count>2&&(seed&2))assign('second loader')
  const offset=load?job.from.down:job.to.down
  order.events=[]
  order.team=team
  if(load&&job.hire)equipment(ctx,order,false)
  if(!load&&job.receive!=='signed')receipt(ctx,order)
  const first=load?(job.loadAt-offset+(job.hire?19.7:0)):job.drop-offset+7.3
  hatch(first,order.end-(load?(job.mate?2.3:9.3):7))
  for(const [index,box] of list.entries()){
    const who=team[index%team.length]
    const wide=who.species==='ktlitan'
    const p=enter(ctx,who,0,[rear+3.48,0,-half])
    p.path.start.y=.62
    const z=sign*(loadingMark+(load?1:-1)*box.z)
    // Keep the same marked side of the chest facing out while it
    // changes hands. A porter at the other rail sees the reverse.
    const face=job.sa*job.from.pad.s*(box.reverse?-1:1)
    const reverse=!load&&face!==-job.sb*job.to.pad.s
    const rest=world(trolleyLane+box.rail,z,reverse?half:-half,bed+box.size[1])
    const aisle=trolleyLane+(wide?1.012:.769)
    const corner=3.672
    const out=load?'serve':'walk',back=load?'walk':'serve'
    p.pause(.456,load?'tray':'idle')
    p.walk(rear,0,out,.62)
    p.walk(rear-2.4,0,out,.02)
    p.walk(corner,0,out)
    p.walk(corner,sign*2.039,out)
    p.walk(aisle,sign*3.916,out)
    p.walk(aisle,z,out)
    p.face(-half,load?'tray':'idle')
    const time=(load?box.take:box.give)-offset
    const start=time-p.age
    p.pause(2.39,'tray')
    p.walk(aisle,sign*3.916,back)
    p.walk(corner,sign*2.039,back)
    p.walk(corner,0,back)
    p.walk(rear-2.4,0,back,.02)
    p.walk(rear,0,back,.62)
    p.walk(rear+3.48,0,back,.62)
    p.pause(.324,load?'idle':'tray')
    const end=p.leave(false,false)+start
    // Align the whole excursion with the moving roller, independent of
    // body type, stance width, and how long it takes to walk the route.
    p.trip.at+=start
    p.trip.until+=start
    const pose=p.trip.pose
    p.trip.pose=(out,t)=>pose(out,t-start)
    rampPass(p.trip,false,start,time)
    rampPass(p.trip,true,time,end)
    const carried=load?start:time
    const clear=load?time+2.39:end
    p.during(carried,clear,(pose,now,kit,gear)=>{
      const point=handleCase(pose,rest,now,load?time:time-20,load?time+20:time+2.39,true,box.kind)
      if(reverse&&point!==rest)point.yaw+=PI
      if(box.kind)point.kind=box.kind
      gear?.parcel(point,box.lot)
    })
    if(load)p.during(clear,clear+1.12,releasedCase)
    order.events.push({task:load?'load lift':'receive shipment',start,end,seal:box.lot,who})
    connections.push({at:load?time:start,step:load?start+8.5:time+6.2,
      board:!load,who,lot:box.lot,haul:true,returning:true})
  }
}

// The driver belongs to the sending launch. A hire includes two walks
// on foot between that ramp and the shared service bay. Only an owned
// vehicle ever crosses the sill of a launch.
export function equipment(ctx,order,returning){
  const {rear,hatch,rampPass}=ctx
  const {job}=order.part
  const {start,end}=order
  const who=job.who
  order.events??=[]
  if(job.mate&&returning)hatch(start-.5,start+14)
  if(!job.hire){
    hatch(start,end)
    order.events.push({task:'stow aboard',who,start,end})
    return
  }
  const at=start+(returning?25.22:2.2)
  const origin=returning?[0,-12.84,0]:[rear+3.48,0,-half]
  const p=enter(ctx,who,at,origin)
  if(returning){
    p.walk(0,-8.05)
    p.walk(3.91,-8.05)
    p.walk(3.91,0)
    p.walk(rear-2.4,0,'walk',.02)
    p.walk(rear,0,'walk',.62)
    p.walk(rear+3.48,0,'walk',.62)
    hatch(start+34,end)
  }else{
    p.path.start.y=.62
    p.walk(rear,0,'walk',.62)
    p.walk(rear-2.4,0,'walk',.02)
    p.walk(3.91,0)
    p.walk(3.91,-8.05)
    p.walk(1.49,-8.05)
    p.face(PI)
    p.pause(3.29,'scan')
    p.walk(0,-8.05)
    p.walk(0,-12.84)
    p.until(start+35,'idle')
    hatch(start,start+14)
  }
  const clear=p.leave(false,false)
  rampPass(p.trip,returning,at,clear)
  order.events.push({task:returning?'return hire':'collect hire',who,start:at,end:clear})
}

// The consignee comes down a different ramp, meets the driver beyond
// the controls, signs off the load and clears the route for the loaders.
function receipt(ctx,order){
  const {rear,person,hatch,rampPass}=ctx
  const {job}=order.part
  const {sb,receive,delay}=job
  const who=person('receiving','attendant')
  const t=order.start+(receive==='late'?delay-18:13)
  const drop=order.start+delay
  const p=enter(ctx,who,0,[rear+3.48,0,-half])
  p.path.start.y=.62
  function ramp(inward){
    if(inward){
      p.walk(rear,0,'walk',.62)
      p.walk(rear+3.48,0,'walk',.62)
    }else{
      p.walk(rear,0,'walk',.62)
      p.walk(rear-2.4,0,'walk',.02)
    }
  }
  ramp(false)
  p.walk(5.64,sb*3.75)
  p.walk(5.64,sb*9.56)
  p.walk(3.66,sb*9.56)
  p.face(Math.atan2(-1.54,sb*(loadingMark+job.trail-9.56)))
  const start=Math.max(order.start+1.8,t-p.age)
  p.pause(2.3,'greet')
  p.pause(4.54,receive==='late'?'shrug':'inspect')
  if(receive==='dispute'){
    p.pause(3.69,'negotiate')
    p.pause(4.2,'protest')
    p.pause(4.22,'scan')
    p.pause(3.18,'point')
    p.pause(3.98,'shrug')
    p.pause(4.33,'chat')
    p.pause(4.5,'scan')
    p.pause(3.52,'show')
  }else if(receive==='inspection'){
    p.pause(3.53,'scan')
    p.pause(2.37,'point')
  }
  p.until(drop-start-4.54,'inspect')
  p.pause(2.61,'salute')
  p.walk(5.64,sb*9.56)
  p.walk(5.64,sb*3.75)
  p.walk(rear-2.4,0,'walk',.02)
  ramp(true)
  const end=p.leave(false,false)+start
  p.trip.at+=start
  p.trip.until+=start
  const pose=p.trip.pose
  p.trip.pose=(out,t)=>pose(out,t-start)
  rampPass(p.trip,false,start,start+7.3)
  rampPass(p.trip,true,end-8.23,end)
  hatch(start-1.8,end+.55)
  order.events.push({task:receive,who,start,end})
}
