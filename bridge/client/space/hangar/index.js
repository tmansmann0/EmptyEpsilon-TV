import * as T from 'three'
import { classicModel,nextVessel } from '../../classic-model.js'
import { deckPose, hangars, mouth,bayCount } from '../../hangars.js'
import { serviceTrack } from '../../hangar-traffic.js'
import { disposeAssembly } from './assembly.js'
import { exteriorHull } from './hulls.js'
import { groundShadows } from './ground-shadows.js'
import { hullSize } from '../../hangars.js'
import { ground,moored,descent } from './parking.js'
import { chamber } from './interior.js'
import { flightWreck } from './flight-wreck.js'
import { hullStrike } from './hull-strike.js'
import { handSample } from './hand-flight.js'
import { pressureField } from './field.js'
import { approachIncidents } from './approach-incident.js'
import { warpWake } from './warp-wake.js'

const {degToRad:rad}=T.MathUtils

function sameTraffic(a,b) {
  return a===b || !!(a && b && a.at===b.at && a.seed===b.seed && a.mode===b.mode &&
    a.limit===b.limit && a.stay[0]===b.stay[0] && a.stay[1]===b.stay[1] &&
    a.gap[0]===b.gap[0] && a.gap[1]===b.gap[1])
}

// A ship that's visible on radar during its final approach is drawn by its
// parent bay, never by two renderers. The native asset retains cache ownership.
function shuttle(pass,scale,wake) {
  const model=classicModel(pass)
  if(!model)return
  const root=new T.Group()
  root.name='Shuttle · '+pass.classicModel
  model.scale.multiplyScalar(1/scale)
  model.userData.ready.then(()=>wake?.())
  const ship=new T.Group()
  ship.add(model)
  root.add(ship)
  const charge=warpWake(root)
  return {
    root,id:pass.classicModel,radius:pass.radius,
    update(pose) {
      ship.position.set(pose.x,pose.y??0,pose.depth)
      ship.rotation.set(rad(pose.pitch??0),-rad(pose.yaw),rad(pose.roll??0),'YXZ')
      charge.update(pose.warpTime,pose.x,pose.y??0,pose.outbound?-15.8:-19,pose.depth,2.7)
      for(const light of model.userData.engineEmitter) {
        light.visible=pose.thrust>.02
        light.scale.setScalar(light.userData.baseScale*(.22+.67*pose.thrust))
        light.material.opacity=.91*pose.thrust
      }
    },
    dispose(){
      charge.dispose()
      model.userData.dispose()
      root.removeFromParent()
    },
  }
}

export function createHangar(style,glow,wake,exteriorOnly=false) {
  const approach=[nextVessel(),nextVessel()]
  const root=new T.Group(),bay=new T.Group(),{scale}=hangars[style]
  root.scale.setScalar(scale)
  root.add(bay)
  bay.position.z=-mouth
  const outside=exteriorHull(style)
  bay.add(outside.root)
  const planes=[],poses=new Array(bayCount+2),flights=new Array(5)
  let previous,manifest,tracks,incidents,room,field,crew,reception,backend,disposed=false
  const local=new T.Vector3()
  function selectExterior(camera) {
    if(!outside.ring)return
    // The spinning habitat sits outside the sealed sides of the hall.
    // The projecting eye can be outside even when the bridge is indoors.
    if(!camera||!room?.visible) {
      outside.ring.visible=true
      return
    }
    bay.worldToLocal(local.setFromMatrixPosition(camera.matrixWorld))
    const {x,y,z}=local
    outside.ring.visible=Math.abs(x)>10.03||y>2.88||y<-2.25||z<.45||z>18.5
  }
  let sampled,impact,wreck,shadow
  const update=(time,host,distance2,observer,yaw,gpu=false,camera,tick)=>{
    if(outside.ring)outside.ring.rotation.z=time*.021
    // The phone cockpit uses the carrier hull without loading animated
    // hangar interiors, traffic, deck crews or their embedded textures.
    const near=!exteriorOnly && distance2<(scale*78)**2
    if(room)room.visible=field.node.visible=near
    if(!near) {
      selectExterior(camera)
      sampled=null
      if(incidents)incidents.root.visible=false
      if(impact)impact.root.visible=false
      if(wreck)wreck.root.visible=false
      if(shadow)shadow.finish()
      if(crew){crew.dispose();crew=null}
      for(const plane of planes)if(plane)plane.root.visible=false
      return
    }
    const config=host.traffic
    const roster=host.groundCrew
    const signature=roster?.seed+'|'+roster?.faction+'|'+roster?.species+'|'+roster?.robots+'|'+(roster?.fleet?.join(',')??'auto')
    if(!room || !sameTraffic(config,previous) || signature!==manifest) {
      if(room) {
        crew?.dispose()
        crew=null
        room.userData.dispose()
        disposeAssembly(room)
      }
      // Keep the event clock shared by the hangar systems without
      // modifying interpolated snapshots or rebuilding the entire dock.
      previous=config&&{...config}
      room=chamber(style,{...host,traffic:previous},glow,wake)
      field??=pressureField()
      bay.add(room,field.node)
      incidents?.dispose()
      incidents=config?.mode==='transit'?approachIncidents({style,traffic:previous,parent:bay,wake}):null
      tracks=config && [-1,1].map(s=>serviceTrack(style,config,s))
      manifest=signature
    }else if(previous&&previous.revision!==config.revision){
      previous.events=config.events
      previous.revision=config.revision
    }
    poses.fill(null)
    flights.fill(null)
    if(tracks) {
      flights[0]=poses[0]=tracks[0](time)
      flights[4]=poses[1]=tracks[1](time)
      for(let i=0;i<2;i++)approach[i](tracks[i].next?.())
      incidents?.update(time,poses,flights)
    }
    let next=bayCount+2
    for(const raw of host.deck||[]) {
      if(raw.phase==='wake'){
        // No duplicate hull after returning to planar impulse flight.
        const i=raw.x< -2.3?1:raw.x>2.3?3:2
        if(!flights[i]||Math.abs(raw.depth)<Math.abs(flights[i].depth))flights[i]=raw
        continue
      }
      const pass=handSample(tick,time,raw,'deck')
      const pose=deckPose(pass,time)
      const manual=pass.phase==='manual'
      const index=manual?next++:1+(pass.bay??pass.lane+1)
      const p=poses[index]=manual?pass:{...pass,...pose,
        y:moored(pass,scale)/scale*descent(pass,time),thrust:pass.phase==='parked'?0:.82}
      if(manual && p.depth>.1&&p.classicModel){
        const deck=ground(scale),gap=Math.max(0,(p.y*scale-hullSize(p).keel-deck)*100)
        const strength=.83/(1+gap/(.12+p.radius*37))
        if(strength>.035){
          shadow??=groundShadows(bay,24,wake)
          shadow.hull(p,p.x,(deck+.0004)/scale,p.depth,-rad(p.yaw),1/(scale*100),strength)
        }
      }
      const i=[2,1,3][pass.lane]
      if(pass.phase!=='parked' && Math.abs(p.depth)<Math.abs(flights[i]?.depth??Infinity))flights[i]=p
    }
    shadow?.finish()
    for(let i=0;i<poses.length;i++) {
      const p=poses[i]
      if(p?.secured)p.y=moored(p,scale)/scale*p.secured
      let ship=planes[i]
      if(!p || p.own) {
        if(ship)ship.root.visible=false
        continue
      }
      if(ship?.id!==p.classicModel || ship?.radius!==p.radius) {
        ship?.dispose()
        ship=planes[i]=shuttle(p,scale,wake)
        if(ship)bay.add(ship.root)
      }
      if(ship) {
        ship.root.visible=true
        ship.update(p)
      }
    }
    const hits=[]
    for(const pass of host.deck||[])if(pass.hits)hits.push(...pass.hits)
    // A destroyed observer keeps its final eye but no live ship on deck.
    if(observer?.berth?.host===host.id && observer.berth.hits && !host.deck?.some(p=>p.own))
      hits.push(...observer.berth.hits)
    if(hits.length){
      impact??=hullStrike(bay,scale)
      impact.root.visible=true
      impact.update(time,hits)
    }else if(impact)impact.root.visible=false
    const loss=observer?.hull===0&&observer.berth?.host===host.id&&observer.berth.wreck
    if(wreck&&wreck.at!==loss?.at){wreck.dispose();wreck=null}
    if(loss) {
      wreck??=flightWreck(bay,scale,observer,gpu,wake)
      wreck?.update(time,camera)
    }
    selectExterior(camera)
    room.userData.update(time,poses,flights,camera,gpu)
    // Cast rigs load only for an actual flight deck. They never enter
    // the dependency graph for hails or normal travel.
    if(host.groundCrew && !root.userData.ready) {
      root.userData.ready=import('./reception.js').then(module=>{
        if(disposed)return
        reception=module.reception
        wake?.()
      }).catch(error=>console.warn('Deck crew unavailable',error))
    }
    if(crew && backend!==gpu){crew.dispose();crew=null}
    if(reception && host.groundCrew) {
      if(!crew) {
        backend=gpu
        crew=reception(room.userData.plan,gpu,wake)
        bay.add(crew.root)
      }
      crew.update(time,host,observer,yaw,camera)
    }
    room.userData.syncFloor()
    sampled={time,host,observer,yaw}
    field.update(time,flights,scale,host.hangarField)
  }
  // The main eye draws first. The projected camera then borrows this
  // same scene at the same instant with a different visible subset.
  root.userData.selectView=(camera,preview=false,bearing)=>{
    if(!sampled||disposed)return
    const {time,host,observer,yaw}=sampled
    selectExterior(camera)
    room.userData.selectView(time,camera)
    crew?.update(time,host,observer,bearing??yaw,camera,preview)
    room.userData.syncFloor()
  }
  root.userData.update=update
  root.userData.dispose=()=>{
    disposed=true
    for(const release of approach)release()
    crew?.dispose()
    incidents?.dispose()
    wreck?.dispose()
    room?.userData.dispose()
    for(const ship of planes)ship?.dispose()
    disposeAssembly(root)
  }
  return root
}
