// A dispatch sheet names a wall stall and the two real poses at which
// each unit hands over to (and back from) the local work simulation.
import {Vector3 as V,Quaternion} from 'three'
import {dock,sortie,delivery,onWatch} from './response-station.js'
import {ease,clamp} from './choreography.js'
import {liftSource} from './skid-haul.js'

const {PI,max,min,sin,cos,atan2}=Math
const v=(...a)=>new V(...a)
const angle=(p,q)=>atan2(q.x-p.x,q.z-p.z)
export function scanPose(r,t){
  const {site,rig}=r
  const end=rig?rig.atJack-1:r.inspect+17
  const u=clamp((t-r.inspect)/(end-r.inspect)),a=(u-.5)*2.62
  const fly=ease((r.inspect-t)/4)+ease((t-end)/3)
  return {
    p:site.point(site.extent*cos(a)+5.75+fly*24,19*sin(a),6.24+3.43*sin(u*PI)+14*fly),
    aim:site.point(site.extent*.7*cos(a),9*sin(a),site.a.p.y)
  }
}
export function salvagePose(h,t,i){
  const end=h.patch?.finish??h.end,item=v()
  h.sample(max(h.start,t),item,new Quaternion())
  const incoming=ease((h.start-t)/4.92),away=ease((t-end)/4.95)
  const service=ease((t-h.down+1.4)/2.6)
  const p=item.clone().lerp(h.lane,ease((h.depart-t)/1.27))
  if(h.entry){
    const {hand,source,out,q}=h.entry
    p.y+=2.84*(1-service)
    p.addScaledVector(hand,service)
    // Back the tool out through the same gap before climbing.
    const k=t-end
    if(k>0)p.copy(source).lerp(out,ease(k/1.18)).lerp(q,ease((k-1.18)/2.35))
    p.y+=16*ease((k-3.53)/1.42)
  }else{
    p.addScaledVector(h.normal,3.89*service+25*away)
    p.y+=2.84-.57*service+away*16
  }
  p.x+=incoming*(i%2?26:-26)
  p.y+=incoming*16+.079*sin(t*2.67)
  return {p,item,aim:t>=h.end&&h.patch?h.patch.aim(t):item}
}

export function prepareDispatch(e){
  const {response:r,leave,service}=e
  const {station,leak,rig,salvage,site}=r
  const routes=[],air=[],road=new Map()
  function fly(name,id,kind,scale,at,p,end,q,options={}){
    const path=sortie(station,id,at,p,end,q,{height:scale*.84+.17,
      heading:angle(p,site.a.p),returnHeading:angle(q,site.a.p),clearance:(id%6)*7,...options})
    Object.assign(path,{name,kind,scale})
    air.push(path);routes.push(path)
  }
  function deliver(id,at,p,end,q){
    const path=delivery(station,id,at,p,end,q,site.angle,{clearance:(id-dock.skate)*6})
    road.set(id,path);routes.push(path)
  }
  function launch({name,id,kind,scale,height},at,p,end,q,opts){
    fly(name,id,kind,scale,at,p,end,q,{height,...opts})
  }
  if(leak)launch(onWatch[0],leak.launch,leak.position(leak.launch),
    leak.safe+5.9,leak.position(leak.safe+5.9),{fast:true,clearance:0})
  const inspectAt=r.inspect-4,inspectEnd=(rig?rig.atJack-1:r.inspect+17)+3
  launch(onWatch[1],inspectAt,scanPose(r,inspectAt).p,inspectEnd,scanPose(r,inspectEnd).p)
  if(salvage){
    for(const [i,j] of salvage.sweep.entries()){
      const at=j.first-3.4,end=j.finish
      const p=j.sample(at,v()),q=j.sample(end,v())
      p.y+=8+.032*sin(at*5);p.z-=16
      q.y+=.032*sin(end*5)
      fly('sweep'+i,dock.sweep+i,'lens',.62,at,p,end,q,{fast:true})
    }
    for(const [i,h] of salvage.heavy.entries()){
      const at=h.start-4.92,end=(h.patch?.finish??h.end)+4.95
      // Keep the two stabilisation stalls free in a medical call.
      const spare=e.emergency?.lift?[29,33]:[dock.jack,dock.jack+1]
      fly('sling'+i,i<6?dock.cut+i:spare[i-6],h.retire?'fork':'repair',1.23,
        at,salvagePose(h,at,i).p,end,salvagePose(h,end,i).p,{fast:h.retire})
    }
  }
  if(rig){
    for(const j of rig.jobs){
      const pos=t=>j.point.clone().addScaledVector(j.normal,29.53).add(v(0,.32+.24*cos(2.9*t),0))
      fly('fit'+j.index,dock.legs+j.index,'repair',1,j.at-4,pos(j.at-4),j.finish+3,pos(j.finish+3))
    }
    if(!rig.beam){
      const pose=r.sample(0).a,halt=r.sample(leave).a
      for(const [i,s] of rig.relays.entries()){
        const q=rig.trolley(i,s.at,pose,leave)
        const out=rig.trolley(i,Infinity,halt,leave)
        deliver(dock.skate+i,s.at,q.p,out.exit+16.7,out.p)
        if(!s.leading)continue
        const start=s.meet-17.3,finish=s.back+16
        deliver(dock.capstan+(s.sign>0?1:0),start,rig.wincher(i,start,pose,leave).tractor,
          finish,rig.wincher(i,finish,halt,leave).tractor)
      }
    }
  }
  if(r.tow||rig?.beam){
    const early=rig?.beam
    const lock=early?rig.atJack:leave-2.41
    const at=lock-8.53,end=r.tow?Infinity:rig.lowered+6.73
    for(const i of site.eyes.keys()){
      const s=i?1:-1
      const pick=t=>{
        const {a}=r.sample(t)
        return liftSource(site,a,i,t,1,rig?.roll)
      }
      const p=pick(at)
      // Escort craft leave the station with a disabled ship. They stay
      // with it on the outbound traffic route.
      fly('tractor'+s,dock.escort+i,'fork',3.14,at,p,end,r.tow?p:pick(end),{height:3.17})
    }
  }
  if(service){
    const {tow,logistics,cameraFlight}=service
    routes.push(...logistics)
    if(cameraFlight)air.push(cameraFlight)
    if(service.proof.responder)air.push(service.proof.responder.route)
    for(const s of [-1,1]){
      const pos=t=>tow.pose(t).p.add(v(s*43.8,38+.19*cos(t),-2.3))
      const end=tow.ready+4.14
      fly('return'+s,dock.return+(s>0?1:0),'fork',3.14,leave,pos(0),leave+end,pos(end),{height:3.17})
    }
  }
  for(const c of e.emergency?.lift?.crane??[]){
    routes.push(c.path)
    air.push(c.path)
  }
  for(const patient of e.emergency?.patients??[])routes.push(patient.route)
  const finish=routes.reduce((t,v)=>max(t,Number.isFinite(v.finish)?v.finish:0),leave+(r.flight?.end??16))
  return r.dispatch={routes,air,road,finish}
}
