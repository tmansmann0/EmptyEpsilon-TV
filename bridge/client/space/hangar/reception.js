import * as T from 'three'
import { turnTime } from '../../hangars.js'
import { factionBy } from '../../peoples/catalog.js'
import { seedOf } from '../../hangar-traffic.js'
import { unit,ground } from './parking.js'
import { disposeAssembly } from './assembly.js'
import { berths,sideOf } from './causeway.js'
import { groundShadows } from './ground-shadows.js'
import { roadway } from './gangway.js'
import { paintLayout } from './plan.js'
import { connections,sockets } from './couplings.js'
import { sightline } from './sightline.js'
import {handheldDeck} from '../mobile-graphics.js'
import { district } from './district.js'

// The tow motor rests on two tyres and a caster. The separate power
// pallet hovers, so its footprint is wider and softer than the tread.
function tugShadows(marks,{x,y,z,yaw}) {
  const c=Math.cos(yaw),s=Math.sin(yaw)
  marks.stamp('freight-tug',x,y+.029,z,yaw)
  function contact(u,v) {
    marks.stamp('shoe',x+c*u+s*v,y+.028,z+c*v-s*u,yaw,.222,.247,.89)
  }
  contact(0,1.731)
  for(const sign of [-1,1])contact(.441*sign,1.257)
}

// The service equipment moves to the visiting ship. Everything else,
// including every lift, terminal and its actors, lives on the quay.
function mooring(pass,site,scale,crew,wake) {
  const root=new T.Group()
  root.name='Hooks · '+site.bay
  root.position.set(site.x,0,site.z)
  root.rotation.y=site.yaw
  const path=berths(pass),{loopInset}=paintLayout(site)
  for(const [i,part] of path.entries())part.r=Math.min(part.r,(i%2?site.w:site.d)-loopInset)
  const fittings=sockets(pass,scale)
  const road=roadway(root,path,crew,factionBy(crew.faction).colors[2],fittings.ports,wake)
  const marks=groundShadows(root,256,wake)
  const link=connections(root,pass,scale,path[1].r,fittings,wake)
  return {root,update(time,p,elapsed,camera){
    link(p,time)
    for(const v of road.update(elapsed,camera,marks)) {
      if(v.kind==='freight')tugShadows(marks,v)
      else marks.stamp('pool',v.x,v.y+.033,v.z,v.yaw,.79,v.kind==='ladder'?2.7:1.035,.79)
    }
    marks.finish()
  },dispose(){road.dispose();disposeAssembly(root)}}
}
function arrival(pass,time) {
  if(pass.phase==='enter'||pass.phase==='abort'){
    const age=time-pass.at
    return (pass.phase==='abort'?pass.reverse-age:age)-pass.align-pass.flight-turnTime
  }
  return time-(pass.dockedAt??pass.at)
}

export function reception(plan,gpu,wake) {
  const {scale,berths,terminalsByRail}=plan
  const root=new T.Group(),links=new Map(),sites=new Map()
  root.name='Port operations'
  root.scale.setScalar(unit/scale)
  root.position.y=ground(scale)/scale
  const lens=sightline()
  let next=0
  function remove(items,active){
    for(const [key,item] of items) if(!active.has(key)){
      item.dispose()
      items.delete(key)
    }
  }
  return {
    root,
    update(time,host,observer,yaw=0,camera,preview=false) {
      const view=lens.set(root,camera)
      const active=new Set(),work=new Map()
      const {groundCrew:floor}=host
      const eye=observer?.berth
      let selected
      for(const p of host.deck||[]){
        // Nearby ships still move on the same clock. Only the player's
        // service roads and boarding crew need individual rigs on Android.
        if(p.phase==='manual'||p.phase==='wake'||(handheldDeck&&!p.own))continue
        const site=berths[(p.bay??p.lane+1)-1]
        const crew=p.own?eye?.crew:p.team
        if(!site||!crew)continue
        const key=site.bay+'-'+crew.seed
        let gear=links.get(key)
        if(!gear){
          gear=mooring(p,site,scale,crew,wake)
          root.add(gear.root)
          links.set(key,gear)
        }
        const elapsed=arrival(p,time)
        gear.update(time,p,Math.max(0,elapsed),camera)
        active.add(key)
        for(const zone of site.platforms) {
          if(handheldDeck && zone.side!=='bow')continue
          work.set(zone,{crew,elapsed})
          if(p.own && zone.side===sideOf(yaw))selected=zone
        }
      }
      // The public gallery also runs when the berth beside it is empty.
      // Its deck camera remains at the terminal even from a distant berth.
      for(const zone of terminalsByRail)if(zone && !work.has(zone) && floor) {
        if(handheldDeck && (eye?.host!==host.id||eye.lane!==berths[zone.bay-1].lane))continue
        const nearby=eye?.host===host.id && eye.lane===berths[zone.bay-1].lane && eye.crew
        const crew={...floor,
          seed:seedOf(floor.seed,zone.bay),
          activity:'reception',
          staff:nearby?.staff??floor.staff??floor.species.slice(0,5)}
        work.set(zone,{crew,elapsed:time})
      }
      remove(links,active)
      const keys=new Set()
      let index=0
      for(const [zone,{crew,elapsed}] of work) {
        const key=zone.bay+'-'+zone.side+'-'+crew.seed
        keys.add(key)
        let area=sites.get(key)
        if(handheldDeck && !area && view && view.projected(zone.x,zone.y+3,zone.z,34)<5)continue
        if(!area) {
          area=district(crew,zone,berths[zone.bay-1].lane,factionBy(crew.faction).colors[2],gpu,wake)
          root.add(area.root)
          sites.set(key,area)
        }
        const early=!preview&&elapsed < -turnTime
        // Include the full width and depth of the gallery and its catwalk.
        area.root.visible=!view||!!view.sample(zone.x,zone.y+3,zone.z,34)
        if(area.root.visible && (!early||area.restore||index===next%work.size))area.update(Math.max(0,elapsed),early,camera,preview)
        area.illuminate(zone===selected)
        index++
      }
      next++
      remove(sites,keys)
    },
    dispose() {
      remove(sites,new Set())
      remove(links,new Set())
      disposeAssembly(root)
    },
  }
}
