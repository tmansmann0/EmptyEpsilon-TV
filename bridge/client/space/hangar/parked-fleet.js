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
  else craft.update(phase)
}

export function parkedFleet(root,wake){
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
      matrix,tint,open,craft:null,ready:false})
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
  function update(t,eye){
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
      const px=eye?eye.sample(ship.x,length*.12,ship.z,ship.radius)*length:Infinity
      if(ship.craft)ship.craft.root.visible=false
      if(!px)continue
      // Hold detail across small changes in angle or focal length. Keep
      // drawing the proxy while the close rig and its maps are in flight.
      const working=ship.open&&ship.type!=='taxi'
      const detail=batch.failed||px>(working?(details?.[i]?64:82):(details?.[i]?125:155))
      if(details)details[i]=detail
      if(detail&&!ship.craft)load(ship)
      if(ship.ready&&(detail||!batch.available)){
        ship.craft.root.visible=true
        animate(ship,t)
      }else if(batch.available)batch.write(ship.matrix,ship.tint)
    }
    for(const {batch} of groups.values())batch.finish()
  }
  return {add,prepare,update,dispose(){
    disposed=true
    for(const ship of ships)ship.craft?.dispose()
    for(const {batch} of groups.values())batch.dispose()
  }}
}
