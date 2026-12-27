import * as T from 'three'
import {seedOf} from '../../hangar-traffic.js'
import {movement,clamp,ease,delta} from './choreography.js'
import {transferManifest} from './transfer-manifest.js'
import {offDuty,trade} from './transfer-party.js'
import {connectionsFor,bookings} from './transfer-bookings.js'
import {reserveFreight} from './freight-orders.js'
import {flatbedCall} from './flatbed-loading.js'
import {handleFreight,equipment} from './freight-handling.js'
import {contract,charter,sendOff} from './transfer-business.js'
import {fillingPoint} from './transfer-fuel.js'
import {lobbyAge} from './passenger-trips.js'
import {taxiPassenger,alightTime,boardTime} from './taxi-passenger.js'
import {taxiEntrance} from './taxi.js'
import {launchFloor} from './cargo-launch.js'

const {PI,atan2,abs,min,max,sin,cos}=Math
const half=PI/2
export const sill=4.86
const crewSlots=5
const window=(a,b,t,rise)=>min(ease((t-a)/rise),ease((b-t)/rise))

// Cockpit origins and yoke grips ride the exact same rotation as the
// airframe, including banking in a lateral departure and the climb.
const point=new T.Vector3(),orient=new T.Euler(0,0,0,'YXZ')
function cabinPoint(target,state,x,y,z){
  point.set(x,y,z).applyEuler(orient.set(state.pitch,state.yaw,state.bank))
  target.x=state.x+point.x
  target.y=state.y+point.y
  target.z=state.z+point.z
}

// Local u runs from the common lift out to each pad. A job starts and
// finishes behind a door. Tracks are built only for the current manifest.
function call(pad,v,crew,transit,links,turn=0) {
  const {base,distance,s,door,roof}=pad
  const {stay,type,job,id}=v
  const a=cos(base.yaw),b=sin(base.yaw)
  const actors=[],openings=[],connections=[],hatches=[],orders=[]
  transferManifest(v,orders)
  const ticket=transit&&crew.species.length?bookings(v,orders,links):null
  const onward=transit&&type==='kite'&&links.onward?.(v,turn)
  if(transit)reserveFreight(orders,links.freight?.(v,turn))
  const inside=door-1.74,threshold=door+1.31
  const people=new Map()
  function lock(start,end) {openings.push([start,end])}
  function hatch(start,end) {hatches.push([start,end])}
  function world(u,z,yaw=0,y=0) {
    return {x:base.x+a*s*u+b*z,z:base.z+a*z-b*s*u,y:base.y+y,yaw:base.yaw+s*yaw}
  }
  // Keep identities, clothing and physical reach across a change of task.
  function person(key,role,candidates=crew.species,seed=seedOf(id,'roster',key)){
    if(!people.has(key)){
      people.set(key,{seed,species:candidates[seed%candidates.length],role,form:'full',faction:crew.faction})
    }
    return people.get(key)
  }
  function actor(u,z,heading,role,candidates=crew.species) {
    const who=typeof role==='string'?person(actors.length,role,candidates):role
    const {species}=who
    const path=movement([u,z,heading])
    const turns=[]
    const swing={travel:0}
    const trip={path,who,at:0,until:0}
    actors.push(trip)
    function face(yaw,task='idle'){
      const angle=delta(path.end.yaw,yaw)
      if(abs(angle)<.17)return
      const start=path.at
      path.timedTurn(.18+abs(angle)*(species==='ktlitan'?.71:.38),task,yaw)
      turns.push({start,end:path.at,from:yaw-angle,angle})
    }
    function walk(x,z,action='walk',y=0) {
      if(x===path.end.x&&z===path.end.z)return
      const yaw=atan2(x-path.end.x,z-path.end.z)
      face(yaw,action==='haul'?'carry':action==='serve'?'tray':'idle')
      path.go(x,z,action,action==='stroll'?.72:action==='hurry'?1.65:undefined,y)
    }
    trip.pose=(p,t)=>{
      path.pose(t,p)
      p.time=p.seconds
      for(const turn of turns)if(t>=turn.start&&t<turn.end){
        swing.progress=(t-turn.start)/(turn.end-turn.start)
        swing.angle=turn.angle*s
        p.turnStep=swing
        p.yaw=turn.from+turn.angle*ease(swing.progress)
        break
      }
      p.yaw=base.yaw+s*p.yaw
      const u=p.x*s,z=p.z
      p.x=base.x+a*u+b*z
      p.z=base.z+a*z-b*u
      p.y+=base.y
    }
    return Object.assign(trip,{walk,face})
  }

  // Step down from the open car or climb in and settle into the actual
  // starboard seat. The rider stays on board through the entire flight.
  function taxi(board,guests,passenger){
    const z=.62*s,foot=distance-taxiEntrance[0][0]
    const tag=board&&job!=='excursion'?'outbound':'traveller'
    const trip=actor(board?inside:foot,board?0:z,board?half:-half,passenger??person(tag,'guest',guests))
    const {path,walk,face}=trip
    let meeting
    if(board){
      if(ticket?.escort){
        walk(ticket.lane,0)
        face(ticket.side>0?0:PI)
        meeting=path.at
        for(const [duration,action] of ticket.lines)path.hold(duration,action)
      }else walk(threshold,0)
      walk(foot-1.24,z)
      if(!ticket?.escort&&(job==='pickup'||job==='excursion'&&stay>=51)){
        face(-.36)
        path.hold(2.4,'greet')
      }
      walk(foot,z)
      face(half)
    }else{
      // The rider turns in the footwell and steps out facing the lock.
      walk(foot-1.24,z)
      walk(threshold,0)
      if(onward){
        face(onward.yaw)
        path.until(lobbyAge-6.32-alightTime,'scan')
      }else walk(inside,0)
    }
    const end=board?stay-5.32:6.32
    const start=board?end-boardTime:end
    const crossing=board?boardTime:alightTime
    const at=board?start-path.at:start+crossing
    trip.at=board?at:-Infinity
    trip.until=board?Infinity:onward?lobbyAge:at+path.at+.75
    if(board||!onward)lock(board?at:at+path.at-3.97,board?at+4.07:trip.until)
    connections.push({board,at:board?at:trip.until,who:trip.who,local:!board&&!!onward,ticket:board?ticket:null})
    if(meeting)ticket.meet=at+meeting
    hatch(start-3.4,start+crossing+3.21)
    const feet={}
    const walkPose=trip.pose
    trip.pose=(p,t,state)=>{
      if(board?t<start:t>at)return walkPose(p,t-at)
      const rider=taxiPassenger(feet,t-start,board)
      cabinPoint(p,state,rider.x,rider.y,rider.z)
      p.cabin=true
      p.cabinPitch=-state.pitch
      p.cabinBank=-state.bank
      p.yaw=state.yaw+rider.yaw
      p.feet=feet
      p.distance=rider.x-.661
      p.time=Math.abs(t-start)
      p.action=rider.sit>.999?'perch':'walk'
      p.speed=rider.sit>.999?0:.53
      p.turnStep=null
      p.from='idle'
      p.fromTime=0
      p.blend=1-rider.relax
      p.drop=.464
    }
  }

  // Apply the actual ramp profile both to a consignment and to the
  // people who just signed for it. Off the ramp the deck is flat.
  function rampPass(trip,board,approach,clear){
    const rear=distance-sill
    const ramp={angle:board?0:PI,surface:launchFloor}
    const pose=trip.pose
    trip.pose=(p,t,state)=>{
      pose(p,t,state)
      if(t<approach||t>=clear)return
      const u=s*((p.x-base.x)*a-(p.z-base.z)*b)
      ramp.ramp=u-rear+2.4
      const across=(p.x-base.x)*b+(p.z-base.z)*a
      if(abs(across)<1.23&&ramp.ramp> -1.6&&ramp.ramp<4){
        p.y=base.y+launchFloor(ramp.ramp)
        p.deckRamp=ramp
      }
    }
  }

  // Cargo goes all the way between the hold and the lift on the same
  // pair of hands. Keep one ramp down for a continuous train of loads.
  function freight(board,haul,who,begin,returning=false){
    const rear=distance-sill
    const trip=actor(board?inside:rear+2.54,0,board?half:-half,who)
    const {path,walk}=trip
    const action=haul?'haul':'walk'
    if(!board)path.start.y=.62
    if(board){
      walk(rear-2.4,0,action,.02)
      walk(rear,0,action,.62)
      walk(rear+2.54,0,action,.62)
    }else{
      walk(rear,0,action,.62)
      walk(rear-2.4,0,action,.02)
      walk(inside,0,action)
    }
    const at=begin==null?stay-path.at-5.8:begin
    trip.at=at-2.25
    trip.until=at+path.at+2.48
    lock(board?trip.at:at+path.at-4.11,board?at+4.14:trip.until)
    hatch(board?at-2:trip.at-.51,board?trip.until:at+path.at+2.15)
    connections.push({board,at:board?trip.at:trip.until,who:trip.who,haul,returning:!!returning})
    const walkPose=trip.pose
    trip.pose=(p,t)=>{
      const clock=t-at
      walkPose(p,clamp(clock/path.at)*path.at)
      if(clock<0||clock>=path.at){
        p.action=haul?'carry':'idle';p.from=undefined;p.speed=0
      }else if(haul&&p.from==='idle')p.from='carry'
    }
    rampPass(trip,board,trip.at,trip.until)
    return trip
  }

  // Watch the ship from clear of the boarding path. On some visits an
  // agent walks round a wing to inspect the drive, on others someone
  // brings a camera or gets a colleague to check the manifest.
  function visit(start,side,tasks,tour=false,role='attendant'){
    const trip=actor(inside,0,half,role)
    const {path,walk,face}=trip
    const wide=trip.who.species==='ktlitan'
    const z=side*(wide?2.675:2.32)
    const u=door+(wide?1.72:1.44)
    walk(u,0)
    walk(u,z)
    const end=type==='kite'?distance-4.35:type==='launch'?distance-6.51:distance-6.35
    walk(end,z)
    if(tour){
      const outer=type==='kite'?5.21:type==='launch'?4.75:10.54
      walk(end,outer*side)
      walk(distance+.38,outer*side)
    }
    face(tour?side>0?PI:0:half+side*.27)
    for(const [action,duration] of tasks)path.hold(duration,action,path.end.yaw)
    if(tour){
      walk(end,path.end.z)
      walk(end,z)
    }
    walk(u,z)
    walk(u,0)
    walk(inside,0)
    return finish(trip,start)
  }

  function finish(trip,start,fromCar=true,toCar=true) {
    trip.at=start
    trip.until=start+trip.path.at+.97
    const pose=trip.pose
    trip.pose=(p,time)=>pose(p,time-start)
    if(fromCar)lock(start,start+4.63)
    if(toCar)lock(trip.until-5.36,trip.until)
    return trip
  }

  // A spectator poses with the actual racer as a backdrop. The second
  // visitor arrives separately and waits for the model to turn. They clear
  // the narrow approach in reverse order before the pilot gets clearance.
  function photo(start) {
    const model=actor(inside,0,half,'guest')
    const shooter=actor(inside,0,half,'guest')
    const lane=door+1.85
    const z=5.91+(id%14)*.073
    const delay=5.73
    model.walk(lane,0)
    model.walk(lane,z)
    model.walk(7.24,z)
    model.face(-half)
    shooter.walk(lane,0)
    shooter.walk(lane,z)
    shooter.face(half)
    const snap=max(model.path.at,shooter.path.at+delay)+1.35
    shooter.path.until(snap-delay,'point')
    model.path.until(snap-.8,'greet')
    shooter.path.hold(4.32,'camera').hold(1.62,'cheer')
    model.path.hold(4.89,'pose').hold(2.44,'laugh').hold(2.95,'greet')
    shooter.walk(lane,0)
    shooter.walk(inside,0)
    model.walk(lane,z)
    model.walk(lane,0)
    model.walk(inside,0)
    finish(shooter,start+delay)
    finish(model,start)
    return model
  }

  // Work from the authored inner fan socket, offset by the slight toe-in
  // of the skiff. For a tail check, go around the wing and stay outside
  // the nozzle until the engines cool. A long examination can include the
  // outer nacelle and a walk around the whole prow.
  function lineCheck(start){
    const trip=actor(inside,0,half,person('inspector','technician'))
    const {path,walk,face}=trip
    const wide=trip.who.species==='ktlitan'
    const tail=job==='cooldown',both=!tail&&stay>86&&!!(id&4)
    const lane=door+1.796
    const x=tail?8.882:7.486
    const z=tail?-10.36:wide?3.874:3.32
    walk(lane,0)
    walk(lane,z)
    walk(x,z)
    face(tail?-.127:PI-.127)
    path.hold(3.72+(id%4)*.72,'scan')
    if(!wide)path.hold(3.69,'kneel')
    path.hold(2.36,'inspect')
    if(both){
      walk(x,11.14)
      walk(14.368,11.14)
      walk(14.368,wide?4.85:4.324)
      face(PI-.127)
      path.hold(4.38,'scan').hold(2.33,'inspect')
      walk(14.368,11.14)
      walk(x,11.14)
      walk(x,z)
    }
    walk(lane,z)
    walk(lane,0)
    walk(inside,0)
    return finish(trip,start)
  }

  if(crew.species.length){
    const {seats}=links
    const skiff=type==='twin'||type==='single'
    if(skiff&&seats.length&&transit) {
      // One strapped-in pilot from approach to departure. Reach to the
      // two controls in the authored tub while the canopy is still open.
      const pilot=actor(distance,0,0,'pilot',seats)
      pilot.at=-Infinity
      pilot.until=Infinity
      const hand=[{},{}]
      pilot.pose=(p,t,state)=>{
        cabinPoint(p,state,0,1.794,.226)
        cabinPoint(hand[0],state,-.339,2.137,.753)
        cabinPoint(hand[1],state,.339,2.137,.753)
        p.cabinPitch=state.pitch
        p.cabinBank=state.bank
        p.right=hand[0]
        p.left=hand[1]
        p.yaw=state.yaw
        p.time=t
        p.cabin=true
        p.drop=.37
        p.action='perch'
        p.blend=1
        p.speed=p.distance=0
        p.from=undefined
      }
    }
    const clerk=person('agent','attendant')
    const mechanic=person('inspector','technician')
    const porter=person('hold','porter')
    const personal=job==='provisions'||job==='exchange'||job==='express'
    const walkOn=job==='collect'||job==='exchange'
    if(type==='kite'&&seats.length&&transit&&job!=='pickup')taxi(false,seats)
    if(type==='launch'){
      if(job!=='collect')freight(false,job!=='express',porter,7.14)
      if(personal||walkOn)freight(true,walkOn,porter,null,personal&&!walkOn)
    }

    function extraLoads(order) {
      // Each extra consignment requires another round trip. The same
      // stevedore returns empty-handed instead of duplicating on the ramp.
      const load=order.kind==='load'
      const count=order.detail
      const gap=(order.end-order.start)/count
      const start=order.start+2.5
      for(let i=0;i<count;i++){
        const first=freight(true,load,porter,start+i*gap,!load)
        freight(false,!load,porter,first.until+4.29,load)
      }
      hatch(order.start,order.end)
    }

    function pump(order) {
      const trip=actor(inside,0,half,mechanic)
      const {walk,face,path}=trip
      const at=order.socket=fillingPoint(pad,type)
      const aisle=door+1.69
      walk(aisle,0)
      walk(aisle,at.z)
      walk(at.u-(mechanic.species==='ktlitan'?1.26:.88),at.z)
      face(half)
      path.hold(3.28,'scan').hold(3.63,'inspect')
      order.connect=order.start+path.at
      const off=order.end-order.start-22
      path.hold(3.04,'point')
      if(mechanic.species!=='ktlitan')path.hold(4.05,'kneel')
      // Check the readout at connection and shutoff. During the fill
      // the attendant can step back to the lift and fetch a meter.
      face(-half)
      walk(aisle,at.z)
      walk(aisle,0)
      walk(inside,0)
      const leave=finish(trip,order.start)
      const release=actor(inside,0,half,mechanic)
      release.walk(aisle,0)
      release.walk(aisle,at.z)
      release.walk(at.u-(mechanic.species==='ktlitan'?1.26:.88),at.z)
      release.face(half)
      release.path.hold(3.45,'scan')
      order.release=order.start+off
      const back=order.release-release.path.at
      release.path.hold(4.74,'inspect').hold(1.84,'salute')
      release.walk(aisle,at.z)
      release.walk(aisle,0)
      release.walk(inside,0)
      finish(release,back)
      if(back-leave.until>42)visit(leave.until+1,-Math.sign(at.z),[
        ['scan',3.71],['inspect',5.1],['point',2.4]],false,clerk)
    }

    const ctx={pad,v,actor,person,finish,inside,world,lock,hatch,connections,rampPass,
      rear:distance-sill,delivery:crew.robots?.includes('attendant'),
      lead:type==='launch'&&job!=='collect'?porter:onward?person('host','attendant'):people.get('traveller')??person('mate','guest')}
    if(ticket){
      const {reason,through}=ticket
      const cab=type==='kite'
      const role=reason==='relief watch'?'attendant':reason==='field survey'?'technician':
        reason==='courier'?'porter':'guest'
      const guest=through?.who??(reason==='return'?ctx.lead:
        person('companion',role,cab?seats:crew.species))
      ctx.mate=ticket.who=guest
      // A round-trip passenger can meet someone, but cannot be their
      // own companion while ashore.
      if(ctx.mate===ctx.lead)ctx.mate=person('friend ashore','guest')
      if(cab){
        const release=orders.at(-1)
        const escort=reason==='return'?ctx.mate:ctx.lead
        if(release.end-release.start>=53)sendOff(ctx,release,escort,()=>taxi(true,seats,guest))
        else taxi(true,seats,guest)
      }
    }
    const side=job==='autograph'||job==='intake'||job==='scrutineering'?1:
      job==='cooldown'?-1:id&1?1:-1
    const sendoff=[['greet',2.12],['point',2.71],['guide',3.46],['salute',1.41]]
    for(const order of orders){
      const {kind,start,end}=order
      switch(kind){
        case 'arrive':
          if(skiff){
            const tech=job==='autograph'?photo(2.1):job==='qualifying'?visit(1.24,side,sendoff,false,clerk):
              lineCheck(job==='cooldown'?5.23:1.7)
            if(job!=='autograph')hatch(tech.at+3.2,tech.until-2.1)
          }else if(type==='launch'&&job==='collect'||type==='kite'&&(job==='pickup'||!seats.length||!transit))
            visit(.32,side,[['guide',3.6],['inspect',2.21],['scan',3.1]],false,clerk)
          break
        case 'unload':case 'load':extraLoads(order);break
        case 'fuel':pump(order);break
        case 'survey':case 'diagnose':case 'fit':case 'parts':{
          const work=kind==='fit'||kind==='parts'
          const steps=work?[['scan',3.32],['kneel',6.51],['inspect',4.3],['kneel',7.1],['scan',5.92]]:
            [['inspect',2.23],['scan',6.58],['point',2.36],['inspect',4.81]]
          const check=visit(start+.63,side,steps,!roof,mechanic)
          if(end-check.until>79)trade(ctx,{...order,start:check.until+2},'part')
          break
        }
        case 'flatbed':flatbedCall(ctx,order);break
        case 'recover lift':equipment(ctx,order,true);break
        case 'consignment':handleFreight(ctx,order);break
        case 'standby':
          if(end-start>38)visit(start+.22,side,[['scan',4.9],['inspect',4.1],['greet',2.3]],false,clerk)
          break
        case 'contract':contract(ctx,order);break
        case 'charter':charter(ctx,order);break
        case 'trade':trade(ctx,order,order.detail);break
        case 'liberty':offDuty(ctx,order);break
        case 'photo':
          if(skiff)photo(start+1.6)
          else visit(start+2,side,[['camera',3.63],['pose',2.8],['cheer',2.19]],!roof,ctx.lead)
          break
        case 'clearance':{
          const boarding=type==='launch'&&(personal||walkOn)||type==='kite'&&job!=='family'&&seats.length&&transit
          if(!order.ticket?.escort&&(!boarding||end-start>67))visit(boarding?start+2:end-42,side,sendoff,false,clerk)
          break
        }
      }
    }
  }

  if(roof)for(const c of connections){
    if(c.local||c.returning||c.haul)continue
    // A local passenger who is still saying goodbye on the platform
    // cannot simultaneously take the long way round via the gallery.
    const lo=c.at+(c.board?-26:4),hi=c.at+(c.board?-4:26)
    c.local=actors.some(a=>a.who.seed===c.who.seed&&a.at<hi&&a.until>lo)
  }

  // Reuse the five crowd entries. A long visit may have dozens of lifts
  // and errands, but the GPU only sees the currently active people.
  const lanes=Array.from({length:crewSlots},()=>[])
  for(const trip of actors.sort((a,b)=>a.at-b.at)){
    const lane=lanes.find(row=>!row.length||row.at(-1).until<=trip.at)
    if(!lane)throw new Error('Transfer crew exceeds stand capacity')
    lane.push(trip)
  }
  function sortTimes(list){
    list.sort((a,b)=>a[0]-b[0])
    const merged=[]
    for(const interval of list){
      const prev=merged.at(-1)
      if(prev&&interval[0]<prev[1]+.9)prev[1]=max(prev[1],interval[1])
      else merged.push(interval)
    }
    return merged
  }
  return {lanes,orders,connections:connections.sort((a,b)=>a.at-b.at),
    openings:sortTimes(openings),hatches:sortTimes(hatches)}
}

function sampleDoors(times,age,rise) {
  for(const [a,b] of times){
    if(age<a)break
    if(age<b)return window(a,b,age,rise)
  }
  return 0
}

export function transferCrew(pad,clock,staff,crew,props={},links=connectionsFor(clock,crew)) {
  if(!pad.hulls.length)return clock.at
  let last,cycle,schedule,sampled,current
  function read(t) {
    if(t===sampled)return current
    sampled=t
    const state=current=clock.at(t)
    if(state.visit!==last||state.circuit!==cycle){
      cycle=state.circuit
      last=state.visit
      schedule=call(pad,last,crew,!!state.route,links,cycle)
    }
    state.connections=schedule.connections
    const {age}=state
    state.lock=sampleDoors(schedule.openings,age,.83)
    state.open=sampleDoors(schedule.hatches,age,last.type==='kite'?2.94:2.07)
    state.order=schedule.orders.find(q=>age>=q.start&&age<q.end)
    return state
  }
  for(let i=0;i<crewSlots;i++)staff.scheduled({sample(p,t){
    const state=read(t)
    if(!state.present)return false
    const lane=schedule.lanes[i],age=state.age
    if(!lane.length||age<lane[0].at||age>=lane.at(-1).until)return false
    let l=0,r=lane.length
    while(l+1<r){
      const mid=(l+r)>>>1
      if(age<lane[mid].at)r=mid
      else l=mid
    }
    const trip=lane[l]
    if(age>=trip.until)return false
    Object.assign(p,trip.who)
    p.feet=p.turnStep=p.deckRamp=p.left=p.right=p.food=p.ball=p.cups=null
    p.cabin=p.serving=p.parcel=false
    p.cabinPitch=p.cabinBank=p.bite=p.reachAcross=0
    p.parcelGrip=p.throw=p.trackBall=p.gaze=p.drop=p.bench=p.reply=p.chuckle=p.reach=p.fromReach=undefined
    trip.pose(p,age,state)
    if(trip.act){
      const draw=!props.eye||props.eye.sample(p.x,p.y+.9,p.z,4)>1.31
      trip.act(p,age,draw?props.kit:null,draw?props.gear:null)
    }
    return p
  }})
  return read
}
