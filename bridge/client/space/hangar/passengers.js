import {taxiTimetable} from './cab-flights.js'
import {towerVisits} from './tower-visits.js'
import {encounter} from './encounters.js'
import {gestureTime,strideTime,transition} from './choreography.js'
import { seedOf } from '../../hangar-traffic.js'
import { hullSize } from '../../hangars.js'
import { unit } from './parking.js'
import { createCrowd } from './crowd.js'
import { rigPixels,fullPixels } from './crew-detail.js'
import { ferryEntrance } from './ferry.js'
import { taxiEntrance } from './taxi.js'

const {sin,cos,atan2,hypot,PI,min}=Math
const loop=(t,length)=>((t%length)+length)%length
const turn=(a,b,u)=>a+atan2(sin(b-a),cos(b-a))*min(u,1)
const half=PI/2
// Local-metres transform, also used for routes along the sloping ramps.
export function relative(anchor,x=0,z=0,y=0,theta=0) {
  const a=cos(anchor.yaw),b=sin(anchor.yaw)
  return {x:anchor.x+a*x+b*z,y:(anchor.y||0)+y,z:anchor.z+a*z-b*x,yaw:anchor.yaw+theta}
}

// Walk each leg at a fixed speed. Time spent watching, waiting, waving
// and talking is in addition to walking time. A reconnect can seek here
// without ticking every actor from the beginning of a visit.
export function itinerary(origin,stops,speed=1.15) {
  const points=stops.map(([x,z,y=0,wait=0,task='idle',yaw=0,leave='walk'])=>
    ({...relative(origin,x,z,y,yaw),wait,task,leave}))
  let period=0
  for(const [i,p] of points.entries()){
    const q=points[(i+1)%points.length]
    p.face=atan2(q.x-p.x,q.z-p.z)
    p.travel=hypot(q.x-p.x,q.z-p.z,q.y-p.y)/speed
    p.start=period
    period+=p.wait+p.travel
  }
  const swing={angle:0,travel:0,progress:0}
  let metres=0
  for(const [i,p] of points.entries()){
    const prev=points[(i+points.length-1)%points.length]
    const q=points[(i+1)%points.length]
    p.entry=turn(prev.face,p.wait?p.yaw:p.face,1)-prev.face
    p.exit=turn(p.yaw,p.face,1)-p.yaw
    const seconds=a=>Math.abs(a)<.01?0:.2+.89*Math.abs(a)
    p.inTime=min(seconds(p.entry),.48*(p.wait||p.travel))
    p.outTime=min(seconds(p.exit),.48*p.wait)
    p.run=hypot(q.x-p.x,q.z-p.z)
    p.distance=metres
    metres+=p.run
  }
  function pivot(person,heading,angle,u){
    swing.progress=u;swing.angle=angle;swing.travel=0
    person.yaw=heading+angle*u*u*(3-2*u)
    person.turnStep=swing
  }
  function sample(person,clock){
    const now=loop(clock,period)
    let i=points.length-1
    while(i>0&&points[i].start>now)i--
    const p=points[i],q=points[(i+1)%points.length]
    const prev=points[(i+points.length-1)%points.length]
    const age=now-p.start
    const wide=person.species==='ktlitan'
    const finish=strideTime(prev.leave,wide?prev.run:prev.distance+prev.run)
    person.turnStep=person.from=null
    person.blend=1
    person.fromTime=0
    person.time=clock
    if(age<p.wait){
      person.x=p.x;person.y=p.y;person.z=p.z
      person.yaw=p.yaw
      person.action=p.task
      person.time=gestureTime(p.task,age,clock)
      transition(person,prev.leave,finish,age,p.wait,p.entry)
      if(age<p.inTime)pivot(person,prev.face,p.entry,age/p.inTime)
      else if(age>p.wait-p.outTime)pivot(person,p.yaw,p.exit,1-(p.wait-age)/p.outTime)
      else if(wide&&person.blend<1)pivot(person,p.yaw,0,1)
    } else if(wide){
      // On the tight deck paths a Ktlitan turns before stepping off.
      // Sample the body and all eight feet from the same distance curve.
      const hold=p.wait?0:p.inTime
      person.x=p.x;person.y=p.y;person.z=p.z
      if(age<hold){
        person.action='idle'
        transition(person,prev.leave,finish,age,hold,p.entry)
        pivot(person,prev.face,p.entry,age/hold)
        return person
      }
      const u=(age-p.wait-hold)/(p.travel-hold),f=u*u*(3-2*u)
      person.x+=(q.x-p.x)*f
      person.y+=(q.y-p.y)*f
      person.z+=(q.z-p.z)*f
      person.yaw=p.face
      person.action=p.leave
      person.time=strideTime(p.leave,f*p.run)
      if(hold||p.wait)
        transition(person,p.wait?p.task:'idle',p.wait?gestureTime(p.task,age,clock):clock,
          age-p.wait-hold,p.travel-hold,0,speed)
      swing.progress=u;swing.angle=0;swing.travel=p.run
      person.turnStep=swing
    } else {
      const f=(age-p.wait)/p.travel
      person.x=p.x+(q.x-p.x)*f
      person.y=p.y+(q.y-p.y)*f
      person.z=p.z+(q.z-p.z)*f
      person.yaw=p.wait?p.face:turn(prev.face,p.face,age*3.2)
      person.action=p.leave
      person.time=strideTime(p.leave,p.distance+f*p.run)
      if(p.wait||p.leave!==prev.leave||!i)
        transition(person,p.wait?p.task:prev.leave,
          p.wait?gestureTime(p.task,age,clock):finish+strideTime(prev.leave,f*p.run),
          age-p.wait,p.travel,p.wait?0:p.entry,speed)
    }
    return person
  }
  return {period,sample,points}
}

export function population(crew,capacity=256,wake) {
  const movers=[],crowd=createCrowd({capacity})
  let close,disposed=false,sampled
  function loadDetail(){
    crowd.root.userData.ready=import('./apron-detail.js').then(({apronDetail})=>{
      if(disposed)return
      close=apronDetail(crowd.root,wake)
      wake?.()
    }).catch(error=>console.warn('Nearby actors unavailable',error))
  }
  function assign(anchor,tag,create,delay){
    const seed=seedOf(crew.seed,tag,anchor.x,anchor.z)
    const route=create(seed)
    if(crew.species.length){
      const person={seed,species:crew.species[seed%crew.species.length],faction:crew.faction}
      movers.push({person,route,delay:delay??(seed%36000*.01),timed:true})
    }
    return route
  }
  function traveller(anchor,tag,stops,delay,tempo){
    return assign(anchor,tag,seed=>itinerary(anchor,stops,tempo||1.04+seed%28*.01),delay)
  }
  // The two parties wait for each other. Change the speaker and who
  // replies as the conversation goes on, rather than moving in unison.
  function gathering(anchor,x,z,count,y=0,direction=0,mood='chat',destinations) {
    if(!crew.species.length)return
    const r=count===2?1.04:1.37
    const key=seedOf(crew.seed,anchor.x,anchor.z,x,z)
    if(anchor.kind==='tower'){
      const visits=towerVisits(anchor,crew,key)
      for(let i=0;i<count;i++)scheduled(visits.route(i))
      return visits
    }
    for(let i=0;i<count;i++){
      const angle=direction+i*PI*2/count
      const seed=seedOf(key,i)
      const p=relative(anchor,x+r*sin(angle),z+r*cos(angle),y,angle+PI)
      const person={...p,seed,species:crew.species[seed%crew.species.length],faction:crew.faction}
      const route=encounter(anchor,x,z,y,angle,r,i,count,key,mood,p,destinations)
      movers.push({person,route,delay:key%127,timed:true})
    }
  }
  function scheduled(route) {
    if(crew.species.length)movers.push({person:{faction:crew.faction},route,delay:0})
  }
  return {root:crowd.root,assign,traveller,gathering,scheduled,get count(){return movers.length},
    update(t,visible,opening){
      close?.begin()
      // Travel plans depend on station time alone. Camera-dependent jobs
      // (disembarking, first responders, carried items) still resample.
      const repeat=sampled===t
      sampled=t
      for(const mover of movers){
        const {person,route,delay}=mover
        if(!repeat||!mover.timed)mover.absent=route.sample(person,t+delay)===false
        if(mover.absent)continue
        const size=visible?visible(person):Infinity
        if(!size)continue
        // Crowd impostors have no joint targets for a prone body or
        // the eight footrests. Keep emergency contact poses across LODs.
        const medical=!!person.incident
        const detail=medical&&!(size>=fullPixels&&Number.isFinite(size))?fullPixels:size
        if(detail>=rigPixels&&Number.isFinite(detail)&&!crowd.root.userData.ready)loadDetail()
        if(!close?.offer(person,detail)&&!medical)crowd.add(person,size*2)
      }
      crowd.root.userData.buildingCrew=!!close?.finish(crowd,opening)
      return crowd.finish()
    },dispose(){
      if(disposed)return
      disposed=true
      close?.dispose()
      crowd.dispose()
    }}
}

// A real queue from the concourse, along the sloping walk and through
// the side door, with separate lines to and from the passenger cabin.
export function boarders(people,anchor) {
  const [[toe,base,z],[sill,h],[inner]]=ferryEntrance
  const line=[[toe+8,z-.74,0,3,'inspect',-half],[toe,z-.74,base],[sill,z-.74,h],
    [inner,z-.74,h,4.7,'greet',-half],[inner,z+.74,h,5,'idle',half],
    [sill,z+.74,h],[toe,z+.74,base],[toe+8,z+.74,0],[toe+9.63,z,0,1.5,'idle',PI]]
  for(let i=0;i<9;i++)people.traveller(anchor,'departure'+i,line,i*6.71,1.17)
  people.gathering(anchor,toe+5,z+4,3)
}

// The driver climbs facing the open cab and backs down, keeping one
// boot planted on the actual tread. Each root stays in deck metres until
// the crowd rig solves its knees in its own, differently scaled space.
const climb=2.16
const step=x=>(x=min(1,Math.max(0,x)),x*x*(3-2*x))
export function taxiSteps(t,out={}) {
  const u=min(3,Math.max(0,t*3/climb))
  const [deck,low,high]=taxiEntrance
  const mix=(a,b,p)=>a+(b-a)*p
  const move=(i,a,b,f)=>{
    // Lift before passing the lip. The rear foot clears both treads.
    const x=mix(a[0],b[0],step((f-.29)/.65))
    const y=mix(a[1],b[1],step(f/.57))+.084*Math.sin(PI*f)**2
    out[i]=x;out[i+1]=y
  }
  if(u<=1)move(0,deck,low,u)
  else move(0,low,high,Math.max(0,u-2))
  move(2,deck,high,min(1,Math.max(0,u-1)))
  const a=step(u),b=step(u-1),c=step(u-2)
  const stride=deck[0]-low[0],rise=low[0]-high[0]
  out.x=deck[0]-.35*stride*a-(.65*stride+.31*rise)*b-.69*rise*c
  out.y=low[1]*step((u-.99)/.89)+(high[1]-low[1])*step((u-1.99)/.79)
  out.bend=.077*step(u/.61)*step((3-u)/.55)
  return out
}

export function cabCall(people,anchor,track) {
  const {seed}=anchor
  const [x,,z]=taxiEntrance[0]
  const delay=seed%547*.19
  const wait=6+seed%13
  const check=5+(seed>>>7)%11
  const stops=[
    [3.38,3.89,0,wait,'scan',-half],[3.56,2.13],[3.03,z,0,1.27,'greet',-half],
    [x,z,0,check+2*climb+1.36,'inspect',-half],
    [3.03,z,0,1.43,'point',-half],
    [3.58,-2.36],[3.23,-4.21,0,6,'idle',-half],[3.53,-1.87],[3.59,1.381],
  ]
  // A manual entry samples the same movement schedule without creating a crew.
  if(!people)return taxiTimetable(anchor,track,itinerary(anchor,stops,1.14))
  const route=people.traveller(anchor,'cab driver',stops,delay,1.14)
  const {sample,period,points}=route,threshold=points[3],feet={}
  const end=threshold.start+threshold.wait
  const flights=track&&taxiTimetable(anchor,track,route)
  const vacancy=track&&itinerary(anchor,[
    [3.23,-4.21,0,1.91,'inspect',-half],[3.58,-2.36,0,2.49,'scan',half],
    [3.47,2.2,0,3.72,'inspect',-half],[3.39,-.19,0,2.73,'greet',half]
  ])
  const watch=['scan','idle','greet','inspect','idle']
  route.sample=(actor,clock)=>{
    const run=flights?.(clock-delay)
    const t=run?run.clock:loop(clock,period),age=min(t-threshold.start,end-t)
    sample(actor,t)
    actor.feet=null
    if(run?.away||run?.standby){
      // Walk the empty lane, checking the marks, and clear it again
      // before the inbound ever comes close to the deck.
      if(run.away&&run.departed>=7&&run.departed<7+vacancy.period&&run.departed+run.arrival>=14+vacancy.period)
        return vacancy.sample(actor,run.departed-7)
      actor.action=run.away&&run.flight?.y<17?'guide':watch[Math.floor((clock+seed%15)/4.53)%watch.length]??'idle'
      actor.time=clock
      actor.turnStep=null
      actor.yaw=anchor.yaw-half
      return actor
    }
    if(age<.47||actor.species==='ktlitan')return actor
    const u=age-.47
    taxiSteps(u,feet)
    actor.feet=feet
    actor.action=u<climb?'walk':'inspect'
    actor.x=threshold.x+(feet.x-x)*cos(anchor.yaw)
    actor.z=threshold.z-(feet.x-x)*sin(anchor.yaw)
    actor.y=feet.y
    return actor
  }
  function open(time){
    const t=flights?flights(time).clock:loop(time+delay,period)
    return step((t-wait+.43)/2.7)*step((end+3.21-t)/2.43)
  }
  open.flights=flights
  return open
}

export function standStaff(people,anchor,slot,fill) {
  if(slot.type==='ferry')return boarders(people,anchor)
  const {classicModel}=slot
  if(slot.type==='salvage') {
    people.traveller(anchor,'gangway',[[20.7,-22,0,3,'inspect',0],[20.7,-13],[17.4,-13,.039],[7.6,-13,2.4],[3.6,-13,2.4,8,'scan',-half],
      [7.6,-13,2.4],[17.4,-13,.039],[20.7,-13],[20.7,14,0,7.47,'point',-half],[20.7,22,0,3,'idle',PI]])
    people.gathering(anchor,20.1,-18,2,0,.37)
    return
  }
  if(slot.type==='repair'){
    for(const y of [10,28]){
      const x=y===10?-28:-19
      people.traveller(anchor,'panel'+y,[[x,23.25,y,18,'scan',PI],[x,24.6,y],[-2,24.6,y,7,'inspect',PI],[-33,24.6,y,5,'point',0],[x,24.6,y]])
      people.gathering(anchor,-10,24.4,2,y,half,'inspect')
    }
    people.traveller(anchor,'control',[[-52.6,28.92,0,17,'scan',PI],[-52.6,33],[-38,33,0,7,'inspect',PI],[-52.6,33]])
    people.gathering(anchor,-45,37,4)
    people.gathering(anchor,-15,32,3)
    return
  }
  if(slot.type==='freight') {
    for(const s of [-1,1]) {
      people.traveller(anchor,'gang'+s,[[s*23,18.4,6.6,8,'inspect',PI],[s*44,18.4,6.6,4,'greet',0]])
      people.gathering(anchor,s*38,31,3)
    }
    people.gathering(anchor,29,35,4)
    people.traveller(anchor,'customs',[[23,29,0,5,'inspect',PI],[43,29,0,7,'scan',half],[48,36,0,4,'greet',PI],[30,39,0,6,'inspect',0]])
    return
  }
  if(!classicModel){
    const z=slot.type==='courier'?3.07:5.22
    const width=slot.rank?3.67:5.34
    people.traveller(anchor,'pit',[[-width,z,0,5,'scan',.89],[-.82,z+.3,0,3,'inspect',PI],
      [width*.78,z+1.03,0,4,'greet',-.67],[.83,z+2.03,0,7,'idle',PI]],undefined,1.12)
    return
  }
  const size=hullSize(slot),w=size.wing/unit,h=size.tail/unit,n=size.nose/unit
  if(fill){
    const u=-fill.s
    people.gathering(anchor,w*.54*u,h*.61,3)
    people.traveller(anchor,'dispatch',[[u*w*.89,h*.48,0,5,'point',-.88*u],[u*w*.84,.638],
      [u*w*.91,-n*.46,0,7.85,'scan',-u*half],[u*w*.55,-n*.69,0,6.1,'inspect',0],[u*w*.74,.62]])
    people.traveller(anchor,'refuel',[[u*w*.37,-n*.81,0,2,'greet',0],[-u*w*.74,-n*.85,0,7,'scan',0]])
    return
  }
  people.gathering(anchor,w*.62,h*.5,3)
  people.gathering(anchor,-w*.88,-n*.37,2,0,.39,'inspect')
  people.traveller(anchor,'intake',[[-w*.68,h*.31,0,14,'scan',PI],[0,h*.44,0,7,'point',-half],
    [.26*w,h*.83,0,4.17,'guide',half],[-w*.57,h*.68,0,2.11,'greet',PI]])
  people.traveller(anchor,'loader',[[w*.49,-n*.5,0,5.73,'inspect',-.6,'haul'],
    [w*.89,-n*.36,0,4.11,'carry',-half], [w*.94,n*.12,0,4.5,'scan',-half]])
  people.traveller(anchor,'inspector',[[-w*.76,-n*.81,0,1.7,'greet',0],[0,-n*.85,0,8,'inspect',0],
    [w*.58,-n*.79,0,4.72,'scan',0]])
}
