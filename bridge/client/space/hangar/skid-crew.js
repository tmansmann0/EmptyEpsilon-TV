import {Vector3 as V} from 'three'
import {seedOf} from '../../hangar-traffic.js'
import {relative} from './passengers.js'
import {movement,ease} from './choreography.js'
import {linePosition,tailAt} from './skid-line.js'
import {rescueGrip} from './rescue-contact.js'
import {emergencyCrew,apronIdentity} from './skid-emergency.js'
import {stationHome,attend} from './skid-recovery.js'

const {sin,PI,max,min,atan2}=Math
const lead=2.65
const face=p=>[p.x,p.z]
const go=(path,p,gait='run')=>path.go(p.x,p.z,gait,gait==='hurry'?1.65:undefined)

function assignments(e,homes){
  const {solve,response:r}=e
  const {site,rig,leak}=r
  const {a,b,point,extent}=site
  const interest=face(leak?.seat??a.p),hit=solve.impacts[0]
  const sight=face(hit?.point??a.p)
  const muster=rig?.atJack??(r.inspect+7)
  const routes=[]
  const until=(path,when,gesture,heading)=>path.until(lead+when,gesture,heading)
  const sign=i=>i%2?1:-1
  for(const [i,home] of homes.entries()){
    const path=movement([home.x,home.z,home.yaw])
    const job={path}
    routes.push(job)
    const watch=i>4
    const notice=(hit?.time??solve.touch)+.12+i*.09
    until(path,-1.6+(i%3)*.17,'idle')
    until(path,notice,watch?'inspect':'point',watch?sight:face(solve.sample(0).a.p))
    if(watch){
      // The owner and a witness back away from the damaged side. One
      // complains to the marshal, then checks the fuselage with them.
      const escape=home.clone().sub(b.p).setY(0).normalize()
      const cover=home.clone().addScaledVector(escape,4.6+(i%3)*1.73)
      const partner=homes[i===5?6:5]
      path.hold(.72,i===6?'help':'panic',sight)
      go(path,cover)
      path.hold(1.67,i===5?'panic':'point',sight)
      if(i===5||i===6){
        const rendezvous=homes[5].clone().lerp(homes[6],i===5?.218:.782).addScaledVector(escape,2.7)
        go(path,rendezvous,'hurry')
        path.hold(.92,'inspect',sight)
        const cross=face(homes[5].clone().lerp(homes[6],i===6?.218:.782).addScaledVector(escape,2.7))
        if(hit){
          path.hold(2.35,i===5?'protest':'surrender',cross)
            .hold(1.39,i===6?'point':'idle',sight)
            .hold(3.42,i===6?'chat':'protest',cross)
            .hold(2.47,i===6?'scan':'point',interest)
        }else path.hold(2.17,'relief',cross).hold(2.68,'chat',cross)
        until(path,r.inspect+5,'inspect',interest)
      }else{
        path.hold(3.34,'help',sight).hold(2.2,'scan',sight)
        until(path,r.inspect+2,'point',sight)
      }
      go(path,home,'hurry')
      until(path,muster+2.5,i===5?'scan':'inspect',face(b.p))
      if(rig){
        const walk=home.clone().addScaledVector(escape,2.74)
        walk.x+=escape.z*sign(i)*4.38
        walk.z-=escape.x*sign(i)*4.38
        go(path,walk,'walk')
        path.hold(4.85,i===5?'chat':'scan',face(partner))
        until(path,rig.atLock+1.32,i===6?'guide':'inspect',face(a.p))
        path.hold(1.43,'relief',face(a.p)).hold(4.13,'chat',face(partner))
        go(path,home,'walk').hold(6.47,'scan',sight)
        until(path,rig.lower,i===5?'inspect':'point',sight)
      }
      path.hold(3.5,'relief',face(b.p)).back()
      continue
    }
    const x=home.clone().sub(a.p).dot(site.right)
    const side=x>0?1:-1
    path.hold(.72,i===0?'help':'panic',sight)
    until(path,solve.duration+i*.39,'point',interest)
    if(!rig){
      // A clean stop warrants a brake check and a chat with the pilot.
      const bay=point(extent+4.25+i%2,(i-2)*3.83)
      go(path,bay)
      path.hold(3.2,i===0?'guide':'inspect',sight)
        .hold(4.87,i===2?'point':'scan',face(a.p)).hold(3.01,'relief',interest)
        .back('run')
      continue
    }
    const ahead=home.clone().sub(a.p).dot(site.axis)
    const {station,travel,winch}=rig
    if(i<rig.hands){
      // Remain aft of the backing tractors. Only step up to the rear
      // fairleads once all four clamp feet have planted. Leave sideways
      // before the line is retrieved and the tractor can reverse away.
      const line=linePosition(rig,i)
      const lane=line.side,pass=point(station+travel+2.24,line.x+lane*1.12)
      if(ahead<extent)go(path,point(station+travel+2.24,side*15.93))
      go(path,pass)
      const entry=point(line.z+2.61,line.x)
      go(path,entry)
      until(path,rig.push+.35*i,i?'inspect':'scan',face(point(line.z-1,line.x)))
      go(path,point(line.z,line.x),'hurry')
      until(path,rig.parked,'idle',site.angle+PI)
      job.operator=i
      // The solver replaces this span with measured backwards steps.
      // Resume where the worker actually let go, without sliding home.
      const exit=point(line.z+travel,line.x)
      path.go(exit.x,exit.z,'idle',travel/(rig.stowed-rig.parked-.188))
      go(path,point(line.z+travel,line.x+lane*2.32),'hurry')
      path.hold(2.52,i?'relief':'scan',interest)
      go(path,pass,'hurry')
      path.back('run')
      continue
    }
    // Stand outside the drive tracks and the line of pull. If both
    // walking routes begin on one side, stagger the observers there
    // instead of sending a marshal through the moving plant.
    const watchZ=winch+(i===2?-3.45:i===3?3.6:9.2)
    const walk=point(watchZ,side*(9.94+.72*(i%2)))
    const second=point(watchZ+2.23,side*(12.47+1.86*(i%2)))
    if(ahead<extent-1)go(path,point(watchZ+2,side*24))
    go(path,walk)
    until(path,rig.atJack-4.24,i===4?'inspect':'scan',face(a.p))
    if(i<r.count){
      path.hold(2.16,i===2?'point':'help',face(rig.place))
      until(path,rig.atPull+2.1,'guide',face(a.p))
      go(path,second,'walk')
      until(path,rig.atLock+.72,'guide',face(a.p))
    }else{
      until(path,rig.atPull,'inspect',interest)
      go(path,second,'walk')
      until(path,rig.atLock,i===4?'scan':'inspect',interest)
    }
    path.hold(2.72,'relief',face(a.p))
    until(path,min(rig.lower,e.leave-home.distanceTo(second)/2.8-4.2),i===4?'point':'inspect',interest)
    path.back('run')
  }
  return routes
}

// Both the stand-alone replay and the station sample these same jobs.
// Time is relative to loss of power; return coordinates are hall metres.
export function recoveryCrew(crew,slot,target){
  if(!crew?.species.length)return []
  const side=Math.sign(target.x-slot.x)
  const homes=Array.from({length:8},(_,i)=>{
    let p=stationHome(slot,i)
    if(i>4){
      const spot=relative(target,side>0?19.4:18.8,-side*(9+(i-5)*4.15))
      p=new V(spot.x-slot.x,0,spot.z-slot.z)
    }
    p.yaw=atan2(-p.x,-p.z)
    return p
  })
  let key,orders
  const team=homes.map((_,i)=>apronIdentity(slot,crew,i))
  return homes.map((home,i)=>{
    const identity=team[i],seed=identity.seed
    return {identity,sample(person,e,stationTime=0){
      Object.assign(person,identity)
      person.incident=person.left=person.right=person.rescue=person.service=person.turnStep=null
      const t=e?.age
      if(e?.service&&t>=e.leave&&i>=5){
        const state=e.service.at(t-e.leave)
        if(i===6&&state.evacuated)return false
        const tech=state.tech[i-5]
        if(tech){
          const site=e.service.site,point=site.point(tech.x,tech.y,tech.z)
          return Object.assign(person,tech,{x:slot.x+point.x,z:slot.z+point.z,yaw:site.yaw+tech.yaw})
        }
      }
      if(e?.response&&t>=-lead){
        if(key!==e.response){orders=assignments(e,homes);key=e.response}
        const {path,operator}=orders[i]
        if(t<e.leave||t+lead<path.at){
          path.pose(t+lead,person)
          person.x+=slot.x
          person.z+=slot.z
          person.time=person.seconds
          const rig=e.response.rig
          if(operator!=null){
            const hand=tailAt(rig,t,operator)
            if(hand.grip>0||t>=rig.parked&&t<rig.stowed){
              const p=e.response.site.point(hand.z,hand.x)
              person.x=slot.x+p.x;person.z=slot.z+p.z
              person.yaw=e.response.site.angle+PI
              rescueGrip(person,{...hand,mode:'haul',height:hand.y,distance:-hand.distance,reverse:true})
            }
          }
          return person
        }
      }
      const clock=stationTime+seed%53,action=i<5?['idle','guide','idle','point']:['scan','idle','inspect','idle']
      const k=Math.floor(clock/5.9),age=clock%5.9
      return Object.assign(person,{x:slot.x+home.x,z:slot.z+home.z,y:0,yaw:home.yaw+.16*sin(.62*clock),
        time:age,action:action[k&3],from:action[(k+3)&3],fromTime:5.9+age,blend:ease(age/.34)})
    }}
  })
}
export function skidCrew(staff,crew,slot,target,traffic,watch){
  const offset=slot.seed%93-traffic.at
  let last,active
  for(const row of recoveryCrew(crew,slot,target).concat(emergencyCrew(slot,crew))){
    staff.scheduled({sample(person,t){
      if(last!==t){last=t;active=watch.read(t+offset)??watch.ongoing(t+offset)??watch.muster?.(t+offset)}
      return row.sample(person,active,t)
    }})
  }
}
