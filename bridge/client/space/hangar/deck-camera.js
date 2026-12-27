import * as T from 'three'
import { hangars,mouth,deckPose } from '../../hangars.js'

import { harbourPlan } from './plan.js'
const charts=new Map()
import { unit,ground,moored } from './parking.js'
import { incidentPlan,incidentState } from './approach-incident-plan.js'
import { serviceTrack } from '../../hangar-traffic.js'

const {sin,cos,PI}=Math
const look=new T.Vector3()
// Only the Deck feed cuts to a GM call. A player looking out of a
// window, launching or following a different projection keeps control.
const tracking=new WeakMap()
function watchEvent(camera,player,pose,dx,dy,style,traffic,time){
  const cue=traffic?.events?.find(e=>time>=e.at-(e.sign?1.1:e.lane!=null?1.8:5)&&time<=e.end)
  if(!cue)return false
  const {scale}=hangars[style],age=time-cue.at
  const set=(point,x,y,z)=>{
    const u=x-pose.x*scale,v=z-pose.depth*scale
    point.set(player.x+u*dy-v*dx,y,-player.y+v*dy+u*dx)
  }
  if(cue.sign){
    const sign=cue.sign
    let shot=tracking.get(camera)
    if(shot?.key!==cue.key||shot.at!==cue.at){
      const event=incidentPlan(style,traffic)?.at(cue.at)
      if(!event)return false
      shot={event,track:serviceTrack(style,traffic,sign),key:cue.key,at:cue.at}
      tracking.set(camera,shot)
    }
    const {event,track}=shot
    const {ship}=incidentState(event,time,track(time))
    if(!ship)return false
    const range=Math.max(.88,event.radius*2.13)
    const y=ship.secured?moored(ship,scale)*ship.secured:(ship.y??0)*scale
    const z=Math.max(ship.depth*scale,.1)
    set(look,ship.x*scale,y,z)
    set(camera.position,ship.x*scale-sign*range,y+.31*range,z+.63*range)
  }else{
    const place=(p,x,y,z)=>set(p,(cue.x+x)*unit,ground(scale)+y*unit,(cue.z+z)*unit)
    if(cue.kind==='rollover'){
      const c=cos(cue.yaw),s=sin(cue.yaw)
      place(camera.position,6*c+10*s,4.6,10*c-6*s)
      place(look,1.6*s,1.05,1.6*c)
    }else{
      const side=cue.lane===2?-1:1
      const u=T.MathUtils.smoothstep(age,-.8,2.55)
      place(camera.position,side*107,68,71)
      place(look,-42+(42+side*26)*u,11-4*u,-84+105*u)
    }
  }
  camera.lookAt(look)
  camera.updateMatrixWorld()
  return true
}

export function deckCamera(camera,player,ship,time,reduced,view='deck',hostStyle,traffic) {
  const {berth}=ship
  const pose=ship.hangar||!berth?null:deckPose(berth,time)
  const a=(player.heading-(pose?.yaw||0))*PI/180,dx=sin(a),dy=cos(a)
  if(view==='workshop' && (ship.hangar||hostStyle)) {
    const {scale}=hangars[ship.hangar||hostStyle]
    const x=ship.hangar?0:pose.x,z=ship.hangar?mouth:pose.depth
    const place=(point,u,h,v)=>point.set(player.x+((u-x)*dy-(v-z)*dx)*scale,h*scale,
      -player.y+((u-x)*dx+(v-z)*dy)*scale)
    const pan=reduced?0:sin(time*.213)
    place(camera.position,-.86+.887*pan,.642,14.013)
    camera.lookAt(place(look,-.557,.118,16.932))
    camera.updateMatrixWorld()
    return
  }
  // On the mother ship the same switch is the flight controller's view
  // from the aft gallery, with all three cradles and the air curtain in shot.
  if(ship.hangar) {
    const {scale}=hangars[ship.hangar]
    const aft=(17.47-mouth)*scale
    camera.position.set(player.x-aft*dx,1.94*scale,-player.y+aft*dy)
    camera.rotation.set(-.246,-a,0,'YXZ')
    camera.updateMatrixWorld()
    return
  }
  if(!berth || !['parked','launch'].includes(berth.phase))return
  const t=Math.max(0,time-(berth.dockedAt??berth.at))
  const wall=view==='concourse'
  const style=hostStyle??berth.style??'orbital'
  if(view==='deck'&&berth.phase==='parked'&&watchEvent(camera,player,pose,dx,dy,style,traffic,time))return
  if(!charts.has(style))charts.set(style,harbourPlan(style,0,true))
  const chart=charts.get(style)
  const here=chart.berths[(berth.bay??berth.lane+1)-1]
  const site=wall?chart.terminalsByRail[berth.lane]:here.platforms.find(o=>o.side==='bow')
  const u=site.x*unit-pose.x*chart.scale,v=site.z*unit-pose.depth*chart.scale
  const x=player.x+u*dy-v*dx,z=-player.y+v*dy+u*dx
  const right=cos(a-site.yaw),ahead=sin(a-site.yaw)
  const h=ground(chart.scale)
  // Both rails stay in front of the pedestrian aisle. The aisle, scanner
  // and market sit between the two shots and never cross the sightlines.
  const place=(point,u,v,w)=>point.set(x+unit*(u*right-w*ahead),h+v*unit,z+unit*(u*ahead+w*right))
  const pan=reduced?0:sin(t*.144)
  if(wall) {
    place(camera.position,7.09+1.7*pan,2.07,-2.31)
    camera.lookAt(place(look,6.24+.46*pan,1.48,-8.43))
  } else {
    const sway=reduced?0:cos(t*.233)
    place(camera.position,-5.39+1.68*pan,2.39+.285*sway,4.95+.34*sway)
    camera.lookAt(place(look,-5.47+.49*pan,1.47,-2.34))
  }
  camera.updateMatrixWorld()
}
