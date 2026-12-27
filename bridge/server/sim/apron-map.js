import { Vector3 as V } from 'three'
import { deckPose, hangars, hullSize } from '../../client/hangars.js'
import { tenderCG } from '../../client/space/hangar/approach-dynamics.js'
import { incidentPlan,incidentState } from '../../client/space/hangar/approach-incident-plan.js'
import { serviceTrack } from '../../client/hangar-traffic.js'
import { visitingShips } from '../../client/visiting-ships.js'
import { buildingShapes, motorAnchor } from '../../client/space/hangar/apron-buildings.js'
import { harbourPlan, offset } from '../../client/space/hangar/plan.js'
import { transferPads, transferRoutes, transferClock } from '../../client/space/hangar/transfer-routes.js'
import { taxiRoutes } from '../../client/space/hangar/cab-flights.js'
import { cabCall } from '../../client/space/hangar/passengers.js'
import { scoutRoutes, scoutTrip } from '../../client/space/hangar/scout-flights.js'
import { ground, moored, descent } from '../../client/space/hangar/parking.js'
import { departures, expressModel, runout, stopPoint } from '../../client/space/hangar/turnaround.js'
import { visitingFlights } from '../../client/space/hangar/visiting-flights.js'
import { skidNeighbours, skidWatch, incidentPose } from '../../client/space/hangar/skid-watch.js'
import { maintenanceStands, welderPose, shoulderX, shoulderY, lineZ, arm, forearm } from '../../client/space/hangar/maintenance-stands.js'
import { seam } from './apron-weld.js'
import { hangarShift } from './hangar-view.js'
import { box, hullBox, fixture, rotation, rad } from './apron-contacts.js'

const maps=new WeakMap()
// Metres from the respective static GLB origins, not the apron bounds.
// These include the lateral machinery on the ferries and cargo liners.
const models={
  courier:[0,2.07,-3.63,6.56,4.15,12.05],ferry:[0,11.31,-1.78,39.12,22.63,59.04],
  freight:[.24,30.19,1.98,178.4,60.39,103.13],repair:[-.22,26.97,-1,155.17,53.95,91.91],
  salvage:[1.29,12.91,-.25,35.6,25.82,54.11],
  cutter:[0,3.4,-1.85,11.91,6.8,8.21],taxi:[0,1.41,-.13,6.2,2.82,7.83],
}

function shell(k,floor){
  // Field depth zero is open. Aft bulkhead, gallery, doors, rib rails
  // and the freight rack follow the same cross sections as interior.js.
  const parts=[fixture('Deck',0,floor-100,9*k,22*k,200,22*k)]
  function add(label,...bounds){parts.push(fixture(label,...bounds.map(v=>v*k)))}
  add('Overhead',0,3.51,9,22,2,20)
  add('Aft bulkhead',0,.25,19.692,21,5.61,2)
  add('Observation gallery',1.25,1.69,17.95,11.78,1.8,1.5)
  add('Catwalk',0,.83,17.706,19.76,.35,.55)
  for(const x of [-9.23,-3.664,1.544,5.153,9.642])
    add('Frame',x,-.61,18.155,.285,3.2,1.25)
  for(const x of [3.32,-5.983]){
    add('Cargo doors',x,-.9,18.43,2.75,2.8,.57)
    add('Lintel',x,.57,17.542,2.89,.373,2.35)
    for(const sign of [-1,1])add('Door jamb',x+sign*1.3,-.87,17.6,.333,2.87,2.22)
  }
  for(const s of [-1,1]){
    add('Sidewall',s*11.06,.25,9.8,2,5.6,17.6)
    add('Field frame',s*11.24,.25,.1,2,5.6,1.8)
    add('Gallery',s*9.99,-.16,9.34,.47,.13,16.48)
    for(const x of [2.3,6.71])add('Roof beam',s*x,2.44,9.38,.213,.33,18.76)
  }
  add('Freight rack',8.221,-1.46,14.727,3.411,1.55,3.523)
  add('Roller table',6.011,-1.498,13.526,1.496,1.553,.639)
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){
    const high=([1,2,1,3][j]+(i>1?1:0))*.365
    add('Freight',7.086+j*.792,-.686+high/2,14.246+i*.508,.694,high,.393)
  }
  return parts
}

function workshop(style,seed,k,fixed){
  for(const [classicModel,x,y,z,yaw,w,d,hanging] of maintenanceStands(style,seed)){
    const shape=hullBox({classicModel})
    const height=hullSize({classicModel})
    const position=new V(x*k,y*k,z*k)
    fixed.push(box('Repair stand',shape,position,rotation(-yaw/rad)))
    if(hanging){
      const base=y*k+height.roof*100,top=2.27*k
      fixed.push(fixture('Service rack',x*k,(base+top)*.5,z*k,w*.62*k,top-base,d*.44*k))
      fixed.push(fixture('Overhead rail',x*k,2.174*k,z*k,.695*k,.145*k,d*k))
    }else{
      const high=y*k-height.keel*100
      fixed.push(fixture('Work table',x*k,high-.13*k,z*k,w*k,.26*k,d*k))
      for(const i of [-1,1])for(const j of [-1,1]){
        const h=2.24*k+high
        fixed.push(fixture('Bench leg',(x+i*w*.374)*k,high-h*.5,(z+j*d*.346)*k,.14*w*k,h,.14*w*k))
      }
    }
  }
  fixed.push(fixture('Crane base',shoulderX*k,-1.96*k,lineZ*k,1.51*k,.57*k,1.51*k))
  fixed.push(fixture('Crane base',shoulderX*k,-1.1*k,lineZ*k,.93*k,1.35*k,.93*k))
  const path=seam[style]
  return (t,out)=>{
    const u=.5*(1-Math.cos(t*Math.PI/6))*(path.length-1),j=Math.floor(u)
    const a=path[j],b=path[Math.min(path.length-1,j+1)]
    const {tilt,elbowX,elbowY,reach,x,y}=welderPose(t,
      {x:a[0]+(b[0]-a[0])*(u-j),y:a[1]+(b[1]-a[1])*(u-j)})
    function beam(left,base,angle,length,r){
      const pivot=new V(left*k,base*k,lineZ*k)
      const hinge=fixture('Welder joint',pivot.x,pivot.y,pivot.z,1.72*r*k,1.72*r*k,2.45*r*k)
      const p=pivot.clone().addScaledVector(new V(Math.cos(angle),Math.sin(angle),0),.5*length*k)
      const sizes=[length*.5*k,r*.77*k,r*.66*k]
      out.push(hinge,box('Welding arm',{radius:Math.hypot(...sizes),offset:new V(),sizes},
        p,rotation(0,0,angle/rad)))
    }
    beam(shoulderX,shoulderY,tilt,arm,.377)
    beam(elbowX,elbowY,reach,forearm,.287)
    out.push(fixture('Arc torch',x*k,(y-.21)*k,lineZ*k,.38*k,.73*k,.35*k))
  }
}

function parked(slot,floor){
  if(slot.classicModel){
    const p=new V(slot.x,floor+hullSize(slot).keel*100+1.26,slot.z)
    return box('Parked ship',hullBox(slot),p,rotation(-slot.yaw/rad))
  }
  const dims=models[slot.type]
  if(!dims)return
  const [dx,y,dz,w,h,d]=dims
  const {x,z}=offset(slot,dx,dz+(slot.type==='courier'?2.52:0))
  return fixture('Parked ship',x,floor+y,z,w,h,d,-slot.yaw/rad)
}

function expressTrack(slot,target,traffic,crew,scale,floor){
  const timetable=departures(traffic,slot)
  const watch=target&&skidWatch(slot,target,traffic,timetable,crew.species.length?{crew}:{hands:0})
  const neighbour=target&&parked(target,floor)
  function scout(name,s,p){
    const q=p.q??rotation(-p.yaw/rad,0,(p.bank??0)/rad)
    const centre=new V(0,hullSize(s).keel*100+1.26,0).applyQuaternion(q)
    centre.add(new V(p.x,floor+p.y,slot.z+p.z))
    return box(name,hullBox(s),centre,q)
  }
  return (time,out)=>{
    const t=time-traffic.at+slot.seed%93
    const event=watch?.read(t)
    const order=event??(watch?.closed(t)?undefined:timetable(t))
    if(!event&&neighbour)out.push(neighbour)
    if(!order)return
    const ship={classicModel:expressModel(slot,order.i)}
    const stop=stopPoint({...slot,...ship},hullSize(ship).keel*100+1.26)
    if(event){
      const {active,parked}=incidentPose(event,slot,target,stop,scale)
      out.push(scout('Runway traffic',ship,active),scout('Parked ship',target,parked))
    }else out.push(scout('Runway traffic',ship,runout(stop,order.age,order.outbound,scale,slot.lane)))
  }
}

// The manual-entry solver sees the same occupants as the windows. A
// departing ship takes its volume with it. Only the lift remains fixed.
function transferTrack(pad,route,traffic,floor){
  const read=transferClock(pad,route,traffic).at
  const volumes={}
  return (t,out)=>{
    const p=read(t)
    if(!p.present)return
    const {height,wing,length,body=length,centre=0}=p.visit.spec
    const shape=volumes[p.visit.type]??={
      offset:new V(0,height/2,centre),sizes:[wing,height/2,body/2],
      radius:Math.hypot(wing,height/2,body/2),
    }
    const q=rotation(-p.yaw/rad,p.pitch/rad,p.bank/rad)
    out.push(box('Shuttle',shape,new V(p.x,floor+p.y,p.z),q))
  }
}

function survey(host,crew,key){
  const style=host.hangar,traffic=host.traffic
  const scale=hangars[style].scale,k=scale*100,floor=ground(scale)*100
  const fixed=shell(k,floor),tracks=[],express=[workshop(style,traffic?.seed,k,fixed)]
  const plan=harbourPlan(style,traffic?.seed,false,crew,traffic?.limit)
  const flights=visitingFlights(plan,traffic)
  const pairs=skidNeighbours(plan,traffic),moving=new Set(pairs.values())
  const pads=transferPads(plan,traffic),routes=transferRoutes(plan,traffic,pads)
  const taxis=taxiRoutes(plan,traffic,routes)
  const scouts=scoutRoutes(plan,traffic,taxis,moving,crew.robots.length,routes)
  for(const pad of pads)if(pad.hulls.length)
    express.push(transferTrack(pad,routes.get(pad),traffic,floor))
  function building(label,anchor,type){
    for(const [dx,y,dz,w,h,d] of buildingShapes[type]){
      const {x,z}=offset(anchor,dx,dz)
      fixed.push(fixture(label,x,floor+y,z,w,h,d,-anchor.yaw/rad))
    }
  }
  for(const slot of plan.ships){
    if(moving.has(slot))continue
    if(slot.face){
      building('Terminal',slot.face,slot.type)
      continue
    }
    if(slot.type==='express'&&traffic?.mode==='transit'&&traffic.limit>=60){
      if(pairs.has(slot)&&slot.z>=260)building('Motor pool',motorAnchor(slot),'motorShelter')
      express.push(expressTrack(slot,pairs.get(slot),traffic,crew,scale,floor))
      continue
    }
    if(slot.type==='race'){
      fixed.push(fixture('Transfer lift',slot.x,floor+1.7,slot.z,5.16,3.4,5.22,-slot.yaw/rad))
      continue
    }
    if(taxis.has(slot)){
      const read=cabCall(null,slot,taxis.get(slot))
      const shell=fixture('Taxi',0,0,0,...models.taxi.slice(3))
      shell.offset.set(...models.taxi.slice(0,3))
      express.push((t,out)=>{
        const {away,flight}=read(t)
        if(away&&!flight)return
        const {x,z,y=0,yaw,bank=0}=flight??slot
        out.push(box('Taxi',shell,new V(x,floor+y,z),rotation(-yaw/rad,0,bank/rad)))
      })
      continue
    }
    if(scouts.has(slot)){
      const read=scoutTrip(slot,scouts.get(slot),traffic)
      const shape=hullBox(slot),keel=hullSize(slot).keel*100+1.26
      express.push((t,out)=>{
        const {x,y,z,yaw,bank,visible}=read(t)
        if(!visible)return
        const q=rotation(-yaw/rad,0,bank/rad)
        const origin=new V(0,keel,0).applyQuaternion(q).add(new V(x,floor+y,slot.z+z))
        out.push(box('Scout',shape,origin,q))
      })
      continue
    }
    const obj=parked(slot,floor)
    if(obj)fixed.push(obj)
  }
  for(const slot of plan.visitors){
    const {width,length,height}=visitingShips[slot.model]
    const vehicle=fixture('Visitor',0,height/2,0,width,height,length)
    vehicle.offset.y=height/2
    const clock=flights.get(slot)
    function visitor(sample){
      const {x,z,y=0,yaw,pitch=0,bank=0}=sample
      return box('Visitor',vehicle,new V(x,floor+y,z),rotation(-yaw/rad,pitch/rad,bank/rad))
    }
    if(clock)express.push((t,out)=>{
      const {away,flight}=clock.read(t)
      if(!away||flight)out.push(visitor(flight??slot))
    })
    else fixed.push(visitor(slot))
  }
  if(traffic)for(const sign of [-1,1])tracks.push(serviceTrack(style,traffic,sign))
  return {fixed,tracks,express,scale,k,floor,key,incidents:incidentPlan(style,traffic)}
}

// One survey per station layout, including the same crew-dependent guests.
// A camera change or a new arrival never moves the parked ships.
export function apronMap(host){
  const crew=hangarShift(host)
  const key=JSON.stringify([host.hangar,host.traffic,crew])
  let map=maps.get(host)
  if(map?.key!==key){
    map=survey(host,crew,key)
    maps.set(host,map)
  }
  return map
}

function deckCraft(ship,pose,k,height){
  return box('Bay traffic',hullBox(ship),new V(pose.x*k,height,pose.depth*k),
    rotation(pose.yaw,pose.pitch,pose.roll))
}

export function deckTraffic(map,time,ships){
  const {k,scale}=map,out=[]
  function stamp(key,from){
    for(let i=from;i<out.length;i++)out[i].key=key+':'+(i-from)
  }
  let i=0
  const event=map.incidents?.at(time)
  for(const track of map.tracks){
    let p=track(time)
    if(event?.sign===(i?1:-1)){
      const state=incidentState(event,time,p)
      p=state.ship
      const f=state.ferry
      if(f?.open>0){
        const sizes=[19.575,tenderCG,29.56]
        out.push(box('Service ferry',{sizes,offset:new V(0,tenderCG,0),radius:Math.hypot(...sizes)},
          new V(f.x*k,f.y*k,f.depth*k),rotation(-f.yaw/rad,f.pitch/rad,f.roll/rad)))
        stamp('ferry',out.length-1)
      }
    }
    if(p){
      out.push(deckCraft(p,p,k,p.secured?moored(p,scale)*100*p.secured:(p.y??0)*k))
      stamp('service'+i,out.length-1)
    }
    i++
  }
  for(const ship of ships){
    const pass=ship.berth
    out.push(deckCraft(ship,deckPose(pass,time),k,moored(ship,scale)*100*descent(pass,time)))
    stamp('pass'+ship.id,out.length-1)
  }
  for(const sample of map.express){
    const start=out.length
    sample(time,out)
    stamp('traffic'+i++,start)
  }
  return out
}
