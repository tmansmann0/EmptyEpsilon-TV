import {footways} from './footways.js'
import {porters,cabBreak} from './porters.js'
import {daybook,launchDeck,rampAt} from './dock-walk.js'
import {mess} from './lunch.js'
import {takeawayPlan,takeaways} from './takeaway.js'
import {shoreLeave} from './shore-leave.js'
import {shiftGear,parcel} from './shift-gear.js'
import {createMealKit} from './meal-kit.js'
import {tidelineStop} from './tideline-life.js'
import {motorWatch,responsePool} from './motor-watch.js'

// One timetable for the entire hall. Only the publishing of small props
// depends on the lens. All cameras agree on who is riding, eating or away.
export function dockLife({root,plan,crew,traffic,staff,wake,walkways}){
  const jobs=new Map()
  if(!crew.species.length)return {jobs,update(){},dispose(){}}
  const kit=createMealKit({capacity:512,wake})
  const gear=shiftGear(root,plan.ships.filter(s=>s.type==='courier'||s.type==='race'||s.type==='hotel').length*2+6+traffic.trains.filter(t=>t.flatbed).length)
  const response=responsePool(root)
  root.add(kit.root)
  walkways??=footways(plan)
  const orders=takeawayPlan(plan,crew,walkways)
  const taxis=porters(plan,crew,traffic,walkways)
  const hotels=plan.ships.filter(s=>s.type==='hotel').map(tidelineStop)
  function publish(frame){
    staff.scheduled({sample(person,t){
      const p=frame(t)
      return p?Object.assign(person,p):false
    }})
  }
  for(const slot of plan.ships)if(slot.type==='courier'){
    const deck=launchDeck(slot,crew,walkways,taxis,hotels)
    deck.delivery=orders.get(slot)
    const clock=daybook(deck,traffic),lunch=mess(deck,crew,clock)
    if(deck.delivery)deck.delivery.lunch=lunch
    const rest=shoreLeave(deck,crew,clock,lunch)
    const job={clock,lunch,deck,rest,craftState(t){
      const shift=clock.read(t),u=clock.local(t)
      return {open:Math.max(rampAt(shift.open,u),lunch.gate(t),rest.gate(t)),power:shift.power.at(u),alarm:shift.alarm.at(u)}
    },update(t,eye){
      const show=!eye||eye.sample(slot.x,1.21,slot.z,10)>1.65
      const pilot=clock.sample(t)
      if(pilot){
        const box=parcel(pilot,deck,clock.read(t),clock.local(t))
        if(box&&show)gear.parcel(box)
      }
      rest.update(t,show?gear:null)
      job.pilot=pilot||rest.cast[0]
      lunch.update(t,kit,eye,job.pilot)
    }}
    publish(()=>job.pilot)
    publish(()=>rest.cast[1])
    for(let i=0;i<2;i++)publish(()=>lunch.cast[i])
    jobs.set(slot,job)
  }
  for(const slot of plan.ships)if(slot.type==='cutter'){
    const job=motorWatch(slot,crew)
    for(const person of job.cast)publish(()=>person)
    jobs.set(slot,job)
  }
  const rovers=takeaways(root,orders,wake)
  const rest=[]
  for(const a of taxis)if(a.partner||a.relief.length){
    const route=cabBreak(a,crew)
    publish(route.sample)
    rest.push(route)
  }
  return {jobs,rest,kit,gear,update(t,eye,gpu=false){
    kit.begin(t)
    gear.begin()
    response.begin(gpu)
    for(const job of jobs.values())job.update(t,eye,response)
    for(const route of rest)route.draw(t,kit,eye)
    rovers?.update(t,eye,kit)
  },finish(){
    // The skinned foreground actors have now resolved their grip sockets.
    gear.finish()
    kit.finish()
    response.finish()
  },dispose(){rovers?.dispose();kit.dispose();gear.dispose();response.dispose()}}
}
