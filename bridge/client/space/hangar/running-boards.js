import * as T from 'three'
import {seedOf} from '../../hangar-traffic.js'
import {Assembly,silver,steel,dark,safety} from './assembly.js'
import {streetGeometry,finishRunningBoard} from './busway-fleet.js'
import {plating} from '../models/plating.js'
import {dismount,respond,reliefDuty} from './rider-response.js'
import {rideStep,gripX,gripZ,stepTop} from './rider.js'

const {PI,sin,cos}=Math
// Small-service tractors have a curbside running board. Use the
// tractor's actual wheelbase transform, including pitch on bridge ramps,
// rather than running a pedestrian beside its nominal timetable position.
export function runningBoards(root,traffic,crew,staff) {
  const people=crew.species.filter(id=>!['ktlitan','arlenian','ghost'].includes(id))
  const riders=new Map(),cabs=new Map()
  if(!staff||!people.length)return
  for(const train of traffic.trains){
    const [car]=train.cars
    if(car.kind!=='tractor'||train.spills)continue
    const seed=seedOf('hitch',crew.seed,train.start)
    if(seed%5>=2)continue
    // The remainder already selected the occupied tractors. Reusing
    // it for the cast would exclude three of the five bipedal species.
    const species=people[Math.floor(seed/5)%people.length]
    const actor={seed,species,faction:crew.faction,ride:{}}
    riders.set(car,actor)
    cabs.set(car,{train,grip:actor.ride})
    staff.scheduled({sample(person){return actor.seen?Object.assign(person,actor):false}})
  }
  if(!riders.size)return
  const duty=reliefDuty(traffic,riders)
  const y=new Assembly()
  y.box(steel,0,stepTop-.056,1.365,1.33,.112,1.142)
  y.box(safety,0,stepTop-.041,1.93,1.369,.082,.057)
  // The handles return into the cab. Leave the view and both sides
  // of the step clear, with enough vertical travel for tall species.
  for(const x of [-gripX,gripX]){
    y.rod(silver,[x,stepTop,gripZ],[x,2.101,gripZ],.022,.022,6)
    for(const h of [1.22,2.101]){
      y.box(dark,x,h,1.111,.08,.085,.601)
      y.box(safety,x,h,gripZ,.063,.099,.072)
    }
    y.box(dark,x,stepTop-.155,1.26,.107,.198,.891)
    y.box(dark,x,.465,gripZ,.088,.103,.091)
  }
  const geometry=streetGeometry(y,true)
  const uv=geometry.getAttribute('uv')
  for(let i=0;i<uv.array.length;i++)uv.array[i]*=4
  const steps=new T.InstancedMesh(geometry,new T.MeshBasicMaterial({vertexColors:true,map:plating()}),riders.size)
  steps.name='Crew steps and grab rails'
  steps.frustumCulled=false
  steps.instanceMatrix.setUsage(T.DynamicDrawUsage)
  root.add(steps)
  finishRunningBoard(steps)
  const deck=new T.Matrix4(),point=new T.Vector3()
  function place(car,m,t,open,eye){
    const actor=riders.get(car)
    if(!actor)return
    const e=m.elements
    const {train,grip}=cabs.get(car)
    const response=duty(train,t)
    // The rider can leave a tractor that is outside this camera's frustum.
    const draw=!eye||eye.projected(e[12],e[13]+1.3,e[14],3.46)>=1.5
    if(!draw&&!response?.ticket)return
    const r=Math.hypot(e[0],e[2])
    const pitch=Math.atan2(e[1],r)
    const yaw=Math.atan2(-e[2],e[0])
    const c=cos(yaw),s=sin(yaw),l=cos(pitch),k=sin(pitch)
    deck.set(c*l,-c*k,s,e[12], k,l,0,e[13], -s*l,s*k,c,e[14], 0,0,0,1)
    if(draw)steps.setMatrixAt(steps.count++,deck)
    actor.ride=grip
    actor.left=actor.right=actor.press=actor.previousRide=null
    actor.from=null
    actor.blend=1
    actor.distance=actor.speed=undefined
    grip.annoyed=0
    const pose=rideStep(grip,dismount(response,open||0),t,actor.seed,pitch)
    point.set(pose.x,pose.y,pose.z).applyMatrix4(deck)
    Object.assign(actor,point,{yaw:yaw+PI,time:t,action:'cling',seen:true})
    if(response)respond(actor,pose,response,t)
  }
  return {place,riders,begin(){
    steps.count=0
    for(const a of riders.values())a.seen=false
  },finish(){
    steps.visible=steps.count>0
    if(steps.count){
      steps.instanceMatrix.clearUpdateRanges()
      steps.instanceMatrix.addUpdateRange(0,steps.count*16)
      steps.instanceMatrix.needsUpdate=true
    }
  }}
}
