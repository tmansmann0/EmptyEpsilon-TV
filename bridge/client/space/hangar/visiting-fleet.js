import * as T from 'three'
import {seedOf} from '../../hangar-traffic.js'
import {visitingShips} from '../../visiting-ships.js'
import {mountHull} from './fleet-model.js'
import {hardstand} from './neighbours.js'
import {shipShift} from './ship-shifts.js'
import {envoyLife} from './envoy-life.js'
import {breakdown,faultMotion} from './breakdown.js'
import {dutyWatch,levelling} from './duty-watch.js'
import {shipboard} from './shipboard.js'
import {ease} from './choreography.js'
import {groundShadows} from './ground-shadows.js'
import {warpWake} from './warp-wake.js'
import {articulatedGear} from './articulated-gear.js'
import {visitingFlights} from './visiting-flights.js'
import {yardWork} from './ship-service.js'

const {sin,cos,PI,hypot,max,floor}=Math
const tiltAxis=new T.Vector3(1,0,0)
const vector=a=>new T.Vector3().fromArray(a)

// Every work part has an authored hinge, travel and an actual point on
// its surface. The contact travels with the plate, even on a rotating arm.
export function jointFor(mesh){
  const spec=mesh.userData
  const axis=vector(spec.axis).normalize(),pivot=vector(spec.pivot)
  const travel=vector(spec.travel),socket=vector(spec.contact)
  const contact=new T.Vector3()
  const hooks=spec.job==='freight-hoist'?spec.hooks.map(vector):null
  hooks?.sort((a,b)=>a.x-b.x||a.z-b.z)
  return {mesh,contact,hooks,set(u,tilt=0){
    if(hooks)mesh.quaternion.setFromAxisAngle(tiltAxis,tilt)
    else mesh.quaternion.setFromAxisAngle(axis,u*spec.radians)
    mesh.position.copy(pivot).negate().applyQuaternion(mesh.quaternion).add(pivot).addScaledVector(travel,u)
    contact.copy(socket).applyQuaternion(mesh.quaternion).add(mesh.position)
  }}
}

// A Crown could never enter through this mouth. A long orbit crosses
// beyond the force field and takes her around the back of the port.
// No target ID, flight orders or simulated traffic slot is involved.
function orbit(seed,at) {
  const key=seedOf(seed,'crown')
  const period=347+key%178
  const sign=(key&2)?-1:1
  const center=at+43+(key>>>8)%67
  return {period,center,bearing:0,move(root,t){
    const phase=(t-center)/period
    const a=PI*2*(phase-floor(phase+.5))
    this.bearing=a
    // At the far end of the pass the station itself hides the arc.
    const r=6540
    root.position.set(sign*r*sin(a),239+113*sin(a+.2),-1420-r*(1-cos(a)))
    root.rotation.set(.016*cos(a+.2),-sign*(PI/2-a),.12*sin(2*a),'YXZ')
    // The collector opens in clear space. The escorts spread to
    // either side before the outer panel starts to sweep aft.
    const seconds=a*period/(2*PI)
    return ease((seconds+9)/11)-ease((seconds-5)/14)
  }}
}

// One pair of Tide Guard ships flies escort beyond the field. Both are
// actual Patrols, at 38 m, with the same optic retracted and gear stowed.
// Their orbits stay outside Crown's full 320 m half-span, including when
// the formation changes lead. No new mission contacts or asset requests.
function honourGuard(rig,source,orbitPath){
  const wings=[-1,1].map(side=>{
    const root=new T.Group(),detail=new T.Group()
    root.name=side<0?'Port escort':'Starboard escort'
    const mesh=part=>source.getObjectByName('patrol-'+part).clone()
    const far=mesh('far')
    detail.add(mesh('hull'),mesh('work'))
    root.add(far,detail)
    rig.close.add(root)
    return {root,far,detail,side}
  })
  return {dispose(){},update(t,state,ppm){
    for(const {root,far,detail,side} of wings){
      const a=orbitPath.bearing
      const v=5*a+side*.88
      const spread=1-cos(6*a)
      root.position.set(side*(374+45*spread),103+side*85*sin(v),58-246*sin(v-.17))
      const forward=6540+1230*cos(v-.17)
      // Angular derivatives of the local flight path set roll and pitch
      // independent of frame rate or a jump in the mission clock.
      root.rotation.set(Math.atan2(425*side*cos(v),forward),
        -Math.atan2(side*270*sin(6*a),forward),side*(.13*cos(6*a)-.08*sin(v)),'YXZ')
      root.visible=38*ppm>4
      detail.visible=38*ppm>70
      far.visible=!detail.visible
    }
  }}
}

function assemble(source,model,group) {
  const close=new T.Group()
  const pick=part=>source.getObjectByName(model+'-'+part)?.clone()
  const far=pick('far'),gear=pick('gear'),extra=pick('work2')
  const primary=jointFor(pick('work')),secondary=extra?jointFor(extra):null
  const body=new T.Group()
  body.add(pick('hull'),primary.mesh)
  close.add(body)
  // Envoys carry their struts in the low mesh. The other bank has
  // independent gear in both views, including at the far end of a hall.
  if(gear)(visitingShips[model].bank==='envoys'?close:group).add(gear)
  if(extra)body.add(extra)
  group.add(close,far)
  return {close,far,body,gear,primary,secondary}
}

// Reserve crew places on the manifest *before* fetching either GLB. A slow
// projector must not give detailed rigs to a different set of visitors
// just because the other bank of hulls finished loading first.
function reserveWatch(staff,clock,seats){
  const routes=[]
  for(let i=0;i<seats;i++)staff.scheduled({sample(p,t){
    const pose=routes[i]?.sample(p,t)
    if(!pose)return false
    // While the pilot has the stand, signal the last few metres in
    // from the clearance line and acknowledge departure.
    if(i<2&&clock.route){
      const {flight,away}=clock.read(t)
      if(away){
        const near=flight&&flight.y<80
        p.time=t+i*.84
        p.from='idle'
        p.fromTime=t
        p.blend=near?ease((80-flight.y)/22)*ease(flight.y/3):1
        p.action=near?(i?'inspect':'guide'):i?'scan':'idle'
        p.left=p.right=null
      }
    }
    return pose
  }})
  return {scheduled(route){
    if(routes.length>=seats)throw new Error('Visitor has no free watch position')
    routes.push(route)
  }}
}

// The parked and airborne versions share source materials and triangles.
// Ground apparatus has a separate parent, so the pad after departure
// still has the same fixtures and crew.
function airframe(root,rig,model){
  const mount=new T.Group()
  mount.name='Departure · '+model
  mount.add(rig.body.clone())
  const landing=articulatedGear(rig.gear)
  mount.add(landing?.mesh??rig.gear.clone())
  root.add(mount)
  const size=visitingShips[model]
  const radius=hypot(size.width,size.length,size.height)*.5
  return {mount,landing,update(flight,eye){
    mount.visible=false
    if(!flight)return
    const {x,y,z,yaw,pitch,bank,gear,lift}=flight
    mount.position.set(x,y,z)
    mount.rotation.set(pitch,yaw,bank,'YXZ')
    // Do not substitute a parked low-resolution mesh with baked feet
    // when a distant projector crosses its normal LOD threshold.
    const ppm=eye?.projected(x,y+size.height*.5,z,radius)??Infinity
    if(ppm*radius<.92)return
    mount.visible=true
    landing?.update(gear,lift)
  }}
}

function visitingHull(slot,crew,staff,root,orbitPath,guide) {
  const {model,x,z,yaw}=slot
  const spec=visitingShips[model]
  const half=spec.height/2
  const span=max(spec.width,spec.length,spec.height)
  const escort=orbitPath&&(!crew.fleet||crew.fleet.includes('patrol'))
  const radius=orbitPath?(escort?640:449):hypot(slot.w,half,slot.d)
  const clock=orbitPath?null:guide??shipShift(slot)
  const group=new T.Group()
  group.name='Visitor · '+model
  group.position.set(x,0,z)
  group.rotation.y=yaw
  root.add(group)
  const level=new WeakMap()
  const story=spec.bank==='envoys'?envoyLife:model==='epsilon'?shipboard:
    model==='hearthline'||model==='patrol'?dutyWatch:
    ['frontier','sounder','bastion','lantern'].includes(model)?breakdown:null
  let rig,work,scene,craft
  const watch=clock&&story&&crew.species.length?reserveWatch(staff,clock,model==='needle'?3:2):staff
  const previous={a:0,b:0}
  function update(t,eye){
    if(!rig)return
    const state=clock?clock.read(t):previous
    if(orbitPath)state.a=orbitPath.move(group,t)
    craft?.update(state.flight,eye)
    const p=group.position
    const ppm=eye?.projected(p.x,p.y+half,p.z,radius)??Infinity
    group.visible=ppm>0
    if(!group.visible)return
    const camera=eye?.camera
    // Pixel hysteresis is local to the lens. A 4K main window can switch in
    // a detailed visitor much sooner than a distant projector sees it.
    const pixels=span*ppm
    const close=pixels>=(camera&&level.get(camera)?66:82)
    if(camera)level.set(camera,close)
    rig.close.visible=close
    rig.far.visible=!close&&!state.away
    rig.body.visible=!state.away
    if(rig.gear)rig.gear.visible=!state.away
    if(!close){
      work?.distant?.()
      return
    }
    rig.primary.set(story===breakdown?faultMotion(model,state,slot):state.a,
      model==='hearthline'?levelling(state):0)
    rig.secondary?.set(state.b)
    work?.update(t,state,ppm)
    scene?.update(t,state,ppm)
  }
  return {slot,group,clock,orbit:orbitPath,update,get rig(){return rig},get craft(){return craft},
    install(source,wake){
      rig=assemble(source,model,group)
      if(guide)craft=airframe(root,rig,model)
      if(clock)work=yardWork(rig,slot,crew,wake)
      if(story)scene=story({slot,crew,clock,staff:watch,rig,wake})
      if(escort)scene=honourGuard(rig,source,orbitPath)
    },
    release(){scene?.dispose();work?.dispose()}
  }
}

export function visitingFleet({plan,crew,staff,traffic,marks,lines,parent,wake}) {
  const root=new T.Group()
  root.name='Visiting fleet'
  parent.add(root)
  const assigned=plan.visitors.slice()
  const book=visitingFlights(plan,traffic)
  const transit=book.size?groundShadows(root,book.size,wake):null
  const flare=book.size?warpWake(root):null
  const entries=[]
  const banks=new Map()
  const cruise=traffic?.mode==='transit'&&(!crew.fleet||crew.fleet.includes('crown'))
  if(cruise)assigned.push({model:'crown',x:0,z:-1420,yaw:0})
  let lastTime=0,eye,disposed=false
  for(const slot of assigned){
    const {bank,flyby}=visitingShips[slot.model]
    const path=flyby?orbit(traffic.seed,traffic.at):null
    const ship=visitingHull(slot,crew,staff,root,path,book.get(slot))
    if(!flyby)hardstand(lines,slot)
    if(!banks.has(bank))banks.set(bank,[])
    banks.get(bank).push(ship)
    entries.push(ship)
  }
  const ready=Promise.all(Array.from(banks,([bank,group])=>mountHull(root,bank,source=>{
    source.removeFromParent()
    for(const ship of group) {
      ship.install(source,wake)
      ship.update(lastTime,eye)
    }
    wake?.()
  })))
  // The atlas is a shared, static deck batch. No shadow map or geometry
  // reconstruction per ship or animation frame.
  for(const slot of plan.visitors)if(!book.has(slot))marks.stamp('visitor-'+slot.model,slot.x,.024,slot.z,slot.yaw)
  return {root,ready,entries,update(t,lens,flights){
    if(flare)flare.root.visible=false
    for(const [slot,clock] of book){
      const {away,flight:f}=clock.read(t)
      const shade=away?f?.shade:1
      if(shade)transit.stamp('visitor-'+slot.model,slot.x,.024,slot.z,slot.yaw,1,1,shade)
      if(!f)continue
      const size=visitingShips[slot.model]
      flare.update(f.warpTime,f.x,f.y+size.height*.5,-630,f.z,max(76,1.61*size.width))
      if(flights&&Math.abs(f.gate.depth)<Math.abs(flights[f.index]?.depth??Infinity))flights[f.index]=f.gate
    }
    transit?.finish()
    lastTime=t
    eye=lens
    for(const ship of entries)ship.update(t,lens)
  },dispose(){
    if(disposed)return
    disposed=true
    flare?.dispose()
    for(const ship of entries)ship.release()
    // Parent owns the GLB leases and all remaining child geometry.
  }}
}
