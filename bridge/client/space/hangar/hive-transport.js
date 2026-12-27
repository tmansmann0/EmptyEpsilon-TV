import * as T from 'three'
import {ease,mix} from './choreography.js'
import {responseFloor as ramp} from './incident-contact.js'
import {route,trip} from './incident-transfer.js'
import {mountHull,releaseHulls} from './fleet-model.js'

const {min,max,sin,cos,atan2,asin,PI}=Math
const sweep=(t,a,b)=>ease((t-a)/(b-a))
const axis=[-1,1],track=.95,wheel=.044
// The legs keep the full lengths of the standing rig. Each tarsus
// has a separate channel. The hard abdomen and forebody have different
// clearance, even with the same hip height. Dimensions before stature.
export const restHeight=.578
export const footholds=[[.714,.733],[.98,.252],[.998,-1.094],[.759,-1.493]]
const spineOffset=.391
const bolsters=[[.009,.183],[-.415,.273]]
export function patientLeg(row,side,state){
  return row===state.row&&side===state.side
}

// Work in the frame of the power skate, including its pitch on the ramp.
// All support interfaces and the patient use the same two axle heights.
function baseAt(z,length){
  const back=ramp(z-track-length),front=ramp(z+track-length)
  return {z,y:(back+front)/2,pitch:-asin((front-back)/(2*track))}
}

function attendant(points,at,from,to,length,gait){
  return route(at,points,from,to,length,gait)
}
function stand(x,z,yaw,t,action='scan'){
  return {x,z,y:0,yaw,time:t,action,visible:true}
}

// A split scoop cannot close through eight shins. A low undercarriage
// comes down the centre instead. The injured leg stays unloaded on the
// way out, or gets its own higher rest when the worker cannot walk.
export function hiveTransfer({at,length,kind,side,patientScale:k,row=0,medics,narrow=false}){
  const ride=kind==='stretcher',s=side<0?-1:1
  const single=medics[0].species==='ktlitan'
  const team=medics.slice(0,narrow?0:ride&&!single?2:1).map((m,i)=>{
    const sign=i?-s:s
    const x=sign*(single?2.11:1.57),z=i?.92:.177
    const face=atan2(-x,-z)
    // Get clear of the aisle before the skate emerges.
    const approach=attendant([[sign*(single?0:.47),length+.77],
      [sign*(single?0:.47),length-1.67],[x,3.28],[x,z]],at+i*.35,PI,face,length,'hurry')
    return {x,z,face,approach,sign}
  })
  const aid=max(at+length/1.42,...team.map(u=>u.approach.stop))
  const park=-spineOffset*k
  const skate=trip(at+3.82,length+2.76-park,1.39,.78)
  const deploy=max(aid+4.29,skate.stop+.33)
  const seated=deploy+3.74,lift=ride?seated+.52:aid+3.61
  for(const [i,c] of team.entries()){
    c.place=i?1.7:single?-2.53:-2.09
    const away=ride?lift-.37:aid+2.69
    c.way=attendant([[c.x,c.z],[c.x,c.place*.72],[c.x*.64,c.place],[0,c.place]],
      away,c.face,0,length,'walk')
  }
  const carry=max(...team.map(c=>c.way.stop),lift+(ride?2.91:4.08))+.47
  const speed=ride?.94:.534
  const drive=trip(carry,length+(single?3.91:3.43),speed,.78)
  const board=carry+length/speed+.39
  const finish=drive.stop+(ride?2.75:1.27)

  function escort(c,t,d){
    if(t<c.approach.stop)return c.approach.sample(t)
    if(t<c.way.start){
      const p=stand(c.x,c.z,c.face,t-c.approach.stop)
      p.from='idle'
      p.blend=sweep(t,c.approach.stop,c.approach.stop+.4)*(1-sweep(t,c.way.start-.37,c.way.start))
      return p
    }
    if(t<c.way.stop)return c.way.sample(t)
    const z=d+c.place,h=z-length
    const p=stand(0,z,0,d/(ride?1.15:.72),ride?'walk':'stroll')
    p.y=ramp(h)
    p.from='idle'
    p.blend=sweep(t,carry,carry+.45)*(1-sweep(t,drive.stop-.46,drive.stop))
    if(p.blend===0){p.action='idle';p.time=t;p.blend=1}
    if(h>-1.42&&h<2.6)p.incident={mode:'ramp',ramp:h,angle:0}
    return p
  }
  function sample(t){
    const d=drive.travel(t)
    const incident={mode:'hive',side:s,row,phase:1,load:0,raised:0,steps:0,travel:d,ride,clock:t}
    const patient={x:0,y:0,z:d,yaw:0,time:t,action:'idle',incident}
    const pair=team.map(c=>escort(c,t,d))
    if(!ride){
      incident.stand=sweep(t,lift,lift+3.88)
      incident.steps=sweep(t,carry,carry+.82)*(1-sweep(t,drive.stop-.94,drive.stop))
      incident.ramp=d-length
      patient.y=ramp(d-length)
      return {patient,medics:pair}
    }
    const frame=baseAt(length+2.76-skate.travel(t)+d,length)
    const up=sweep(t,lift,lift+2.77),down=sweep(t,drive.stop+.36,drive.stop+2.19)
    // Pump up under the abdomen before committing the load to the drive.
    const load=sweep(t,seated-1.29,seated)
    const raise=.192*up-.096*down
    const pitch=frame.pitch
    const z=spineOffset*k
    if(t>=deploy){
      patient.y=frame.y+raise*cos(pitch)-z*sin(pitch)
      patient.z=frame.z+z*cos(pitch)+raise*sin(pitch)
      incident.pitch=pitch
    }
    // Travel the supports in sequence. A foot lifts first, then its
    // slide passes underneath, then the weight settles into the cup.
    const legs=[]
    for(const sign of axis)for(let i=0;i<4;i++){
      const [x,z]=footholds[i],hurt=patientLeg(i,sign,incident)
      const t0=deploy+(i%2)*.53+(sign===s?.24:0)
      const extended=sweep(t,t0+.27,t0+1.61)
      const lifted=sweep(t,t0,t0+.87)
      const lower=sweep(t,t0+1.62,t0+2.32)
      const foot=.072+(hurt?.095:0)
      const high=hurt?.171:0
      const height=mix(high,foot,lower)+(.022+foot-high)*lifted*(1-lower)
      legs.push({sign,i,z:(z+spineOffset)*k,target:x*k,extended,
        sole:height+.119*up-.064*down,shoe:.064+(foot-.064)*lower+.119*up-.064*down})
    }
    incident.legs=legs
    incident.raised=raise
    incident.load=load
    const skid={...frame,legs,k,raise,load,travel:d-skate.travel(t),visible:t>=at}
    return {patient,medics:pair,skid}
  }
  return {at,aid,lift,carry,board,finish,deploy:ride?deploy:undefined,seated:ride?seated:undefined,sample}
}

// Shared parts from the medical kit, all pivots in metres. The caster
// bearings set the pitch, so neither axle disappears into the ramp.
export function hiveParts(skid,put){
  const {k,legs,raise,load,travel}=skid
  put('HiveSkate',0,0,0)
  for(const a of axis)for(const b of axis)
    put('ScoopCaster',a*.225,.044,b*track,1,1,1,travel/wheel)
  for(const [z,drop] of bolsters){
    const top=mix(.158,(restHeight-drop)*k,load)+raise
    const p=(z+spineOffset)*k
    put('HiveJack',0,.1,p,1,top-.14,1)
    put('HivePad',0,top,p,k,1,k)
  }
  for(const {sign,z,target,extended,shoe} of legs){
    const x=mix(.164,target,extended)
    const lift=shoe-.024
    put('HiveJack',sign*.14,.024,z,.46,lift-.024,.46)
    put('HiveSlide',sign*.139,lift,z,x-.139,1,1,0,sign<0?PI:0)
    put('HiveShoe',sign*x,shoe,z)
  }
}

const slots={HiveSkate:1,ScoopCaster:4,HiveJack:10,HivePad:2,HiveSlide:8,HiveShoe:8}
export function hiveRig(parent,wake){
  const root=new T.Group(),parts={},form=new T.Object3D()
  root.name='Ktlitan medical cradle'
  root.visible=false
  parent.add(root)
  let frame
  function put(name,x,y,z,w=1,h=1,d=1,pitch=0,yaw=0){
    const mesh=parts[name]
    form.position.set(x,y,z)
    form.rotation.set(pitch,yaw,0)
    form.scale.set(w,h,d)
    form.updateMatrix()
    mesh.setMatrixAt(mesh.count++,form.matrix)
  }
  function draw(){
    root.visible=!!frame?.visible
    if(!root.visible||!parts.HiveSkate)return
    root.position.set(0,frame.y,frame.z)
    root.rotation.x=frame.pitch
    for(const name in parts)parts[name].count=0
    hiveParts(frame,put)
    for(const name in parts)parts[name].instanceMatrix.needsUpdate=true
  }
  const ready=mountHull(root,'apron-jacks',model=>{
    for(const [name,count] of Object.entries(slots)){
      const src=model.getObjectByName(name)
      const mesh=new T.InstancedMesh(src.geometry,src.material,count)
      mesh.name='Support · '+name
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.frustumCulled=false
      mesh.receiveShadow=mesh.castShadow=true
      mesh.count=0
      parts[name]=mesh
      root.add(mesh)
    }
    model.removeFromParent()
    draw()
    wake?.()
  })
  return {ready,update(sample){frame=sample?.skid;draw()},dispose(){
    root.removeFromParent()
    releaseHulls(root)
    for(const mesh of Object.values(parts))mesh.dispose()
  }}
}
