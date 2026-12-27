import * as T from 'three'
import {raceBy} from '../../peoples/catalog.js'
import {seedOf} from '../../hangar-traffic.js'
import {accessLift} from './skid-clearance.js'
import {dutyPose,endShift} from './skid-shift.js'
import {complete} from './skid-work.js'
import {escapeSteps,witnessPose} from './skid-evade.js'
import {hiveTransfer,hiveRig} from './hive-transport.js'
import {patientTransfer,transferRig} from './incident-transfer.js'
import {dock,flightLeg,sortie} from './response-station.js'
import {ease} from './choreography.js'
import {mountHull} from './fleet-model.js'
import {signals} from './breakdown-signals.js'
import {disposeAssembly} from './assembly.js'

const {min,max,cos,sin,PI,atan2}=Math
const V=T.Vector3,axis=new V(0,1,0)
const height=({seed,species})=>{
  const code=(seed&0x7fffffff)||2147483647
  const f=((Math.imul(code^(code>>>13),0x6d2b79f5)>>>0)+.5)/4294967296
  return (raceBy(species)?.fullBody.scale??1)*(.895+.21*f)
}
const patientFits=['human','osari','kraylor','exuari','skandar']
// Ktlitans use the low powered cradle, including an autonomous
// recovery when the only available escort is another Ktlitan.
export const crossingCrew=crew=>!crew||crew.species?.some(s=>s==='ktlitan'||patientFits.includes(s))
function roster(slot,crew,key=0){
  const people=crew?.species??['human','osari']
  const pool=people.filter(s=>patientFits.includes(s))
  const hive=people.includes('ktlitan')
  const med=pool.filter(s=>s==='human'||s==='osari')
  return Array.from({length:12},(_,i)=>{
    const options=i>=4&&med.length?med:pool.length?pool:people
    const seed=seedOf(slot.seed,'apron emergency',i)
    const useCradle=hive&&(!pool.length||i<4&&(key+i)%(pool.length+1)===pool.length)
    const species=useCradle?'ktlitan':options[seed%options.length]
    return {species,seed,faction:crew?.faction??'independent',role:i<4?'inspect':'help',
      outfit:'uniform',form:'full'}
  })
}

export function apronIdentity(slot,crew,index){
  const pool=crew?.species?.length?crew.species:['human']
  const seed=seedOf(slot.seed,'apron',index)
  // Keep the lift and the relief position staffed by workers who can
  // board the basket, use both hands and fit a split litter.
  const available=index===6||index===5?pool.filter(k=>patientFits.includes(k)):pool
  const chosen=pool[seed%pool.length]
  return {species:available.includes(chosen)||!available.length?chosen:available[seed%available.length],
    faction:crew?.faction??'independent',seed,form:'full',role:index<5?'guide':'inspect'}
}

// A later accident at the workshop can call back the same team after
// they have returned. The port, walk, stretcher and patient clock are
// shared with runway injuries. All times here use the incident clock.
export function workshopCall(site,crew,station,leave,failure){
  const {end,impact}=failure.worker
  const p=site.point(end.x,0,end.z)
  const yaw=site.yaw+end.yaw
  const w={kind:'stretcher',side:-site.direction,p,route:{yaw,length:9.1,dir:new V(sin(yaw),0,cos(yaw))}}
  const medics=roster(site.slot,crew).slice(4,6)
  const patient=apronIdentity(site.slot,crew,6)
  const at=failure.at+leave+impact+1.08
  // Reuse the first ambulance. The launch is always after the earlier
  // casualties were evacuated and before the lift can be worked on.
  return medicalCall(w,patient,medics,station,0,at,0)
}

function medicalCall(w,patient,medics,station,i,requested,earliest){
  const {length,dir,yaw}=w.route
  const id=dock.medic+i
  const landing=w.p.clone().setY(0).addScaledVector(dir,length)
  const options={fast:true,height:.05,heading:yaw,clearance:18*i}
  // The aft sill is the origin at the landing. The craft occupies
  // seven metres in front of it. Stow it tail-first in the recess.
  const garage={...station,home:(id,h)=>station.home(id,h).addScaledVector(station.inboard,-3.05)}
  const outbound=flightLeg(garage,id,landing,options)
  const touchdown=max(requested+outbound.duration,earliest)
  const make=patient.species==='ktlitan'?hiveTransfer:patientTransfer
  const transfer=make({at:touchdown+2.87,length,kind:w.kind,side:w.side,row:w.row,medics,narrow:w.route.narrow,
    patientSpecies:patient.species,patientScale:height(patient),medicScales:medics.map(height)})
  const route=sortie(garage,id,touchdown,landing,transfer.finish+2.93,landing,options)
  const call={patient,medics,transfer,route,landing,w,id}
  call.at=t=>{
    if(t===call.last)return call.pose
    call.last=t
    return call.pose=transfer.sample(min(transfer.finish,max(t,transfer.at)))
  }
  w.call=call
  return call
}

// No animation roll decides who gets hurt. The traffic simulation
// supplies impacts, response times and the unobstructed routes.
export function emergencyPlan(e,slot,target,options){
  return complete(emergencySteps(e,slot,target,options))
}

export function* emergencySteps(e,slot,target,options={}){
  const r=e.response
  e.roadClear=max(13.4,e.solve.duration+3.41)
  e.emergency=undefined
  if(!e.initial.crossing||options.hands===0||!crossingCrew(options.crew))return
  const rosterAt=roster(slot,options.crew,e.key)
  const scene=yield* escapeSteps(e,slot,target,rosterAt)
  const patients=scene.patients=[],station=r.station
  yield
  const lift=accessLift(e,scene,target)
  const blocked=scene.injured.some(w=>w.route.afterHoist)
  for(const [i,w] of scene.injured.entries()){
    const patient=rosterAt[w.index]
    const medics=rosterAt.slice(w.index*2+4,w.index*2+6)
    if(!w.route.clear||w.route.lift&&!lift)continue
    const road=w.route.afterHoist?e.roadClear+24.21:0
    const clear=lift?max(road,lift.ready+1.76):road
    const next=w.route.serial?max(0,...patients.map(p=>p.route.end+5.41)):0
    const call=medicalCall(w,patient,medics,station,i,w.fall.at+1.51+i*3.66,max(clear,next))
    const {route}=call
    patients.push(call)
    if(!blocked)e.roadClear=max(e.roadClear,route.end+1.94)
    r.ready=max(r.ready,route.end+5)
  }
  if(e.solve.traffic?.cars.length)r.ready=max(r.ready,e.roadClear+24.4)
  scene.endOfAid=max(scene.end,...patients.map(p=>p.route.end))
  if(lift){
    lift.finish(scene.endOfAid)
    scene.lift=lift
    r.ready=max(r.ready,lift.end+1.75)
  }
  endShift(e,scene)
  e.emergency=scene
  return scene
}

function relative(p,w,slot,record,id){
  const {yaw}=w.route
  const x=slot.x+w.p.x+p.x*cos(yaw)+p.z*sin(yaw)
  const z=slot.z+w.p.z+p.z*cos(yaw)-p.x*sin(yaw)
  return Object.assign(record,id,{from:null,blend:1},p,{x,z,yaw:p.yaw+yaw,visible:true})
}

export function emergencyCrew(slot,crew,initialKey=0){
  if(slot.z<260||!crew?.species.length||!crossingCrew(crew))return []
  let key,team
  return roster(slot,crew,initialKey).map((base,index)=>({identity:base,sample(p,e){
    const scene=e?.emergency
    const rescue=e?.service?.proof?.call
    const service=rescue&&e.age>=rescue.route.launch&&index>=4&&index<6
    if(!scene&&!service&&!(e?.age<0&&index<4))return false
    if(!team||e.key!==key)team=roster(slot,crew,key=e.key)
    const identity=team[index]
    const t=e.age,medic=index>=4
    const i=medic?(index-4)>>1:index,w=service?rescue.w:scene?.workers[i],call=w?.call
    p.incident=p.service=p.turnStep=p.left=p.right=p.rescue=null
    p.fromTime=0
    if(medic){
      if(!call||t<call.route.at+.25||t>call.route.end-.25)return false
      const actor=call.at(t).medics[(index-4)%2]
      return actor?relative(actor,w,slot,p,identity):false
    }
    if(call&&t>=call.transfer.at){
      if(t>call.route.end-.25)return false
      return relative(call.at(t).patient,w,slot,p,identity)
    }
    const duty=dutyPose(e,i)
    if(duty===false)return false
    const sample=duty??witnessPose(scene,w,t)
    return Object.assign(p,identity,sample,{x:slot.x+sample.x,z:slot.z+sample.z})
  }}))
}

const red=new T.Color(0xff632d),cold=new T.Color(0xb0eeff)
const green=new T.Color(0x65ffbb),blue=new T.Color(0x3a92ff)

export function medevac(parent,slot,wake){
  const root=new T.Group()
  root.name='Station medical response'
  parent.add(root)
  root.position.set(slot.x,0,slot.z)
  const body=new T.Group(),template=new T.Group()
  root.add(template)
  let loaded=false
  const pool=[]
  function make(){
    const craft=new T.Group(),floor=new T.Group()
    const glows=signals(craft,'Medical beacons',true,920)
    const shadow=new T.Mesh(new T.CircleGeometry(1,20),new T.MeshBasicMaterial({
      transparent:true,opacity:.48,color:0x040a10,depthWrite:false
    }))
    shadow.rotation.x=-PI/2
    shadow.scale.set(2.4,4.13,1)
    root.add(craft,floor,shadow)
    const row={craft,floor,glows,shadow}
    pool.push(row)
    return row
  }
  function update(e){
    for(const row of pool)row.craft.visible=row.floor.visible=row.shadow.visible=false
    const rescue=e?.service?.proof?.call
    const jobs=rescue&&e.age>=rescue.route.launch?[rescue]:e?.emergency?.patients
    if(!jobs?.length)return
    if(!loaded){
      loaded=mountHull(template,'apron-jacks',model=>{
        const item=model.getObjectByName('Medic'),door=model.getObjectByName('MedicDoor')
        for(const o of [item,door]){
          const copy=new T.Mesh(o.geometry,o.material)
          copy.name=o.name
          copy.castShadow=copy.receiveShadow=true
          body.add(copy)
        }
        model.removeFromParent()
        wake?.()
      })
    }
    for(const [i,j] of jobs.entries()){
      const row=pool[i]??make(),{craft,floor,glows,shadow}=row
      const {w,transfer,landing,route}=j
      const t=e.age
      const leg=route.sample(t)
      if(!row.door&&body.children.length){
        const model=body.clone()
        row.door=model.getObjectByName('MedicDoor')
        craft.add(model)
      }
      craft.visible=true
      const yaw=leg?.yaw??w.route.yaw
      craft.rotation.y=yaw
      craft.position.copy(leg?.p??landing)
      const opened=ease((t-route.at-.41)/1.98)*ease((route.end-t-.41)/1.98)
      if(row.door){
        row.door.position.set(0,.026+opened*2.53,-.064)
        row.door.scale.y=2.54*max(.001,1-opened)
      }
      const h=craft.position.y
      if(h<8){
        shadow.visible=true
        shadow.position.set(0,0,3.37).applyAxisAngle(axis,yaw).add(craft.position).setY(.034)
        shadow.material.opacity=.49*(1-ease(h/8))
      }
      glows.begin()
      for(const side of [-1,1]){
        const phase=(t*2.14+(side>0?.5:0))%1
        const show=t>route.launch+.35&&t<route.finish-.33
        if(show){
          glows.flare(side*1.327,2.699,.077,0,0,-1,.48,side>0?blue:red,phase<.38?2.31:.22)
          glows.flare(side*1.327,2.91,.401,0,1,0,.42,side>0?blue:red,phase<.38?1.55:.11)
        }
        glows.flare(side*1.344,1.428,-.076,0,0,-1,.117,green,opened*.96)
        if(leg?.active)for(const z of [1.04,4.964]){
          glows.jet(side*1.799,.072,z,0,-1,0,min(1.46,h),.31,cold,leg.active*.7)
        }
      }
      glows.finish()
      floor.visible=t>=route.at+.25&&t<=route.end-.25
      if(!floor.visible)continue
      floor.position.copy(w.p).setY(0)
      floor.rotation.y=w.route.yaw
      const sample=w.kind==='stretcher'?j.at(t):null
      if(sample?.skid)row.skate??=hiveRig(floor,wake)
      if(sample?.litter)row.rig??=transferRig(floor,wake)
      row.skate?.update(sample)
      row.rig?.update(sample)
    }
  }
  return {root,update,dispose(){for(const r of pool){r.rig?.dispose();r.skate?.dispose()}disposeAssembly(root)}}
}
