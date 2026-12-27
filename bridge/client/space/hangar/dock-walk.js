import {seedOf} from '../../hangar-traffic.js'
import {relative} from './passengers.js'
import {movement,cue,ease,delta} from './choreography.js'
import {named,point,pose,go,facing} from './porters.js'
import {localPoint,separationXZ} from './footways.js'
import {eventAge} from './traffic-order.js'
import {assignment,galley,clearAt} from './courier-watch.js'

const {PI,min,max,floor}=Math
// The 7.4 m doorway path includes the opening cue and the stride ramps.
// On boarding, reserve the short approach from the side of the pad too.
const disembarkTime=9.15,boardingTime=12.94

function legs(path,steps,action='hurry',speed=1.83){
  for(const step of steps)go(path,step,action,speed)
}
function length(start,steps) {
  let d=0
  for(const q of steps){d+=separationXZ(start,q);start=q}
  return d
}
function reverse(start,steps){
  return [...steps.slice(0,-1).reverse(),start]
}

export function launchDeck(slot,crew,walkways,ports,hotels) {
  const anchor=relative(slot,0,2.52)
  const foot=relative(anchor,0,4.14)
  const seed=seedOf(crew.seed,'pit',anchor.x,anchor.z)
  const pilot=named(crew,seed)
  const crossing=walkways.crossing(foot)
  const origin=crossing?.far??foot
  // The nearest eligible colleague gets only one appointment per shift.
  // A short walk from their door to the other side of the road is fine.
  let cab,there,hotel,out
  for(const q of ports.filter(p=>!p.partner&&separationXZ(origin,p.guest)<34)
    .sort((a,b)=>separationXZ(origin,a.guest)-separationXZ(origin,b.guest))){
    if(crossing&&localPoint(crossing,q.guest).z*crossing.side> -2.95)continue
    const path=walkways.route(origin,q.guest)
    if(path&&length(origin,path)<44){cab=q;there=path;q.partner=slot;break}
  }
  const stop=cab?.guest??origin
  for(const q of hotels.filter(p=>separationXZ(stop,p.meal)<305)
    .sort((a,b)=>separationXZ(stop,a.meal)-separationXZ(stop,b.meal))){
    const path=walkways.route(stop,q.meal)
    if(path&&length(stop,path)<314){hotel=q;out=path;break}
  }
  return {slot,anchor,foot,crossing,cab,hotel,origin,pilot,there,out}
}

function across(path,crossing,traffic,epoch,impatient,events,homeward=false) {
  const {near,far,yaw,at,side}=crossing
  const from=homeward?far:near,to=homeward?near:far
  const curb=relative(crossing,0,(homeward?-side:side)*1.94,.061)
  const wait=facing(from,to)
  const gap=traffic.passage(at,epoch+path.at+1,impatient)
  if(gap?.pass!=null){
    // A step into the gutter, a recoil, then a complaint that follows the
    // speeding driver down the road. Even an impatient shortcut waits for
    // the trailing wheels of the actual vehicle before crossing.
    const close=gap.pass-epoch
    if(close-path.at>16){
      path.hold(3.3,'inspect',yaw-PI/2).hold(2.83,'stretch',wait)
      path.until(close-8,'game',wait)
      path.hold(2.9,'idle',yaw-PI/2)
    }
    const enter=close-1.84
    path.until(enter,'scan',wait)
    go(path,curb,'hurry',1.64)
    const recoil=path.at,step=path.end.distance
    go(path,from,'hurry',2.73)
    const clear=path.at
    const sign=homeward?side:-side
    const duration=min(2.43,(gap.cross??Infinity)-epoch-clear)
    path.hold(duration,'protest',wait+1.12*sign)
    events.push({kind:'near miss',at:close,atRoad:at,speed:gap.speed,driver:gap.driver,
      enter,recoil,step,clear,wait,sign,release:path.at})
  }
  if(!gap?.cross)return false
  // No long wait glued to a single pose.
  if(gap.cross-epoch-path.at>7)path.hold(3.2,'inspect',wait+(homeward?side:-side)*-.72)
  if(gap.cross-epoch-path.at>11)path.until(gap.cross-epoch-3,'game',wait)
  const watch=path.at
  path.until(gap.cross-epoch,'idle',wait)
  events.push({kind:'cross',at:path.at,atRoad:at,wait,watch,sign:homeward?side:-side})
  go(path,to,'run',2.8)
  return true
}

// No about-face when startled. Retrace the advancing steps on the same
// gait clock. The eyes pick up the driver before the feet move, and
// continue to track the front of that vehicle as it passes.
function roadSense(p,events,t){
  for(const e of events){
    if(e.kind==='near miss'&&t>=e.enter&&t<e.release){
      const dt=t-e.at
      if(t>=e.recoil&&t<e.clear){
        p.distance=2*e.step-p.distance
        p.time=p.seconds=p.distance/1.65
      }
      const turn=ease((dt+.1)/.96),look=ease((dt+.91)/.31)
      p.yaw=e.wait+e.sign*(1.12*turn-.18*look*(1-turn))
      const glance=e.sign*Math.atan2(e.speed*dt,2.47)
      const startle=ease((dt+.67)/.25)*(1-ease((dt-.07)/.49))
      p.road={look:look*(glance-delta(e.wait,p.yaw)),startle,age:dt}
      return
    }
    if(e.kind==='cross'&&t>=e.watch&&t<e.at){
      const elapsed=t-e.watch,left=e.at-t
      const check=ease(elapsed/.5)*ease(left/.56)
      const glance=(-.53+.42*Math.sin(elapsed*1.83))*ease((left-.37)/.51)
      p.road={look:e.sign*check*glance,startle:0,age:0}
      p.yaw-=.35*e.sign*check
      return
    }
  }
}

export function leaveShip(path,anchor,open,action='walk'){
  const start=path.at
  path.hold(1.44,'scan',anchor.yaw)
  go(path,relative(anchor,0,0,.62),action)
  go(path,relative(anchor,0,2.4,.02),action)
  go(path,relative(anchor,0,3.67),action)
  open.push([start,path.at+.52])
}

export function reboard(path,anchor,open,action='walk',windows){
  const gate=relative(anchor,0,3.67)
  if(clearAt(windows,path.at,boardingTime)>path.at){
    const wait=relative(anchor,-2.86,3.81)
    go(path,wait,action)
    path.until(clearAt(windows,path.at,boardingTime),action==='haul'?'carry':'inspect',facing(wait,gate))
  }
  go(path,gate,action)
  const start=path.at
  path.hold(1.65,action==='haul'?'carry':'scan',anchor.yaw+PI)
  go(path,relative(anchor,0,2.4,.02),action)
  go(path,relative(anchor,0,0,.62),action)
  go(path,relative(anchor,0,-3.7,.62),action)
  open.push([start,path.at])
}

// Each gate opens only for a crossing or as a place to sit. Two workers
// needing the same ramp extend the same opening instead of fighting it.
export function rampAt(open,t){
  let amount=0
  for(const [a,b] of open)amount=max(amount,min(ease((t-a)/1.37),ease((b+1.4-t)/1.4)))
  return amount
}

// The approach lies half a metre past the tray carriers’ turning point.
// If a diner will be there when we arrive, wait at the preceding mark.
function approachFoot(shift,foot,action='walk',speed=1.15){
  const {pilot:p,windows}=shift
  const dt=separationXZ(p.end,foot)/speed
  const arrival=p.at+dt+min(dt*.5,.188)
  const delay=clearAt(windows,arrival-1.71,5.94)-(arrival-1.71)
  if(delay>0)p.hold(delay,'inspect',facing(p.end,foot))
  go(p,foot,action,speed)
}

// Stage the actual job at that part of the launch. The left fairing
// leaves the starboard table clear, including while someone carries a tray.
function inspect(deck,shift) {
  const {anchor,foot}=deck
  const {pilot:p,key,check,fault,power,alarm,open,mark}=shift
  const stand=(x,z)=>relative(anchor,x,z)
  const panel=stand(-2.06,.12),left=stand(-2.34,2.62)
  const wide=deck.pilot.species==='ktlitan'
  const socket=stand(-2.11,wide?1.36:1.01)
  const side=stand(-4.22,1.64)
  const drive=check==='drive'||check==='trip'
  go(p,drive?left:check==='undercarriage'||check==='cooling fins'?side:stand(-3.16,3.43))
  mark(drive?'diagnostics':check)
  const look=facing(p.end,panel)
  if(drive){
    const test=check==='trip'
    p.hold(6.2+key%5,'diag',look)
    power.pulse(p.at-.44,test?2.31:7.02,1.1,test?.69:.93)
    p.hold(3,'inspect',look)
    if(test) {
      mark('reset')
      alarm.pulse(p.at-1,12.6,.29)
      p.hold(1.71,'panic').hold(2.14,'shrug')
      go(p,shift.day?socket:stand(-2.11,1.01))
      p.hold(6.4,'repair',look).hold(4.69,'diag')
      if(fault){
        mark('breaker trips again')
        power.pulse(p.at,1.23,.4,.45)
        alarm.pulse(p.at+1.23,8.2,.4)
        p.hold(2.32,'inspect').hold(2.57,'protest')
        go(p,left).hold(4.32,'scan',look).hold(2.67,'shrug')
      }else{
        power.pulse(p.at,4.88,1.5)
        p.hold(4.39,'relief')
      }
    }else p.hold(3.41,'stretch').hold(2.4,'relief')
  }else if(check==='cold start'||check==='replace fuse'){
    if(check==='replace fuse'){
      go(p,socket).hold(3.67,'kneel',facing(socket,panel))
      p.hold(7.2,'repair').hold(3.36,'scan')
    }
    go(p,side).hold(3.25,'diag',facing(side,panel))
    mark('test under load')
    power.pulse(p.at,2.5,.66,.41).pulse(p.at+5.56,6.63,1.12,.96)
    p.hold(5.32,'inspect').hold(4.2,'diag').hold(3.81,'relief')
  }else if(check==='ramp'){
    // Stand outside the swept leaf for both strokes.
    p.hold(2.86,'scan',facing(p.end,anchor))
    open.push([p.at,p.at+12.4])
    p.hold(2.27,'inspect')
    const joint=stand(wide?-2.62:-2.06,.96)
    go(p,joint).hold(4.35,'kneel',facing(joint,stand(-1.35,.49)))
    go(p,left).hold(4.7,'diag',facing(left,anchor))
    p.hold(1.88,'relief')
  }else if(check==='inspection photos'){
    p.hold(4.28,'camera',look)
    go(p,side).hold(3.4,'camera',facing(side,panel)).hold(3.2,'show')
    go(p,stand(-3.4,4.18),'stroll',.8).hold(4.5,'scan',look)
  }else if(check==='seal'){
    p.hold(2.4,'point',look)
    go(p,socket).hold(2.8,'inspect',facing(socket,panel))
    p.hold(5.77,'repair').hold(2.85,'kneel')
    go(p,left).hold(3.72,'scan',look)
  }else{
    const wheel=check==='undercarriage'
    const bay=stand(-4.22,wheel?-1.56:-3.13)
    go(p,bay,'stroll',.78).hold(3.7,wheel?'kneel':'diag',anchor.yaw+PI*.5)
    if(wheel)p.hold(4.1,'inspect').hold(3.4,'camera')
    else p.hold(4.75,'repair').hold(2.34,'point').hold(3.5,'scan')
    go(p,side).hold(2.4,wheel?'stretch':'relief',facing(side,panel))
  }
  approachFoot(shift,foot)
}

function neighbour(shift,cab,prior){
  const {pilot:p,epoch,mark,key,day}=shift
  const face=facing(cab.guest,cab.home)
  if(cab.relief.some(({job})=>{
    const age=eventAge(job,p.at+epoch)
    return age>=-94&&age<=71
  })){
    shift.report.busy=true
    if(day)mark('rescue in progress')
    p.hold(2.42,'point',face)
    return
  }
  const start=p.at
  const visit=prior?.met
  mark('call on neighbour')
  p.hold(2.1,'greet',face)
  if(prior?.busy){
    mark('ask about the spill')
    p.hold(2.92,'point',face+.81).hold(4.11,'chat',face).hold(3.38,'applaud')
  }else if(visit==='portrait'){
    mark('show the portrait')
    p.hold(3.34,'show').hold(3.72,'laugh').hold(2.52,'pose',face-.44)
  }else if(visit==='quote'){
    mark('agree the fare')
    p.hold(3.65,'scan').hold(3.57,'negotiate').hold(3.36,'relief')
  }else if(visit==='query'){
    mark('compare notes')
    p.hold(3.57,'inspect').hold(2.12,'point',face+.81).hold(3.11,'chat',face)
  }else if(key%3===0)p.hold(4,'negotiate').hold(3,'show').hold(4,'laugh')
  else if(key%3===1)p.hold(3.4,'chat').hold(3,'pose').hold(4.1,'selfie',face+PI*.6)
  else p.hold(3.5,'chat').hold(3.8,'inspect').hold(3,'shrug')
  p.hold(2.77,'salute',face)
  shift.meet={start,span:p.at-start,friend:cab.guest}
  shift.report.met=['quote','portrait','query'][key%3]
}

function startShift(deck,traffic,epoch,day,prior,windows,blocked=false) {
  const {anchor,foot,crossing,cab,there}=deck
  const plan=assignment(deck,day)
  const {trip,hurry}=plan
  const pilot=movement(point(relative(anchor,0,-3.7,.62)))
  const events=[],open=[]
  const mark=kind=>events.push({kind,at:pilot.at})
  const shift={...plan,epoch,pilot,open,windows,power:cue(),alarm:cue(),events,mark,report:{},
    cargoStart:Infinity,caseAt:Infinity,caseGone:Infinity}
  pilot.until(clearAt(windows,pilot.at,disembarkTime),'idle')
  mark('lower ramp')
  leaveShip(pilot,anchor,open)
  inspect(deck,shift)
  if(blocked){
    mark('closed road')
    pilot.hold(3.72,'scan').hold(2.91,'shrug')
    return shift
  }
  const cautious=prior?.near!=null
  if(trip==='at the stand'&&!cautious)return shift
  if(crossing) {
    go(pilot,crossing.near,'walk',1.28)
    if(cautious){
      // A known driver cut across this pilot on dispatch. At the next
      // relief stop watch both lanes from behind the line, even if the
      // errand has been dropped and there is no need to cross.
      mark('wait behind the line')
      const straight=facing(crossing.near,crossing.far)
      pilot.hold(2.72,'point',straight-.97*crossing.side)
        .hold(2.56,'idle',straight+.88*crossing.side).hold(2.54,'scan',straight)
    }
    if(trip==='watch the lane'||trip==='at the stand'||cautious&&!plan.meal&&!cab){
      mark('traffic watch')
      pilot.hold(3.74,'camera',crossing.yaw-PI*.5).hold(3.2,'greet',facing(crossing.near,crossing.far))
      return shift
    }
    const crossed=across(pilot,crossing,traffic,epoch,hurry,events)
    const miss=events.find(e=>e.kind==='near miss')
    if(miss)shift.report.near=miss.driver??miss.atRoad
    if(!crossed){
      pilot.hold(3,'shrug')
      return shift
    }
  }
  shift.outside=true
  if(cab) {
    legs(pilot,there,'walk',1.25)
    neighbour(shift,cab,prior)
  }
  return shift
}

function outing(deck,traffic,shift,period){
  const {anchor,foot,crossing,origin,cab,there,hotel,out}=deck
  const {epoch,pilot:p,events,mark,key,trip,meal}=shift
  function back(start,steps,action,speed){
    const path=reverse(start,steps)
    if(start===foot)path.pop()
    legs(p,path,action,speed)
    if(start===foot)approachFoot(shift,foot,action,speed)
  }
  if(shift.outside&&meal){
    mark('off to Tideline')
    legs(p,out)
    if(trip==='postcard'){
      mark('photograph the port')
      p.hold(3.96,'camera',hotel.meal.yaw+PI).hold(2.64,'selfie',hotel.meal.yaw-.95)
    }
    if(trip==='chart a route'){
      mark('compare charts')
      p.hold(3.77,'inspect',hotel.meal.yaw).hold(2.92,'point',hotel.meal.yaw-.88)
    }
    mark('order')
    p.hold(3.61,'greet',hotel.meal.yaw).hold(6.73,'scan').hold(3,'receive')
    if(trip==='stay for a chat'||trip==='opening'&&key%2)p.hold(14+key%20,'chat',hotel.meal.yaw-1.46)
    p.hold(7,'drink',hotel.meal.yaw-.74).hold(2,'salute',hotel.meal.yaw)
    back(cab?.guest??origin,out,'hurry',1.94)
  }else if(shift.outside&&!cab&&trip!=='opening'&&trip!=='at the stand'){
    mark(trip)
    const face=facing(p.end,anchor)
    if(trip==='across for a photo')p.hold(4.1,'camera',face).hold(3.6,'selfie',face+PI).hold(3.74,'inspect')
    else if(trip==='across for a break')p.hold(3.54,'stretch',face).hold(9.32,'game').hold(2.38,'wave')
    else{
      const place=relative(anchor,-3.56,4.16)
      go(p,place,'stroll',.75)
      if(trip==='lookout')p.hold(2.7,'point',anchor.yaw+.88).hold(6.25,'camera')
      if(trip==='signal practice')p.hold(6.42,'guide',anchor.yaw).hold(2.54,'salute')
      if(trip==='take a break')p.hold(12.37,'game',anchor.yaw-.56).hold(3.63,'stretch')
    }
  }
  if(shift.outside&&cab)back(origin,there,'stroll',.91)
  if(shift.outside&&crossing){
    // If a return is blocked for the entire window, scrub the outing
    // before departure. Never walk through traffic to finish a shift.
    while(!across(p,crossing,traffic,epoch,false,events,true)){
      if(p.at+103>period-182)return false
      p.hold(45,'game')
    }
  }
  if(crossing&&separationXZ(p.end,foot)>.001)approachFoot(shift,foot,'hurry',1.68)
  return p.at<period-130
}

// The handoff and pickup have fixed durations and heading. parcel() owns
// the hand grips at both ends, including during a repair on the ground.
function freight(deck,shift){
  const {pilot:p,open,mark,duty}=shift,{anchor}=deck
  mark('bring case')
  leaveShip(p,anchor,open,'haul')
  shift.cargoStart=open.at(-1)[0]
  go(p,relative(anchor,-3.38,3.44),'haul')
  p.hold(.71,'carry',anchor.yaw+PI)
  shift.caseAt=p.at
  p.hold(1.31,'stoop').hold(1.08,'stoop')
  if(duty==='manifest')p.hold(4.98,'camera').hold(5.36,'scan').hold(2.52,'shrug')
  else if(duty==='damaged clasp')p.hold(2.84,'kneel').hold(4.38,'repair').hold(3.32,'inspect').hold(2.48,'relief')
  else if(duty==='dispatch')p.hold(3.14,'inspect').hold(2.27,'point').hold(3.74,'diag')
  else p.hold(6.22,'diag').hold(4.48,'kneel').hold(2.96,'show')
  p.hold(1.04,'stoop').hold(1.14,'stoop')
  shift.caseGone=p.at
  reboard(p,anchor,open,'haul',shift.windows)
}

function finishShift(deck,shift){
  const {pilot:p,mark,open,key,duty,power}=shift,{anchor}=deck
  mark('return')
  reboard(p,anchor,open,'walk',shift.windows)
  if(duty==='clock off')return
  p.hold(18+key%44,'idle')
  p.until(clearAt(shift.windows,p.at,disembarkTime),'idle')
  if(shift.freight)return freight(deck,shift)
  mark(duty)
  leaveShip(p,anchor,open)
  const rear=relative(anchor,-3.62,3.71)
  go(p,rear)
  if(duty==='log the light test'){
    const look=facing(rear,anchor)
    p.hold(3.56,'scan',look)
    if(!shift.fault)power.pulse(p.at,4.5,.88,.64)
    p.hold(6.77,'camera').hold(3.74,shift.fault?'shrug':'salute')
  }else{
    const photo=duty==='airframe survey'
    const side=relative(anchor,-4.26,1.66)
    go(p,side).hold(2.75,photo?'camera':'inspect',facing(side,anchor))
    go(p,relative(anchor,-4.26,photo?-4.62:-2.15),'stroll',.78)
    p.hold(5.17,photo?'camera':'kneel',anchor.yaw+PI*.5).hold(4.1,photo?'scan':'diag')
    go(p,side)
  }
  reboard(p,anchor,open,'walk',shift.windows)
}

function shiftLength(deck){return 780+deck.slot.seed%169}

// Save just the outcome of the dispatch, never a history of frames.
// A cold seek onto relief rebuilds at most one approach. No earlier
// report is needed for a dispatch, even after years of station time.
export function pilotShift(deck,traffic,epoch,day,report,lunch){
  const period=shiftLength(deck)
  function approach(t,d,prior){
    const windows=d?galley(lunch,t,period):[]
    const s=startShift(deck,traffic,t,d,prior,windows)
    return outing(deck,traffic,s,period)?s:startShift(deck,traffic,t,d,prior,windows,true)
  }
  let recent
  if(day%2&&(deck.cab||deck.crossing))
    recent=report??approach(epoch-period,day-1).report
  const shift=approach(epoch,day,recent)
  finishShift(deck,shift)
  return shift
}

// Lazily build a deterministic daybook. An observer can skip backwards,
// change camera or join mid-task. No unbounded log of individual frames.
export function daybook(deck,traffic) {
  const {slot,cab,pilot}=deck
  const period=shiftLength(deck)
  const offset=slot.seed%13===0?0:seedOf(slot.seed,'clock')%period
  let index,shift,lunch
  // Bind the actual meal service once during shore-leave setup. A solo
  // daybook with no diners has no tray traffic to wait for.
  function reserve(table){
    if(table!==lunch){lunch=table;index=undefined}
  }
  function read(t) {
    const day=floor((t+offset)/period)
    if(index!==day) {
      shift=pilotShift(deck,traffic,day*period-offset,day,index===day-1?shift.report:undefined,lunch)
      index=day
    }
    return shift
  }
  function local(t){return (t+offset)-period*floor((t+offset)/period)}
  if(cab)cab.visitor=t=>{
    const meet=read(t).meet
    if(!meet)return
    const age=local(t)-meet.start
    if(age> -6&&age<meet.span+6)return {...meet,age}
  }
  function sample(t){
    const p=read(t),u=local(t)
    if(u>=p.pilot.at)return false
    pose(p.pilot,pilot,u)
    roadSense(pilot,p.events,u)
    return localPoint(deck.anchor,pilot).z< -2.86?false:pilot
  }
  return {sample,local,read,period,offset,reserve}
}
