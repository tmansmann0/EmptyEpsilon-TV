import { seedOf } from '../../hangar-traffic.js'
import { relative } from './passengers.js'
import { tidelineKit } from './tideline-kit.js'
import { streetShow,nightMarket } from './tideline-street.js'

const {cos,sin,PI,atan2,hypot,min,max,floor}=Math
const half=PI/2
const mod=(t,p)=>((t%p)+p)%p
const lerp=(a,b,u)=>a+(b-a)*u
function fade(t,a,b){
  const u=min(1,max(0,(t-a)/(b-a)))
  return u*u*(3-2*u)
}
const turn=(a,b,u)=>a+atan2(sin(b-a),cos(b-a))*u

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
  return (actor,t,h=0,rate=1)=>{
    let i=legs.length-1
    while(i&&legs[i].t>t)i--
    const p=legs[i],q=legs[i?i-1:legs.length-1]
    const f=(t-p.t)/(p.end-p.t)
    const yaw=turn(q.yaw,p.yaw,fade(t,p.t,p.t+.39))
    const body=actor.pose(lerp(p.x,p.a,f),h,lerp(p.z,p.b,f),yaw,p.action)
    if(p.length) {
      body.distance=p.distance+p.length*f
      body.speed=rate*p.length/(p.end-p.t)
    }
    return body
  }
}

// Each guest has one slot in the existing crowd. Solve the scene before
// staff.update, then let normal crowd density culling choose the rig.
function company(slot,staff,crew,kit) {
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
        body.left=body.right=null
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
  const cast={player,stage,key,slot,kit}
  reunion(cast)
  portraits(cast)
  cafes(cast)
  streetShow(cast)
  nightMarket(cast)
  function play(t,eye){
    seconds=t
    for(const p of people)p.active=false
    for(const scene of stages){
      const {centre:p,r}=scene
      const size=eye?eye.sample(p.x,p.y,p.z,r):Infinity
      if(size<1.45)continue
      kit.at(face,size)
      scene.play(t)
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
  const trip=track([
    [0,0,-5.18,'idle',0],[4,0,-5.18,'scan',0],[8,0,-5.18,'idle',0],
    [10.1,0,-5.18],[13.4,0,-1.56],[18.84,7.44,-1.56,'wave',half],
    [21,7.44,-1.56,'chat',half],[30.9,7.44,-1.56,'stroll'],
    [31.8,8-gap,-1.56,'hug',half],[35.4,8-gap,-1.56,'stroll'],
    [36.16,7.51,-1.38,'selfie',.36],[40.13,7.51,-1.38,'stroll'],
    [44.62,11,-1.38,'point',-.34],[47.12,11,-1.38,'greet',half],
    [49.8,11,-1.38,'hurry'],[56.88,0,-1.63],[59.58,0,-5.18,'idle',0],
    [65.72,0,-5.18,'scan',0],[70.2,0,-5.18],[73.35,0,-1.64],
    [79.61,-5.43,-1.64,'inspect',PI],[82,-5.43,-1.64,'stretch',PI],
    [85.31,-5.43,-1.64],[92.88,0,-1.64],[95.58,0,-5.18,'idle',0],[96,0,-5.18],
  ])
  const wait=track([
    [0,15.89,-2.12,'inspect',.23],[6.19,15.89,-2.12,'stroll'],
    [14.3,8.56+spread,-1.56,'scan',0],[18.37,8.56+spread,-1.56,'greet',-half],
    [21,8.56+spread,-1.56,'chat',-half],[30.9,8.56+spread,-1.56,'stroll'],
    [31.8,8+gap+spread,-1.56,'hug',-half],[35.4,8+gap+spread,-1.56,'stroll'],
    [36.16,8.41+spread,-1.48,'cheer',-.37],[40.13,8.41+spread,-1.48,'stroll'],
    [44.62,12.18+spread,-1.48,'wave',-.64],[47.12,12.18+spread,-1.48,'chat',-half],
    [49.57,12.18+spread,-1.48,'wave',-half],[53.34,12.18+spread,-1.48,'hurry'],
    [58.22,2.8,-1.59,'greet',-2.28],[62.53,2.8,-1.59,'shrug',-2.28],
    [65.8,2.8,-1.59,'stroll'],[73.8,9.86,-1.27,'lean',0],
    [84.84,9.86,-1.27],[90.03,15.89,-2.12,'camera',.23],[96,15.89,-2.12],
  ])
  const {rate,offset}=tidelineClock(slot)
  stage(4,3,-2.5,14.23,t=>{
    const age=(t+offset)*rate
    const u=mod(age,96),car=mod(age,24)
    const story=mod(floor(age/96)+key,3)
    const moving=u<12||u>=60&&u<72
    const deck=moving?4.6*fade(min(car,24-car),3.65,8.35):u<60?4.6:0
    const p=trip(guest,u,deck,rate)
    p.y+=.034*fade(-guest.z,3.98,4.128)
    const q=wait(friend,u,4.6,rate)
    if(u>=21&&u<30.9) {
      if(story===0) {
        p.action=u<22.4?'chat':u<23?'stoop':u<29.9?'kneel':'stoop'
        if(p.action==='stoop')p.reach=.8*fade(u,22.4,23)*(1-fade(u,29.9,30.71))
        q.action=u<24.2?'idle':u<27.3?'laugh':'cheer'
        if(p.action==='kneel'){
          p.reach=fade(u,23.14,25.22)*(1-fade(u,29.03,29.8))
          kit.surprise(p,p.reach)
        }
      }else if(story===1) {
        p.action=u<25.7?'show':'laugh'
        q.action=u<24.1?'idle':'laugh'
      }else{
        p.action=u<26?'shrug':'dance'
        q.action=u<24?'chat':'dance'
      }
    }
    if(wide&&p.action==='hug')p.action=q.action='cheer'
    if(p.action==='selfie')kit.flash(p,1-Math.abs(u-38.57)*7.3)
    const bagX=guest.x+.54-1.38*fade(u,13.4,16.18)*(1-fade(u,52.33,55.79))
    const paint=story===1?0x63b5a2:0xd15f36
    if(wide)kit.pannier(p,paint)
    else kit.caseBot(bagX,p.y,guest.z-.49*fade(guest.z,-3.38,-1.7),paint,p.speed?t*13:0)
    const receiving=u>68&&u<77||u>88||u<2
    porter.pose(1.93,0,-2.62,receiving?-1.36:-.32,receiving?'guide':u%13<5?'scan':'chat')
  })
}

// A traveller comes up the 25 physical treads at the west end. Their
// friend waits by the planter, then takes a portrait or starts dancing.
function portraits({player,stage,key,kit}) {
  const subject=player('returning guest'),lens=player('photographer')
  const route=track([
    [0,-28.55,-14.4,'inspect',PI],[2,-28.55,-14.4],[4,-28.55,-12.225],
    [12.5,-28.55,-4.05],[14.8,-28.55,-1.39],[23.31,-17.84,-1.32,'greet',half],
    [26.43,-17.84,-1.32,'stroll'],[29.19,-20.36,-1.36,'wave',half],
    [37,-20.36,-1.36,'point',.73],[40.59,-20.36,-1.36,'stroll'],
    [43.4,-17.84,-1.32,'chat',half],[49.44,-17.84,-1.32,'laugh',half],
    [54.5,-17.84,-1.32,'wave',half],[58.33,-17.84,-1.32,'hurry'],
    [64.4,-28.55,-1.39],[66.6,-28.55,-4.05],[75.1,-28.55,-12.225],
    [77.1,-28.55,-14.4,'idle',PI],[82,-28.55,-14.4],
  ])
  stage(-22,3,-6,12.62,t=>{
    const age=t+key%587
    const u=mod(age,82),late=mod(floor(age/82),2)===1
    const p=route(subject,u)
    p.y=min(4.6,max(0,(subject.z+12.225)*4.6/8.175))
    let action=u<16?'lean':u<24?'greet':u<29?'point':u<37?'camera':
      u<43?'scan':u<51?'show':u<56?'laugh':u<61?'wave':'lean'
    if(late&&u>=29.19&&u<37) {
      p.action=u<32?'shrug':'dance'
      action=u<31?'point':'applaud'
    }
    const q=lens.pose(-16.51,4.6,-1.82,action==='lean'?0:-1.46,action)
    if(action==='camera')kit.flash(q,1-7.2*min(Math.abs(u-31.78),Math.abs(u-35.1)))
    if(action==='show'&&u>=43.5)p.action=u<48?'idle':'laugh'
  })
}

// The same seed that assigns the ground-floor shop art also places the
// three stools in front of each food counter. Other units sell tickets.
function cafes({slot,player,stage,key,kit}) {
  const id=seedOf('terminal','hotel',slot.seed)
  for(let i=0;i<4;i++){
    const side=i<2?-1:1
    const x=side*(i===0||i===3?20.754:9.319)
    const counter=x-side*1.185
    const food=(i+id)%4<2
    const clerk=player('counter '+i)
    const customer=player('customer '+i)
    const inner=i===1||i===2
    const stools=food&&customer.body.species!=='ktlitan'
    stage(x,1.4,-5.5,6,t=>{
      const u=mod(t+(key>>>(i*4))%73,57)
      const x1=counter-(inner?side:0)*2.186
      const dx=(1-fade(u,4,7)+fade(u,45,48))*2.12*side
      const p=clerk.pose(x1+dx,0,-6.09,atan2(-dx,2.17),u<10||u>45?'scan':u<22?'chat':u<32?'point':'idle')
      if(u>4&&u<7||u>45&&u<48){
        p.action='stroll'
        p.yaw=slot.face.yaw+(u<7?-side:side)*half
      }
      const aisle=food&&!stools
      const q=customer.pose(aisle?x1+side*1.09:x1,stools?.79:0,stools?-3.73:aisle?-2.62:-3.86,PI,
        stools?'perch':u<14?'scan':u<37?'chat':'greet')
      if(stools){
        q.bite=fade(u%9,1.18,2.32)*(1-fade(u%9,3.85,4.81))
        kit.takeaway(q,i%2?0x63b594:0xd28635)
      }
      if(!food&&u>20&&u<25){
        q.action='show'
        p.action='inspect'
      }
    })
  }
}

export function createTidelineLife({plan,staff,crew}) {
  const hotels=crew.species.length?plan.ships.filter(s=>s.face&&s.type==='hotel'):[]
  const kit=tidelineKit(max(1,hotels.length))
  const theatres=hotels.map(slot=>company(slot,staff,crew,kit))
  const {root}=kit
  let disposed=false
  function update(t,eye) {
    if(disposed)return
    kit.begin()
    for(const theatre of theatres)theatre.play(t,eye)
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
