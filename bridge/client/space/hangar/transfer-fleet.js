import * as T from 'three'
import {disposeAssembly,ceramic,steel,sides} from './assembly.js'
import {fleetBatch} from './fleet-batch.js'
import {createTaxi,taxiEnamel} from './taxi.js'
import {createCargoLaunch,launchEnamel} from './cargo-launch.js'
import {Hardware} from './overhaul-detail.js'
import {rig} from './salvager-rig.js'
import {jack} from './racers-skiffs.js'
import {racerPaint} from './racers.js'
import {mountHull} from './fleet-model.js'
import {warpWake} from './warp-wake.js'
import {signals} from './breakdown-signals.js'
import {groundShadows} from './ground-shadows.js'
import {sill} from './transfer-crew.js'

const {min,sin,cos,abs}=Math
const nose=.574
// Split the two authored airframes at their actual local pivots. No
// stands, stairs, service robots or work lights leave the deck with them.
export function raceSkiff(twin) {
  const root=new T.Group()
  const prefix=twin?'Twin':'Single'
  root.name=prefix+' · racing skiff'
  const gear=new Hardware()
  for(const s of sides){
    jack(gear,s*3.636,-3.212,1.032,ceramic)
    jack(gear,s*3.636,.77,.831,steel)
    jack(gear,s*nose,3.992,.957,ceramic)
  }
  const shoes=gear.buildFixed('Retractable shoes')
  root.add(shoes)
  let animate
  const ready=mountHull(root,'racers',model=>{
    const part=key=>model.getObjectByName(prefix+key)
    const origin=part('Body').position.x
    for(const p of [...model.children]){
      if(!p.name.startsWith(prefix))p.removeFromParent()
      else p.position.x-=origin
    }
    // The original second intake was mounted on the workshop robot.
    // Use its opposite number at the matching socket on the free ship.
    const second=part('Intake').clone()
    second.name=prefix+'OtherIntake'
    second.position.x*=-1
    model.add(second)
    const paint=part('Paint')
    paint.material=paint.material.clone()
    const lacquer=paint.material
    const glass=part('Glass')
    glass.material=glass.material.clone()
    glass.material.depthWrite=false
    glass.material.forceSinglePass=true
    // Two moving draws share the same streams across visits. Keep the
    // lacquer on its own palette and leave the stripe independently coloured.
    const bind=items=>rig(model,items.map(t=>prefix+t),[-6.4,0,-9.2],[6.4,7.8,9.5])
    bind(['Body','Frame','Fan0','Fan1','Fan2','Intake','OtherIntake'])
    bind(['Paint','FramePaint','Control'])
    const control=part('Control'),hood=[part('Frame'),part('FramePaint'),glass]
    const fans=[0,1,2].map(i=>part('Fan'+i))
    let last
    animate=(t,{operator,open,power,gear})=>{
      if(operator!==last){
        const colors=racerPaint(operator)
        lacquer.color.setHex(twin?colors.RightLacquer:colors.LeftLacquer)
        last=operator
      }
      for(const panel of hood)panel.rotation.x=-open*(twin?1.038:1.174)
      if(twin)control.rotation.x=.59*open
      else control.rotation.y=.436*open*sin(2.1*t)
      for(let i=0;i<3;i++)fans[i].rotation.z=(i===1?-1:1)*(t*(.61+i*.07)+power*10)
      shoes.visible=gear>.001
      shoes.position.y=(1-gear)*.97
      shoes.scale.y=.046+.954*gear
    }
  })
  return {root,ready,update(t,state){animate?.(t,state)},dispose:()=>disposeAssembly(root)}
}

const water=new T.Color(0x468fff),white=new T.Color(0xb0faff)
const vector=new T.Vector3()
function drive(lights,m,p) {
  const {wash,thrust,pad,visit:{type}}=p
  const taxi=type==='kite',cargo=type==='launch'
  const e=m.elements
  for(const s of sides){
    if(wash>.005){
      const {x,y,z}=vector.set(...(taxi?[s*2.144,.542,1.789]:cargo?[s*2.58,.64,-3.23]:[s*3.64,.826,-1.27])).applyMatrix4(m)
      const height=y-pad.y
      lights.flare(x,y,z,e[4],e[5],e[6],.728,white,3.16*wash)
      lights.jet(x,y,z,-e[4],-e[5],-e[6],min(height,1+2.84*wash),.83,water,.32*wash)
      if(height<6)lights.flare(x,pad.y+.052,z,0,1,0,1.66+height*.46,water,wash*(1-height/6)**2)
    }
    if(thrust>.004&&!taxi){
      const {x,y,z}=vector.set(...(cargo?[s*2.53,2.13,-.092]:[s*3.64,1.755,-7.79])).applyMatrix4(m)
      const k=cargo?1:-1
      lights.flare(x,y,z,e[8],e[9],e[10],1.78,white,3.7*thrust)
      lights.jet(x,y,z,e[8]*k,e[9]*k,e[10]*k,4.88*thrust,1.32,water,.437*thrust)
    }
  }
}

function shadow(marks,p){
  if(p.shade<=.001)return
  const {pad,visit:{heading:yaw,type},shade}=p
  const {x,z}=pad,y=pad.y+.03
  if(type==='kite')return marks.stamp('taxi',x,y,z,yaw,1,1,shade)
  const a=cos(yaw),b=sin(yaw)
  if(type==='launch')return marks.stamp('cargo-launch',x+sill*b,y,z+sill*a,yaw,1,1,shade)
  marks.stamp('pool',x,y,z,yaw,3.04,8.22,.92*shade)
  for(const u of sides){
    const k=u*3.636
    marks.stamp('pool',x+k*a-2.7*b,y,z-k*b-2.7*a,yaw,2.23,5.34,.87*shade)
    for(const v of [-3.212,.77,3.992]){
      const h=v>3?u*nose:k
      marks.stamp('plinth',x+h*a+v*b,y,z-h*b+v*a,yaw,.76,1.11,shade)
    }
  }
}

// A shared pool sized by the largest single view. Reuse each ship's
// materials and skeleton on the next call, even when the operator changes.
export function transferFleet(parent,stands,wake) {
  const root=new T.Group()
  root.name='Local connections'
  parent.add(root)
  const lights=signals(root,'Transfer thrusters',true,standCapacity(stands.length))
  const marks=groundShadows(root,stands.length*10,wake)
  const banks=new Map(),flashes=[]
  const cue={}
  const matrix=new T.Matrix4(),axes=new T.Euler(0,0,0,'YXZ')
  let disposed=false
  function reserve(type){
    const craft=type==='kite'?createTaxi():type==='launch'?createCargoLaunch():raceSkiff(type==='twin')
    craft.root.visible=false
    root.add(craft.root)
    craft.ready.then(()=>{if(!disposed)wake?.()})
    return craft
  }
  for(const {pad} of stands)for(const type of pad.hulls){
    if(!banks.has(type))banks.set(type,{craft:[reserve(type)],used:0})
  }
  const taxis=banks.has('kite')?fleetBatch(root,'taxi',stands.length,wake):null
  const other=banks.has('launch')?fleetBatch(root,'transfer',stands.length,wake):null
  const pigment=new T.Color(),tint={Fairings:pigment,LaunchLivery:pigment,SingleLivery:pigment,TwinLivery:pigment}
  const keys={single:'Single',twin:'Twin',launch:'Launch'}
  const windows=new WeakMap()
  function update(t,eye,flights){
    const camera=eye?.camera
    let detail=camera&&windows.get(camera)
    if(camera&&!detail)windows.set(camera,detail=new Uint8Array(stands.length))
    for(const bank of banks.values())bank.used=0
    taxis?.begin()
    other?.begin()
    let flash=0
    lights.begin()
    for(let i=0;i<stands.length;i++){
      const {read,pad}=stands[i]
      if(pad.s===1&&(!eye||eye.sample(pad.base.x,pad.base.y,pad.base.z,8))){
        const {x,y,z,yaw}=pad.base
        marks.stamp('plinth',x,y+.023,z,yaw,pad.door*1.33,3.08,.93)
      }
      const p=read(t)
      if(!p.present)continue
      const {x,y,z,visit,gate,route,warpTime}=p
      const {type,spec}=visit
      if(gate&&flights&&abs(gate.depth)<abs(flights[route.index]?.depth??Infinity))flights[route.index]=gate
      if(warpTime>0&&warpTime<.88){
        const flare=flashes[flash]??(flashes[flash]=warpWake(root))
        flare.update(warpTime,x,y+spec.height*.5,-450,z,18+spec.length)
        flash++
      }
      const size=eye?eye.sample(x,y+spec.height*.5,z,spec.length*.69)*spec.length:Infinity
      if(!size)continue
      matrix.makeRotationFromEuler(axes.set(p.pitch,p.yaw,p.bank)).setPosition(x,y,z)
      if(type==='launch'){
        const e=matrix.elements
        e[12]+=sill*e[8]
        e[13]+=sill*e[9]
        e[14]+=sill*e[10]
      }
      shadow(marks,p)
      if(size>9&&(p.wash>.005||p.thrust>.004))drive(lights,matrix,p)
      // The close rig is retained per lens until the hull is smaller
      // than the promotion threshold. Never change models on a door cue.
      const batch=type==='kite'?taxis:other
      const high=!batch?.available||size>(detail?.[i]?54:67)
      if(detail)detail[i]=high
      if(!high){
        const key=visit.registration
        const paint=type==='kite'?taxiEnamel(key):type==='launch'?launchEnamel(key):
          type==='single'?racerPaint(key).LeftLacquer:racerPaint(key).RightLacquer
        pigment.setHex(paint)
        batch.write(matrix,tint,null,keys[type])
        continue
      }
      const bank=banks.get(type)
      const ship=bank.craft[bank.used]??(bank.craft[bank.used]=reserve(type))
      bank.used++
      const model=ship.root
      model.visible=true
      matrix.decompose(model.position,model.quaternion,model.scale)
      cue.operator=visit.registration
      cue.open=p.open
      cue.power=Math.max(p.wash,p.thrust)
      cue.gear=p.gear
      ship.update(t,cue)
    }
    for(;flash<flashes.length;flash++)flashes[flash].root.visible=false
    for(const bank of banks.values())for(let i=bank.used;i<bank.craft.length;i++)bank.craft[i].root.visible=false
    taxis?.finish()
    other?.finish()
    marks.finish()
    lights.finish()
  }
  return {root,update,dispose(){
    disposed=true
    taxis?.dispose()
    other?.dispose()
    for(const bank of banks.values())for(const ship of bank.craft)ship.dispose()
    for(const f of flashes)f.dispose()
    disposeAssembly(root)
  }}
}

// Two lift jets, two main jets and six contact flares per stand.
function standCapacity(count){return Math.max(1,count)*570}
