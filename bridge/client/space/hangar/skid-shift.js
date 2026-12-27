// Foot traffic uses the crew door between the two tool lockers. Arrive
// on shift before the approach. Surviving workers leave by that same
// door. Injured workers travel all the way back with the ambulance.
import {movement,ease} from './choreography.js'
import {staffAt,pavement} from './skid-evade.js'

const {max,atan2}=Math
const entry=new WeakMap()
export const crewDoor=-25.59
export const musterStart=-68
const inside=5.54,threshold=7.03,walkway=9.85
const onPost=-9.2
const face=v=>atan2(v.x,v.z)
const go=(path,p,gait='walk')=>path.go(p.x,p.z,gait,gait==='hurry'?1.65:1.15)

function inbound(shift){
  if(entry.has(shift))return entry.get(shift)
  const point=shift.point
  const origin=point(crewDoor,inside)
  const arrivals=pavement.map((row,i)=>{
    const post=staffAt(shift,i,onPost)
    const path=movement([origin.x,origin.z,face(shift.out)])
    const gait=i===0?'walk':'hurry'
    const turn=point(-15.48,row[1])
    go(path,point(crewDoor,walkway))
    go(path,point(-16.24,walkway),gait)
    go(path,turn)
    go(path,post.p,gait)
    const start=musterStart+2+[21,7,14,0][i]
    const wait=onPost-start
    path.until(wait-3.1,i%2?'inspect':'scan',face(shift.out))
    path.until(wait,'idle',post.yaw)
    return {start,path,post,door:start+.094+(threshold-inside)/1.15}
  })
  entry.set(shift,arrivals)
  return arrivals
}

export function endShift(e,scene){
  const {shift,endOfAid,workers}=scene
  const portal=shift.point(crewDoor,inside)
  const clear=max(endOfAid+2.8,e.solve.traffic?.cars.length?e.roadClear+24:0,scene.lift?.end??0)
  let last=clear
  // Backtrack on the outside of the access lane once it has cleared.
  // Stagger arrivals at the door even if two people fled to one spot.
  for(const w of workers.filter(w=>!w.fall).sort((a,b)=>a.p.distanceToSquared(portal)-b.p.distanceToSquared(portal))){
    const here=w.stand?.p??w.p
    const path=movement([here.x,here.z,w.stand?.facing??w.yaw])
    const u=here.clone().sub(shift.origin).dot(shift.ahead)
    const distance=here.clone().sub(shift.origin).dot(shift.out)
    const startAt=max(clear+w.index*1.21,w.stand?.stop??0)
    const z=max(walkway,distance+1.81)
    go(path,shift.point(u,z))
    go(path,shift.point(crewDoor,z))
    go(path,portal)
    const start=max(startAt,last+3.66-path.at)
    last=start+path.at
    w.exit={start,path,door:last-.094-(threshold-inside)/1.15}
  }
  scene.shiftEnd=last+1.41
}

export function gateAt(e){
  if(!e?.initial?.crossing||e.age<musterStart)return 0
  const t=e.age
  const aperture=door=>ease((1.36-Math.abs(t-door))/.74)
  let open=0
  if(t<onPost){
    for(const row of inbound(e.initial.crossing))open=max(open,aperture(row.door))
  }else if(e.emergency&&t<=e.emergency.shiftEnd){
    for(const w of e.emergency.workers)if(w.exit)open=max(open,aperture(w.exit.door))
  }
  return open
}

export function dutyPose(e,i){
  const t=e.age
  let route
  if(t<0){
    if(!e.initial?.crossing||t<musterStart)return false
    const row=inbound(e.initial.crossing)[i]
    if(t<row.start)return false
    if(t<onPost)route=row
    else{
      const {p,yaw,speed}=staffAt(e.initial.crossing,i,t)
      return {x:p.x,y:0,z:p.z,yaw,time:t-onPost,action:speed>.85?'walk':speed?'stroll':'scan',
        from:'idle',fromTime:t-onPost,blend:ease((t-onPost)/.21)}
    }
  }else{
    route=e.emergency?.workers[i].exit
    if(!route||t<route.start)return
    if(t>route.start+route.path.at)return false
  }
  const pose=route.path.pose(t-route.start)
  pose.time=pose.seconds
  return pose
}
