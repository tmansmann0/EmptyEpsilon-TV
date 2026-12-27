import * as T from 'three'
import { hangars,mouth,deckPose } from '../../hangars.js'

import { harbourPlan } from './plan.js'
const charts=new Map()
import { unit,ground } from './parking.js'

const {sin,cos,PI}=Math
const look=new T.Vector3()
export function deckCamera(camera,player,ship,time,reduced,view='deck',hostStyle) {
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
