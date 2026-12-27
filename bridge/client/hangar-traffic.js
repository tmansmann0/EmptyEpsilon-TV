import { hullSize } from './hangars.js'

// Two outer service tracks are scenery. They never reserve a playable bay,
// create a contact or advance the mission RNG. This clock runs identically on
// a fresh connection, a side window and a replay at an arbitrary game time.
export const trafficModes = ['transit','parked','scheduled','autonomous']
export const serviceX = 8.55
const stock = [
  ['Adv. Striker','dark_fighter_6',280],
  ['Strikeship','small_frigate_3',160],
  ['WX-Lindworm','LindwurmFighterYellow',60],
  ['MT52 Hornet','WespeScoutYellow',60],
  ['MU52 Hornet','WespeScoutRed',60],
  ['Adder MK7','AdlerLongRangeScoutGreen',60],
  ['Personnel Freighter 1','transport_1_1',300,true],
  ['Goods Freighter 1','transport_2_1',300,true],
  ['Equipment Freighter 1','transport_4_1',300,true],
  ['Phobos M3','AtlasHeavyFighterRed',160,true],
  ['Storm','HeavyCorvetteYellow',160,true],
]
export function trafficTypes(style,limit) {
  return stock.filter(([,classicModel,span,orbital])=>span<=limit &&
    hullSize({classicModel,radius:span/200}).span*100<=limit && (!orbital || style==='orbital'))
}
export function seedOf(...values) {
  let hash=2166136261
  for(const char of values.join('/')) hash=Math.imul(hash^char.charCodeAt(0),16777619)
  return hash>>>0
}
export function randomUnit(state) {
  state.seed=(Math.imul(state.seed,1664525)+1013904223)>>>0
  return state.seed/4294967296
}

const clamp=v=>Math.max(0,Math.min(1,v))
const ease=t=>clamp(t)**2*(3-2*clamp(t))
const between=(r,range)=>range[0]+randomUnit(r)*(range[1]-range[0])
const inward=6.7,turn=3.4,launch=4.5,warp=1.05
export const serviceStop=sign=>sign<0?11.85:5.4

// Away from the lip, turn across the pilot's sightline. First climb or
// dive out of the playable plane. Only then turn in towards the centre.
// Keeping the two sides on separate levels also keeps the routes clear
// when two independent transits happen to meet. Orient along the tangent.
function dogleg(pose,sign) {
  const d=-pose.depth
  if(d<=1.8)return
  const dir=pose.outbound?1:-1
  const elevation=clamp((d-1.8)/6.8), crossing=clamp((d-5.8)/10)
  const dx=-sign*6.4*6*crossing*(1-crossing)/10
  const dy=sign*3.9*6*elevation*(1-elevation)/6.8
  const degrees=180/Math.PI
  pose.y=sign*3.9*ease(elevation)
  pose.x-=sign*6.4*ease(crossing)
  pose.yaw+=degrees*Math.atan(dx)
  pose.pitch=degrees*Math.atan2(dir*dy,Math.hypot(1,dx))
  pose.roll=sign*dir*19*Math.sin(2*Math.PI*crossing)
}

export function serviceTrack(style,traffic,sign) {
  const {mode,seed,at,stay,gap,limit}=traffic
  const types=trafficTypes(style,limit)
  if(!types.length || !['transit','parked'].includes(mode)) return ()=>null
  const random={seed:seedOf(seed,sign)}
  const x=sign*serviceX,stop=serviceStop(sign)
  const enterAt=inward*(1-Math.sqrt(stop/(stop+19)))
  const leaveAt=launch*Math.sqrt(stop/(stop+15.8))
  const angle=-sign*19
  const index=()=>Math.floor(randomUnit(random)*types.length)
  function craft(i) {
    const [,classicModel,span]=types[i]
    return {classicModel,radius:span/200,x}
  }
  if(mode==='parked') {
    const fixed={...craft(index()),depth:stop,yaw:angle,thrust:0,flare:0,stretch:1,secured:1}
    return ()=>fixed
  }
  // Pre-compute a timetable long enough for an extended watch. No ticking
  // timers, allocations of new NPCs or invisible teleports when a tab sleeps.
  const slots=[]
  let end=0,prev=-1
  for(let i=0;i<96;i++) {
    let next=index()
    if(next===prev) next=(next+1)%types.length
    prev=next
    const departure=inward+turn+between(random,stay)
    const start=end
    end+=departure+launch+warp+between(random,gap)
    slots.push({start,end,craft:craft(next),departure})
  }
  const offset=sign<0 ? slots[0].departure-1.8+1.3*randomUnit(random) : 1.2*randomUnit(random)
  let j=0
  const track=time=>{
    const clock=((time-at+offset)%end+end)%end
    if(clock<slots[j].start) j=0
    while(clock>=slots[j].end) j++
    const slot=slots[j], age=clock-slot.start
    const out=age-slot.departure
    if(out>=launch+warp) return null
    const pose={...slot.craft,yaw:angle,depth:stop,thrust:0,flare:0,stretch:1,
      secured:ease((age-inward-turn+.55)/1.7)*(1-ease((out+.88)/.88))}
    if(age<inward+turn) {
      pose.crossing=age-enterAt
      const u=clamp(age/inward)
      pose.depth=stop-(stop+19)*(1-u)**2
      pose.yaw=180+(180*sign+angle)*ease((age-inward)/turn)
      pose.thrust=1-u
      if(age<warp) {
        const q=1-age/warp
        pose.warpTime=q
        pose.depth-=175*q**4
        pose.flare=Math.sin(q*Math.PI)
        pose.stretch+=8*q**2
      }
    } else if(out>=0) {
      pose.crossing=out-leaveAt
      const u=clamp(out/launch)
      pose.yaw=angle*(1-ease(out/.96))
      pose.outbound=true
      const distance=stop+15.8
      pose.depth=stop-distance*u*u
      pose.thrust=clamp(u*3)
      if(out>launch) {
        const q=(out-launch)/warp
        pose.warpTime=q
        pose.depth-=2*distance*warp/launch*q+280*q**4
        pose.flare=Math.sin(Math.sqrt(q)*Math.PI)
        pose.stretch+=24*q*q
      }
    }
    dogleg(pose,sign)
    return pose
  }
  // Use the same timetable cursor as the current sample. Looking ahead
  // must never roll the generator, reserve a lane or change an arrival.
  track.next=()=>slots[(j+1)%slots.length].craft.classicModel
  return track
}
