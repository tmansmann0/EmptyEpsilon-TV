import * as T from 'three'
import { classicModel,nextVessel } from '../../classic-model.js'
import { hullSize } from '../../hangars.js'

import { landingGear } from './landing-gear.js'
import { paint,ice,sides,disposeAssembly } from './assembly.js'
import { departures,runout,stopPoint,expressModel } from './turnaround.js'
import { unit } from './parking.js'
import { fittings } from './fittings.js'
import { skidWatch,incidentPose } from './skid-watch.js'
import { skidCrew } from './skid-crew.js'
import {responseHouse} from './response-house.js'
import {medevac} from './skid-emergency.js'
import {skidMotors} from './skid-motors.js'
import {serviceBay} from './service-bay.js'
import { skidEffects } from './skid-effects.js'
import { warpWake } from './warp-wake.js'


const {PI,cos,sin}=Math
const chalk=paint(0xbcc6c3),ochre=paint(0xd99e49)

// Keeper shoes meet ray samples on the mesh. These use unmodified
// resource dimensions, including the longitudinal offset of the pivot.
export function parkedFighter(slot,wake,marks,fixed) {
  const root=new T.Group()
  const model=classicModel(slot)
  const keel=hullSize(slot).keel/unit+1.26
  model.scale.multiplyScalar(1/unit)
  model.position.y=keel
  for(const emitter of model.userData.engineEmitter)emitter.visible=false
  model.userData.ready.then(()=>wake?.())
  marks?.hull(slot,slot.x,.024,slot.z,slot.yaw)
  const points=fixed??[]
  const a=cos(slot.yaw),b=sin(slot.yaw)
  for(const [x,h,z] of fittings[slot.classicModel][1]) {
    const y=keel+h
    if(!fixed)points.push({x,y,z})
    else {
      const p={x:slot.x+x*a+z*b,y,z:slot.z+z*a-x*b,yaw:slot.yaw}
      points.push(p)
      marks?.stamp('plinth',p.x,.023,p.z,slot.yaw,1.74,2.52,.87)
    }
  }
  root.name='Turnaround · '+slot.classicModel
  const gear=fixed?null:landingGear(root,points,wake)
  const feet=gear?.root
  const shoe=new T.Vector3()
  root.add(model)
  return {root,keel,skin:()=>model.children.find(o=>o.isMesh),shoe:()=>feet?.getObjectByName('Stand · Foot'),
    step(pose,marks){
    root.visible=true
    root.position.set(pose.x,pose.y,slot.z+pose.z)
    if(pose.q)root.quaternion.copy(pose.q)
    else root.rotation.set(0,pose.yaw,pose.bank||0,'YXZ')
    marks?.hull(slot,pose.x,.024,slot.z+pose.z,pose.yaw,1,pose.shade)
    if(!feet)return
    feet.visible=pose.gear>.005
    feet.scale.y=pose.gear
    feet.position.y=(1-pose.gear)*keel
    let changed=false
    for(let i=0;i<points.length;i++){
      const foot=points[i],{x,z}=foot
      const bottom=shoe.set(x,0,z).applyQuaternion(root.quaternion).y+pose.y
      const compression=pose.q?Math.max(pose.short?.[i]??-.055,pose.gear===1?-bottom:0):0
      if(Math.abs(compression-(foot.compression||0))>.0001){
        changed=true
        foot.compression=compression
      }
      const broken=!!(pose.broken&(1<<i))
      if(broken!==!!foot.broken){
        changed=true
        foot.broken=broken
      }
      if(!broken&&marks&&bottom<.45&&pose.gear===1){
        const p=shoe.set(x,compression,z).applyQuaternion(root.quaternion).add(root.position)
        marks.stamp('plinth',p.x,.023,p.z,pose.yaw,1.74,2.52,.87*(1-Math.max(0,bottom)/.45))
      }
    }
    if(changed)gear.select(null,true)
    for(const e of model.userData.engineEmitter){
      e.visible=pose.thrust>.02
      e.scale.setScalar(e.userData.baseScale*(.23+.86*pose.thrust))
      e.material.opacity=pose.thrust
    }
  },dispose(){
    model.removeFromParent()
    model.userData.dispose()
    disposeAssembly(root)
  }}
}

function pitch(slot) {
  if(slot.classicModel) {
    const {wing,nose,tail}=hullSize(slot)
    return [wing*2/unit,(nose+tail)/unit]
  }
  if(slot.type==='visitor')return [2*(slot.w-7),2*(slot.d-7)]
  if(slot.type==='taxi')return [6.6,8.23]
  if(slot.type==='ferry')return [40,64]
  if(['race','salvage','freight','repair'].includes(slot.type))return [slot.w*1.85,slot.d*1.84]
  return slot.type==='courier'?[8.1,14.6]:[12.75,12.11]
}

export function hardstand(y,slot) {
  const {x,z,yaw}=slot
  const a=cos(yaw),b=sin(yaw)
  const [w,d]=pitch(slot)
  const margin=w>20?2.48:.89
  const half=w*.5+margin,end=d*.5+margin
  const square=(c,u,v,l,h)=>{
    const p=(s,t)=>[x+(u+s)*a+(v+t)*b,.009,z+(v+t)*a-(u+s)*b]
    y.quad(c,p(-l/2,-h/2),p(-l/2,h/2),p(l/2,-h/2),p(l/2,h/2))
  }
  for(const s of sides){
    square(ochre,s*half,0,.163,2*end)
    square(chalk,s*(half-.38),0,.068,end*1.72)
    for(const t of sides) {
      square(chalk,s*(half*.85),end*t,half*.3,.226)
      square(ochre,s*.35*half,end*t,half*.48,.125)
      for(let j=0;j<4;j++)square(j%3?chalk:ice,s*(half-.655-.327*j),t*(end-.717),.184,.725)

    }
  }
}

// One active apron stand per approach. It follows the
// port's transit policy, including stay and gap. No mission entity is
// spawned, and models only change over beyond the warp point.
export function express(wing,slot,scale,traffic,glow,wake,target,staff,crew) {
  const lane=slot.lane
  const timetable=departures(traffic,slot)
  const lookAhead=nextVessel()
  let turn
  const watch=target&&skidWatch(slot,target,traffic,timetable,crew?.species.length?{crew}:{hands:0})
  const neighbour=target&&parkedFighter(target,wake)
  const rest=target&&{x:target.x,y:0,z:0,yaw:target.yaw,gear:1,thrust:0,shade:1}
  const station=watch&&responseHouse(wing,slot,wake)
  const medics=watch&&slot.z>=260?medevac(wing,slot,wake):undefined
  const motors=watch&&slot.z>=260?skidMotors(wing,slot,wake):undefined
  let effects,bay
  if(watch){
    wing.add(neighbour.root)
    skidCrew(staff,crew,slot,target,traffic,watch)
  }
  const models=new Map()
  const flash=warpWake(wing)
  let ship,stop
  function select(i){
    const classicModel=expressModel(slot,i)
    if(stop?.classicModel===classicModel)return
    if(ship)ship.root.visible=false
    ship=models.get(classicModel)
    const variant={...slot,classicModel}
    if(!ship){
      ship=parkedFighter(variant,wake)
      wing.add(ship.root)
      models.set(classicModel,ship)
    }
    stop=stopPoint(variant,ship.keel)
  }
  return {update(t,marks,gpu=false){
    const event=watch?.read(t)
    const repair=event??watch?.ongoing(t)
    station?.update(repair)
    motors?.update(repair??watch.muster(t))
    medics?.update(repair)
    if(repair?.service&&!bay)bay=serviceBay(wing,slot,wake,gpu)
    bay?.update(repair)
    const order=event??(watch?.closed(t)?undefined:timetable(t))
    flash.root.visible=false
    if(!event){
      neighbour?.step(rest,marks)
      if(repair&&!effects)effects=skidEffects(wing,slot,gpu,wake,station.standby)
      effects?.clear(repair&&repair.age<repair.response.dispatch.finish?repair:null)
    }
    if(!order) {
      if(ship)ship.root.visible=false
      return
    }
    select(order.i)
    if(turn!==order.i){
      turn=order.i
      lookAhead(expressModel(slot,(turn+1)%timetable.schedule.length))
    }
    let pose
    if(event){
      const poses=incidentPose(event,slot,target,stop,scale)
      pose=poses.active
      poses.parked.z+=slot.z-target.z
      neighbour.step(poses.parked,marks)
      if(!effects)effects=skidEffects(wing,slot,gpu,wake,station.standby)
      effects.update(event,ship,neighbour,pose)
    }else pose=runout(stop,order.age,order.outbound,scale,lane)
    ship.step(pose,marks)
    flash.update(pose.warpTime,pose.x,pose.y+ship.keel,-486,ship.root.position.z,134)
    return pose.gate
  },dispose(){
    lookAhead()
    station?.dispose()
    motors?.dispose()
    medics?.dispose()
    bay?.dispose()
    effects?.dispose()
    for(const craft of models.values())craft.dispose()
    neighbour?.dispose()
    flash.dispose()
  }}
}
