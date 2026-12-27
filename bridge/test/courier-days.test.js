import test from 'node:test'
import assert from 'node:assert/strict'
import {harbourPlan} from '../client/space/hangar/plan.js'
import {apronTraffic} from '../client/space/hangar/departures.js'
import {footways,localPoint,separationXZ} from '../client/space/hangar/footways.js'
import {tidelineStop} from '../client/space/hangar/tideline-life.js'
import {porters} from '../client/space/hangar/porters.js'
import {launchDeck,daybook,pilotShift} from '../client/space/hangar/dock-walk.js'
import {mess} from '../client/space/hangar/lunch.js'
import {parcel} from '../client/space/hangar/shift-gear.js'
import {shoreLeave} from '../client/space/hangar/shore-leave.js'

const plan=harbourPlan('orbital',108551986)
const crew={faction:'independent',seed:948191408,
  species:['human','arlenian','exuari','skandar','ghost','ktlitan','osari','kraylor'],
  robots:['sweeper','loader','escort','tug','attendant']}
const roads=apronTraffic(plan,crew),map=footways(plan)
const drivers=porters(plan,crew,roads,map)
const hotels=plan.ships.filter(s=>s.type==='hotel').map(tidelineStop)
const decks=plan.ships.filter(s=>s.type==='courier').map(s=>launchDeck(s,crew,map,drivers,hotels))
const orange=decks.find(d=>d.slot===plan.ships[220])
const has=(s,kind)=>s.events.some(e=>e.kind===kind)
function roster(deck,traffic=roads){
  const clock=daybook(deck,traffic),lunch=mess(deck,crew,clock)
  return {clock,lunch,leave:shoreLeave(deck,crew,clock,lunch)}
}

// Observe the performances, not their assigned numbers, waypoint counts,
// waiting times, or event labels. Collapse consecutive identical gestures.
const actions=pieces=>pieces.filter(p=>p.action!=='idle').map(p=>p.action).filter((a,i,list)=>a!==list[i-1]).join(',')
function opening(shift,deck){
  const moves=shift.pilot.pieces,i=moves.findIndex(p=>Math.hypot(p.x-deck.foot.x,p.z-deck.foot.z)<.001)
  return actions(moves.slice(0,i))
}
function activity(job){
  const [a,b]=job.tracks.map(t=>actions(t.pieces.filter(p=>p.at>=job.greeting&&p.at<job.after)))
  const both=s=>a.includes(s)&&b.includes(s)
  const either=s=>a.includes(s)||b.includes(s)
  if(both('throw')&&both('catch'))return 'volley'
  if(either('pose')&&either('camera'))return 'portrait'
  if(both('dance'))return 'dance'
  if(both('guide'))return 'signals'
  if(both('kneel'))return 'exercise'
  if(either('kneel')&&either('point'))return 'inspection'
  if(either('camera')&&either('greet'))return 'spotting'
  if(both('laugh')&&either('chat'))return 'story'
  throw Error(a+'/'+b)
}

test('twelve hours on Open Berth rotate both the work and the actual paired performances',()=>{
  const families=new Set(),routines=new Set(),cases=new Set()
  let total=0,priorities=0,visits=0,meal=0,rallies=0,freight=0,followups=0
  for(const deck of decks){
    const {clock,leave}=roster(deck)
    let prev
    // Include the shift underway at t=0, then every subsequent start.
    for(let t=-clock.offset;t<12*3600;t+=clock.period){
      const s=clock.read(t),job=leave.read(t)
      assert.ok(s.pilot.at<clock.period)
      assert.ok(job&&job.tracks.every(a=>a.at<=clock.period))
      const check=opening(s,deck),full=actions(s.pilot.pieces),game=activity(job)
      const loaded=s.pilot.pieces.some(p=>p.action==='haul')
      if(prev){
        assert.notEqual(prev.check,check)
        assert.notEqual(prev.full,full)
        assert.notEqual(prev.game,game)
        assert.ok(!loaded||!prev.loaded)
        if(prev.miss){
          assert.ok(has(s,'wait behind the line'))
          assert.ok(!has(s,'near miss'))
          priorities++
        }
        if(s.meet&&prev.busy&&s.day%2){
          assert.ok(has(s,'ask about the spill'))
          followups++
        }
        if(prev.reset){
          assert.ok(has(s,prev.failed?'replace fuse':'cold start'))
          assert.ok(has(s,'test under load'))
        }
      }
      prev={check,full,game,loaded,busy:has(s,'rescue in progress'),miss:has(s,'near miss'),reset:has(s,'reset'),failed:has(s,'breaker trips again')}
      if(loaded){
        const path=s.pilot.pieces.filter(p=>p.at>=s.caseAt&&p.at<s.caseGone)
        cases.add(actions(path))
        freight++
      }else assert.equal(parcel({},deck,s,s.pilot.at),undefined)
      if(has(s,'order')){
        // The counter is standing room. A seated meal here leaves
        // the pilot hovering with no bench under them.
        assert.match(full,/receive,.*drink/)
        assert.ok(!full.split(',').includes('eat'))
        meal++
      }
      if(s.meet)visits++
      if(job.rounds.length)rallies++
      families.add(game);routines.add(full);total++
    }
  }
  assert.equal(total,2923)
  assert.equal(families.size,8)
  assert.equal(cases.size,4)
  assert.ok(routines.size>1000&&freight>800&&rallies>250)
  assert.ok(priorities>150&&meal>500&&visits>300&&followups>0)
})

test('a real traffic scare changes the next watch, including on a cold seek',()=>{
  const {clock,leave}=roster(orange)
  const snapshot=t=>{
    const s=clock.read(t),j=leave.read(t)
    return [s.events,s.pilot.pieces,s.open,j?.tracks.map(a=>a.pieces)]
  }
  assert.ok(has(clock.read(63.37),'near miss'))
  const second=snapshot(clock.period)
  const watch=clock.read(clock.period).events.find(e=>e.kind==='wait behind the line')
  const u=clock.period+watch.at+1
  const pilot=clock.sample(u)
  assert.equal(pilot.action,'point')
  assert.ok(separationXZ(pilot,orange.crossing.near)<1e-6)
  snapshot(clock.period*1_000_000)
  assert.deepEqual(snapshot(clock.period),second)
  snapshot(-clock.period*1_000_000)
  assert.deepEqual(snapshot(clock.period),second)
  let forecasts=0
  const calm=roster(orange,{passage(at,from){forecasts++;return {cross:from+1}}})
  assert.ok(!has(calm.clock.read(clock.period),'wait behind the line'))
  forecasts=0
  calm.clock.read(clock.period*1_000_001)
  assert.ok(forecasts<=4,'only this watch and the prior dispatch may be forecast')
})

test('no return window means the pilot stays on the near side',()=>{
  let forecasts=0
  const badRoad={passage(at,from){if(!forecasts++)return {cross:from+2}}}
  const s=pilotShift(orange,badRoad,0,0)
  assert.ok(has(s,'closed road')&&!has(s,'cross')&&!s.meet)
  assert.ok(forecasts>1&&forecasts<20)
  assert.ok(s.pilot.pieces.every(p=>localPoint(orange.crossing,p).z*orange.crossing.side>2.8))
})

test('couriers and partners yield the single ramp to tray carriers, including at the foot',()=>{
  const p={},q={}
  let passes=0
  // Every carrier transition on a later watch is compared in physical
  // metres with all three people. Watch zero is the original show cue.
  for(const deck of decks){
    const {clock,lunch,leave}=roster(deck)
    for(let t=clock.period-clock.offset;t<43200;t+=clock.period){
      const s=clock.read(t),j=leave.read(t)
      const [a,b]=j.tracks
      const wide=j.cast.some(c=>c.species==='ktlitan')
      for(let u=j.start+6.58;u<b.at;u+=.31){
        a.pose(u,p);b.pose(u,q)
        assert.ok(separationXZ(p,q)>(wide?1.58:1.07))
      }
      for(const [from,to] of s.windows){
        const end=Math.min(to,a.at)
        for(let u=Math.max(from,0);u<end;u+=.23){
          if(u>=s.pilot.at&&u<j.start)continue
          const table=lunch.seek(t+u),v=t+u-table.epoch
          for(const guest of table.guests){
            if(v<guest.begin||v>=guest.path.at||v>=guest.start&&v<guest.end)continue
            guest.path.pose(v,q)
            if(localPoint(deck.anchor,q).z< -2.86)continue
            for(const route of u<j.start?[s.pilot]:j.tracks){
              if(u>=route.at)continue
              route.pose(u,p)
              if(localPoint(deck.anchor,p).z< -2.86)continue
              assert.ok(separationXZ(p,q)>1.14,'clear the foot before the tray arrives')
              passes++
            }
          }
        }
      }
    }
  }
  assert.ok(passes>1000)
})

test('fresh cargo still settles against its handles, and either partner can open a rally',()=>{
  const {clock,leave}=roster(orange)
  const visited=new Set(),servers=new Set()
  for(let t=clock.period;t<43200;t+=clock.period){
    const shift=clock.read(t),job=leave.read(t)
    if(shift.freight&&!visited.has(shift.duty)){
      const at=shift.caseAt+3.6
      const box=localPoint(orange.anchor,parcel(clock.sample(t+at),orange,shift,at))
      assert.ok(Math.hypot(box.x+3.38,box.y-.168,box.z-2.87)<1e-6)
      for(const dt of [shift.caseAt+.76,shift.caseGone-.61]){
        const p=clock.sample(t+dt)
        parcel(p,orange,shift,dt)
        assert.ok(p.left&&p.right&&p.parcel&&p.reach>0)
        assert.equal(p.action,'stoop')
      }
      visited.add(shift.duty)
    }
    const r=job.rounds[0]
    if(!r||servers.has(r.g))continue
    function sample(dt){
      let result
      leave.update(t+dt,{ball(p,spin){result={...p,spin}}})
      assert.ok(result)
      return result
    }
    const a=sample(r.release-.00001),b=sample(r.received+.00001),c=sample(r.release+r.air*.5)
    assert.ok(Math.abs(c.y-(a.y+b.y)*.5-9.81*r.air*r.air/8)<.00015)
    assert.equal(a.spin,sample(r.release-.15).spin)
    assert.ok(Math.abs(b.spin-sample(r.received+.22).spin)<1e-7)
    clock.read(-clock.period)
    leave.read(-clock.period)
    assert.deepEqual(sample(r.release+r.air*.5),c)
    servers.add(r.g)
  }
  assert.equal(visited.size,4)
  assert.equal(servers.size,2)
})
