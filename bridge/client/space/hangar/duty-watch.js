import { seedOf } from '../../hangar-traffic.js'
import { relative } from './passengers.js'
import { movement, mix } from './choreography.js'
import { windowAt } from './breakdown-watch.js'
import { boresight, calibration } from './boresight.js'

const bed=57.005575
const { sin, PI }=Math

// One pair of levelling jacks sticks. Settle before the case can brush
// the bed guides on the return stroke. The hoist never rotates the hull.
export function levelling({u,retry,port,variant}){
  if(!retry)return 0
  const strain=windowAt(u,.292,.332,.418,.465)
  const settle=windowAt(u,.449,.468,.469,.489)
  return (port?1:-1)*((variant===2?.016:.021)*strain-.004*settle)
}

// The inspector works from inside the four ropes. It looks at the
// inboard edge of the shoe, keeping the ray clear of the vertical line.
export function hitch(t,state,primary,aim,position){
  const {u,attention,port,load}=state
  const pin=primary.hooks[(port?0:2)+(load%2)]
  const sign=Math.sign(pin.x)
  const approach=windowAt(u,.258,.335,.45,.534)
  aim.copy(pin)
  aim.x-=sign*.379
  aim.y-=.124
  aim.applyQuaternion(primary.mesh.quaternion).add(primary.mesh.position)
  const survey=sin(.78*t)
  const plain=primary.contact
  position.set(mix(2.83*sin(.362*t),aim.x-sign*1.38,approach),
    mix(plain.y+6.03,aim.y+1.88-.437*attention,approach)+.149*survey,
    mix(plain.z+2.61*sin(t*.417),aim.z+.562*survey,approach))
}

// Two walks behind the rails, connected to the pressure doors in the
// shoulders. They are part of this ship and sit 57 metres above the floor.
function marshal(period,state,i){
  const side=i?-1:1
  const faultSide=state.port===!!i
  const azimuth=-side*PI/2
  const gate=[12.68*side,50.81,0]
  const path=movement(gate)
  const first=state.load%2?58.42:52.13
  const other=110.55-first
  const lip=side*10.82
  path.hold(i?2.68:1.7)
    .go(12.68*side,54.53).go(lip,54.53)
    .until(.082*period,'inspect',azimuth)
    .until(.15*period,i?'scan':'guide',azimuth)
    .go(lip,first).until(.238*period,i?'guide':'inspect',azimuth)
    .until(.294*period,'scan',azimuth)
  if(state.retry){
    path.hold(1.94,faultSide?'panic':'point',[side*8,first])
    if(faultSide){
      path.go(12.71*side,first,'hurry',1.65)
        .until(.369*period,'scan',[side*8,first])
        .until(.414*period,'guide',[side*8,first])
        .until(.451*period,'inspect',[side*8,first])
    }else{
      path.go(lip,other,'hurry',1.65)
        .until(.384*period,'point',[-side*8,first])
        .until(.452*period,'inspect',[-side*8,first])
    }
    path.until(.49*period,'relief',azimuth)
  }else{
    path.go(lip,other,'stroll',.72)
      .until(.397*period,'scan',azimuth)
      .until(.433*period,'point',azimuth)
      .until(.49*period,'inspect',azimuth)
  }
  return path.go(lip,55.15).until(.592*period,i?'inspect':'guide',azimuth)
    .go(13.2*side,55.15).until(.661*period,'scan',azimuth)
    .until(.715*period,'inspect',azimuth)
    .until(.77*period,state.retry?'guide':'salute',azimuth)
    .go(12.68*side,52.86).until(.845*period,'inspect',[0,55])
    .back().until(period,'idle',0)
}

export function dutyWatch({slot,rig,staff,crew,clock}){
  const lens=slot.model==='patrol'
  const fixture=lens?boresight(rig):null
  const task=lens?calibration:marshal
  let disposed=false
  if(crew.species.length)for(let i=0;i<2;i++){
    const seed=seedOf(crew.seed,slot.seed,'watch',i)
    const species=crew.species[seed%crew.species.length]
    const id={seed,species,form:'full',faction:crew.faction,outfit:'uniform'}
    let turn,path
    staff.scheduled({sample(p,t){
      if(disposed)return false
      const s=clock.read(t)
      if(turn!==s.turn){
        turn=s.turn
        path=task(clock.period,s,i)
      }
      path.pose(s.u*clock.period,p)
      Object.assign(p,relative(slot,p.x,p.z,lens?0:bed,p.yaw),id)
      p.time=p.action==='idle'?t:p.seconds
      if(p.from==='idle')p.fromTime=t
      return p
    }})
  }
  return {update(t,state,ppm){fixture?.update(t,state,ppm)},dispose(){
    disposed=true
    fixture?.dispose()
  }}
}
