import test from 'node:test'
import assert from 'node:assert/strict'
import {harbourPlan} from '../client/space/hangar/plan.js'
import {taxiRoutes} from '../client/space/hangar/cab-flights.js'
import {cabCall,itinerary} from '../client/space/hangar/passengers.js'
import {scoutRoutes,scoutTrip} from '../client/space/hangar/scout-flights.js'
import {skidNeighbours} from '../client/space/hangar/skid-watch.js'
import {visitorRoute} from '../client/space/hangar/visiting-flights.js'
import {pitShift} from '../client/space/hangar/pit-shift.js'
import {skiffCourse,padX,padZ,padY} from '../client/space/hangar/skiff-course.js'

const traffic={seed:2579336102,mode:'transit',limit:360,at:0,stay:[9,29],gap:[3,13]}
const team={faction:'independent',seed:3499301991,
  species:['human','arlenian','exuari','skandar','ghost','ktlitan','osari','kraylor'],
  robots:['sweeper','loader','escort','tug','attendant']}
const plan=harbourPlan('orbital',traffic.seed,false,team,traffic.limit)
const cabs=taxiRoutes(plan,traffic)
const reserved=new Set(skidNeighbours(plan,traffic).values())
const scouts=scoutRoutes(plan,traffic,cabs,reserved,team.robots.length)
const crew={traveller:(origin,what,stops,offset,speed)=>itinerary(origin,stops,speed)}

test('script controlled, parked and undersize decks never get background launch traffic',()=>{
  for(const mode of ['parked','scheduled','autonomous','transit']){
    const config={...traffic,mode,limit:mode==='transit'?7:traffic.limit}
    const c=taxiRoutes(plan,config)
    assert.equal(c.size,0)
    assert.equal(scoutRoutes(plan,config,c,reserved,1).size,0)
  }
})

test('commuters clear visitor shafts, stacked lanes and scout lift columns',()=>{
  for(const style of ['orbital','carrier'])for(const seed of [traffic.seed,6,41,89]){
    const p=harbourPlan(style,seed,false,team,style==='orbital'?360:280)
    const lanes=taxiRoutes(p,traffic)
    const shafts=p.visitors.filter(v=>visitorRoute(v,p.scale))
    for(const [s,r] of lanes){
      for(const [b,q] of lanes)if(b.z<s.z&&r.lo<q.hi+10.8&&r.hi>q.lo-10.8){
        assert.ok(r.height-q.height>7)
      }
      for(const v of shafts)if(s.z>v.z-v.d){
        assert.ok(Math.abs(r.x-v.x)>=v.w+7)
        if(Math.abs(s.x-v.x)<v.w+7){
          assert.ok(r.drift>0)
          assert.ok(s.z-8.43*r.drift*r.drift>v.z+v.d+7)
        }
      }
    }
  }
  assert.equal(new Set([...scouts.keys()].map(s=>s.type)).size,3)
  for(const [s,r] of scouts){
    assert.ok(!reserved.has(s))
    for(const b of cabs.keys())if(b.z<s.z+r.sweep+6)assert.ok(Math.abs(s.x-b.x)>=r.wing+8)
  }
})

test('Lantern Quay has real departures ahead of every berth, including 7 and 12',()=>{
  const departures=[]
  for(const [s,route] of cabs){
    const open=cabCall(crew,s,route)
    const flight=open.flights
    let gone=flight(0).away
    for(let t=1;t<=240;t++){
      const v=flight(t)
      if(!gone&&v.away)departures.push({s,t})
      gone=v.away
      if(gone)assert.equal(open(t),0)
    }
  }
  for(const [s,r] of scouts){
    const read=scoutTrip(s,r,traffic)
    let landed=read(0).grounded
    for(let t=1;t<=240;t++){
      const p=read(t)
      if(landed&&!p.grounded)departures.push({s,t})
      if(p.grounded){
        assert.equal(p.y,0)
        assert.equal(p.gear,1)
      }
      if(p.y>60)assert.equal(p.gear,0)
      landed=p.grounded
    }
  }
  for(const b of plan.berths){
    assert.ok(departures.some(({s,t})=>{
      const dx=b.x-s.x,dz=b.z-s.z,d=Math.hypot(dx,dz)
      return t<=90&&d<265&&(dx*Math.sin(b.yaw)+dz*Math.cos(b.yaw))>d*.707
    }),`nothing in the forward quadrant of bay ${b.bay}`)
  }
})

test('a cab and its dispatcher can be sampled by multiple windows in any order',()=>{
  const [slot,route]=[...cabs].find(([s])=>s.rank===10)
  const feed=cabCall(crew,slot,route).flights
  const views=[0,9,19,20.4,26,32,39,50,69,90,1812.54,9741.34]
  const reference=views.map(t=>structuredClone(feed(t)))
  for(const [i,t] of [...views.entries()].reverse())assert.deepEqual(feed(t),reference[i])
  let last,gateOut=false,gateIn=false,lift=false,down=false
  for(let n=0;n<4800;n++){
    const p=feed(n/30),f=p.flight
    if(f){
      if(f.z>0&&last?.z>0)assert.ok(Math.hypot(last.y-f.y,last.z-f.z,last.x-f.x)<6)
      if(Math.abs(f.z)<4){
        if(f.gate.outbound)gateOut=true
        else gateIn=true
      }
      if(f.y>1&&f.y<3&&p.wash>.6){
        if(f.gate.outbound)lift=true
        else down=true
      }
    }
    last=f&&{x:f.x,y:f.y,z:f.z}
  }
  assert.ok(gateIn&&gateOut&&lift&&down)
})

test('the bench releases the engine before power, and intervening jobs leave it installed',()=>{
  for(const side of [-1,1]){
    const track=pitShift(6671,side),visits=new Set(),jobs=new Set()
    for(let t=0;t<1800;t+=.25){
      const {round,job,service,robot,power}=track.read(t)
      if(service>0&&service<27){
        assert.equal(job,'bench')
        visits.add(round)
      }
      jobs.add(job)
      if(robot>0)assert.equal(power,0)
    }
    assert.ok(jobs.size>=6)
    assert.ok(visits.size>=2&&visits.size<=5)
  }
})

test('both Cup skiffs leave and return to their own cradles without a position jump',()=>{
  const heats=[{at:7,duration:11,winner:1,laps:3,curve:.09},{at:21,duration:9,winner:-1,laps:2,curve:.08}]
  for(const side of [-1,1]){
    let previous,high=0
    for(let n=0;n<=2100;n++){
      const p=skiffCourse(heats,side,n/60)
      if(n===0||n===2100)assert.deepEqual([p.x,p.y,p.z,p.thrust],[padX(side),padY,padZ,0])
      if(previous)assert.ok(Math.hypot(p.x-previous.x,p.y-previous.y,p.z-previous.z)<.16)
      high=Math.max(high,p.y)
      previous=p
    }
    assert.ok(high>1.8)
  }
})
