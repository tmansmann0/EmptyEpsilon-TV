import {seedOf} from '../../hangar-traffic.js'
import {ease,movement} from './choreography.js'

const {PI,floor}=Math
const windowAt=(at,a,b,c,d)=>ease((at-a)/(b-a))*(1-ease((at-c)/(d-c)))
const names=['telemetry','controls','data','warmup','signoff','inspection']

// Both the crew and the hardware read the same work card. Only the bench
// job removes a turbine. Uninterrupted bench time varies by test result.
// Stand-by, scan, clearance and departure from the controller are included.
export function pitShift(seed,side){
  const id=seedOf(seed,side,'Switchback')
  const length=92+((id>>>4)%24)
  const interval=5+id%4
  const shift=seedOf(seed,'stagger')%length+(side===1?.53*length:0)
  const clock={}
  let previous,job,extra,technician
  function read(time){
    const now=time+shift,round=floor(now/length),at=now-round*length
    if(previous!==round){
      previous=round
      const key=seedOf(id,round,'fit')
      const change=(round+floor(id/81))%interval===0
      job=change?'bench':names[((round%names.length)+names.length+id%names.length)%names.length]
      extra=5+key%17
    }
    const bench=job==='bench',run=job==='warmup'||job==='telemetry'
    // Keep the rack loaded while it is testing. A positive lock precedes
    // every motor run, and the arm is back in its cradle before engine start.
    const pin=at-19
    const phase=pin<13?pin:pin<14+extra?13+(pin-13)/(1+extra):pin-extra
    clock.at=at;clock.round=round;clock.job=job
    clock.service=bench?Math.max(0,Math.min(27,phase)):0
    clock.robot=bench?windowAt(phase,-3.2,0,27,30.6):0
    clock.canopy=bench?windowAt(phase,-6,-1,23,27):job==='inspection'||job==='data'?
      windowAt(at,16,19.8,49+extra,54+extra):0
    const tick=bench?phase-31:at-21
    clock.power=bench||run?windowAt(tick,0,2.86,8.4,12.55):0
    clock.spin=bench||run?ease(tick/12.55):0
    clock.sweep=job==='controls'?windowAt(at,24,25,35,36)+windowAt(at,48,50,54,55):clock.power
    return clock
  }
  function worker(p,t){
    const {round,at,job}=read(t)
    if(technician?.round!==round){
      const x=side*11.46,z=10.16
      const path=technician=movement([side*7.65,12.28,PI])
      path.round=round
      path.hold(1.81,'inspect').go(x,12.26).go(x,z).hold(4.36,'scan',PI)
        .until(16,'inspect',PI).hold(2.15,'handoff',PI)
      if(job==='bench'){
        path.go(x,11.92).hold(7.4,'point',[x,4]).hold(4.1,'inspect').go(x,z)
          .hold(5.8,'scan',PI).hold(3.1,'inspect',PI).until(41+extra,'scan',PI)
      }else if(job==='data'||job==='inspection'){
        path.go(side*6.28,10.33).go(side*5,7.96).hold(7.35,'scan',[side*7,3])
          .hold(6.5,'inspect',[side*7,3]).go(side*5,10.34)
      }else path.go(side*14.74,11.93).hold(4.73,'guide',[side*8,3]).hold(6.51,'inspect')
      path.go(x,10.52).hold(4.81,'scan',PI).hold(3.67,'relief',PI)
        .go(side*8.13,11.84).hold(5.3,'greet',[side*5,13.5]).hold(4.81,'negotiate')
        .back().until(length,'idle',PI)
    }
    const point=technician.pose(at)
    p.x=point.x;p.z=point.z;p.y=0;p.yaw=point.yaw
    p.action=point.action;p.time=point.seconds;p.from=point.from
    p.fromTime=point.fromTime;p.blend=point.blend
    return p
  }
  return {read,worker,length,interval}
}
