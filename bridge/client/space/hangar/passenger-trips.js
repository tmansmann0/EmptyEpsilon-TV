import {seedOf} from '../../hangar-traffic.js'
import {movement,delta,ease,clamp,mix} from './choreography.js'
import {offset} from './plan.js'
import {drink,reach} from './transfer-drinks.js'
import {doorCentres} from './busway-fleet.js'
import {standingTime} from './departures.js'
import {passengerWays} from './passenger-ways.js'

const {abs,atan2,hypot,floor,ceil,PI,min}=Math
const shift=14400
export const lobbyAge=22.5
const [rear,front]=doorCentres

// Share one clock, gait and appearance with the person coming down
// the taxi steps. Only the part inside a moving coach is out of sight.
function leg(start,q,yaw,y=0) {
  const path=movement([q.x,q.z,yaw,y]),turns=[],events=[],swing={travel:0}
  function face(yaw){
    const angle=delta(path.end.yaw,yaw)
    if(abs(angle)<.16)return
    const from=path.at
    path.timedTurn(.18+abs(angle)*.39,'idle',yaw)
    turns.push({from,until:path.at,angle,yaw})
  }
  function walk(p,y=0,action='walk'){
    const dx=p.x-path.end.x,dz=p.z-path.end.z
    if(hypot(dx,dz)<.001)return
    face(atan2(dx,dz))
    path.go(p.x,p.z,action,action==='stroll'?.72:1.15,y)
  }
  function during(a,b,apply){events.push({a,b,apply})}
  function pose(p,now,kit){
    const t=now-start
    path.pose(t,p)
    p.time=p.seconds
    p.cups=p.left=p.right=null
    p.bite=p.reachAcross=0
    for(const turn of turns)if(t>=turn.from&&t<turn.until){
      swing.progress=(t-turn.from)/(turn.until-turn.from)
      swing.angle=turn.angle
      p.yaw=turn.yaw-turn.angle*(1-ease(swing.progress))
      p.turnStep=swing
      break
    }
    for(const e of events)if(t>=e.a&&t<e.b)e.apply(p,t,kit)
  }
  return {path,start,face,walk,pose,during}
}

// The cup comes from the back of the counter. Its top crosses the
// counter edge under the clerk's hand before the guest picks it up.
function orderCoffee(job,actor){
  const {hotel,seed}=job
  const {path,walk,face,during,start}=actor
  const base=hotel.face
  const i=(4-seedOf('terminal','hotel',hotel.seed)%4)%4
  const side=i<2?-1:1,inner=i===1||i===2
  const u=side*((inner?9.319:20.754)-1.185+(inner?1:-1)*1.093)
  // Slip behind the street performer and the steam stall. The
  // passage outside the counter stays clear of all three stools.
  walk(offset(base,side*13.16,.52))
  walk(offset(base,side*13.16,-1.96))
  walk(offset(base,u,-1.96))
  walk(offset(base,u,-4.143))
  face(base.yaw+PI)
  const here=path.at
  path.hold(3.2,'greet').hold(4.21,'scan').hold(5.27,'chat')
  const take=path.at,set=take+25+(seed>>>11)%95
  const cup={...offset(base,u+.214,-4.965),y:1.043}
  job.coffee={i,u:u+.214,at:start+here,take:start+take,set:start+set}
  path.hold(set-take+3.1)
  function serve(a,b,clear){
    during(a,b,(p,t,kit)=>{
      const v=ease(clear?(t-a-.35)/1.21:(b-t-1.36)/1.21)
      kit?.put({...offset(base,u+.214,-4.965-.645*v),y:1.043+.027*v,kind:'cup'})
    })
  }
  // The cup is concealed inside the brewer until the clerk presses
  // the control. It rests under the nozzle before either hand moves.
  function dispense(a,b,up){
    during(a,b,(p,t,kit)=>{
      const travel=up?ease((t-set-2.12)/.86):1-ease((t-take+4.65)/.87)
      kit?.put({...offset(base,u+.214,-5.61),y:1.07+.258*travel,kind:'cup'})
    })
  }
  dispense(take-4.65,take-2.57,false)
  serve(take-2.57,take,false)
  serve(set,set+1.56,true)
  dispense(set+1.56,set+2.98,true)
  for(const t0 of [take,set])during(t0-1.14,t0+1.14,(p,t)=>{
    p.reachAcross=1.6*ease(1-abs(t-t0)/1.14)
  })
  reach(actor,take,cup)
  drink(actor,take,set,cup,cup,take+1,set-1,seed)
  reach(actor,set,cup,-1,true)
  walk(offset(base,u,-1.96))
  walk(offset(base,side*13.16,-1.96))
  walk(offset(base,side*13.16,.52))
}

function checkIn(job,actor,sign){
  const {path,walk,face,start}=actor,base=job.hotel.face
  job.lobby=start+path.at
  walk(offset(base,sign*13.16,3.83))
  walk(offset(base,sign*13.16,.52))
  if(job.seed%4!==0)orderCoffee(job,actor)
  // Cross the hotel on the public side of the lift lobby. The
  // night market and table game occupy the far western storefront.
  walk(offset(base,-13.179,.52))
  walk(offset(base,-13.179,-3.34))
  face(base.yaw+PI)
  path.hold(2.62,'scan')
  job.open=start+path.at
  path.hold(1.15)
  walk(offset(base,-13.179,-7.89))
  job.close=start+path.at
  path.hold(1.17)
  job.finish=start+path.at
}

function journey(stand,v,turn,start,option,traffic) {
  const {pad,links}=stand
  const seed=seedOf(v.id,'roster','traveller'),yaw=option.exit>0?0:PI
  const actor=leg(start,offset(pad.base,(pad.door+1.31)*pad.s),pad.base.yaw+pad.s*yaw)
  const job={stand,v,turn,start,seed,yaw,hotel:option.hotel,parts:[actor],
    species:links.seats[seed%links.seats.length]}
  const {walk,face,path}=actor
  walk(offset(pad.base,pad.s*3.94,option.exit*3.74))
  for(const q of (option.from??option).route)walk(q)
  if(!option.from)checkIn(job,actor,option.sign)
  else{
    const {from,to}=option
    walk(from.lane,.125)
    walk(offset(from.edge,front,3.573),.125)
    face(from.edge.yaw+PI)
    const ready=start+path.at
    const ride=traffic.ride(ready+2,from.stop,to.stop)
    if(!ride||ride.leave.at>ready+226)return
    job.ride=ride
    job.ready=ready
    const board=ride.leave.at-start+3.036
    while(board-path.at>11){
      const n=seedOf(seed,'wait',path.pieces.length)
      path.hold(min(board-path.at-2,6+n%13),['idle','inspect','scan','stretch','idle'][(n>>>9)%5])
    }
    path.until(board)
    walk(offset(from.edge,front,.858),.411)
    path.until(ride.leave.at-start+standingTime)
    const other=leg(ride.exit.at,offset(to.edge,rear,.858),to.edge.yaw,.411)
    job.parts.push(other)
    other.path.hold(.931)
    other.walk(offset(to.edge,rear,3.573),.125)
    other.walk(to.lane,.125)
    for(const q of to.route)other.walk(q)
    checkIn(job,other,to.sign)
    // Match the step and floor of the regular platform riders.
    for(const [part,port,at] of [[actor,from,board],[other,to,.931]]){
      const {x,z,yaw}=port.edge
      part.during(at,at+2.7,p=>{
        const v=(p.x-x)*Math.sin(yaw)+(p.z-z)*Math.cos(yaw)
        p.y=mix(.125,.411,clamp((1.982-v)/.643))
      })
    }
  }
  return job
}

// A guest with a reserved connection needs to stay on the air side.
// Otherwise the ship is free to leave after dropping off the passenger.
function timetable(lines,start,road) {
  const end=start+shift,claimed=new Map(),jobs=[],flights=[]
  const taken=(stop,id)=>claimed.get(stop)?.has(id)
  function claim(stop,id){
    if(!claimed.has(stop))claimed.set(stop,new Set())
    claimed.get(stop).add(id)
  }
  for(const line of lines){
    const {clock,links}=line.stand
    const used=new Set([...links.people.values()].map(q=>q.origin))
    for(const v of clock.visits){
      if(v.type!=='kite'||v.job==='pickup'||v.job==='excursion'||used.has(v.id))continue
      const first=clock.epoch+v.down+lobbyAge
      for(let turn=ceil((start-first)/clock.period);first+turn*clock.period<end;turn++)
        flights.push({line,v,turn,at:first+turn*clock.period})
    }
  }
  flights.sort((a,b)=>a.at-b.at)
  for(const {line,v,turn,at} of flights){
    const byBus=line.bus.length&&(!line.walk.length||seedOf('outings',v.id,turn)%4===0)
    const ways=byBus?[...line.bus,...line.walk]:[...line.walk,...line.bus]
    for(const option of ways){
      const job=journey(line.stand,v,turn,at,option,road)
      if(!job||job.finish>end)continue
      if(jobs.some(q=>q.hotel===job.hotel&&job.lobby<q.finish+3&&job.finish+3>q.lobby))continue
      // Two lightweight actor slots, irrespective of the clock length.
      job.slot=jobs.some(q=>q.slot===0&&q.finish>job.start)?1:0
      if(jobs.some(q=>q.slot===job.slot&&q.finish>job.start))continue
      if(job.ride){
        const {leave,exit,previous,next}=job.ride
        // Reserve both doorways through the connecting passenger's
        // regular platform wait, including across a timetable wrap.
        if(previous<start||next+standingTime>end||taken(leave.stop,leave.id-1)||taken(exit.stop,exit.id))continue
        if(jobs.some(q=>q.ride?.leave.train===leave.train&&q.ride.exit.at>=leave.at))continue
        claim(leave.stop,leave.id-1)
        claim(exit.stop,exit.id)
      }
      jobs.push(job)
      break
    }
  }
  return {jobs,taken}
}

export function passengerTrips(plan,stands,paths,road,traffic,crew,staff,props,routes){
  const lines=passengerWays(plan,stands.filter(s=>routes.has(s.pad)),paths)
  if(!lines.length)return
  const origin=(traffic.at??0)-1793,cache=new Map()
  function schedule(t){
    const k=floor((t-origin)/shift)
    if(!cache.has(k)){
      if(cache.size>=3)cache.delete(cache.keys().next().value)
      cache.set(k,timetable(lines,origin+k*shift,road))
    }
    return cache.get(k)
  }
  const at=t=>schedule(t).jobs
  road.seatTaken=(stop,id,t)=>schedule(t).taken(stop,id)
  for(const {stand} of lines){
    stand.links.onward=(v,turn)=>{
      const {epoch,period}=stand.clock
      return at(epoch+period*turn+v.down+lobbyAge)
        .find(q=>q.stand===stand&&q.v===v&&q.turn===turn)
    }
  }
  for(let slot=0;slot<2;slot++)staff.scheduled({sample(p,t){
    for(const q of at(t)){
      if(q.slot!==slot||t<q.start||t>=q.finish)continue
      for(const part of q.parts){
        if(t<part.start||t>=part.start+part.path.at)continue
        p.seed=q.seed
        p.species=q.species
        p.faction=crew.faction
        p.form='full'
        p.role='guest'
        part.pose(p,t,props.kit)
        return p
      }
    }
    return false
  }})
  function door(slot,t){
    for(const q of at(t))if(q.hotel===slot&&t>=q.open&&t<q.finish)
      return min(ease((t-q.open)/1.08),ease((q.finish-t)/1.08))
    return 0
  }
  function coffee(slot,i,t){
    for(const q of at(t)){
      const c=q.coffee
      if(q.hotel===slot&&c?.i===i&&t>=c.at&&t<c.set+8)return c
    }
  }
  return {at,lines,door,coffee}
}
