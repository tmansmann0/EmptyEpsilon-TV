import {groundShadows} from './ground-shadows.js'
import {signals} from './breakdown-signals.js'
import {warpWake} from './warp-wake.js'
import * as T from 'three'
import { createForecourt } from './forecourt.js'
import { createLiner } from './liner.js'
import { createOverhaul,overhaulPaint } from './overhaul.js'
import { createFerry } from './ferry.js'
import { createTaxi,taxiEnamel } from './taxi.js'
import { createCargoLaunch } from './cargo-launch.js'
import { createShopCraft } from './shop-craft.js'
import { createSalvager } from './salvager.js'
import { createRacers,racerPaint } from './racers.js'
import { fleetBatch } from './fleet-batch.js'

// Length of the hull in metres (excluding safety margins and stands).
// Full rigs load on approach. A long lens or a CCTV view can bring a
// distant stand into focus without bringing the rest of its row with it.
const models={
  tanker:['forecourt',createForecourt,13],
  taxi:['taxi',createTaxi,8],
  freight:['liner',createLiner,147],
  repair:['overhaul',createOverhaul,125],
  ferry:['ferry',createFerry,47],
  cutter:['shop-craft',createShopCraft,13],
  courier:['cargo-launch',createCargoLaunch,13],
  salvage:['salvager',createSalvager,38],
  race:['racers',createRacers,25],
}

function animate({craft,type,seed,open},t){
  const phase=t+seed%218
  if(type==='taxi')craft.update(phase,{open:open(t)})
  else if(type==='ferry')craft.update(phase,{open:1,gear:1,thrust:0,alarm:0})
  else if(type==='courier'||type==='cutter')craft.update(phase,open?open(t):{open:0,power:0})
  else if(type==='race')craft.update(t,true)
  else craft.update(phase)
}

// The paired ducts on the Kite have different centres from the
// landing shoes. Use their actual nozzles (tools/hangars/taxi.py),
// including the little roll when a cab yaws above the apron.
const washColor=new T.Color(0x4da9ff),coreColor=new T.Color(0xb9faff)
const duct=new T.Vector3()
function liftFans(plumes,matrix,strength){
  const e=matrix.elements
  for(let s=-1;s<=1;s+=2){
    const {x,y,z}=duct.set(2.144*s,.542,1.789).applyMatrix4(matrix)
    plumes.flare(x,y,z,e[4],e[5],e[6],.714,coreColor,3.42*strength)
    plumes.jet(x,y,z,-e[4],-e[5],-e[6],Math.min(y,1+2.71*strength),.728,washColor,.263*strength)
    if(y<6)plumes.flare(x,.057,z,0,1,0,1.87+y*.45,washColor,strength*(1-y/6)**2)
  }
}

export function parkedFleet(root,wake,taxis=0){
  const plumes=taxis?signals(root,'Kite lift fans',true,316*taxis):null
  const shadows=taxis?groundShadows(root,taxis,wake):null
  const flashes=[]
  const airborne=new T.Matrix4(),axes=new T.Euler()
  const ships=[],groups=new Map(),windows=new WeakMap()
  let disposed=false
  function add(slot,anchor,open){
    const {type,seed,x,z,w,d}=slot
    const [base,create,length]=models[type]
    const model=type==='cutter'&&(seed&1)?'shop-craft-interceptor':base
    if(!groups.has(model))groups.set(model,{count:0,model})
    const group=groups.get(model)
    group.count++
    const matrix=new T.Matrix4().makeRotationY(anchor.yaw).setPosition(anchor.x,0,anchor.z)
    const tint=type==='taxi'?{Fairings:taxiEnamel(seed)}:type==='race'?racerPaint(seed):
      type==='repair'?overhaulPaint(seed):null
    if(tint)for(const key in tint)tint[key]=new T.Color(tint[key])
    ships.push({type,group,create,seed,x,z,length,radius:Math.hypot(w,d,length*.35),
      matrix,tint,open,yaw:anchor.yaw,craft:null,ready:false})
    return model
  }
  function prepare(){
    for(const group of groups.values())group.batch=fleetBatch(root,group.model,group.count,wake)
  }
  function load(ship) {
    const craft=ship.craft=ship.create({seed:ship.seed})
    ship.matrix.decompose(craft.root.position,craft.root.quaternion,craft.root.scale)
    craft.root.visible=false
    root.add(craft.root)
    craft.ready.then(model=>{
      if(!disposed&&ship.craft===craft){
        ship.ready=!!model
        wake?.()
      }
    })
  }
  function update(t,eye,flights){
    let active=0
    plumes?.begin()
    for(const {batch} of groups.values())batch.begin()
    // A zoomed projector and the bow camera can draw back to back.
    // Their hysteresis bands must not promote or evict each other's rigs.
    const lens=eye?.camera
    let details=lens&&windows.get(lens)
    if(lens&&!details){
      details=new Uint8Array(ships.length)
      windows.set(lens,details)
    }
    for(let i=0;i<ships.length;i++) {
      const ship=ships[i]
      const {group:{batch},length}=ship
      if(ship.craft)ship.craft.root.visible=false
      const service=ship.open?.flights?.(t)
      const f=service?.flight
      if(service?.away&&!f)continue
      if(service)shadows.stamp('taxi',ship.x,.024,ship.z,ship.yaw,1,1,f?.shade??1)
      if(f){
        if(flights&&Math.abs(f.gate.depth)<Math.abs(flights[f.index]?.depth??Infinity))
          flights[f.index]=f.gate
        if(f.warpTime>0&&f.warpTime<.88){
          const flare=flashes[active]??(flashes[active]=warpWake(root))
          flare.update(f.warpTime,f.x,f.y+1.16,-450,f.z,21)
          active++
        }
      }
      const px=eye?eye.sample(f?.x??ship.x,(f?.y??0)+length*.12,f?.z??ship.z,ship.radius)*length:Infinity
      if(!px)continue
      // Hold detail across small changes in angle or focal length. Keep
      // drawing the proxy while the close rig and its maps are in flight.
      const working=ship.open&&ship.type!=='taxi'
      const detail=batch.failed||px>(working?(details?.[i]?64:82):(details?.[i]?125:155))
      if(details)details[i]=detail
      if(detail&&!ship.craft)load(ship)
      const matrix=f?airborne.makeRotationFromEuler(axes.set(0,f.yaw,f.bank,'YXZ')).setPosition(f.x,f.y,f.z):ship.matrix
      if(plumes&&service?.wash>.002&&px>13)liftFans(plumes,matrix,service.wash)
      if(ship.ready&&(detail||!batch.available)){
        const root=ship.craft.root
        if(service)matrix.decompose(root.position,root.quaternion,root.scale)
        root.visible=true
        animate(ship,t)
      }else if(batch.available)batch.write(matrix,ship.tint)
    }
    for(let j=active;j<flashes.length;j++)flashes[j].root.visible=false
    shadows?.finish()
    plumes?.finish()
    for(const {batch} of groups.values())batch.finish()
  }
  return {add,prepare,update,dispose(){
    disposed=true
    for(const flare of flashes)flare.dispose()
    for(const ship of ships)ship.craft?.dispose()
    for(const {batch} of groups.values())batch.dispose()
  }}
}
