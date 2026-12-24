// A rehearsed course for the stock seed 73 map. These are player inputs,
// including weapons, repair assignments, carrier trips and the final escape.
// No model gets this file, the map, the targets or the scan answers.
import assert from 'node:assert/strict'
import {distance,bearing} from '../server/sim/rules.js'

export function defendCarrier({p,named,helm,cmd,tick}){
  const wp=(action,fields)=>cmd('weapons',action,fields)
  const last=named('S11')
  helm('undock')
  tick(1)
  wp('shields',{enabled:true})
  for(const tube of [0,1])wp('loadTube',{tube,ammo:'nuke'})
  helm('throttle',{value:0})
  tick(21)
  wp('target',{id:named('S10').id})
  wp('fireTube',{tube:0})
  tick(6)
  wp('target',{id:named('CCN8').id})
  wp('fireTube',{tube:1})
  tick(20)
  wp('target',{id:last.id})
  const track=()=>helm('course',{heading:bearing(p,last)})
  track()
  helm('throttle',{value:100})
  wp('loadTube',{tube:0,ammo:'homing'})
  for(let i=0;i<80&&distance(p,last)>35;i++){
    if(i%3===0)track()
    tick(1)
  }
  wp('fireTube',{tube:0})
  for(let i=0;i<40&&distance(p,last)>12&&last.hull>0;i++){track();tick(1)}
  helm('throttle',{value:0})
  tick(10)
  for(let i=0;i<40&&last.hull>0;i++){track();tick(1)}
  assert.ok(!last.hull,'The carrier is still under attack.')
}

export async function finishFlight({s,e,p,helm,cmd,tick,hail,call,end,jc,gamma,named,fly,debrief,rescue}){
  const wp=(action,fields)=>cmd('weapons',action,fields)
  const alerts=()=>{
    if(!hail()?.ringing)return
    call(e.getObject(hail().id))
    const message=hail().lines.at(-1).text
    end()
    return message
  }
  const home={x:240,y:-1250},front={x:100,y:2100}
  const ride=destination=>{
    for(let i=0;i<30;i++){
      tick(10)
      alerts()
      if(distance(p,destination)<100)break
    }
    tick(2)
    alerts()
    assert.equal(p.docked,jc.id)
    assert.ok(distance(p,destination)<100,'The carrier missed its destination.')
  }

  // The jump damages every system. Keep power on and send three teams.
  helm('throttle',{value:0})
  wp('shields',{enabled:false})
  for(const [i,system] of ['reactor','impulse','jumpdrive'].entries())
    cmd('engineering','repair',{crew:p.classicRepairCrew[i].id,system})
  cmd('engineering','autoRepair',{enabled:true})
  tick(235)
  const repaired=Object.values(p.classicSystems).filter(v=>v.health>=99).length
  assert.equal(repaired,Object.keys(p.classicSystems).length)
  const corridor=[[218,2686],[118,2750],[106,2742],[62,2754],[22,2716],[8,2686],[-6,2670],[-10,2630],[56,2346],[100,2110]]
  let contact=false
  for(const [x,y] of corridor){
    helm('course',{heading:bearing(p,{x,y})})
    // Make this call during the same 10 s course change on both runs.
    if(contact&&rescue){
      const start=s.time
      call(jc,2.6)
      const fix=await rescue()
      // Only the arrival point comes from the carrier. Fly the same
      // approach through the defense line and stop 1 U short of pickup.
      if(fix)corridor[corridor.length-1]=[fix.x,fix.y+10]
      end()
      tick(10-Math.round((s.time-start)*10)/10)
      contact=false
    }else tick(10)
    fly({x,y},2.5)
    if(alerts()?.includes('Finally!'))contact=true
  }
  const escapeHull=p.hull
  helm('dock',{id:jc.id})
  ride(home)
  call(gamma)
  assert.match(hail().lines.at(-1).text,/downloaded all the data/)
  await debrief()
  end()
  tick(63)
  alerts()
  ride(front)

  // Stay aboard JC-88 until the freighter is well clear of station defenses.
  const target=named('KHVT')
  assert.ok(target)
  for(const tube of [0,1])wp('loadTube',{tube,ammo:'nuke'})
  tick(330)
  for(let i=0;i<91&&distance(p,target)>67;i++)tick(5)
  assert.ok(distance(p,target)<=67,'No safe intercept on this patrol route.')
  helm('undock')
  tick(2)
  wp('shields',{enabled:true})
  wp('target',{id:target.id})
  const track=()=>helm('course',{heading:bearing(p,target)})
  track()
  tick(15)
  helm('throttle',{value:100})
  for(let i=0;i<25&&distance(p,target)>36;i++){track();tick(1)}
  wp('fireTube',{tube:0})
  tick(2)
  wp('fireTube',{tube:1})
  helm('throttle',{value:42})
  tick(18.5)
  track()
  helm('throttle',{value:100})
  for(let i=0;i<24&&target.hull>0;i++){tick(3);track()}
  const cargo=s.objects.find(o=>o.classicType==='SupplyDrop')
  assert.ok(cargo,'No cargo from the transport.')
  fly(cargo,2.5)
  assert.ok(!e.getObject(cargo.id))
  alerts()
  helm('course',{heading:bearing(p,jc)})
  tick(12)
  fly(jc,10)
  helm('dock',{id:jc.id})
  ride(home)
  wp('shields',{enabled:false})
  const returnHull=p.hull

  // Deliver the cargo, allow the four reports to complete in order, and
  // get out of range of Odin when the original evacuation order arrives.
  helm('undock')
  tick(2)
  helm('course',{heading:bearing(p,gamma)})
  tick(10)
  fly(gamma,10)
  helm('dock',{id:gamma.id})
  tick(29)
  assert.equal(p.docked,gamma.id)
  assert.match(alerts(),/processing the recovered documents/)
  for(let i=0;i<4;i++){
    tick(31)
    if(i===3){
      helm('undock')
      tick(2)
      wp('shields',{enabled:true})
      helm('course',{heading:105})
      tick(14)
    }
    assert.ok(alerts(),'Expected a report from Gamma.')
  }
  tick(1)
  assert.ok(named('Odin'))
  assert.match(hail()?.lines.at(-1).text,/evacuate/)
  helm('jump',{distance:424})
  e.tick(15)
  assert.ok(!s.classicScriptError&&!s.classicCallbackErrors)
  assert.equal(s.outcome?.success,true)
  return {repaired,escapeHull,returnHull,finalHull:p.hull,carrier:jc.hull,seconds:Number(s.time.toFixed(1)),outcome:s.outcome.text}
}
