import assert from 'node:assert/strict'
import { cargoList } from '../../../client/space/hangar/lift-load.js'
import { liftMotion } from '../../../client/space/hangar/hover-lift.js'
import { eventAge } from '../../../client/space/hangar/traffic-order.js'

// Match the case seals in both crews' actual shifts. The carrier can
// change its pickup order when a case rolls into the way of another.
function spillTrace(job,stands,crew){
  const hit=job?.out.impact
  if(!hit)return
  const {time,car,cause,wreck,response}=hit
  const cargo=cargoList(job)
  const sealList=(slot,t,task)=>{
    const stand=stands.find(s=>s.pad===slot.pad)
    return stand.read(t).order.events.filter(e=>e.task===task).map(e=>e.seal).sort()
  }
  const seals=cargo.map(item=>item.lot).sort()
  assert.deepEqual(sealList(job.from,job.loadAt,'load lift'),seals)
  assert.deepEqual(sealList(job.to,job.drop,'receive shipment'),seals)
  const motion=liftMotion(job,crew)
  const start=time+response.start
  const pickup=response.pickup.map(({item,recovery})=>{
    const handoff=start+recovery.share+.5
    const cart=motion.at(handoff)
    assert(cart.loose.has(item.lot),'Missing loose case '+item.lot)
    assert(cart.mate.parcelGrip>0&&motion.driver.parcelGrip>0,'Missing shared hold on '+item.lot)
    return {seal:item.lot,kind:item.kind,collect:start+recovery.bend,handoff,stow:start+recovery.set}
  })
  assert.deepEqual(pickup.map(r=>r.seal).sort(),seals)
  const retry=job.out.events.find(e=>e.at===hit.at&&e.start>=hit.end)
  assert(retry,'Missing second crossing after cargo recovery')
  const tipped=wreck&&time-eventAge(wreck,time)
  return {time,cause,tipped,bay:wreck?.bay,cross:retry.cross,vehicle:car.kind,operator:job.who.species,mate:job.mate.species,
    from:job.from.registration,to:job.to.registration,seed:job.seed,pickup,receive:job.receive,
    stops:[
      ...(tipped!=null?[[tipped,'Truck tips near Bay '+wreck.bay]]:[]),
      [time,'The '+car.kind+' strikes the lift'],
      [pickup[0].collect,'The crewmate bends to lift the first case'],
      [pickup[0].handoff,'Both porters hold the same case'],
      [pickup.at(-1).stow,'The operator secures the last case'],
      [retry.cross,'Cross in a new gap'],
      [job.arrive,'Reach the receiving launch'],
      [job.drop,'Begin unloading after clearance'],
      [job.finish,'Finish back at the sending ship']
    ]}
}

export function sampleFreight(jobs,dispatch,stands,crew,horizon,note){
  const spills=[]
  const equipment={trunk:0,spar:0}
  for(const job of jobs){
    for(const item of cargoList(job))if(item.kind&&item.take<horizon){
      equipment[item.kind]++
      note('case-'+item.kind,item.take,'Sending launch '+job.from.registration,'Seal '+item.lot)
    }
    const hit=job.out.impact
    if(!hit||hit.time>=horizon)continue
    const run=spillTrace(job,stands,crew)
    spills.push(run)
    const place='Freight crossing',detail=run.operator+' and '+run.mate+' / '+run.pickup.length+' cases'
    note('lift-spill',run.time,place,run.cause)
    if(run.cause==='queue')note('lift-queue',run.time,place,detail)
    note('lift-reload',run.pickup[0].handoff,place,detail)
    note('lift-retry',run.cross,place,detail)
  }
  // Seek one later, naturally booked run at the film time. Never insert a
  // forced incident or add it to the counts from the first day.
  const late=dispatch.active(3711952.77225)
  const spill=late?.out.impact?.cause==='queue'?spillTrace(late,stands,crew):undefined
  return {spills,spill,equipment}
}
