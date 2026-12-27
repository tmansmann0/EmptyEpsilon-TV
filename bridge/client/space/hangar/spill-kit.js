import * as T from 'three'
import {Assembly,paint,steel,silver,dark,black,ceramic,safety,disposeAssembly} from './assembly.js'
import {groundShadows} from './ground-shadows.js'
import {fleetResource,mountHull} from './fleet-model.js'

import {bodyRoll,spillStops,spilledCase} from './spill-dynamics.js'

export {spillStops}

const {PI,sin,cos,min,max}=Math
const wheelRadius=.338,sector=PI/12
const axleX=[-1.846,-1.017,1.685],jackX=[-2.32,2.274]
const unit=u=>min(1,max(0,u))
const ease=u=>u*u*(3-2*u)
const slide=(a,b,t)=>ease(unit((t-a)/(b-a)))
const mix=(a,b,u)=>a+(b-a)*u

export function spillCratePose(i,t,out={}){
  const stop=spillStops[i],r=t-stop.start
  if(r<0)return spilledCase(i,t,out)
  const pickup=slide(0,.85,r),walk=slide(.85,4.35,r),draw=slide(4.35,5.65,r)
  out.x=mix(stop.x,stop.bed,walk)
  out.z=mix(mix(stop.z,1.45,walk),.48,draw)
  out.y=.29+.88*pickup-.02*slide(4.15,4.35,r)
  out.yaw=stop.yaw*(1-pickup)
  // The reversible cases have matching handles on both faces.
  out.roll=PI
  return out
}

const up=new T.Vector3(0,1,0),pos=new T.Vector3(),size=new T.Vector3()
const direction=new T.Vector3(),euler=new T.Euler(),q=new T.Quaternion()
const matrix=new T.Matrix4(),sample={}
const station=(x,y,z,a)=>pos.set(x,sin(a)*(1-z)+cos(a)*y,1+sin(a)*y+(z-1)*cos(a))
const turn=(mesh,i,x,y,z,a,b=0)=>{
  q.setFromEuler(euler.set(a,b,0,'YXZ'))
  mesh.setMatrixAt(i,matrix.compose(pos.set(x,y,z),q,size.set(1,1,1)))
}
const push=mesh=>{mesh.instanceMatrix.needsUpdate=true}
const stock=['Hauler','Axle','Lock','Alarm','Freight','Hydraulic','Pad','Fork']

// Keep the incident playable in headless and offline sessions, including
// during the initial fetch. The small proxy uses the same pivots as the GLB.
function proxy(){
  const kit=new T.Group(),ice=paint(0xa9f4fe),lamp=paint(0xff541e)
  for(const name of stock){
    const p=new Assembly()
    switch(name){
      case 'Hauler':
        p.box(dark,0,.465,0,4.95,.34,1.33)
        p.box(safety,0,.765,0,5,.19,1.892)
        p.box(ceramic,1.567,1.394,0,1.746,1.18,1.798)
        p.box(dark,1.593,1.588,0,1.776,.651,1.834)
        p.box(safety,1.591,2.003,0,1.658,.18,1.804)
        p.box(steel,-.936,1.033,-.904,3.067,.346,.108)
        p.box(dark,-2.398,.957,0,.121,.194,1.778)
        for(const s of [-1,1])p.box(ice,2.45,1.033,.63*s,.069,.179,.367)
        break
      case 'Axle':
        for(const s of [-1,1]){
          p.rod(black,[0,0,.696*s],[0,0,s],wheelRadius,wheelRadius,24)
          p.rod(silver,[0,0,.976*s],[0,0,s],.21,.21,12)
        }
        break
      case 'Alarm':
        for(const s of [-1,1])p.box(lamp,1.31,2.15,s*.59,.34,.127,.215)
        break
      case 'Lock':p.box(safety,-.79,.968,.966,2.64,.216,.056);break
      case 'Freight':
        p.box(ceramic,0,0,0,.71,.578,.638)
        for(const s of [-1,1])p.box(dark,.211*s,0,0,.078,.58,.64)
        break
      case 'Hydraulic':p.rod(silver,[0,0,0],[0,1,0],.036,.048,8);break
      case 'Pad':p.box(safety,0,.023,0,.378,.046,.312);break
      case 'Fork':
        for(const s of [-1,1])p.box(safety,.208*s,.829,.512,.134,.062,.858)
        break
    }
    const node=p.buildFixed(name).children[0]
    node.name=name
    kit.add(node)
  }
  return kit
}

function rig(model,seed){
  const group=new T.Group(),body=new T.Group()
  body.name='Spill · rolling chassis'
  group.add(body)
  // Instanced meshes borrow the source geometry, including the wheels,
  // three distinct cargo finishes and the twin retractable outriggers.
  function batch(key,count,parent=group){
    const source=model.getObjectByName(key)
    const mesh=new T.InstancedMesh(source.geometry,source.material,count)
    mesh.name=key
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    parent.add(mesh)
    return mesh
  }
  const wheels=batch('Axle',3,body),boxes=batch('Freight',3)
  const pads=batch('Pad',2),jacks=batch('Hydraulic',2),forks=batch('Fork',3,body)
  const lock=model.getObjectByName('Lock'),alarm=model.getObjectByName('Alarm')
  const color=new T.Color()
  for(let i=0;i<3;i++)boxes.setColorAt(i,color.setHex([0x80f5e1,0xffb843,0xff7960][(i+(seed>>>0))%3]))
  boxes.instanceColor.needsUpdate=true
  body.add(model.getObjectByName('Hauler'),lock,alarm)
  // Keep the alert local to this vehicle. Never recolour the depot material.
  const old=alarm.material
  alarm.material=old.isMeshStandardMaterial?old.clone():new T.MeshStandardMaterial({color:0xf27821,emissive:0xff4919})
  if(!fleetResource(old))old.dispose()

  return {group,pose(t,d,shadow,extra){
    const a=bodyRoll(t,extra),s=sin(a),c=cos(a)
    body.rotation.x=a
    body.position.set(0,s,1-c)
    lock.position.y=-.31*(slide(.031,.212,t)-slide(28.7,29.61,t))
    const phase=((seed>>>0)%17)*.31
    const flashing=t>=0&&t<29.95
    const burst=flashing?.19+1.21*(.5+.5*cos(10.7*t+phase))**4:.09
    alarm.material.emissiveIntensity=burst*2.29
    const spin=-d/wheelRadius
    const height=wheelRadius*cos(spin-Math.round(spin/sector)*sector)
    for(let i=0;i<3;i++){
      wheels.setMatrixAt(i,matrix.makeRotationZ(spin).setPosition(axleX[i],height,0))
      for(const side of [-1,1]){
        const p=station(axleX[i],0,side*.921,a)
        shadow.stamp('shoe',p.x,.019,p.z,0,.392,.341,.91*max(0,1-p.y*2))
      }
    }
    push(wheels)
    shadow.stamp('plinth',1.465,.012,1-c+s*1.263,0,2.297,2.019*(c+s),.85)
    shadow.stamp('plinth',-.914,.013,1-c+s*.621,0,3.318,2.102*c+.869*s,.86)
    for(let i=0;i<3;i++){
      const p=spillCratePose(i,t,sample),stop=spillStops[i]
      turn(boxes,i,p.x,p.y,p.z,p.roll,p.yaw)
      shadow.stamp('plinth',p.x,.017,p.z,p.yaw,.947,.828,max(0,1.24-p.y))
      const local=t-stop.start
      const extension=.741*(slide(3.49,4.2,local)-slide(4.35,5.65,local))
      turn(forks,i,stop.bed,0,extension,0)
    }
    push(boxes)
    push(forks)
    const strength=slide(14,14.46,t)-slide(17.5,18,t)
    if(strength===0&&pads.visible){
      matrix.makeScale(0,0,0)
      for(let i=0;i<2;i++){
        pads.setMatrixAt(i,matrix)
        jacks.setMatrixAt(i,matrix)
      }
    }
    pads.visible=jacks.visible=strength>0
    if(strength>0){
      for(let i=0;i<2;i++){
        const x=jackX[i],mount=station(x,.693,.914,a)
        const z=mix(mount.z,1.693,strength),base=mix(mount.y,0,strength)
        pads.setMatrixAt(i,matrix.makeScale(strength,strength,strength).setPosition(x,base,z))
        shadow.stamp('shoe',x,.019,z,0,.512,.453,.893*strength)
        const foot=base+.042*strength
        direction.set(0,mount.y-foot,mount.z-z)
        const length=direction.length()
        q.setFromUnitVectors(up,direction.normalize())
        jacks.setMatrixAt(i,matrix.compose(pos.set(x,foot,z),q,size.set(strength,length,strength)))
      }
      push(pads);push(jacks)
    }
    shadow.finish()
  }}
}

// Relative seconds, optional signed wheel odometry in metres. No simulation
// state is carried across seeks. The route is responsible for world motion.
function distanceAt(t){
  if(t<0)return t*3
  const u=unit(t/1.08),v=unit((t-30)/1.2)
  return 1.62*u*(2-u)+1.8*v*v+3*max(0,t-31.2)
}

export function createSpillKit({seed=0,wake}={}){
  const root=new T.Group()
  root.name='Curbside recovery'
  let dead=false,t=0,d=0,extra=false,active=rig(proxy(),seed)
  root.add(active.group)
  const shadow=groundShadows(root,13,()=>{if(!dead)wake?.()})
  function update(seconds,distance=distanceAt(seconds),assisted=false){
    if(dead)return
    t=seconds;d=distance;extra=assisted
    active.pose(t,d,shadow,extra)
  }
  update(0)
  const ready=mountHull(root,'spill-kit',model=>{
    if(dead||!stock.every(k=>model.getObjectByName(k)?.isMesh)){
      model.removeFromParent()
      return
    }
    const loaded=rig(model,seed)
    model.removeFromParent()
    disposeAssembly(active.group)
    active=loaded
    root.add(active.group)
    active.pose(t,d,shadow,extra)
    wake?.()
  })
  return {root,ready,update,dispose(){
    if(dead)return
    dead=true
    disposeAssembly(root)
  }}
}
