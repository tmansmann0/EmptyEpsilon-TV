// The bench, access lift, photographer and parts runner have distinct
// addresses in the rescue station. Work orders and outbound flights share
// the incident clock. A projection joining late sees the same traffic.
import {Vector3 as V} from 'three'
import {dock,delivery,sortie} from './response-station.js'
import {ease} from './choreography.js'

const {PI,max,min,atan2,cos,sin}=Math
export const deckZ=-.565
const up=new V(0,1,0)

export function photoFlight(order,t){
  const {site,photos}=order
  const s=site.direction
  const from=photos[0].at-5.14,end=photos.at(-1).end+4.23
  let x=s*7.17,y=site.height+3.6,z=-10.64
  let start=from
  function move(dx,dy,dz,stop){
    const k=ease((t-start)/(stop-start))
    x+=(dx-x)*k;y+=(dy-y)*k;z+=(dz-z)*k
  }
  for(const [i,shot] of photos.entries()){
    const offset=[2.1,-3.67,-1.69][i]
    move(s*offset,site.height+[-.56,1.18,-1.91][i],[-3.87,-4.46,-3.06][i],shot.at)
    start=shot.end
  }
  move(-s*6.3,site.height+4.11,-9.07,end)
  y+=.052*cos(2.6*t)
  const p=site.point(x,y,z),aim=site.point(.007,site.height,.553)
  return {from,end,x,y,z,p,aim,yaw:atan2(aim.x-p.x,aim.z-p.z)}
}
export function workshopFlights(order,station,leave){
  const {site,start,plantAt,depart,finish}=order
  const routes=[]
  const register=(path,key)=>{
    routes.push(path)
    order[key]=path
    return path
  }
  function drop(id,key,x,z,at,end,clearance){
    const p=site.point(x,0,z)
    register(delivery(station,id,leave+at,p,leave+end,p,site.yaw,{clearance}),key)
  }
  // The lift waits clear of the workface while the survey is taken.
  // Offload the locker before anyone reaches it, then wait for the
  // runner to leave and for the crew to step out before collecting it.
  drop(dock.access,'liftFlight',0,deckZ-28,plantAt,depart+11.37,4)
  drop(dock.bench,'benchFlight',site.shop,-11.12,start+1.59,finish+1.1,26)
  if(order.run){
    const p=site.point(site.shop+Math.sign(site.shop)*2.38,.482,-8.35)
    register(sortie(station,dock.porter,leave+start+7.5,p,leave+finish-4.42,p,
      {height:.482,heading:site.yaw+PI,clearance:12,fast:true}),'runnerFlight')
  }
  if(order.robot){
    const first=photoFlight(order,0)
    const a=photoFlight(order,first.from),b=photoFlight(order,first.end)
    const path=sortie(station,dock.camera,leave+a.from,a.p,leave+b.end,b.p,
      {height:1.16,heading:a.yaw,returnHeading:b.yaw,clearance:0,fast:true})
    Object.assign(path,{name:'adjuster',kind:'lens',scale:.91})
    register(path,'cameraFlight')
  }
  const {responder,call}=order.proof
  if(responder)routes.push(responder.route)
  if(call)routes.push(call.route)
  order.logistics=routes
  order.finish=max(...routes.map(p=>p.finish-leave))+1.8
}

// Convert a whole assembly, including the deployed tools, to a carrier
// pose in site space. Objects keep their real dimensions when flying.
export function transportFrame(site,path,t){
  const pivot=path.out.dest
  const leg=path.drop===undefined?path.sample(t):path.sample(t,pivot)
  if(!leg)return null
  const origin=leg.anchor??leg.p
  const angle=leg.angle??(leg.yaw-site.yaw-PI)
  const convert=p=>p.sub(site.origin).applyAxisAngle(up,-site.yaw)
  const centre=convert(pivot.clone())
  const dest=convert(origin.clone())
  const map=p=>p.sub(centre).applyAxisAngle(up,angle).add(dest)
  return {angle,map,dest,carrier:leg.tractor&&convert(leg.tractor.clone()),live:leg.live,power:leg.power}
}
