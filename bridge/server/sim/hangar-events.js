// One-off drills for a working orbital station. Only the bridge running Lua
// allocates flights. Displays reconstruct the same physical sequence from
// the appointment and their existing copy of the station's timetables.
import {seedOf} from '../../client/hangar-traffic.js'
import {harbourPlan} from '../../client/space/hangar/plan.js'
import {departures} from '../../client/space/hangar/turnaround.js'
import {skidNeighbours,skidWatch,runway} from '../../client/space/hangar/skid-watch.js'
import {musterStart} from '../../client/space/hangar/skid-shift.js'
import {incidentPlan} from '../../client/space/hangar/approach-incident-plan.js'
import {apronTraffic} from '../../client/space/hangar/departures.js'
import {eventAge} from '../../client/space/hangar/traffic-order.js'
import {hangarShift} from './hangar-view.js'

const labels=new Map([
  ['crash','Ship crash'],['thruster','Thruster failure'],['rollover','Truck rollover'],
  ['catch','Tractor catch'],['strike','Wall strike'],['graze','Ferry collision']
])
const mod=(v,n)=>(v%n+n)%n
const {min,max,abs,floor,ceil}=Math

function nextTruck(plan,crew,earliest,events){
  const road=apronTraffic(plan,crew)
  const {trains,incidents,cruise,roads:{length}}=road
  const period=length/cruise
  road.setEvents(events)
  let best
  // These trucks already have a release rig and their road has roadside
  // staff. Both the cab and the crew must be free for the whole recovery.
  for(const [site,bay] of incidents.entries()){
    if(bay.once)break
    for(const [truck,train] of trains.entries()){
      if(!train.spills)continue
      const phase=mod(bay.at-train.start+train.cars[0].offset,length)/cruise
      const at=earliest+mod(phase-earliest,period)
      if(at>earliest+600||best&&at>=best.at)continue
      if(incidents.some(j=>abs(eventAge(j,at))<(j.vehicle===train||j.bay===bay.bay?105:
          min(abs(j.at-bay.at),length-abs(j.at-bay.at))<335?56:0)))continue
      road.update(at)
      if(abs(train.run-(train.start+at*cruise))>.05)continue
      const {x,z,yaw}=bay.base
      best={site,truck,x,z,yaw,at,start:at-6,end:at+34,until:at+90}
    }
  }
  return best
}

// Rechecking the same watch must not run a completed physics solve on
// each button press. A new traffic programme gets its own timetable.
const clearances=new WeakMap()
function released(traffic,crew,watch,slot,round){
  let lanes=clearances.get(traffic)
  if(!lanes)clearances.set(traffic,lanes=new Map())
  const key=JSON.stringify([round,slot.seed,crew])
  const old=lanes.get(slot.lane)
  if(old?.key===key)return old.time
  const time=watch.releaseAt(round)
  lanes.set(slot.lane,{key,time})
  return time
}

function nextSkid(plan,crew,traffic,kind,now,earliest,events){
  let best
  for(const [slot,target] of skidNeighbours(plan,traffic)){
    const tt=departures(traffic,slot),watch=skidWatch(slot,target,traffic,tt,{crew})
    const {lane,x,z}=slot,shift=slot.seed%93-traffic.at
    let free=events.reduce((t,e)=>e.lane===lane?max(t,e.until):t,now)
    const current=floor((now+shift)/tt.total)
    // A request can take the place of a future random failure, but never
    // cancel an inbound ship, an active rescue or a long-running repair.
    const past=watch.incident(current,true)+musterStart<=now+shift?current:current-1
    const reserved=i=>events.some(e=>e.lane===lane&&e.replaces===i)
    if(past>=0&&!reserved(past))free=max(free,released(traffic,crew,watch,slot,past)-shift)
    const first=max(earliest,free+tt.flight)
    const round=floor((first+shift)/tt.total)
    for(let i=round*tt.schedule.length;i<(round+2)*tt.schedule.length;i++){
      const run=runway(tt,i),at=run.at-shift
      if(at<first)continue
      if(at>first+tt.total||best&&at>=best.at)break
      const until=at+run.windows.at(-1)+tt.flight+350
      let displaced
      for(let j=past+1;j<=round+2;j++){
        if(watch.incident(j,true)+musterStart-shift>=until)break
        if(reserved(j))continue
        // Keep this small marker through the next watch. Otherwise a late
        // projector could reconstruct the random repair we displaced.
        displaced={replaces:j,retire:watch.incident(j+1,true)-shift}
        break
      }
      const start=at+(at+musterStart>=free?musterStart:-tt.flight)
      // Pick from tested fault profiles, leaving motion, damage, rescue
      // and repair to the same solver as unscripted arrivals.
      const profiles=kind==='crash'?[1,2]:[4,5,16]
      const key=seedOf('quay',profiles[seedOf(traffic.seed,lane,i,kind)%profiles.length])
      best={lane,x,z,at,start,end:at+36,until,turn:i,key,...displaced}
      break
    }
  }
  return best
}

function booked(o,now){
  return (o.traffic?.events??[]).filter(e=>(e.retire??e.until)>now)
}
function save(traffic,events){
  traffic.events=events
  traffic.revision=(traffic.revision??0)+1
}
function eta(e,now){
  const seconds=ceil(e.at-now)
  const wait=seconds<120?seconds+'s':floor(seconds/60)+'m '+seconds%60+'s'
  return labels.get(e.kind)+(seconds>0?(e.start<=now?' mobilizing, in ':' in ')+wait:
    now<=e.end?' active':' in recovery')
}
export function hangarEventQueue(o,now){
  return booked(o,now).filter(e=>e.until>now).map(e=>eta(e,now)).join(' · ')||'No hangar events queued.'
}
export function clearHangarEvents(o,now){
  const events=booked(o,now),keep=events.filter(e=>e.start<=now)
  const n=events.length-keep.length
  if(!n)return 'No pending events to clear. Active responses continue.'
  save(o.traffic,keep)
  return 'Cleared '+n+' pending event'+(n===1?'':'s')+'. Active responses continue.'
}
export function queueHangarEvent(o,now,kind){
  const traffic=o.traffic
  if(!labels.has(kind))return 'Unknown hangar event.'
  if(o.hangar!=='orbital'||traffic?.mode!=='transit')return 'An orbital hangar with transit traffic is required.'
  const events=booked(o,now)
  if(events.length>=12||events.filter(e=>e.at>now).length>=6)return 'Queue full. Check Event queue or clear pending events.'
  const earliest=events.reduce((t,e)=>max(t,e.end+9),now+9)
  let cue
  if(kind==='crash'||kind==='thruster'||kind==='rollover'){
    const crew=hangarShift(o),plan=harbourPlan(o.hangar,traffic.seed,false,crew,traffic.limit)
    cue=kind==='rollover'?nextTruck(plan,crew,earliest,events):
      nextSkid(plan,crew,traffic,kind,now,earliest,events)
  }else{
    const flight=incidentPlan(o.hangar,traffic).next(kind,earliest)
    if(flight)cue={...flight,start:flight.at-6,end:flight.at+14.4,until:flight.at+15}
  }
  if(!cue)return 'No suitable '+labels.get(kind).toLowerCase()+' slot available. Try another event.'
  const event={kind,key:seedOf(traffic.seed,kind,cue.at),...cue}
  save(traffic,[...events,event])
  return eta(event,now)+'. Watch on Deck while docked.'
}
