// A ship that was struck keeps its own clock after the runway reopens.
// Everything here is in elapsed seconds. Sampling a late order requires
// neither replaying a shift nor keeping a second simulation alive.
import {Vector3 as V} from 'three'
import {ease,movement,cue} from './choreography.js'
import {seedOf,randomUnit} from '../../hangar-traffic.js'
import {relative} from './passengers.js'
import {workshopFlights} from './service-logistics.js'
import {responseStation} from './response-station.js'
import {structures} from './skid-structures.js'
import {slingMotion} from './skid-sling.js'
import {repairLoad,workSteps} from './service-work.js'
import {pressureCase,pressureFailure,pressureState,proofResults} from './service-proof.js'
import {serviceTools,runnerAt} from './service-tools.js'

const {PI,min,max,sin,cos,atan2}=Math
const up=new V(0,1,0)
const jobs={
  fairing:'Fairing and latch',valve:'Sticking bypass valve',exchange:'Coolant pump exchange',
  rebuild:'Manifold rebuild'
}
export const serviceJobs=Object.freeze(jobs)
export const accessLevel=.68
export const accessRun=2.45
export const deckEdge=-1.96
const inWindow=(t,start,end,fade)=>ease((t-start)/fade)*ease((end-t)/fade)

// Local +Z points inboard. These are the flat service lands on the
// outboard face of the stock nacelles. An Adler is hit near its rear
// service land. A Wespe has a feed line back from the forward brake.
export function serviceSite(slot,target){
  const aft=target.type==='AdlerLongRangeScout'
  const yaw=target.yaw-PI/2
  const x=new V(cos(yaw),0,-sin(yaw)),z=new V(sin(yaw),0,cos(yaw))
  const land=aft?15.92:-10.05
  const surface=aft?11.13:11.09
  const height=aft?5.19:6.38
  const root=relative(target,surface+.92,land)
  const origin=new V(root.x-slot.x,0,root.z-slot.z)
  const point=(dx,y,dz)=>origin.clone().addScaledVector(x,dx).addScaledVector(z,dz).setY(y)
  const coords=p=>{const d=p.clone().sub(origin);return [d.dot(x),d.dot(z)]}
  const direction=aft?-1:1
  const shop=direction*18.1
  const level=height-1.12
  const home=i=>{
    const h=relative(target,aft?19.4:18.8,direction*(9+(i-5)*4.15))
    const local=new V(h.x-slot.x,0,h.z-slot.z)
    return [...coords(local),atan2(-local.x,-local.z)-yaw]
  }
  return {slot,target,yaw,x,z,origin,point,home,coords,shop,land,surface,height,level,direction}
}

// At unusual entry speeds the second aircraft can have been driven
// hundreds of metres away. The towing pair has a transit speed limit.
// An inverted hull is taken clear of the deck before being righted.
export function towBack(solve,mass=162000,slot,target){
  const start=solve.sample(solve.duration).b,end=solve.sample(0).b
  const distance=start.p.distanceTo(end.p)
  const tilt=up.clone().applyQuaternion(start.q).angleTo(up)
  const turn=start.q.angleTo(end.q)
  const clearance=tilt>.19?min(27,24*sin(min(tilt,PI/2))+1.8):1.82
  const weight=Math.sqrt(mass/162000)
  // A parked ship can finish against a facade. Pitch on the spring
  // alone can carry the wing back through a window on a purely vertical
  // lift. Start with an outward component along the contact normal.
  const away=new V()
  if(slot&&target)for(const w of structures(slot,target,start.p,86)){
    const near=w.second.query(start,w,.68)
    if(!near)continue
    const normal=near.left.clone().sub(near.right).normalize().setY(0)
    if(normal.lengthSq()>.35)away.add(normal.normalize().multiplyScalar(1.78-near.gap))
  }
  away.clampLength(0,1.81)
  const raise=max(away.lengthSq()?3.16:1.83,Math.sqrt(clearance*1.11),clearance/2.4)
  const move=max(4.24,Math.sqrt(distance*(1.72+.57*weight)),distance/8.5,turn*3.18)
  const drop=max(2.13,raise)
  const first=4,at=first+raise,down=at+move,ready=down+drop+1.04
  const command=t=>{
    const u=ease((t-at)/move),lift=ease((t-first)/raise)-ease((t-down)/drop)
    const offset=end.p.clone().sub(start.p).multiplyScalar(u)
    offset.y=clearance*lift
    return offset.addScaledVector(away,lift*(1-u))
  }
  const flex=slingMotion(mass,ready,command)
  function pose(t){
    const u=ease((t-at)/move)
    const p=start.p.clone().add(command(t))
    p.y+=(end.p.y-start.p.y)*u
    // Landing pads take the lateral load at contact. The extra second
    // before release is a hold-down check with the skids planted.
    const strength=ease((down+drop-t)/1.74)
    return flex(t,p,start.q.clone().slerp(end.q,u),strength)
  }
  return {ready,first,down,at,move,pose,distance,tilt,away}
}

// A technician can finish one job while dispatch is doing another. The
// time of the parts pickup and the time of refitting are hard barriers.
function buildOrder(site,kind,seed,arrival,load,survey,choice,crew,station,leave){
  const rng={seed},draw=()=>randomUnit(rng)
  const random=(a,b)=>a+(b-a)*draw()
  const {level,shop,direction:s}=site
  const long=kind==='rebuild',swap=kind==='exchange'||long
  const recorded=kind!=='fairing'||draw()<.55
  const capture=recorded||survey==='bot'||survey==='crew'
  const robot=capture&&(survey==='bot'||survey!=='crew'&&(seedOf(seed,'photographer')&1)===0)
  const retest=long||kind!=='fairing'&&draw()<.41
  const stages=[],events=[],shots=[],lift=cue(accessLevel),door=cue(),gate=cue(),calls=[]
  const start=arrival+1.66
  const camera=movement(site.home(5),'inspect')
  let mechanic=movement(site.home(6),'idle'),before
  const owner=movement(site.home(7),'inspect')
  const mark=(at,label,id)=>events.push({at,label,id})
  function stage(name,action,duration,values){
    const at=mechanic.at,end=at+duration
    const op={name,action,at,end,duration,seed:Math.floor(draw()*1e6),...values}
    stages.push(op)
    mechanic.hold(duration,'idle',values?.heading??0)
    return op
  }
  const photos=[]
  const flash=(delay)=>{
    const t=camera.at
    camera.hold(delay,'idle',[0,.79])
    photos.push({at:t,end:camera.at,flash:t+delay*.54})
  }
  const walk=(who,x,z)=>who.go(x,z,'hurry',1.65)
  const bearing=[0,.82]
  if(capture){
    camera.until(start,'scan',bearing)
    walk(camera,6.63*s,-6.4)
    camera.go(s*3.97,-6.25)
    mark(camera.at-.8,'Survey','survey')
    flash(4.4)
    camera.go(-s*2.9,-6.83).hold(.94,'inspect',bearing)
    flash(4.65)
    if(draw()<.52){
      camera.go(-s*4.76,-7.09)
      flash(3.89)
    }
    camera.hold(3.42,'scan',bearing)
  }
  const surveyEnd=capture?camera.at:start
  if(capture){
    camera.go(s*6.2,-5.31,'hurry',1.65)
      .hold(2.62,'negotiate',[s*5.13,-4.57]).back('hurry')
  }
  owner.until(start+.51,'inspect',bearing)
  walk(owner,7.43*s,-3.91)
  owner.go(s*5.13,-4.57).hold(3.22,'protest',bearing)
    .until(surveyEnd+5.37,'inspect',bearing)
    .hold(4.75,'chat',[s*6.2,-5.31]).hold(6.36,'scan',bearing)
  const plantAt=surveyEnd+.44,park=plantAt+9.87
  mark(plantAt+1,'Access lift','approach')
  const waitAt=[deckEdge-accessRun-.47,-1.05]
  const startRamp=deckEdge-accessRun
  mechanic.until(max(start,surveyEnd-5.3),'scan',bearing)
  // Approach behind the portable lift. Enter only on the lowered ramp.
  walk(mechanic,-5.31,-4.63)
  const ascend=(name,id)=>{
    mechanic.go(...waitAt).until(park+2.8,'inspect',bearing)
    const access=mechanic.at-.65
    gate.set(access-1.63,1,1.48)
    mechanic.go(startRamp,-1.05).go(deckEdge,-1.05,'walk',1.15,accessLevel)
      .go(1,-1.05,'walk',1.15,accessLevel).go(1,-.53,'walk',1.15,accessLevel).hold(.58,'idle',PI/2)
    gate.set(mechanic.at-1.81,0,1.72)
    const up=stage(name,'rise',2.45+(level-accessLevel)/.61,{heading:PI/2})
    mark(access,'Board lift','board'+id)
    mark(up.at-.18,name,id)
    lift.set(up.at+1.38,level,up.duration-2.54)
    mechanic.go(.69,-.31,'walk',1.15,accessLevel).go(0,0,'walk',1.15,accessLevel).hold(.62,'idle',0)
  }
  const descend=(name,id)=>{
    mechanic.go(.69,-.31,'walk',1.15,accessLevel).go(1,-.53,'walk',1.15,accessLevel).hold(.58,'idle',PI/2)
    const down=stage(name,'lower',2.65+(level-accessLevel)/.61,{heading:PI/2})
    mark(down.at-.18,name,id)
    lift.set(down.at+1.38,accessLevel,down.duration-2.54)
    gate.set(down.end,1,1.46)
    mechanic.go(1,-1.05,'walk',1.15,accessLevel).go(deckEdge,-1.05,'walk',1.15,accessLevel)
      .go(startRamp,-1.05).go(...waitAt)
    gate.set(mechanic.at+.41,0,1.72)
  }
  const labor=(seconds,part)=>workSteps(part,seconds,load,random,stage,mark)
  ascend('Going up','up')
  stage('Tracing the impact','check',5.51)
  const open=stage('Releasing the fairing','driver',11.41,{cover:true})
  mark(open.at,'Unbolt','unlock')
  const reveal=stage('Opening the fairing','check',4.44)
  door.set(reveal.at+.65,1,1.87)
  stage('Inspecting the feed line','check',random(5,11))
  if(kind!=='fairing'){
    const fail=stage('Pressure test failed','fault',6.52)
    mark(fail.at-.6,'Pressure loss','fault')
    stage('Isolating the line','wrench',random(12,22))
    stage('Reading the fault code','tablet',7.42)
  }
  if(swap){
    const call=stage('Ordering a replacement','tablet',8.8)
    mark(call.at,'Call parts','order')
    labor(long?random(110,175):random(18,46),'release')
    stage('Releasing the unions','wrench',17.2)
    const remove=stage('Removing the damaged unit','transfer',10.91,{out:true})
    mark(remove.at-.6,'Removal','remove')
    const dispatch=remove.at+7.61
    stage('Checking the empty coupling','check',6.19)
    const flight=24.83
    const drop=dispatch+flight
    mark(dispatch+1.02,'Parts run','runner')
    mark(drop-4.66,'Workshop','depot')
    labor(long?random(224,315):random(33,66),'manifold')
    descend('Coming down','rest')
    // A real break away from the aircraft. Take the long route to the
    // counter, check in with the owner and wait for the bench test.
    mechanic.go(-6.55,-3.31).go(s*6.38,-4.92)
    mechanic.hold(4.21,'chat',[s*5.13,-4.57])
    const meet=mechanic.at
    mark(meet-2.1,'Break','break')
    while(owner.at<meet-9)owner.hold(min(meet-4.3-owner.at,random(4,16)),draw()<.65?'inspect':'scan',bearing)
    owner.until(meet-4.3,'inspect',bearing)
    owner.hold(6.8,'negotiate',[s*6.38,-4.92]).hold(4.1,'shrug',[s*6.38,-4.92])
    const duration=long?random(96,148):random(18,52)
    const tea=mechanic.at+duration
    // Both people respond. One listens while the other talks.
    const breaks=['chat','shrug','drink','inspect','laugh','chat','scan','point','drink','relief']
    let exchange=Math.floor(draw()*breaks.length)
    while(mechanic.at<tea){
      const action=breaks[exchange++%breaks.length]
      const face=action==='point'||action==='inspect'?bearing:[s*5.13,-4.57]
      mechanic.hold(action==='drink'?5.2:random(4,8),action,face)
      owner.until(mechanic.at+.59,action==='chat'?'inspect':action==='laugh'?'laugh':
        action==='point'?'inspect':'chat',face===bearing?bearing:[s*6.38,-4.92])
    }
    const visit=mechanic.at
    mechanic.go(shop,-6.76).hold(random(4,8),'scan',[shop,-9])
    mark(mechanic.at-3.8,'Parts desk','desk')
    const benchStart=mechanic.at
    if(long){
      // The owner checks the old part's serial against the spares
      // list. The worker goes to the other side of the locker for
      // a second bench test before accepting a refurbished unit.
      owner.go(shop-1.41*s,-6.71,'hurry',1.65)
      mechanic.go(shop+1.48*s,-8.96).hold(random(7,12),'scan',[shop+1.5*s,-10])
      mark(mechanic.at,'Bench test','bench')
      mechanic.hold(8.57,'repair',[shop+1.5*s,-10])
        .hold(random(6,12),'inspect',[shop,-10]).go(shop+.29*s,-6.93)
      owner.until(mechanic.at,'scan',[shop,-10])
      for(const [tech,customer] of [['point','inspect'],['scan','chat'],['negotiate','shrug'],['inspect','scan']]){
        const seconds=random(4,8)
        mechanic.hold(seconds,tech,[shop-1.41*s,-6.71])
        owner.hold(seconds,customer,[shop+.29*s,-6.93])
      }
      owner.go(s*5.13,-4.57)
      mechanic.go(shop-1.48*s,-8.98).hold(7.8,'scan',[shop-1.48*s,-10])
        .hold(9.62,'repair',[shop-1.48*s,-10]).hold(6.01,'inspect',[shop,-9.5]).go(shop,-6.75)
    }else mechanic.hold(random(4,9),'inspect',[shop,-10]).hold(random(6,13),'scan',[shop,-10])
    const leaveDesk=mechanic.at
    mechanic.go(-6.54,-4.32,'hurry',1.65)
    calls.push({meet,visit,benchStart,leaveDesk})
    ascend('Back to work','return')
    stage('Preparing the spindle','driver',15.82)
    const refit=stage('Fitting the replacement','transfer',10.91,{out:false})
    const deliver=refit.at+3.3
    const collect=deliver-flight
    mark(collect-3.7,'New part','collect')
    mark(refit.at-2.02,'Installation','refit')
    shots.push({dispatch,drop,collect,deliver,flight,remove,refit})
    labor(long?random(236,320):random(56,106),'align')
  }else if(kind==='valve')labor(random(83,156),'valve')
  else stage('Straightening the latch','wrench',12.62)
  if(retest){
    const attempt=stage('Leak under load','fault',7.51)
    mark(attempt.at,'Retest','retest')
    stage('Rechecking tolerances','tablet',8.25)
    labor(long?random(275,346):random(53,97),'torque')
  }
  if(long){
    // Hold pressure through a real thermal cycle and check for creep.
    const soak=stage('Charging the accumulator','check',7.13)
    mark(soak.at,'Thermal test','soak')
    labor(random(279,362),'soak')
  }
  const type=pressureCase(seed,kind,choice,site,crew)
  const charge=stage('Charging the line','tablet',5.36)
  const proof=pressureFailure(type,site,station,crew,leave,seed,charge.end)
  mark(charge.at,'Pressure test','proof')
  // The observer first gets out of the firing line, then points the
  // emergency team at the casualty. Never route through a fallen lift.
  function ownerWait(end){
    while(owner.at<end-.001){
      const focus=draw()
      owner.hold(min(end-owner.at,random(6,17)),focus<.22?'scan':focus<.33?'chat':'inspect',bearing)
    }
  }
  if(type!=='steady'){
    const at=proof.at
    mark(at-.74,proofResults[type],'failure')
    if(type!=='leak'){
      ownerWait(at+.19)
      owner.hold(.96,'panic',bearing).go(s*9,-6.18,'run',2.8)
        .hold(1.51,'point',bearing).hold(4.2,'scan',bearing)
    }
    if(type==='burst'){
      const call=proof.call
      const point=proof.worker.end
      const aid=call.transfer.aid-leave
      const rescue=call.transfer.lift-leave
      const safe=call.route.end-leave
      proof.right=max(safe+2.7,proof.safe+1.6)
      proof.reset=proof.right+15.1
      proof.relief=proof.reset+4.48
      mark(at+2.66,'Worker down','downed')
      mark(proof.spray+1.41,'Fire response','backup')
      mark(call.route.at-leave-.96,'Medic arrival','onsite')
      mark(aid-.58,'First aid','aid')
      mark(rescue-.82,'Lift casualty','litter')
      mark(call.transfer.board-leave-3.45,'To medical','evac')
      mark(proof.right-2.72,'Right the lift','right')
      // The owner uses the outer aisle, clear of the line of fire
      // and the ambulance's final approach.
      const front=[point.x,point.z]
      owner.go(s*5.72,-10.91,'run',2.8).go(point.x+s*2.02,point.z-.59,'run',2.8)
        .hold(1.62,'panic',front).hold(3.3,'point',front)
        .until(aid-5.9,'inspect',front).go(point.x+s*3.59,point.z+.89,'hurry',1.65)
        .until(rescue+3.8,'inspect',front).go(s*4.1,-10.91).go(s*6.34,-6.89)
        .until(proof.right+4.5,'inspect',bearing).go(s*5.13,-4.57)
      // When a carrier brings the platform upright, use the safety
      // valve to bleed the ram down before anybody can board it.
      lift.set(proof.reset,accessLevel,(level-accessLevel)/.6)
      before=mechanic
      mechanic=movement(site.home(5),'inspect')
      mechanic.until(proof.relief,'scan',bearing)
      walk(mechanic,-5.31,-4.63)
      mechanic.hold(6.47,'scan',[-1,-1])
      ascend('Relief mechanic','relief')
      stage('Assessing the ruptured feed','survey',9.57)
    }else if(type==='bot'){
      // Retreat to the controls and put the deck down before the
      // tender approaches. Re-board once the pressure is isolated.
      mechanic.hold(.67,'panic',bearing)
      descend('Emergency descent','retreat')
      mechanic.go(-7.1,-4.8,'run',2.8).hold(3.3,'scan',bearing)
        .until(proof.safe,'inspect',bearing)
      mark(proof.spray-3.4,'Fire response','backup')
      ascend('Checking the line','reopen')
    }else if(type==='crew'){
      stage('Fighting the fire','suppress',13.49)
      mark(at+1.53,'Extinguisher','bottle')
      stage('Cooling the housing','check',6.41)
    }else{
      stage('Seal weeping','fault',6.72)
    }
    const vent=stage('Bleeding the failed line','vent',8.68,{port:2})
    mark(vent.at-.3,'Isolate','isolate')
    labor(type==='burst'?random(183,296):type==='leak'?random(28,59):random(75,148),'torque')
    const replace=stage('Reseating the seal','wrench',12.61,{port:0})
    mark(replace.at,'Reseat','reseatValve')
    stage('Recharging the line','tablet',6.74)
  }
  const test=stage('Pressure steady','pass',8.74)
  mark(test.at,type==='steady'?'Pressure steady':'Retest passed','pass')
  const closed=stage('Closing the fairing','check',3.43)
  door.set(closed.at+.33,0,1.87)
  const secure=stage('Securing the fairing','driver',10.44,{cover:true})
  mark(secure.at,'Fasten','bolt')
  stage('Signing the release','tablet',6.56)
  descend('Lift down','down')
  const depart=mechanic.at+2.47
  mechanic.go(-6.33,-3.32).go(5.9*s,-5.72)
  const sign=mechanic.at
  mark(sign,'Sign off','signoff')
  mechanic.hold(5.23,'chat',[5.13*s,-4.57]).hold(3.52,'relief',bearing)
  mechanic.back('hurry')
  while(owner.at<sign-14.1){
    const to=min(sign-6.2,owner.at+random(19,57))
    const back=owner.at,where=draw()
    if(where<.26&&to-back>28)owner.go(s*8.1,-2.9).hold(random(4.2,7.2),'inspect',bearing).go(s*5.13,-4.57)
    if(where>.68&&to-back>41)owner.go(s*10.55,-4.29).hold(6.55,'scan',[shop,-9]).go(s*5.13,-4.57)
    const head=calls[0]&&owner.at<calls[0].visit&&owner.at>=calls[0].meet?[s*6.38,-4.92]:bearing
    // movement.hold ignores sub-0.1 ms steps. A shorter remainder on
    // the last gesture used to repeat forever on some long repairs.
    while(owner.at<to-.0001)owner.hold(min(to-owner.at,random(3,12)),draw()<.72?'inspect':'scan',head)
  }
  owner.until(sign,'inspect',bearing).hold(5.12,'negotiate',[5.9*s,-5.72]).hold(3.02,'relief',bearing).back('hurry')
  const finish=max(mechanic.at,owner.at,depart+12.77)
  const paths=[camera,mechanic,owner]
  const data={kind,load,proof,label:jobs[kind],seed,site,start,photos,surveyEnd,plantAt,park,depart,sign,finish,stages,
    events:events.sort((a,b)=>a.at-b.at),run:shots[0],test,secure,open,closed,lift,gate,door,calls,recorded:capture,robot,retest}
  let prevT,prev
  data.at=t=>{
    if(t===prevT)return prev
    const op=stages.findLast(op=>op.at<=t)
    const step=op&&t<op.end?op:undefined
    const tech=paths.map((path,i)=>{
      if(i===1&&before&&t<proof.relief)path=before
      if(i===0&&(!capture||robot)||t<start||t>=path.at)return
      const p=path.pose(t)
      p.time=p.seconds
      if(i===1&&p.y>0)p.y+=lift.at(t)-accessLevel
      return p
    })
    const photo=photos.find(photo=>photo.at<=t&&t<photo.end)
    const flash=photo?inWindow(t,photo.flash-.035,photo.flash+.125,.035):0
    const height=lift.at(t)
    const state={t,step,tech,photo,flash,height,open:door.at(t),ramp:gate.at(t),
      cart:1-ease((t-plantAt)/(park-plantAt))+ease((t-depart)/11.37)}
    if(data.run)state.runner=runnerAt(data,t)
    serviceTools(data,state)
    pressureState(data,state)
    prevT=t
    return prev=state
  }
  return data
}

// Select a job by measured damage and the ship's part history. Back off
// one tier if the next landing needs this same bay. Never truncate a job
// or hold up an unrelated flight on the adjoining stand.
export function serviceOrder(e,slot,target,{service='auto',survey='auto',proof='auto',budget=Infinity,hands,crew}={}){
  const {solve,key}=e
  if(!solve.settled||!solve.impacts.length||service==='off'||hands===0)return
  const seed=seedOf(key,slot.seed,target.seed,'service')
  const {level,work}=solve.damage
  const draw=seed%100
  const index=level===1?0:level>=4?3:level===3?draw<68?3:2:
    draw<16&&work<26?0:draw<47?1:draw<78?2:3
  const site=serviceSite(slot,target),tow=towBack(solve,e.initial.parkedMass,slot,target)
  const tiers=Object.keys(jobs),load=repairLoad(e,target)
  for(let i=service==='auto'?index:tiers.indexOf(service);i>=0;i--){
    const station=e.response?.station??responseStation(slot)
    const data=buildOrder(site,tiers[i],seed,tow.ready+1.25,load,survey,proof,crew,station,e.leave)
    workshopFlights(data,station,e.leave)
    if(data.finish+7>budget)continue
    data.tow=tow
    return data
  }
}
