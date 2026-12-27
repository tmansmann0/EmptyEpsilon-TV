import { pads } from '../../hangars.js'
import { seedOf } from '../../hangar-traffic.js'
import { visitingShips } from '../../visiting-ships.js'
import { clamp, delta, ease, mix } from './choreography.js'
import { floor, unit } from './parking.js'
import { shipShift } from './ship-shifts.js'

const { abs, ceil, min, max, hypot, sin, PI }=Math
// Seconds on the pad, seconds to clear the feet, first hover in metres.
// The capsule pilot needs time to board. The patrol craft is ready to fly.
// A slow cargo hull accelerates only after its hatch is locked.
const departures={
  needle:   {hold:4.04,carTime:2.3,clear:3.08,hover:8.2,trim:.018},
  carapace: {hold:1.57,clear:4.19,hover:10.8,trim:-.026},
  patrol:   {hold:.41,clear:2.93,hover:9.3,trim:.024},
  frontier: {hold:3.87,clear:4.81,hover:14.3,trim:-.009},
  relay:    {hold:1.16,clear:4.55,hover:10.1,trim:0,fixed:true},
  lantern:  {hold:.82,clear:5.32,hover:12.9,trim:.009},
}
const gateAt=[2,1,3]
const jump=1.26
const smooth=t=>{const u=clamp(t); return u*u*u*(10+u*(-15+6*u))}

export function visitorRoute(slot,scale){
  const profile=departures[slot.model]
  if(!profile)return
  // Keep outside the line of cranes, bulkhead braces and port/starboard
  // service traffic. This is a test on a surveyed stand, not the camera.
  const k=scale/unit
  const radius=hypot(slot.w-7,slot.d-7)
  if(abs(slot.x)+radius>7.48*k||slot.z<radius+9)return
  let lane=0
  for(const i of [1,2])if(abs(slot.x-k*pads[i])<abs(slot.x-k*pads[lane]))lane=i
  const x=pads[lane]*k
  const span=abs(x-slot.x)
  // Take the upper gallery. Express traffic runs below 100 m, the bridge
  // approach is centred at 2.247 k and the lowest lintel is above 4.3 k.
  const y=min(3.62*k,4.14*k-visitingShips[slot.model].height)
  const speed=max(6.4,Math.sqrt(slot.z/8.35),Math.sqrt(span/6.1))
  const approach=profile.hold+profile.clear+7.35
  const cross=approach+speed
  const v=2*slot.z/speed
  const acceleration=max(11, v*.098)
  const jumpAt=cross+2*630/(v+Math.sqrt(v*v+2*630*acceleration))
  return {slot,k,lane,x,y,cross,speed,v,acceleration,jumpAt,duration:jumpAt+jump,profile,approach}
}

// Start the vertical climb only after the access cage has closed. Draw in
// the landing arms once the shoes leave the deck. The incoming order is the
// reverse, with an independent course into the stand and a short loaded settle.
export function flightPose(route,age,outbound){
  const {slot,k,lane,x,y,cross,speed,v,acceleration,jumpAt,profile,approach}=route
  const spec=visitingShips[slot.model]
  const dir=outbound?1:-1
  const body=spec.height*.5
  const {hold,clear,hover,trim}=profile
  const groundTime=age-hold
  const rise=groundTime/clear
  // Low speed over the concrete while the feet fold. Overlap the two
  // thrust curves enough that vertical speed never jumps or stops.
  const climb=hover*smooth(rise)+(y-hover)*smooth((groundTime-clear*.79)/(7.35+clear*.21))
  const rotation=smooth((age-approach+4.63)/5.04)
  const shift=smooth((age-approach)/(speed*.921))
  const dx=mix(slot.x,x,shift)
  const travel=max(0,age-approach)/speed
  const past=max(0,age-cross)
  const warpTime=clamp((age-jumpAt)/jump)
  const slip=warpTime**4*23200
  const depth=age<=cross?slot.z*(1-travel*travel):-past*(v+.5*acceleration*past)-slip
  const yaw=slot.yaw+delta(slot.yaw,outbound?0:PI)*rotation
  const bank=.097*dir*Math.sign(x-slot.x)*sin(shift*PI*2)
  const f=clamp(rise/1.21)
  const bankWeight=trim*sin(PI*f*2)*(1-f)*ease(climb/1.4)
  const pitch=profile.fixed?0:dir*(.52*trim*sin(PI*f)-.046*sin(PI*shift))
  const cx=dx/k,cy=floor+(climb+body+.09)/k
  return {age,outbound,x:dx,y:climb,z:depth,yaw,pitch,bank:bank+bankWeight,
    gear:profile.fixed?0:ease((rise-.16)/.865),lift:profile.carTime?ease((age-.11)/profile.carTime):ease((age/hold-.045)/.925),
    shade:(1-ease(climb/24))**2,warpTime,
    index:gateAt[lane],gate:{x:cx,y:cy,depth:depth/k,outbound,crossing:(age-cross)*dir,
      radius:.005*spec.width,fieldSize:{wing:.005*spec.width,keel:body*unit,roof:body*unit}}}
}

function nextTurn(route,t){
  const {period,offset}=route.clock
  return ceil((t+offset-route.pause)/period-1e-9)*period-offset+route.pause
}

// One shared passage at a time. Jobs finish before their ship leaves.
// During a voyage the work clock waits at a quiet boundary, then resumes
// at exactly the next turn once the load is back on its feet. Timestamps
// come from the host, so visiting a side window late never replays a lift.
export function visitingFlights(plan,traffic){
  const book=new Map()
  if(traffic?.mode!=='transit')return book
  const routes=[]
  const start=traffic.at??0
  for(const slot of plan.visitors){
    const route=visitorRoute(slot,plan.scale)
    if(!route)continue
    route.clock=shipShift(slot)
    route.pause=0
    route.events=[]
    route.next=nextTurn(route,start+max(17,route.duration-4))
    routes.push(route)
  }
  if(!routes.length)return book
  // A freshly started station has one pilot already on final approach.
  routes.sort((a,b)=>a.next-b.next)
  const lead=routes[0]
  lead.events.push({out:-Infinity,arrival:lead.next,pause:0})
  let free=lead.next+19,serial=0
  for(const route of routes) {
    const salt=seedOf(traffic.seed,route.slot.model,'first sortie')
    route.next=nextTurn(route,free+44+salt%118)
  }
  function planThrough(t){
    // Sampling a later clock extends only this small timetable. Jumping
    // backwards looks up the original slots, never consumes fresh randomness.
    while(free<=t){
      let pick=routes[0]
      for(const other of routes)if(other.next<pick.next)pick=other
      const out=nextTurn(pick,max(free,pick.next))
      const key=seedOf(traffic.seed,'sortie',pick.slot.model,serial++)
      const [lo,hi]=traffic.gap??[5,16]
      const gap=mix(lo,hi,(key&65535)/65536)
      const arrival=out+pick.duration*2+gap
      pick.events.push({out,arrival,pause:pick.pause})
      pick.pause+=arrival-out
      const stay=max(traffic.stay?.[0]||0,2*pick.clock.period+((key>>>16)%173))
      pick.next=nextTurn(pick,arrival+stay)
      free=arrival+6+key%19
    }
  }
  for(const route of routes){
    const {events,clock}=route
    let last
    const sample={}
    function read(t){
      if(!Number.isFinite(t))t=start
      if(last===t)return sample
      last=t
      planThrough(t)
      let l=0,h=events.length
      while(l<h){const m=(l+h)>>>1;if(events[m].out<=t)l=m+1;else h=m}
      const entry=events[l-1]
      sample.flight=null
      sample.away=false
      let local=t
      if(entry){
        const {out,arrival,pause}=entry
        if(t<arrival){
          const outbound=t-out<arrival-t
          const age=outbound?t-out:arrival-t
          sample.away=true
          sample.flight=age<route.duration?flightPose(route,age,outbound):null
          local=(Number.isFinite(out)?out-pause:arrival)+.001
        }else local=t-pause-(Number.isFinite(out)?arrival-out:0)
      }
      return Object.assign(sample,clock.read(local))
    }
    book.set(route.slot,{read,events,route,period:clock.period,offset:clock.offset})
  }
  return book
}
