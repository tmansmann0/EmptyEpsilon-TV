import { seedOf } from '../../hangar-traffic.js'
import { relative } from './passengers.js'
import { tidelineKit } from './tideline-kit.js'
import { streetShow,nightMarket } from './tideline-street.js'
import { holdDrink } from './transfer-drinks.js'
import { counterService,serveDrink } from './counter-service.js'
import { routine,transition,delta,strideTime,turningTime,gestureTime } from './choreography.js'

const {cos,sin,PI,atan2,hypot,min,max,floor}=Math
const half=PI/2
const mod=(t,p)=>((t%p)+p)%p
const lerp=(a,b,u)=>a+(b-a)*u
function fade(t,a,b){
  const u=min(1,max(0,(t-a)/(b-a)))
  return u*u*(3-2*u)
}

// World-metre poses for visiting delivery drivers. The apron at x=±15
// belongs to the raised concourse, so both queues approach from the sides.
export function tidelineStop(slot) {
  return {
    meal:relative(slot.face,-17.5,.86,0,PI),
    watch:relative(slot.face,24.9,1.24,0,atan2(-3.2,-1.76)),
  }
}

// A track stores the independent timing of every leg. Turn during waits,
// and keep a constant stride through adjoining legs of the same journey.
// Rows are [clock, x, z, action, heading]. The last row closes the loop.
function track(rows){
  const legs=[]
  let distance=0
  for(let i=0;i<rows.length-1;i++){
    const [t,x,z,action,heading]=rows[i],[end,a,b]=rows[i+1]
    const length=hypot(a-x,b-z)
    const yaw=heading??atan2(a-x,b-z)
    legs.push({t,end,x,z,a,b,yaw,action:action||(length?'walk':'idle'),distance,length})
    distance+=length
  }
  // Some loops close halfway through a wait. The actor can finish
  // turning during the rest of that wait, past the cycle boundary.
  const first=legs[0],last=legs.at(-1),period=last.end
  if(first!==last&&!first.length&&!last.length&&first.action===last.action&&first.yaw===last.yaw){
    first.t=legs.pop().t-period
  }
  return (actor,t,h=0,rate=1)=>{
    if(t>=legs.at(-1).end)t-=period
    let i=legs.length-1
    while(i&&legs[i].t>t)i--
    const p=legs[i],q=legs[i?i-1:legs.length-1]
    const age=(t-p.t)/rate,span=(p.end-p.t)/rate
    const f=age/span,angle=delta(q.yaw,p.yaw)
    const pivot=min(1,age/min(span,turningTime(angle,!!p.length)))
    const yaw=q.yaw+angle*fade(pivot,0,1)
    const body=actor.pose(lerp(p.x,p.a,f),h,lerp(p.z,p.b,f),yaw,p.action)
    const clock=body.time
    if(p.length){
      body.distance=p.distance+p.length*f
      body.speed=p.length/span
      body.time=strideTime(p.action,body.distance)
    }else body.time=gestureTime(p.action,age,clock)
    const prior=q.length?strideTime(q.action,body.distance??(q.distance+q.length)):
      gestureTime(q.action,(q.end-q.t)/rate+age,clock)
    transition(body,q.action,prior,age,span,angle,body.speed)
    if(!p.length&&pivot<1&&Math.abs(angle)>.48)
      body.turnStep={angle,progress:pivot,footfalls:max(2,Math.ceil(Math.abs(angle)/.71))}
    return body
  }
}

const atSpot=(x,z,yaw,cues)=>cues.map(([t,action,a=yaw])=>[t,x,z,action,a])

// Each guest has one slot in the existing crowd. Solve the scene before
// staff.update, then let normal crowd density culling choose the rig.
function company(slot,staff,crew,kit,trips) {
  const {face}=slot,c=cos(face.yaw),s=sin(face.yaw)
  const key=seedOf('tideline',crew.seed,slot.seed)
  const people=[],stages=[]
  let seconds=0
  function player(role,species) {
    const seed=seedOf(key,role)
    const body={seed,faction:crew.faction,species:species??crew.species[seed%crew.species.length],
      form:'full',x:0,y:0,z:0,yaw:0,action:'idle',time:0}
    const grips={left:{},right:{}}
    const actor={body,active:false,x:0,z:0,
      pose(x,y,z,yaw,action='idle'){
        actor.x=x;actor.z=z;actor.active=true
        body.x=face.x+c*x+s*z
        body.y=y
        body.z=face.z+c*z-s*x
        body.yaw=face.yaw+yaw
        body.time=seconds
        body.action=action
        body.from=body.turnStep=null
        body.blend=1;body.fromTime=0
        body.fromReach=undefined
        body.handWeight=undefined
        body.tapping=false
        body.keepGrip=false
        body.left=body.right=body.cups=null
        body.reachAcross=0
        body.speed=body.distance=undefined
        body.reach=1;body.bite=0;body.prop=true
        return body
      },
      grip(side,x,y,z){
        const p=grips[side]
        p.x=face.x+c*x+s*z;p.y=y;p.z=face.z+c*z-s*x
        body[side]=p
      },
      sample(out){
        if(!actor.active)return false
        return Object.assign(out,body)
      }}
    people.push(actor)
    staff.scheduled(actor)
    return actor
  }
  function stage(x,h,z,r,play){
    stages.push({centre:relative(face,x,z,h),r,play})
  }
  const cast={player,stage,key,slot,kit,trips}
  reunion(cast)
  portraits(cast)
  cafes(cast)
  streetShow(cast)
  nightMarket(cast)
  function play(t,eye,meals){
    seconds=t
    for(const p of people)p.active=false
    for(const scene of stages){
      const {centre:p,r}=scene
      const size=eye?eye.sample(p.x,p.y,p.z,r):Infinity
      if(size<1.45)continue
      kit.at(face,size)
      scene.play(t,meals)
    }
  }
  return {play,retire(){for(const p of people)p.active=false}}
}

// The glass car's 24-part cycle and seed offset are the ones used by
// passengerLift in terminal-block.js and its update in full-hall.js.
// One complete trip spans four cycles. Doors are clear at every crossing.
export function tidelineClock(slot){
  const id=seedOf('terminal','hotel',slot.seed)
  const rate=24/(26+(id>>>4)%5)
  return {rate,offset:slot.seed%218+id%19}
}
function reunion({player,stage,key,slot,kit}) {
  const guest=player('traveller'),friend=player('waiting partner',guest.body.species)
  const porter=player('porter')
  const wide=guest.body.species==='ktlitan'
  const gap=wide?.68:.224,spread=wide?.79:0
  // Resolve each branch into a complete timeline. Knowing the actual
  // previous pose is especially important when a hug follows a kneel.
  const trip=[
    [[21,'chat'],[22.4,'stoop'],[23,'kneel'],[29.9,'stoop']],
    [[21,'show'],[25.7,'laugh']],
    [[21,'shrug'],[26,'dance']],
  ].map(greeting=>track([
    [0,0,-5.18,'idle',0],[4,0,-5.18,'scan',0],[8,0,-5.18,'idle',0],
    [10.1,0,-5.18],[13.4,0,-1.56],[18.84,7.44,-1.56,'wave',half],
    ...atSpot(7.44,-1.56,half,greeting),[30.9,7.44,-1.56,'stroll'],
    [31.8,8-gap,-1.56,wide?'cheer':'hug',half],[35.4,8-gap,-1.56,'stroll'],
    [36.16,7.51,-1.38,'selfie',.36],[40.13,7.51,-1.38,'stroll'],
    [44.62,11,-1.38,'point',-.34],[47.12,11,-1.38,'greet',half],
    [49.8,11,-1.38,'hurry'],[56.88,0,-1.63],[59.58,0,-5.18,'idle',0],
    [65.72,0,-5.18,'scan',0],[70.2,0,-5.18],[73.35,0,-1.64],
    [79.61,-5.43,-1.64,'inspect',PI],[82,-5.43,-1.64,'stretch',PI],
    [85.31,-5.43,-1.64],[92.88,0,-1.64],[95.58,0,-5.18,'idle',0],[96,0,-5.18],
  ]))
  const wait=[
    [[21,'idle'],[24.2,'laugh'],[27.3,'cheer']],
    [[21,'idle'],[24.1,'laugh']],
    [[21,'chat'],[24,'dance']],
  ].map(reply=>track([
    [0,15.89,-2.12,'inspect',.23],[6.19,15.89,-2.12,'stroll'],
    [14.3,8.56+spread,-1.56,'scan',0],[18.37,8.56+spread,-1.56,'greet',-half],
    ...atSpot(8.56+spread,-1.56,-half,reply),[30.9,8.56+spread,-1.56,'stroll'],
    [31.8,8+gap+spread,-1.56,wide?'cheer':'hug',-half],[35.4,8+gap+spread,-1.56,'stroll'],
    [36.16,8.41+spread,-1.48,'cheer',-.37],[40.13,8.41+spread,-1.48,'stroll'],
    [44.62,12.18+spread,-1.48,'wave',-.64],[47.12,12.18+spread,-1.48,'chat',-half],
    [49.57,12.18+spread,-1.48,'wave',-half],[53.34,12.18+spread,-1.48,'hurry'],
    [58.22,2.8,-1.59,'greet',-2.28],[62.53,2.8,-1.59,'shrug',-2.28],
    [65.8,2.8,-1.59,'stroll'],[73.8,9.86,-1.27,'lean',0],
    [84.84,9.86,-1.27],[90.03,15.89,-2.12,'camera',.23],[96,15.89,-2.12],
  ]))
  const host=track(atSpot(1.93,-2.62,-.32,[
    [0,'guide',-1.36],[2,'scan'],[5,'chat'],[13,'scan'],[18,'chat'],
    [26,'scan'],[31,'chat'],[39,'scan'],[44,'chat'],[52,'scan'],[57,'chat'],
    [65,'scan'],[68,'guide',-1.36],[77,'chat'],[78,'scan'],[83,'chat'],[88,'guide',-1.36],[96],
  ]))
  const {rate,offset}=tidelineClock(slot)
  stage(4,3,-2.5,14.23,t=>{
    const age=(t+offset)*rate
    const u=mod(age,96),car=mod(age,24)
    const story=mod(floor(age/96)+key,3)
    const moving=u<12||u>=60&&u<72
    const deck=moving?4.6*fade(min(car,24-car),3.65,8.35):u<60?4.6:0
    const p=trip[story](guest,u,deck,rate)
    p.y+=.034*fade(-guest.z,3.98,4.128)
    wait[story](friend,u,4.6,rate)
    if(story===0){
      if(p.action==='stoop')p.reach=.8*fade(u,22.4,23)*(1-fade(u,29.9,30.71))
      if(p.from==='stoop'||p.from==='kneel')p.fromReach=p.action==='kneel'?.8:0
      if(p.action==='kneel'){
        p.reach=fade(u,23.14,25.22)*(1-fade(u,29.03,29.8))
        kit.surprise(p,p.reach)
      }
    }
    if(p.action==='selfie')kit.flash(p,1-Math.abs(u-38.57)*7.3)
    const bagX=guest.x+.54-1.38*fade(u,13.4,16.18)*(1-fade(u,52.33,55.79))
    const paint=story===1?0x63b5a2:0xd15f36
    if(wide)kit.pannier(p,paint)
    else kit.caseBot(bagX,p.y,guest.z-.49*fade(guest.z,-3.38,-1.7),paint,p.speed?t*13:0)
    host(porter,u,0,rate)
  })
}

// A traveller comes up the 25 physical treads at the west end. Their
// friend waits by the planter, then takes a portrait or starts dancing.
function portraits({player,stage,key,kit}) {
  const subject=player('returning guest'),lens=player('photographer')
  const route=[false,true].map(late=>track([
    [0,-28.55,-14.4,'inspect',PI],[2,-28.55,-14.4],[4,-28.55,-12.225],
    [12.5,-28.55,-4.05],[14.8,-28.55,-1.39],[23.31,-17.84,-1.32,'greet',half],
    [26.43,-17.84,-1.32,'stroll'],
    ...atSpot(-20.36,-1.36,half,late?[[29.19,'shrug'],[32,'dance']]:[[29.19,'wave']]),
    [37,-20.36,-1.36,'point',.73],[40.59,-20.36,-1.36,'stroll'],
    [43.4,-17.84,-1.32,'idle',half],[48,-17.84,-1.32,'laugh',half],
    [54.5,-17.84,-1.32,'wave',half],[58.33,-17.84,-1.32,'hurry'],
    [64.4,-28.55,-1.39],[66.6,-28.55,-4.05],[75.1,-28.55,-12.225],
    [77.1,-28.55,-14.4,'idle',PI],[82,-28.55,-14.4],
  ]))
  const shoot=[false,true].map(late=>track(atSpot(-16.51,-1.82,-1.46,[
    [0,'lean',0],[16,'greet'],[24,'point'],late?[31,'applaud']:[29,'camera'],
    [37,'scan'],[43,'show'],[51,'laugh'],[56,'wave'],[61,'lean',0],[82],
  ])))
  stage(-22,3,-6,12.62,t=>{
    const age=t+key%587
    const u=mod(age,82),late=mod(floor(age/82),2)
    const p=route[late](subject,u)
    p.y=min(4.6,max(0,(subject.z+12.225)*4.6/8.175))
    const q=shoot[late](lens,u,4.6)
    if(q.action==='camera')kit.flash(q,1-7.2*min(Math.abs(u-31.78),Math.abs(u-35.1)))
  })
}

// The same seed that assigns the ground-floor shop art also places the
// three stools in front of each food counter. Other units sell tickets.
function cafes({slot,player,stage,key,kit,trips}) {
  const id=seedOf('terminal','hotel',slot.seed)
  for(let i=0;i<4;i++){
    const side=i<2?-1:1
    const x=side*(i===0||i===3?20.754:9.319)
    const counter=x-side*1.185
    const food=(i+id)%4<2
    const clerk=player('counter '+i)
    const customer=player('customer '+i)
    const inner=i===1||i===2
    const seated=food&&!['ktlitan','arlenian','ghost'].includes(customer.body.species)
    const period=13+customer.body.seed%12
    const offset=(key>>>(i*4))%73
    const x1=counter
    const brewer=(i+id)%4===0?counter+(inner?side:-side)*1.093+.214:null
    const serve=counterService(offset,x1,food,brewer,clerk.body.species)
    const order=routine([[0,'scan'],[14,'chat'],...food?[]:[[20,'show'],[25,'chat']],[37,'greet']],57)
    stage(x,1.4,-5.5,6,(t,meals)=>{
      const guest=trips?.coffee(slot,i,t)
      const p=serve(clerk,t,guest)
      if(guest)serveDrink(clerk,p,guest,t,kit)
      else if(brewer!=null&&p.species!=='kraylor')kit.carriage(brewer)
      const wide=customer.body.species==='ktlitan'
      const q=customer.pose(food&&!seated?x1+side*1.09:x1,seated?.792:0,
        food?(wide?-2.62:-3.73):-3.86,PI,seated?'perch':'idle')
      if(food){
        // Let the same rig that serves visiting passengers resolve each
        // regular's grip. The cup follows the palm through the whole sip.
        const bite=mod(t+offset,period)
        const sip=fade(bite,1.18,2.32)*(1-fade(bite,3.85,4.81))
        holdDrink(q,meals,-1,sip)
        if(!meals)kit.takeaway(q,i%2?0x63b594:0xd28635)
      }else order(q,t+offset)
    })
  }
}

export function createTidelineLife({plan,staff,crew,trips}) {
  const hotels=crew.species.length?plan.ships.filter(s=>s.face&&s.type==='hotel'):[]
  const kit=tidelineKit(max(1,hotels.length))
  const theatres=hotels.map(slot=>company(slot,staff,crew,kit,trips))
  const {root}=kit
  let disposed=false
  function update(t,eye,meals) {
    if(disposed)return
    kit.begin()
    for(const theatre of theatres)theatre.play(t,eye,meals)
    kit.finish()
  }
  function dispose(){
    if(disposed)return
    disposed=true
    for(const theatre of theatres)theatre.retire()
    kit.dispose()
  }
  return {root,update,dispose}
}
