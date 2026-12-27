import { seedOf } from '../../hangar-traffic.js'
import { ease, movement, mix,delta } from './choreography.js'
import { relative } from './passengers.js'
import { holdMeal } from './food-grip.js'
import { localPoint, separationXZ } from './footways.js'
import { eventAge } from './traffic-order.js'
import { pushCrate } from './roadside.js'

const {PI,atan2,abs,max,min,hypot,sin}=Math
export const point=p=>[p.x,p.z,p.yaw,p.y]
export const facing=(a,b)=>atan2(b.x-a.x,b.z-a.z)
export function go(path,p,action,speed){
  return path.go(p.x,p.z,action,speed,p.y??0)
}
export function named(crew,seed){
  return {seed,species:crew.species[seed%crew.species.length],faction:crew.faction,form:'full'}
}
export function pose(path,person,t){
  path.pose(t,person)
  person.time=person.seconds
  person.left=person.right=person.feet=null
  person.reach=person.throw=person.drop=person.gaze=person.trackBall=undefined
  person.parcel=person.serving=false
  person.food=person.ball=null
  person.fromReach=person.road=undefined
  person.bite=0
  person.prop=true
  return person
}

// One crew member at a nearby stand can leave a break to take the third
// case. They have to be on the right side of the stopped lorry, have a
// walkable path and be able to make it on foot before the forks rise.
function relief(base,job,walkways){
  const {base:spot}=job
  const here=localPoint(spot,base)
  if(here.z<3||hypot(here.x,here.z)>41)return
  const side=here.x<0?-1:1
  const waiting=relative(spot,2.38,5.48)
  const route=walkways.route(base,relative(spot,side*5.5,5.48))
  if(!route||route.some(p=>localPoint(spot,p).z<3.56))return
  const path=movement(point(base),'chat')
  const watch=facing(base,spot)
  path.hold(.64,'panic',watch).hold(1.17,'point',watch)
  for(const p of route)go(path,p,'run')
  go(path,waiting,'run')
  if(path.at>19.42)return
  path.hold(1.45,'help',spot.yaw+PI).until(20.24,'inspect',spot.yaw+PI)
  go(path,relative(spot,.55,4.47),'hurry',1.68).until(22.2,'idle',spot.yaw+PI)
  // pushCrate owns these five seconds of the track, including the hand
  // targets. Rejoin on the actual bed side, never teleport to the curb.
  go(path,relative(spot,.15,2.25),'push',.46).until(27.35,'push',spot.yaw+PI)
  go(path,relative(spot,-.2,3.62)).hold(1.12,'relief',spot.yaw+PI)
  go(path,relative(spot,1.16,4.95)).hold(2.11,'greet',spot.yaw-2.36)
  for(let i=route.length-1;i>=0;i--)go(path,route[i],'hurry',1.68)
  go(path,base).hold(1.26,'relief',base.yaw).hold(2,'kneel',base.yaw)
  return path
}

function breakTime(home,seed){
  const p=(x,z)=>relative(home,x,z)
  const path=movement(point(home),'idle')
  path.hold(5.7,'inspect').hold(2.5,'stretch')
  go(path,p(.38,1.41),'stroll',.79).hold(4.77,'scan',home.yaw+PI)
  go(path,p(3.34,1.21)).hold(3.85,'point',home.yaw+PI*.7).hold(5.66,'chat')
  go(path,p(3.55,.16),'stroll',.75).hold(12+seed%13,'game',home.yaw+PI)
  go(path,p(1.82,.12)).hold(7.5,'inspect',home.yaw+2.91)
  go(path,home).hold(2,'greet',home.yaw)
  return path
}

// The default cab driver still works the other side of the ship. Their
// colleague has a break here, meets visiting crews and reacts to spills.
export function porters(plan,crew,traffic,walkways){
  const list=plan.ships.filter(s=>s.type==='taxi').map(slot=>{
    const home=relative(slot,-2.6,-1.84,0,-PI/2)
    const seed=seedOf(crew.seed,slot.seed,'porter')
    return {slot,home,guest:relative(home,0,1.73,0,PI),seed,relief:[],person:named(crew,seed)}
  })
  for(const job of traffic.incidents) {
    const choices=list.filter(a=>separationXZ(a.home,job.base)<41)
    choices.sort((a,b)=>separationXZ(a.home,job.base)-separationXZ(b.home,job.base))
    for(const a of choices){
      if(a.relief.some(b=>abs(eventAge(b.job,job.when))<152))continue
      const path=relief(a.home,job,walkways)
      if(!path)continue
      job.volunteer=a.seed
      a.relief.push({job,path})
      break
    }
  }
  return list
}

export function cabBreak(record,crew){
  const {home,seed,person,relief}=record
  const route=breakTime(home,seed),hasBot=crew.robots.includes('sweeper')
  const sweep=relative(home,-1.16,.72)
  const bin=relative(home,-2.34,.04)
  const meal=seedOf('sandwich',seed)
  let last,food=0,spill=-1,cleared=0
  const shift=route.at+11+seed%13
  function regular(t){
    const tt=((t+seed%91)%shift+shift)%shift
    pose(route,person,min(tt,route.at))
    if(tt>route.at)person.action='lean'
    return person
  }
  // Walk back to the break spot in advance of an appointment. Reverse
  // the same construction on departure. Use the fixed pose at the far
  // endpoint, not the one the actor would otherwise have reached now.
  function travel(t,r,leaving) {
    const u=leaving?r:6-r
    const other=regular(leaving?t+6-r:t-r)
    const d=separationXZ(other,home),duration=min(5.5,d/1.14+.18)
    if(u>duration||d<.01){
      Object.assign(person,home,{action:'idle',speed:0,time:t})
      return person
    }
    const f=u/duration
    const heading=leaving?facing(home,other):facing(other,home)
    person.x=mix(other.x,home,f);person.z=mix(other.z,home,f)
    person.distance+=d*f*(leaving?-1:1)
    person.speed=d/duration
    person.yaw+=delta(person.yaw,heading)*ease(u/.48)
    person.yaw+=delta(person.yaw,home.yaw)*ease((u-duration+.44)/.44)
    person.action='walk'
    person.blend=1
    person.time=person.distance/1.15
    return person
  }
  function sample(t){
    if(last===t)return person
    last=t
    pose(route,person,0)
    food=0;spill=-1
    const visit=record.visitor?.(t)
    for(const {job,path} of relief){
      const age=eventAge(job,t)
      if(age< -72||age>path.at+11)continue
      const duration=path.at
      if(age< -66)return travel(t,age+72,false)
      if(age>duration+5)return travel(t,age-duration-5,true)
      if(age<0){
        const bite=(age+66)%9
        food=.83-.35*(1+age/66)
        Object.assign(person,home,{action:'lean',blend:1,time:t,bite:ease(bite-.32)*ease(3.64-bite)})
      }else{
        spill=age
        cleared=hasBot?min(duration-3,25+seed%16):duration-1.1
        if(age>=22.2&&age<27.35)return pushCrate(job,2,age,person)
        pose(path,person,age)
        if(age>=duration)person.action='shrug'
      }
      return person
    }
    if(visit){
      const {age,friend,span}=visit
      if(age<0)return travel(t,age+6,false)
      if(age>span)return travel(t,age-span,true)
      const index=Math.floor(age/2.9)
      const at=age<2?0:age>span-2?span-2:Math.max(2,index*2.9)
      const cue=u=>u<0?'idle':u<2?'greet':u>span-2?'salute':
        ['chat','laugh','show','pose','shrug','negotiate'][Math.floor(u/2.9)%6]
      Object.assign(person,home,{blend:ease((age-at)/.36),from:cue(at-.001),fromTime:age,
        action:cue(age),yaw:facing(home,friend),time:age})
      return person
    }
    return regular(t)
  }
  function draw(t,kit,eye) {
    sample(t)
    if(!relief.length||eye&&eye.sample(home.x,.8,home.z,4)<2)return
    kit.put({kind:'bin',...bin})
    if(food>0)holdMeal(person,kit,meal,food)
    if(spill>=0&&spill<cleared){
      const u=ease(spill/.83)
      const palm=holdMeal({...person,...home,action:'lean',time:t-spill,left:null,right:null,bite:0},null,meal,.48)
      const p={x:mix(palm.x,sweep.x,u),y:mix(palm.y,.012,u)+1.34*u*(1-u),
        z:mix(palm.z,sweep.z,u),yaw:home.yaw}
      kit.put({kind:'burger',...p,seed:meal,amount:.5,pitch:2*PI*u})
      if(u===1)kit.put({kind:'crumbs',...sweep,y:.021})
    }
    if(hasBot&&spill>=0) {
      const f=ease((spill-cleared+5)/4.78)*ease((cleared+5-spill)/4.51)
      if(f>0){
        const from=relative(bin,-1.42,-.71)
        const yaw=facing(from,sweep)
        kit.put({kind:'sweeper',x:mix(from.x,sweep.x,f),z:mix(from.z,sweep.z,f),
          y:.015,yaw:yaw+PI*ease(spill-cleared)+.19*sin(t*4.82)})
      }
    }
  }
  return {sample,draw}
}
