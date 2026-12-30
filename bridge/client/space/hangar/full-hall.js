import {handheldDeck} from '../mobile-graphics.js'
import {footways} from './footways.js'
import {transferPier} from './transfer-pier.js'
import {scoutRoutes,scoutStand} from './scout-flights.js'
import {taxiRoutes} from './cab-flights.js'
import * as T from 'three'
import { seedOf } from '../../hangar-traffic.js'
import { unit,floor,ground } from './parking.js'
import { sightline } from './sightline.js'
import { apronScreens } from './screening.js'
import { parkedFleet } from './parked-fleet.js'
import { createTerminalBlock } from './terminal-block.js'
import { landingGear } from './landing-gear.js'
import { motorPool } from './motor-pool.js'
import { createBusway } from './busway.js'
import { createTram } from './tram.js'
import { createStops } from './stops.js'
import { Assembly,disposeAssembly } from './assembly.js'
import { express,hardstand,parkedFighter } from './neighbours.js'
import { groundShadows } from './ground-shadows.js'
import { population,standStaff,cabCall } from './passengers.js'
import { visitingFleet } from './visiting-fleet.js'
import { createVisitorGoals } from './visitor-goals.js'
import { harbourPlan,offset } from './plan.js'
import { skidNeighbours } from './skid-watch.js'
import { landingStrips } from './stands.js'
import { apronShuttles } from './shuttles.js'
import { createTidelineLife } from './tideline-life.js'
import { roadside } from './roadside.js'
import { dockLife } from './dock-life.js'
import { refuel,refuellingPoint } from './refuel.js'

function streetRoute(pool,street,crew) {
  return createBusway({pool,length:street.length,covered:true,
    seed:seedOf(crew.seed,street.x,street.z,'loop'),density:street.density,robots:crew.robots})
}

// Preserve the surveyed berths, moving departures and real hulls. The
// foreground uses the same reception, crew and launch choreography. Avoid
// simulating a second city of passengers behind the handheld's windows.
function mobileHall(root,plan,traffic,crew,wake) {
  const lens=sightline(),feet=[],craft=[],lines=new Assembly()
  const marks=groundShadows(root,plan.ships.length*7,wake)
  const cabs=taxiRoutes(plan,traffic)
  const fleet=parkedFleet(root,wake,cabs.size)
  // Keep moving ground traffic along the main runways. The three
  // arterial roads share one instance pool instead of per-car models.
  const pool=motorPool(root,wake)
  const roads=plan.streets.slice(0,3).map(street=>{
    const route=streetRoute(pool,street,crew)
    const start=offset(street,-street.length/2)
    route.root.position.set(start.x,0,start.z)
    route.root.rotation.y=start.yaw
    root.add(route.root)
    return route
  })
  const staff=population(crew,256,wake)
  root.add(staff.root)
  landingStrips(root,plan)
  let crews=0
  for(const slot of plan.ships) {
    const {type,seed}=slot
    if(type==='race'||slot.face)continue
    const anchor=type==='courier'?offset(slot,0,2.52):slot
    hardstand(lines,slot)
    if(slot.classicModel) {
      const ship=parkedFighter(slot,wake,marks,feet)
      ship.root.position.set(slot.x,0,slot.z)
      ship.root.rotation.y=slot.yaw
      root.add(ship.root)
      craft.push(ship)
    } else {
      const route=cabs.get(slot)
      const open=type==='taxi'?cabCall(staff,slot,route):undefined
      const model=fleet.add(slot,anchor,open)
      if(!route)marks.stamp(model,anchor.x,.024,anchor.z,anchor.yaw)
    }
    if(type!=='taxi' && crews<12 && seed%4===0 && crew.species.length) {
      staff.gathering(anchor,0,slot.d+1,2,0,Math.PI,'inspect')
      crews++
    }
  }
  const jacks=landingGear(root,feet,wake)
  fleet.prepare()
  marks.finish()
  root.add(lines.buildFixed('Flight line markings'))
  function selectView(t,camera,flights) {
    const eye=lens.set(root,camera)
    jacks.select(eye)
    fleet.update(t,eye,flights)
    pool.begin(eye)
    for(const road of roads)road.update(t,camera,eye)
    pool.finish()
    staff.update(t,eye?p=>eye.person(p.x,p.y+1,p.z,2.92):null,camera?.userData?.opening)
  }
  return {root,plan,selectView,update(t,flights,camera){selectView(t,camera,flights)},dispose(){
    for(const road of roads)road.dispose()
    pool.dispose()
    for(const ship of craft)ship.dispose()
    fleet.dispose()
    staff.dispose()
    disposeAssembly(root)
  }}
}

// A single, continuously running flight line. None of these assignments
// follow the player. An unoccupied port and a packed one use the same plan.
export function fullHall(style,host,glow,wake) {
  const root=new T.Group()
  const traffic=host.traffic
  const crew=host.groundCrew??{faction:'independent',species:['human'],robots:['tug'],seed:0}
  const plan=harbourPlan(style,traffic?.seed,false,crew,traffic?.limit)
  const {scale}=plan
  root.name='Flight line'
  root.position.y=ground(scale)/scale
  root.scale.setScalar(unit/scale)
  if(handheldDeck)return mobileHall(root,plan,traffic,crew,wake)
  const ships=[],moving=[],roadways=[],gates=[],feet=[]
  const staff=population(crew,2048+plan.visitors.length*2,wake)
  const walkways=crew.species.length?footways(plan):null
  const pool=motorPool(root,wake)
  const shuttles=apronShuttles(plan,crew,staff,pool)
  const pier=transferPier(root,plan,traffic,crew,staff,wake,walkways,shuttles.traffic)
  const cabs=taxiRoutes(plan,traffic,pier.routes)
  const fleet=parkedFleet(root,wake,cabs.size)
  ships.push(pier)
  const y=new Assembly()
  const marks=groundShadows(root,plan.ships.length*7+2*plan.stops.length+plan.visitors.length,wake)
  const pairs=skidNeighbours(plan,traffic),reserved=new Set(pairs.values())
  const sorties=scoutRoutes(plan,traffic,cabs,reserved,crew.robots.length,pier.routes)
  const transit=groundShadows(root,(3+pairs.size+sorties.size)*6,wake)
  root.add(staff.root)
  landingStrips(root,plan)
  const stops=createStops(plan,staff,marks)
  root.add(stops.root)
  roadways.push(stops)
  ships.push(stops)
  root.add(shuttles.root)
  roadways.push(shuttles)
  ships.push(shuttles)
  const hotel=createTidelineLife({plan,staff,crew,wake,trips:pier.trips})
  root.add(hotel.root)
  ships.push(hotel)
  const visitors=createVisitorGoals({plan,staff,crew})
  root.add(visitors.root)
  ships.push(visitors)
  const life=dockLife({root,plan,traffic:shuttles.traffic,crew,staff,wake,walkways})
  ships.push(life)
  const response=roadside({root,plan,traffic:shuttles.traffic,crew,staff,wake})
  ships.push(response)
  function place(craft,slot) {
    craft.root.position.set(slot.x,0,slot.z)
    craft.root.rotation.y=slot.yaw
    root.add(craft.root)
    if(craft.ready)craft.ready.then(()=>wake?.())
    ships.push(craft)
  }
  for(const [i,street] of plan.streets.entries()) {
    const route=streetRoute(pool,street,crew)
    place(route,offset(street,-street.length/2))
    roadways.push(route)
    if(i<3) {
      const train=createTram(street,i,staff,crew.seed)
      place(train,offset(street,-street.length/2))
      roadways.push(train)
    }
  }
  for(const slot of plan.ships) {
    const {type,seed}=slot
    if(type==='race')continue
    if(slot.face) {
      const guestDoor=type==='hotel'&&pier.trips?.lines.some(line=>
        line.walk.some(q=>q.hotel===slot)||line.bus.some(q=>q.hotel===slot))?
        t=>pier.trips.door(slot,t):null
      const terminal=createTerminalBlock({kind:type,seed,guestDoor})
      place(terminal,slot.face)
      moving.push({craft:terminal,stock:offset(slot.face,terminal.stockX,-8.5),seed})
      continue
    }
    if(type==='express' && traffic?.mode==='transit' && traffic.limit>=60) {
      hardstand(y,slot)
      const target=pairs.get(slot)
      gates.push({craft:express(root,slot,scale,traffic,glow,wake,target,staff,crew),slot})
      if(!target)staff.gathering(slot,8,32,2,0,.7,'guide')
      continue
    }
    // The launch's local origin is its rear sill. Put the entire hull and
    // its deployed ramp on its own stand, with room to unload behind it.
    const anchor=type==='courier'?{...slot,...offset(slot,0,2.52)}:slot
    hardstand(y,slot)
    // The adjacent real ship and its landing shoes must be able to move.
    if(reserved.has(slot))continue
    if(sorties.has(slot)){
      gates.push(scoutStand(root,slot,sorties.get(slot),traffic,staff,wake))
      continue
    }
    let craft
    if(slot.classicModel) {
      craft=parkedFighter(slot,wake,marks,feet)
      place(craft,anchor)
    } else {
      const job=life.jobs.get(slot)
      const route=cabs.get(slot)
      const model=fleet.add(slot,anchor,type==='taxi'?cabCall(staff,slot,route):job?.craftState)
      if(!route)marks.stamp(model,anchor.x,.024,anchor.z,anchor.yaw)
      if(type==='taxi'||job)continue
    }
    const fill=crew.robots.length && seed%7<2 && refuellingPoint(slot)
    if(fill){
      const location=refuel(y,slot,fill,craft.keel)
      fleet.add({type:'tanker',...location,seed,w:6.6,d:4.54},location)
      marks.stamp('forecourt',location.x,.026,location.z,location.yaw)
      staff.gathering(location,-2.14,4.25,2,0,Math.PI/2,'inspect')
    }
    standStaff(staff,anchor,slot,fill)
  }
  const guests=visitingFleet({parent:root,crew,staff,traffic,plan,marks,lines:y,wake})
  ships.push(guests)
  const jacks=landingGear(root,feet,wake)
  fleet.prepare()
  marks.finish()
  root.userData.population=staff.count
  root.add(y.buildFixed('Flight line markings'))
  // Keep the schedule global, but avoid building the GPU skeletons of
  // extras behind this particular window. Sample the same absolute time
  // when an actor crosses from one projector to another.
  const lens=sightline()
  const screens=apronScreens(plan)
  function visible(p){
    const size=lens.person(p.x,p.y+1,p.z,2.92)
    return size&&screens.hidden(p)?0:size
  }
  let backend=false
  function selectView(t,camera,flights){
    shuttles.traffic.setEvents(traffic?.events)
    const eye=lens.set(root,camera)
    for(const {craft,stock} of moving){
      craft.selectStock(!eye || eye.projected(stock.x,1.8,stock.z,4.25)>=10)
    }
    screens.select(root,camera)
    jacks.select(eye)
    fleet.update(t,eye,flights)
    pier.update(t,eye,flights,life)
    guests.update(t,eye,flights)
    pool.begin(eye)
    for(const road of roadways)road.update(t,camera,eye)
    pool.finish()
    response.update(t,eye)
    life.update(t,eye,backend)
    hotel.update(t,eye,life.kit)
    visitors.update(t,eye)
    staff.update(t,eye?visible:null,camera?.userData?.opening)
    life.finish?.()
  }
  return {root,plan,selectView,update(t,flights,camera,gpu=false){
    backend=gpu
    selectView(t,camera,flights)
    for(const {craft,seed} of moving)craft.update(t+seed%218)
    for(const {craft,slot} of gates) {
      const p=craft.update(slot.type==='express'?t-traffic.at+slot.seed%93:t,transit,backend)
      const i=[2,1,3][slot.lane]
      if(p && Math.abs(p.depth)<Math.abs(flights[i]?.depth??Infinity))flights[i]=p
    }
    transit.finish()
  },dispose(){
    for(const {craft} of gates)craft.dispose()
    for(const craft of ships)craft.dispose()
    pool.dispose()
    fleet.dispose()
    staff.dispose()
    disposeAssembly(root)
  }}
}
