import {randomUnit,seedOf} from '../../hangar-traffic.js'
import {transferManifest} from './transfer-manifest.js'
import {unit,floor} from './parking.js'
import {offset} from './plan.js'
import {visitorRoute} from './visiting-flights.js'
import {clamp,ease,delta} from './choreography.js'

const {abs,cos,sin,min,max,PI,sqrt}=Math
const half=PI/2
export const terrace=9.2
export const hotelSetback=12.32
const types={
  kite:{length:8,height:2.84,wing:3.14,clear:3.34,body:7.88,centre:-.115},
  // Reserve the full service footprint including ramp travel, but a
  // player skimming the bow should only hit the rigid hull.
  launch:{length:13,height:4.16,wing:3.3,clear:4.87,body:9.60,centre:.065},
  single:{length:19,height:5.4,wing:6.3,clear:3.97},
  twin:{length:19,height:5.4,wing:6.3,clear:3.65},
}

// The doors face along local X. Both stands use the same metre-space
// transform for the lock, pad lights, ramp, ship and walking passengers.
export function transferPads(plan,traffic) {
  const pads=[]
  const limit=traffic?.limit??Infinity
  for(const slot of plan.ships){
    const roof=slot.type==='hotel'
    if(!roof&&slot.type!=='race')continue
    const base=roof?offset(slot.face,0,-hotelSetback,PI):offset(slot)
    base.y=roof?terrace:0
    const distance=roof?16.84:11.44
    const hulls=Object.keys(types).filter(t=>types[t].length<=limit&&(!roof||types[t].length<19))
    const span=roof||limit<19?5.9:9.84
    for(const s of [-1,1]){
      const seed=seedOf(traffic?.seed,slot.seed,s,'connection')
      const door=roof?6.64:2.28
      pads.push({...offset(base,distance*s),y:base.y,base,slot,roof,door,s,seed,distance,
        w:span,d:span,hulls})
    }
  }
  return pads
}

// Larger visiting hulls cross every commuter level. Move laterally above
// the apron before reaching one of their shafts. An outboard berth can
// use the same manoeuvre to get in under the lip of the entrance.
function channel(p,shafts,k) {
  const edge=7.36*k-p.w
  const ahead=shafts.filter(v=>v.z-v.d-p.d<p.z)
  const clear=x=>abs(x)<=edge&&ahead.every(v=>abs(v.x-x)>v.w+p.w+1)
  if(clear(p.x))return p.x
  const choices=[-edge,edge,...ahead.flatMap(v=>[v.x-v.w-p.w-2,v.x+v.w+p.w+2])]
  choices.sort((a,b)=>abs(a-p.x)-abs(b-p.x))
  return choices.find(x=>clear(x)&&ahead.every(v=>
    v.z+v.d+p.d<p.z||v.x+v.w+p.w<min(x,p.x)||v.x-v.w-p.w>max(x,p.x)))
}

export function transferRoutes(plan,traffic,pads=transferPads(plan,traffic)) {
  const routes=new Map()
  if(traffic?.mode!=='transit')return routes
  const k=plan.scale/unit
  const shafts=plan.visitors.filter(v=>visitorRoute(v,plan.scale))
  const outward=[...pads].sort((a,b)=>a.z-b.z||a.seed-b.seed)
  for(const p of outward){
    if(!p.hulls.length)continue
    const x=channel(p,shafts,k)
    if(x===undefined)continue
    const lo=min(p.x,x)-p.w-1,hi=max(p.x,x)+p.w+1
    // Parallel tracks may share a height. A more distant stand must
    // always pass above a nearer lift column, even on a simultaneous call.
    let level=0
    for(const r of routes.values())if(r.hi>lo&&r.lo<hi)level=max(level,r.level+1)
    const altitude=1.51*k+8.75*level
    if(altitude>2*k)continue
    const side=sqrt(abs(x-p.x)/5.3)
    const chase=sqrt((p.z+450)/8.46)
    const index=x< -6.74*k?0:x< -2.3*k?1:x<2.3*k?2:x<6.74*k?3:4
    routes.set(p,{lo,hi,level,altitude,side,chase,k,x,index})
  }
  return routes
}

const range=(rng,[lo,hi])=>lo+randomUnit(rng)*(hi-lo)
const jobs={
  kite:['connection','family','pickup','excursion','crew change'],
  launch:['provisions','bags','collect','exchange','express'],
  single:['intake','scrutineering','autograph','qualifying'],
  twin:['scrutineering','autograph','intake','cooldown'],
}
const warp=1.13
// The slot is indexed by station time. Dates, operator paint, passengers
// and the return leg all belong to the visit, never to a particular lens.
export function transferClock(pad,route,traffic) {
  const {seed,hulls,s,yaw}=pad
  const rng={seed}
  if(!hulls.length){
    const vacant={pad,present:false,open:0,lock:0}
    return {at:()=>vacant,visits:[],period:0,offset:0}
  }
  const deck=hulls
  const stationary=deck[seed%deck.length]
  const visits=[],launches=[]
  let period=0,last
  for(let i=0;i<144;i++){
    const id=seedOf(seed,'visit',i)
    // A two-hull terrace would alternate taxi/freight forever. Occasionally
    // dispatch another operator on the same route, at most two in a row.
    const repeat=deck.length===2&&i>1&&i<142&&visits[i-2].type!==last&&id%5===0
    const choices=deck.length<=1||repeat?deck:deck.filter(t=>t!==last)
    let type=route?choices[Math.floor(randomUnit(rng)*choices.length)]:stationary
    if(route&&i===143&&type===visits[0].type&&deck.length>2)
      type=deck.find(t=>t!==last&&t!==visits[0].type)
    const registration=route?Math.floor(randomUnit(rng)*4294967296):seed
    const job=jobs[type][Math.floor(randomUnit(rng)*jobs[type].length)]
    const layover=range(rng,traffic?.stay??[9,29])
    const card=type==='launch'?{}:undefined
    const stay=transferManifest({type,id,job,layover},null,card)
    const spec=types[type]
    const rise=route?spec.clear+5.46+route.altitude*.009:0
    const course=route?rise+route.side:0
    const leg=route?course+route.chase+warp:0
    const gap=route?range(rng,traffic.gap??[3,13]):0
    const heading=yaw+(type==='kite'?(s===1?PI:0):type==='launch'?-s*half:-s*.127)
    const start=period,down=start+leg,up=down+stay,clear=up+leg
    period=clear+gap
    if(route&&type==='launch')launches.push(visits.length)
    visits.push({type,registration,id,i,job,layover,card,spec,heading,leg,rise,course,start,down,up,stay,clear})
    last=type
  }
  // Prevent two successive operators on one ramp getting both the
  // same silhouette and the same paint. Include the overnight rollover.
  let firstLine,lastLine
  for(const i of launches){
    const flight=visits[i]
    let line=seedOf('launch',flight.registration)%3
    const tail=i===launches.at(-1)
    while(line===lastLine||tail&&line===firstLine){
      flight.registration=(flight.registration+1)>>>0
      line=seedOf('launch',flight.registration)%3
    }
    firstLine??=line
    lastLine=line
  }
  // A staggered start catches one crew preparing to leave and one
  // beginning a call. All later visits run on their own service times.
  const first=visits[0]
  const soon=(seedOf(pad.slot.seed,'bank')%2?1:-1)===s
  const offset=seed%5===4?first.down+(soon?first.stay-10-seed%19:seed%18-9):
    randomUnit(rng)*period
  const state={pad,route},gate={}
  let prev
  function at(t) {
    if(prev===t)return state
    prev=t
    const now=(((t-(traffic?.at??0)+offset)%period)+period)%period
    let lo=0,hi=visits.length
    while(lo+1<hi){
      const i=(lo+hi)>>>1
      if(visits[i].start<=now)lo=i
      else hi=i
    }
    const v=visits[lo],age=now-v.down,left=v.up-now
    const flying=route&&(left<0||age<0)
    state.circuit=Math.floor((t-(traffic?.at??0)+offset)/period)
    state.visit=v
    state.age=age
    state.left=left
    state.present=now<v.clear
    state.grounded=!flying
    state.outbound=left<0
    state.x=pad.x
    state.y=pad.y
    state.z=pad.z
    state.yaw=v.heading
    state.pitch=state.bank=state.warpTime=0
    state.gate=null
    state.shade=1
    state.gear=1
    state.wash=route?ease((1.86-min(age,left))/2.5):0
    state.thrust=0
    if(flying&&state.present)flight(state,max(-age,-left),gate)
    return state
  }
  return {at,visits,period,offset,epoch:(traffic?.at??0)-offset}
}

function flight(p,u,gate){
  const {outbound,route,pad,visit}=p
  const {k,x,altitude,chase,side}=route
  const {heading,spec,course,rise,type}=visit
  const dir=outbound?1:-1
  const h=spec.clear
  // Unweight the shoes, clear the whole roof, then swing the nose.
  // The skiffs face local +Z. The cab and cargo noses face -Z.
  const lift=6.8*ease(u/h)+(altitude-pad.y-6.8)*ease((u-.77*h)/(rise-.77*h))
  const turn=ease((u-h*.88)/(rise-h*.88))
  const nose=(type==='single'||type==='twin')?PI:0
  const shift=side?ease((u-rise)/side):0
  const run=max(0,u-course)
  const flash=clamp((run-chase)/warp)
  p.x=pad.x+(x-pad.x)*shift
  p.z=pad.z-8.46*run*run-19200*flash**4
  p.y=pad.y+lift
  p.yaw=heading+delta(heading,nose+(outbound?0:PI))*turn
  p.gear=1-ease((lift-1.1)/10)
  p.bank=.043*sin(turn*PI)*sin(heading)-.112*sin(2*PI*shift)*Math.sign(x-pad.x)*dir
  p.pitch=.054*sin(PI*clamp(run/chase))*dir*cos(nose)
  p.shade=(1-ease(lift/13))**2
  p.wash*=1-ease((u-rise*.58)/(rise*.59))
  p.thrust=ease((u-course+1.24)/2.24)
  p.warpTime=flash
  gate.x=p.x/k
  gate.y=floor+(p.y+spec.height*.5+.09)/k
  gate.radius=spec.wing/k
  gate.depth=p.z/k
  gate.outbound=outbound
  gate.crossing=(u-course-sqrt(pad.z/8.46))*dir
  gate.fieldSize??={}
  gate.fieldSize.wing=gate.radius
  gate.fieldSize.keel=gate.fieldSize.roof=spec.height*.5/k
  p.gate=gate
}
