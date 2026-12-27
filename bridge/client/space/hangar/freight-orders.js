import {seedOf} from '../../hangar-traffic.js'
import {passageTime} from './transfer-bookings.js'
import {freightLanes} from './freight-lanes.js'
import {rightOfWay} from './lift-route.js'
import {liftCrew} from './hover-lift.js'
import {liftContact} from './lift-contact.js'
import {scatter} from './lift-spill.js'
import {reloadPlan} from './lift-reload.js'

const {floor,max,min}=Math
const shift=7200

// A lift and its operator must have a way home. A short visit can
// still send a parcel on a flatbed, but cannot strand its own porter.
function quote(lane,from,to,reverse){
  if(from.job==='collect'||to.job==='provisions')return
  const seed=seedOf('waybill',from.id,to.id)
  // A Ktlitan's longest round trip over the ramp takes 37.7 s,
  // including the torso turns. Keep a clear ramp between porters.
  const count=2+(seed>>>11)%5,spacing=39
  const hire=seedOf(from.registration,'equipment')%5>=3
  const receive=['signed','inspection','late','dispute','signed','inspection'][seed%6]
  const delay=receive==='signed'?0:receive==='inspection'?34:
    receive==='late'?66+(seed>>>6)%55:62+(seed>>>13)%31
  // Spend the old end-of-load slack at each handoff instead. Even
  // the sixth loader can get inside before the hatch starts to move.
  const duration=54+36*count
  const crossings=lane.via.filter(p=>p.crossing!=null).length/2
  const collect=hire?37:0
  const out=lane.length/(1.022+.033*((seed>>>5)%6)-count*.019)+crossings*14+5
  const back=lane.length/(1.266+(seed%6)*.022)+crossings*14+6
  const transit=collect+duration+out
  const first=max(from.start,to.start-transit)
  const last=min(from.end-back-(hire?62:29),to.end)-transit-duration-delay
  if(first>last)return
  const start=first+(last-first)*((seed>>>18)%101)/100
  return {lane,seed,from,to,start,hire,receive,delay,loadAt:start+collect,
    depart:start+collect+duration,duration,count,spacing,reverse,
    sa:reverse?lane.sb:lane.sa,sb:reverse?lane.sa:lane.sb}
}

function dispatch(job,traffic,orders,crew,impact){
  const {from,to,seed,depart,duration,delay,hire}=job
  const who=liftCrew(seed,crew)
  job.trail=who.species==='ktlitan'?1.701:1.547
  const out=rightOfWay(job,false,depart,traffic,orders,impact)
  if(!out)return false
  const arrive=out.end,meet=max(arrive,to.start),drop=meet+delay
  const leave=drop+duration
  if(leave>to.end)return false
  const home=rightOfWay(job,true,leave+6.4,traffic,orders)
  if(!home)return false
  const returned=home.end,finish=returned+(hire?56:21)
  if(finish>from.end)return false
  Object.assign(job,{who,out,home,arrive,meet,drop,leave,returned,finish})
  return true
}

// Reserve the additional time, the second crew member and the road
// stop together. If a ship would depart first, the operator waits for
// the normal gap. A rejected plan cannot leave an invisible roadblock.
function allowIncident(job,traffic,orders,crew,runs){
  for(const site of job.out.events){
    const hit=liftContact(job,site,traffic,orders)
    if(!hit)continue
    const seed=seedOf(job.from.id,'roster','cargo partner')
    const mate={seed,species:crew.species[seed%crew.species.length],faction:crew.faction,
      role:'porter',form:'full'}
    const trial={...job,mate}
    const spill=scatter(trial,hit)
    if(!spill.clear)continue
    const response=reloadPlan(trial,hit,spill)
    if(!response)continue
    const impact={...hit,spill,response,end:response.end}
    const proposed=new Map(orders)
    const stops=[...(orders.get(hit.car)??[]),impact]
    proposed.set(hit.car,stops)
    if(!dispatch(trial,traffic,proposed,crew,impact))continue
    if(runs.some(q=>trial.start<q.finish+8&&trial.finish>q.start-8))continue
    orders.set(hit.car,stops)
    return trial
  }
  return job
}

function workWindow(epoch,stand,v,turn){
  if(!v.card?.end)return
  const down=stand.clock.epoch+v.down+turn*stand.clock.period
  const start=down+v.card.start
  if(start<epoch||start>=epoch+shift)return
  const end=min(epoch+shift,down+v.card.end-passageTime(v,stand.links))
  if(end-start<126)return
  return {start,end,down,turn,id:v.id,registration:v.registration,job:v.job,pad:stand.pad}
}

function ledger(epoch,stands,lanes,road,traffic,crew){
  const slots=new Map(),offers=[],booked=new Map(),runs=[]
  for(const stand of stands){
    const {pad,clock}=stand
    if(pad.roof||!clock.period)continue
    const times=[]
    const turn=floor((epoch-clock.epoch)/clock.period)
    for(const v of clock.visits){
      if(v.type!=='launch')continue
      const q=workWindow(epoch,stand,v,turn)||workWindow(epoch,stand,v,turn+1)
      if(q)times.push(q)
    }
    slots.set(pad,times)
  }
  for(const lane of lanes){
    for(const a of slots.get(lane.a))for(const b of slots.get(lane.b)){
      const left=quote(lane,a,b,false),right=quote(lane,b,a,true)
      if(left)offers.push(left)
      if(right)offers.push(right)
    }
  }
  // An inter-stand transfer is optional. Never put the same team or
  // vehicle in two places, even when a third ship is also a good fit.
  const selected=[]
  for(const job of offers.sort((a,b)=>a.seed-b.seed)){
    if(booked.has(job.from)||booked.has(job.to))continue
    selected.push(job)
    booked.set(job.from,job)
    booked.set(job.to,job)
  }
  // Forecast the actual carrying vehicles before asking for safe walking
  // gaps. Passing the immutable stop list avoids recursive timetable reads.
  const loads=road?.shifts(slots,booked),orders=loads?.stops??new Map()
  for(const job of selected){
    if(!dispatch(job,traffic,orders,crew))continue
    if(runs.some(q=>job.start<q.finish+8&&job.finish>q.start-8))continue
    runs.push(allowIncident(job,traffic,orders,crew,runs))
  }
  runs.sort((a,b)=>a.start-b.start)
  return {runs,road:loads}
}

export function freightOrders(plan,stands,traffic,road,street,crew){
  const lanes=freightLanes(plan,stands.map(s=>s.pad),street)
  const origin=(traffic.at??0)-1793
  const cache=new Map()
  function schedule(t){
    const key=floor((t-origin)/shift)
    if(!cache.has(key)){
      if(cache.size>=3)cache.delete(cache.keys().next().value)
      cache.set(key,ledger(origin+shift*key,stands,lanes,road,street,crew??{species:['human']}))
    }
    return cache.get(key)
  }
  const at=t=>schedule(t).runs
  const waybills=t=>schedule(t).road?.runs??[]
  road?.install(t=>schedule(t).road.stops)
  function active(t){
    for(const q of at(t))if(t>=q.start&&t<q.finish)return q
  }
  for(const stand of stands)if(!stand.pad.roof){
    stand.links.freight=(v,turn)=>{
      if(!v.card?.end)return
      const down=stand.clock.epoch+v.down+turn*stand.clock.period
      for(const job of waybills(down+v.card.start)){
        const load=job.from.pad===stand.pad&&job.from.id===v.id
        if(!load&&(job.to.pad!==stand.pad||job.to.id!==v.id))continue
        const stop=load?job.pickup:job.drop
        return {job,load,stop,start:stop.start-down}
      }
      for(const job of at(down+v.card.start)){
        if(job.from.pad===stand.pad&&job.from.id===v.id)return {job,load:true,start:job.start-down}
        if(job.to.pad===stand.pad&&job.to.id===v.id)return {job,load:false,start:job.meet-down}
      }
    }
  }
  return {lanes,at,active,waybills}
}

// Short waits become final checks. A genuine shore break is still long
// enough to meet a friend, eat or place an order before the next duty.
export function reserveFreight(orders,part){
  if(!part)return
  const i=orders.findIndex(q=>q.kind==='liberty'),leave=orders[i]
  const {job,start,load,stop}=part
  const end=stop?start+stop.finish-stop.start:load?job.depart-job.from.down:job.leave-job.to.down
  const next=[]
  function free(a,b,seed){
    if(b-a>.001)next.push({...leave,start:a,end:b,seed,kind:b-a<96?'standby':'liberty'})
  }
  free(leave.start,start,leave.seed)
  next.push({kind:part.stop?'flatbed':'consignment',start,end,seed:job.seed,part})
  if(load&&!stop){
    const back=job.returned-job.from.down,home=job.finish-job.from.down
    free(end,back,seedOf(leave.seed,'while away'))
    next.push({kind:'recover lift',part,start:back,end:home,seed:job.seed})
    free(home,leave.end,seedOf(leave.seed,'home'))
  }else free(end,leave.end,seedOf(leave.seed,'after delivery'))
  orders.splice(i,1,...next)
}
