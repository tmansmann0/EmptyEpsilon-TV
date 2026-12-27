import {seedOf} from '../../hangar-traffic.js'
import {offset,separation} from './plan.js'

const {min,max,abs,sin}=Math
const mod=(x,n)=>(x%n+n)%n
const delta=(x,n)=>mod(x+n*.5,n)-n*.5
const gap=4.22
export const rightedAt=30

// A convoy can speed up to close a gap or coast while a yard tractor pulls
// away. Keep the perturbation smaller than its two neighbouring gaps on
// a trunk road. The apron also has a real following-distance constraint.
export function driverProfile(trains,period) {
  for(const [i,train] of trains.entries()){
    const next=trains[i+1]??trains[0],prev=trains[i-1]??trains.at(-1)
    const front=next.start-next.length-train.start+(i+1===trains.length?period:0)
    const back=train.start-train.length-prev.start+(i===0?period:0)
    train.front=front
    train.back=back
    train.swing=min(12,min(front,back)*.43)
  }
}

export function trunkRun(train,t){
  const phase=train.phase,amount=train.swing
  return amount*(.685*sin(phase+t*min(.93,2.13/amount))+.315*sin(phase*3.4+t*.246))
}

// Pick a piece of a working carriageway with a real curb for the loose
// cargo. Never use a stop, a grade, a turn, or a neighbouring ship's pad.
function curbs(plan,seed){
  const {roads,berths,stops}=plan
  const result=[]
  for(const b of berths){
    const choices=[]
    for(let side=0;side<4;side++)for(const u of [0,12,-12,25,-25,41,-41]){
      const at=roads.address(b,side,u,8.7)
      if(at==null || stops.some(s=>abs(delta(s.at-at,roads.length))<23))continue
      const {x,z,angle}=roads.sample(at)
      const base={x,z,y:.067,yaw:-angle}
      const pad={...offset(base,0,5.37),w:5.94,d:2.69}
      if(plan.blocks.some(q=>q.type!=='bay' && separation(q,pad)<.26))continue
      if(plan.ships.some(q=>q.rank && separation(q,pad)<.45))continue
      const id=seedOf('corner',seed,b.bay,side,u)
      choices.push({at,base,side,bay:b.bay,seed:id,score:(id%100)*.16-abs(u)*.25})
    }
    // Different faces see the trouble on successive visits.
    const used=new Set()
    for(const q of choices.sort((a,b)=>b.score-a.score)){
      if(used.has(q.side))continue
      used.add(q.side)
      result.push(q)
      if(used.size===3)break
    }
  }
  return result
}

// The same lorry drives up, sheds its load, waits for its crew and drives
// away again. Faults are assigned at dispatch. Choosing deep gaps between
// local buses keeps the through service punctual when the lane backs up.
export function dispatch(plan,crew,trains,cruise,seed) {
  const length=plan.roads.length,period=length/cruise
  const events=[]
  if(!crew.species?.length || !plan.berths)return events
  const local=trains.filter(t=>t.local)
  const lorries=trains.filter(t=>t.cars.length===1 && t.cars[0].kind==='tractor' &&
    t.front>43 && local.every(p=>mod(t.start-p.start,length)>cruise*36+32))
  if(!lorries.length)return events
  const sites=curbs(plan,seed)
  for(const b of plan.berths) {
    const group=sites.filter(s=>s.bay===b.bay)
    if(!group.length)continue
    const offset=seedOf('incident',b.bay,seed)%group.length
    const count=max(1,Math.round(period/(389+seedOf(b.bay,'gap',seed)%114)))
    for(let i=0;i<count;i++){
      const site=group[(i+offset)%group.length]
      const target=period*(i+.19+.56*(seedOf(site.seed,i)%100)*.01)/count
      let best
      for(const vehicle of lorries) {
        const when=mod(site.at-vehicle.start+vehicle.cars[0].offset,length)/cruise
        const error=abs(delta(when-target,period))
        if(events.some(e=>abs(delta(when-e.when,period))<
          (e.bay===b.bay?min(137,.38*period/count):vehicle===e.vehicle?99:
            abs(delta(site.at-e.at,length))<335?56:0)))continue
        if(!best||error<best.error)best={...site,period,vehicle,error,when,seed:seedOf(site.seed,i)}
      }
      if(best) {
        events.push(best)
        const jobs=best.vehicle.spills??=[]
        jobs.push(best)
      }
    }
  }
  return events
}

export function eventAge(job,time) {
  return job.once?time-job.when:delta(time-job.when,job.period)
}

export function incidentRun(train,time,cruise) {
  let run=train.start+time*cruise
  train.open=0
  train.fault=null
  for(const job of train.spills) {
    const t=eventAge(job,time)
    if(t< -2.62||t>87)continue
    // The driver brakes hard. Keep the contact patches still while the
    // jack is out, then regain the scheduled position with a cubic ease.
    const u=max(0,(t-rightedAt)/57)
    // Keep some forward velocity during the trip. Uniform braking
    // begins .47 s before it and ends .47 s later at the assigned bay.
    const metres=t<-.47?t:t<.47?-((.47-t)**2)/1.88:
      u*u*(87*(3-2*u)+57*(u-1))
    train.fault=job
    train.faultAge=t
    run+=(metres-t)*cruise
    break
  }
  return run
}

export function queue(trains,length){
  for(const p of trains){
    p.free=p.run
    p.blocked=p.fault&&p.faultAge>=0&&p.faultAge<=30?p.fault:null
  }
  for(let j=2*trains.length-1;j>=0;j--){
    const i=j%trains.length,train=trains[i]
    const next=trains[i+1]??trains[0]
    const limit=next.run+(i+1===trains.length?length:0)-next.length-gap
    if(next.blocked){
      // Ease the last few metres into a backed-up lane, propagating the
      // cause of the stop all the way to the tractor carrying a rider.
      const lead=train.free-limit
      const brake=3.36*(1-max(0,(next.blocked===next.fault?next.faultAge:next.blockAge)-28)/2)
      if(lead<=-brake)continue
      train.run=lead>=brake?limit:limit-(brake-lead)**2/(4*brake)
      train.blocked=next.blocked
      train.blockAge=next.blocked===next.fault?next.faultAge:next.blockAge
      train.open=train.dismount=0
    }else if(train.run>limit){
      train.run=limit
      train.open=0
      train.dismount=0
    }
  }
}
