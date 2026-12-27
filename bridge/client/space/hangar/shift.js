import {counterVisit} from './counter.js'
import { seedOf } from '../../hangar-traffic.js'
import { faces,roster } from '../../port-stories.js'
import { sheet,ease,exchange,join } from './choreography.js'
import { freight } from './freight.js'
import { leisure } from './plaza-events.js'
import { service } from './work-orders.js'

const {min,max,PI}=Math
const stall=[6.38,-1.16],chair=[6.76,-7.93]
// The stall trades independently of the work order until something needs
// attention. Nearby parties turn toward a fire or an impound rather than
// carrying on a canned conversation through it.
function trading(s) {
  const {job}=s
  const left=[5.28,-1.04],right=[7.44,-1.18]
  const seller=s.actor('seller',[6.26,-2.32,0],'inspect')
  // Keep the queue in the aisle. The patron at the end of the counter
  // can have a 2.3 m leg span and needs room to turn towards the vendor.
  const buyer=s.actor('buyer',[8.83,-5.42,PI],'idle')
  const call=s.events.find(e=>['ignition','blowout','detained','fault','stowaway'].includes(e.name))
  const sold=!['argument','refusal','fine'].includes(job.market)
  const wait=job.choose([1.1,3.47,5.67])
  seller.hold(wait,'scan',stall).go(...left)
  buyer.hold(wait-.67,'inspect',chair).go(8.97,-1.41).go(...right)
  let alerted=false
  function alarm() {
    if(!call||alerted||buyer.at+3.1<call.at)return
    alerted=true
    join(seller,buyer)
    const towards=job.freight?[2.89,.44]:[-5.98,-1.69]
    seller.until(call.at+.38,'idle',stall).hold(2.09,'help',towards).hold(2.51,'inspect',towards)
    buyer.until(call.at+.67,'idle',stall).hold(1.67,job.freight?'surrender':'panic',towards).hold(2.56,'idle',towards)
  }
  const opening=join(buyer,seller)
  s.light('goods').set(0,1)
  s.mark('market opens',opening)
  const offers=job.choose([2,3,4])
  for(let i=0;i<offers;i++) {
    alarm()
    const pitch=job.choose([2.33,3.02,4.11])
    seller.hold(pitch,'negotiate',right).hold(2.21,i%2?'scan':'idle',right)
    buyer.hold(pitch,i%2?'inspect':'scan',stall).hold(2.21,i===2?'help':'negotiate',left)
    s.light('price').set(seller.at-1.91,i+1,.31)
  }
  alarm()
  const deal=join(buyer,seller)
  s.mark(job.market,deal)
  if(sold) {
    exchange(seller,buyer,3.15)
    s.light('goods').set(deal+1.45,0,.34)
    s.light('purchased').pulse(deal+1.54,4.72,.37)
    buyer.go(8.91,-1.14).go(9.74,-4.86)
    seller.hold(4.1,'relief',right)
  } else {
    seller.hold(3.2,'help',right)
    buyer.hold(1.55,'panic',left).hold(3.23,'negotiate',left).go(9.45,-1.38,'run')
  }
  // The same customer can stop for a cup, file a report or return with
  // another offer. Leave room for an arrest escort on the service lane.
  alarm()
  if(!s.cast.officer.pieces.length && buyer.at<job.duration-35) {
    if(job.side==='starboard') {
      buyer.go(8.91,-5.48).go(5.96,-5.48)
      s.mark('counter',counterVisit(buyer,1,s.diners.buyer))
      buyer.go(5.96,-5.48).go(8.83,-5.42)
    } else {
      buyer.go(9.57,-4.21).hold(2.73,'scan',[10.87,-5.1])
        .hold(3.68,'negotiate',[10.87,-5.1]).hold(2.37,'relief')
    }
  }
  buyer.back()
  seller.go(5.57,-3.57).hold(3.46,'scan',stall).back()
  if(sold)s.light('goods').set(seller.at-.45,1,.61)
}

// Fill unreserved time with trips between existing workstations. Each path
// ends at its own anchor before the next order, including on a late join.
function errands(s,who,points) {
  const track=s.cast[who]
  const {job}=s
  const end=job.duration-4.5
  if(!track.pieces.length)track.hold(job.choose([1.3,4.2,7.12]),'inspect')
  if(track.end.x!==track.start.x || track.end.z!==track.start.z)track.back()
  let last
  while(track.at<end-10) {
    const next=job.choose(points.filter(p=>last!==p))
    last=next
    const [x,z,gaze]=next
    const travel=Math.hypot(track.end.x-x,track.end.z-z)/1.15
    if(track.at+2*travel+6>end)break
    const duty=job.choose(['inspect','scan','greet','negotiate','idle','help'])
    track.go(x,z).hold(min(job.choose([2.2,3.5,6.5]),end-track.at-travel-2),duty,gaze)
      .back().hold(job.choose([1.4,2.5]),'idle',track.start.yaw)
  }
  track.until(end-1,job.choose(['idle','scan','inspect']),track.start.yaw)
  track.hold(.94,track.start.action,track.start.yaw)
}

export function direct(job,crew) {
  const s=sheet(job,crew)
  s.diners=Object.fromEntries(workers(crew,job.side).map(person=>[person.id,person]))
  const a=s.actor('chief',[-.65,1.37,-PI/2])
  const b=s.actor('mate',[-10.88,.59,PI/2])
  s.actor('officer',[10.95,-5.1,0],'inspect')
  if(job.kind==='plaza') {
    if(job.up) {
      a.hold(3.63,'inspect',[-6,-4])
      b.hold(3.63,'inspect',[-6,-4])
    }
    leisure(s,a,b)
  }
  else if(job.freight)freight(s,a,b)
  else service(s,a,b)
  trading(s)
  errands(s,'chief',[[-1.71,1.4,[-5,-2]],[.69,-2.25,[1.62,-4.96]],[1.24,1.79,[2.86,.44]]])
  errands(s,'mate',[[-8.17,.38,[-6,-1.69]],[-12.91,.52,[-13.46,-.78]],[-9.57,1.89,[1,0]]])
  errands(s,'officer',[[11.92,-9.18,[11.92,-11.1]],[9.91,-.33,stall],[12.83,.67,[0,0]]])
  errands(s,'buyer',[[9.37,-4.36,[11,-4]],[7.19,-5.61,chair],[9.87,-1.63,stall]])
  errands(s,'seller',[[5.23,-1.37,stall],[3.61,-3.47,[1.62,-4.96]],[7.4,-2.96,stall]])
  const extent=max(...Object.values(s.cast).map(a=>a.at))
  // Reserve a clear pit before the lift drops. A busy shift moves a little
  // faster; it must never cut a trip short or teleport someone at turnover.
  s.pre=job.up?3.52:0
  s.rate=max(1,(extent-s.pre)/(job.duration-4.2-s.pre))
  return s
}

export function shift(crew,side) {
  const orders=roster(crew,side)
  let s
  return time=>{
    const i=orders.at(time)
    if(s?.job.i!==i)s=direct(orders.entry(i),crew)
    const {job}=s
    const t=max(0,time-job.start)
    const remaining=job.duration-t
    const raised=job.up?ease(t/3.52):1
    const lowered=job.down?ease(remaining/3.8):1
    return {script:s,local:t+max(0,t-s.pre)*(s.rate-1),pit:1-min(raised,lowered),remaining}
  }
}

// Visits are independently cast. Never duplicate a named person on another
// pier. Technicians and freight crews require working hands, even on Ghost
// stations. Visitors, observers and ushers may float.
export function workers(crew,side) {
  const pool=crew.species
  if(!pool.length || crew.scenes?.[side]?.length===0)return []
  const offset=faces.indexOf(side)
  const pick=i=>pool[(i+offset*3)%pool.length]
  const vendor=pick(2)
  const other=pool.filter(id=>id!==vendor)
  const people=[
    ['chief','repair',pick(0)],['mate','repair',pick(1)],['seller','inspect',vendor],
    ['buyer','inspect',other[(crew.seed+offset)%other.length]||pick(3)],['officer','salute',pick(4)],
  ]
  return people.map(([id,role,species],i)=>({id,role,species,faction:crew.faction,
    outfit:id==='buyer'||id==='seller'&&offset%2?'off-duty':undefined,
    seed:seedOf(crew.seed,side,'crew',i),form:species==='ghost'&&id!=='officer'?'full':undefined}))
}
