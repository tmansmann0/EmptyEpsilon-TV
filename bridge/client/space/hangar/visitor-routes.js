import {seedOf} from '../../hangar-traffic.js'
import {movement} from './choreography.js'

const pace={stroll:.72,walk:1.15,hurry:1.65,run:2.8}
export const right=Math.PI/2,left=-right

export function route(x,z,yaw=0){
  return movement([x,z,yaw]).hold(.52,'idle')
}

export function walk(p,x,z,action='walk'){
  return p.go(x,z,action,pace[action])
}

// Wait for an appointment without freezing the first person to arrive.
// Only called when planning a visit, never for individual animation frames.
const pastimes=['inspect','idle','scan','stretch','game','idle']
export function wait(p,end,seed,yaw=0,choices=pastimes){
  for(let i=0;p.at<end-.001;i++){
    const pick=seedOf(seed,'wait',i)
    const remaining=end-p.at
    const span=3.1+(pick%42)/10
    p.hold(remaining<span+1?remaining:span,choices[(seed+i)%choices.length],
      yaw+((pick>>>8)%21-10)*.047)
  }
}

export function beat(a,b,duration,one,two,ya=right,yb=left){
  a.hold(duration,one,ya)
  b.hold(duration,two,yb)
}

export function home(p,period,seed,action='walk',reply){
  const [x,z,yaw]=p.home
  walk(p,x,z,action)
  if(reply&&p.at<reply.at-.75&&period-reply.at>8.6){
    // This neighbour has finished playing and is in sight of the lift.
    // Cut short a wait, never a walk or another appointment.
    const {at,events,shared}=reply
    const toward=shared?left:right
    events.push({at,name:shared?'copy postcard':'show the way back'})
    wait(p,at,seed,yaw)
    p.hold(1.47,'wave',toward).hold(3.31,shared?'pose':'point',toward)
    p.hold(2.13,shared?'laugh':'salute',toward)
  }
  wait(p,period-1.09,seed,yaw)
  p.until(period,'idle',yaw)
}
