import {seedOf} from '../../hangar-traffic.js'
import {doorCentres} from './busway-fleet.js'
import {standingTime} from './departures.js'

const {min,max,cos,sin,PI,hypot,atan2}=Math
const clamp=u=>min(1,max(0,u))
const [outdoor,indoor]=doorCentres
const aisle=.858, wait=3.573, floor=.411, platform=.125
const threshold=v=>platform+(floor-platform)*clamp((1.982-v)/.643)
const turn=(from,to,t)=>from+atan2(sin(to-from),cos(to-from))*clamp(t/.44)

// One passenger steps out of the rear vestibule, waits at the interchange
// and takes the next local via its forward door. The two people overlap
// only while the coach stands still. The route is fully seekable.
export function rider(stop,roads,traffic,crew,boarding=false) {
  const {x,z,angle}=roads.sample(stop.at)
  const c=cos(angle),s=sin(angle)
  const curb=hypot(stop.x-x,stop.z-z)-4.379
  // This is a narrow coach. Broad, many-legged travellers use the tram.
  const roster=crew.species.filter(id=>id!=='ktlitan')
  let key,seed
  return {sample(person,clock) {
    if(!roster.length)return false
    const call=traffic.arrivals(clock,stop.at)
    if(!call)return false
    const {id,elapsed:t,until}=call
    if(boarding&&t>=standingTime)return false
    const trip=boarding?id-1:id
    if(traffic.seatTaken?.(stop,trip,clock))return false
    if(key!==trip){
      key=trip
      seed=seedOf(crew.seed,stop.seed,'rider',trip)
    }
    person.seed=seed
    person.species=roster[seed%roster.length]
    // Start and finish behind a closed door. Keep the two feet in the
    // vestibule until there is room between the leaves for the shoulders.
    let u=outdoor,v=wait,yaw=0,action='idle'
    if(boarding){
      const f=clamp((t-3.036)/2.534)
      u=indoor
      v=wait+(aisle-wait)*f
      yaw=PI
      if(f>0&&f<1)action='walk'
    }else if(t<4.4){
      const f=clamp((t-.931)/2.565)
      v=aisle+(wait-aisle)*f
      if(f>0&&f<1)action='walk'
    }else{
      // Wait near the building if the following bus is still far away.
      // Leave enough time to walk back before it pulls up to the kerb.
      const mid=(indoor+outdoor)*.5
      const dx=mid-outdoor
      const dz=max(0,min(curb-wait,(until+t-6)*.54-dx))
      const travel=hypot(dx,dz)/1.135,theta=atan2(dx,dz)
      if(t<4.4+travel) {
        const f=clamp((t-4.4)/travel)
        u+=dx*f;v+=dz*f
        yaw=turn(0,theta,t-4.4)
        action='walk'
      }else if(until<travel+1){
        const f=clamp((until-1)/travel)
        u=indoor-dx*f;v+=dz*f
        yaw=turn(PI,PI-theta,until-1)
        if(until>1)action='walk'
      }else {
        u=mid;v+=dz
        yaw=turn(theta,PI,t-4.4-travel)
        if(until<travel+1.44)yaw=turn(PI-theta,PI,until-travel-1)
        if(until>travel+3&&t>travel+6)action=(person.seed%2)?'inspect':'idle'
      }
    }
    person.x=x+c*u-s*v
    person.z=z+s*u+c*v
    person.y=threshold(v)
    person.yaw=yaw-angle
    person.action=action
    person.time=clock
    return true
  }}
}
