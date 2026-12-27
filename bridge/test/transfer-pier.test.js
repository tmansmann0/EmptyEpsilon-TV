import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {withHulls} from './fixtures/hulls.js'
import {harbourPlan} from '../client/space/hangar/plan.js'
import {transferPads,transferRoutes,transferClock} from '../client/space/hangar/transfer-routes.js'
import {transferCrew} from '../client/space/hangar/transfer-crew.js'
import {transferPier} from '../client/space/hangar/transfer-pier.js'
import {departureStrip} from '../client/space/hangar/transfer-boards.js'
import {concourseLeg} from '../client/space/hangar/tideline-connections.js'
import {visitorRoute} from '../client/space/hangar/visiting-flights.js'
import {apronMap,deckTraffic} from '../server/sim/apron-map.js'

const traffic={seed:2579336102,mode:'transit',limit:360,at:0,stay:[9,29],gap:[3,13]}
const crew={faction:'independent',seed:3499301991,
  species:['human','arlenian','exuari','skandar','ghost','ktlitan','osari','kraylor'],
  robots:['sweeper','loader','escort','tug','attendant']}
const plan=harbourPlan('orbital',traffic.seed,false,crew,traffic.limit)
const pads=transferPads(plan,traffic)
const routes=transferRoutes(plan,traffic,pads)
const ground=pads.find(p=>!p.roof)
const terrace=pads.find(p=>p.roof)
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b)
function watch(pad,team=crew,options=traffic){
  const people=[]
  const clock=transferClock(pad,routes.get(pad),options)
  const read=transferCrew(pad,clock,{scheduled(route){people.push(route)}},team)
  return {pad,read,clock,at:(v,age)=>v.down-clock.offset+age+options.at,
    who:t=>people.map(q=>q.sample({},t)).filter(Boolean)}
}

test('paired aprons and rooftop stands clear the launch columns in both halls',()=>{
  for(const style of ['orbital','carrier'])for(const seed of [traffic.seed,14,62,93]){
    const t={...traffic,seed,limit:style==='orbital'?360:280}
    const layout=harbourPlan(style,seed,false,crew,t.limit)
    const pads=transferPads(layout,t)
    const routes=transferRoutes(layout,t,pads)
    assert.equal(pads.length,2*layout.ships.filter(s=>s.type==='race'||s.type==='hotel').length)
    assert.equal(routes.size,pads.length)
    const shafts=layout.visitors.filter(s=>visitorRoute(s,layout.scale))
    for(const [pad,r] of routes){
      assert.ok(Math.abs(r.x)+pad.w<=7.36*r.k+1e-5)
      assert.ok(r.altitude>1.4*r.k&&r.altitude<=2*r.k)
      for(const v of shafts)if(v.z-v.d-pad.d<pad.z)assert.ok(Math.abs(r.x-v.x)>v.w+pad.w)
      for(const [other,q] of routes)if(pad.z>other.z&&q.hi>r.lo&&q.lo<r.hi)
        assert.ok(r.altitude>q.altitude+8)
    }
  }
})

test('station time drives the approach, gate crossing, vacancy and next operator independently of view order',()=>{
  for(const pad of [ground,terrace]){
    const a=watch(pad),b=watch(pad,crew,{...traffic,at:701})
    const {visits,period}=a.clock
    assert.ok(period>2*3600)
    assert.deepEqual(new Set(visits.map(v=>v.type)),new Set(pad.hulls))
    assert.ok(new Set(visits.map(v=>v.job)).size>=10)
    assert.ok(new Set(visits.map(v=>v.registration)).size>100)
    assert.ok(visits.some((v,i)=>i&&v.job!==visits[i-1].job))
    for(const v of visits){
      const time=age=>a.at(v,age)
      const crossing=v.course+Math.sqrt(pad.z/8.46)
      for(const dir of [-1,1]){
        const p=a.read(time((dir<0?0:v.stay)+dir*crossing))
        assert.ok(p.present&&!p.grounded)
        assert.equal(p.gate.outbound,dir===1)
        near(p.gate.depth,0)
        near(p.y,routes.get(pad).altitude)
        near(p.gear,0)
        near(p.open,0)
        near(p.lock,0)
      }
      const landed=a.read(time(1))
      near(landed.y,pad.y)
      near(landed.gear,1)
      assert.ok(landed.grounded)
      const free=a.read(time(v.stay+v.leg+1))
      assert.ok(!free.present)
      assert.equal(departureStrip(free),0)
      assert.equal(a.who(time(v.stay+v.leg+1)).length,0)
    }
    for(const t of [18,3,7200,270.14,73,3,18]){
      const p=a.read(t),q=b.read(t+701)
      for(const key of ['x','y','z','yaw','lock','open','gear'])near(p[key],q[key])
      assert.equal(p.visit.id,q.visit.id)
      assert.deepEqual(a.who(t),b.who(t+701))
    }
  }
})

test('no cosmetic departures, operator swaps or oversize calls on restricted traffic settings',()=>{
  for(const mode of ['parked','scheduled','autonomous']){
    const t={...traffic,mode}
    assert.equal(transferRoutes(plan,t).size,0)
    for(const pad of [ground,terrace]){
      const {visits,at}=transferClock(pad,undefined,t)
      assert.equal(new Set(visits.map(v=>v.type)).size,1)
      assert.equal(new Set(visits.map(v=>v.registration)).size,1)
      const p=at(15895)
      assert.ok(p.present&&p.grounded&&!p.gate)
      assert.equal(departureStrip(p),9)
    }
  }
  for(const limit of [7,8,12,13,18,19]){
    const t={...traffic,limit}
    const pads=transferPads(plan,t),routes=transferRoutes(plan,t,pads)
    for(const pad of pads){
      const {visits,at}=transferClock(pad,routes.get(pad),t)
      assert.equal(at(0).present||!!visits.length,limit>=8)
      for(const v of visits){
        assert.ok(v.spec.length<=limit)
        if(pad.roof)assert.ok(v.spec.length<=13)
      }
    }
  }
})

test('the same passenger appears on the gallery, walks the two treads and flies out in the seat',()=>{
  const stand=watch(terrace)
  const {clock,who,at,read}=stand
  const v=clock.visits.find(v=>v.job==='pickup')
  const arrival=at(v,0)
  const guest=read(arrival).connections.find(c=>c.board)
  const gate=arrival+guest.at
  const walk=concourseLeg(stand,true)
  const traveller=walk.sample({},gate-10)
  assert.equal(traveller.seed,guest.who.seed)
  assert.equal(traveller.action,'walk')
  assert.equal(walk.sample({},gate-1),false)
  assert.ok(who(gate+2).some(p=>p.seed===traveller.seed))
  const steps=who(at(v,v.stay-8)).find(p=>p.seed===traveller.seed)
  assert.ok(steps.feet&&steps.cabin)
  assert.equal(read(at(v,v.stay-8)).open,1)
  const t=at(v,v.stay+4)
  const aboard=who(t).find(p=>p.seed===traveller.seed)
  assert.equal(aboard.action,'perch')
  const ship=read(t)
  const inverse=new T.Quaternion().setFromEuler(new T.Euler(ship.pitch,ship.yaw,ship.bank,'YXZ')).invert()
  const seat=new T.Vector3().copy(aboard).sub(ship).applyQuaternion(inverse)
  near(seat.x,.661)
  near(seat.y,1.271)
  near(seat.z,-.005)
  assert.ok(ship.y>terrace.y+3)
})

test('the apron clears between jobs, including on fast transfers and all-Ktlitan rosters',()=>{
  const actions=new Set()
  for(const pad of [ground,terrace])for(const [team,t] of [
    [crew,traffic],[crew,{...traffic,stay:[0,0]}],[{...crew,species:['ktlitan']},traffic]
  ]){
    const {clock,who,read,at}=watch(pad,team,t)
    const a=Math.cos(pad.yaw),b=Math.sin(pad.yaw)
    const radius=p=>p.species==='ktlitan'?.82:.38
    for(const v of clock.visits.slice(0,61)){
      for(let age=.02;age<v.stay;age+=.31){
        const time=at(v,age),poses=who(time),state=read(time)
        for(const [i,p] of poses.entries()){
          actions.add(p.action)
          const dx=p.x-pad.base.x,dz=p.z-pad.base.z
          const u=pad.s*(a*dx-b*dz),z=b*dx+a*dz
          if(Math.abs(u-pad.door)<radius(p)){
            // Crossing inside the shaft requires open doors. Passing around
            // the outside to get drinks must also clear the corner kerb.
            if(Math.abs(z)<2.46)assert.ok(Math.abs(z)+radius(p)<1.22*state.lock+.08)
            else assert.ok(!pad.roof&&Math.abs(z)-radius(p)>2.969)
          }
          if(!pad.roof&&Math.abs(u)<1.79&&Math.abs(z)>2.46){
            // The counter overhang has room beneath it for feet.
            assert.ok(Math.abs(z)>3.06)
          }
          if(pad.roof)assert.ok(Math.abs(z)+radius(p)<5.24)
          if(p.deckRamp&&p.deckRamp.ramp>0&&p.deckRamp.ramp<2.4)near(state.open,1)
          for(let j=0;j<i;j++){
            const q=poses[j]
            assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>=radius(p)+radius(q),'shared path at '+v.job)
          }
        }
      }
      assert.ok(who(at(v,v.stay+2)).every(p=>p.cabin))
    }
  }
  for(const role of ['haul','perch','pose','camera','scan','guide','kneel'])assert.ok(actions.has(role),role)
})

test('the manual approach sees the same moving hulls and empty stands as the windows',()=>{
  const map=apronMap({hangar:'orbital',traffic,groundCrew:crew})
  const calls=pads.map(pad=>watch(pad))
  assert.equal(map.fixed.filter(o=>o.label==='Transfer lift').length,pads.filter(p=>!p.roof).length/2)
  let vacancies=0
  for(const t of [0,17.31,28,39,55,103,189,561]){
    const hulls=deckTraffic(map,t,[]).filter(o=>o.label==='Shuttle')
    const shown=calls.map(c=>c.read(t)).filter(p=>p.present)
    vacancies+=calls.length-shown.length
    assert.equal(hulls.length,shown.length)
    for(const p of shown){
      const hull=hulls.find(o=>Math.hypot(o.p.x-p.x,o.p.y-map.floor-p.y,o.p.z-p.z)<1e-6)
      assert.ok(hull)
      near(hull.sizes[2]*2,p.visit.spec.body??p.visit.spec.length)
      near(hull.offset.z,p.visit.spec.centre??0)
    }
  }
  assert.ok(vacancies>0)
})

test('the rendered pier swaps pilots, baggage and paint without rebuilding on a camera change',()=>withHulls(async()=>{
  const host=new T.Group(),people=[]
  const pier=transferPier(host,plan,traffic,crew,{scheduled(q){people.push(q)}})
  const root=host.getObjectByName('Local connections')
  try{
    const loading=[]
    root.traverse(o=>{if(o.userData.ready)loading.push(o.userData.ready)})
    await Promise.all(loading)
    const boards=root.getObjectByName('Transfer · departure boards')
    const gates=root.getObjectByName('Transfer · lift gates')
    const bags=root.getObjectByName('Tideline · connecting luggage')
    const far=root.getObjectByName('transfer · distant')
    assert.equal(gates.count,2*pads.length)
    assert.ok(people.length>0)
    assert.equal(far.children.length,6)
    assert.ok(far.children.every(o=>o.isInstancedMesh))
    assert.ok(far.children.reduce((n,o)=>n+o.geometry.index.count/3,0)<=3600)
    const a={camera:{},sample:()=>.5},b={camera:{},sample:()=>5}
    const trips=()=>root.children.filter(o=>o.visible&&o.name.includes('racing skiff'))
    // This visit is already unloading at the start of the watch.
    pier.update(0,a,[])
    const picture=()=>[Array.from(boards.geometry.attributes.uv.array),
      Array.from(gates.instanceMatrix.array),Array.from(bags.instanceMatrix.array.slice(0,16*bags.count))]
    const first=picture()
    assert.ok(bags.count>0)
    assert.ok(far.children.every(o=>o.count>0))
    assert.equal(trips().length,0)
    pier.update(0,b,[])
    assert.deepEqual(picture(),first)
    assert.ok(trips().length>0)
    assert.ok(trips().every(o=>o.children.length>1))
    assert.ok(!far.getObjectByName('Single').count&&!far.getObjectByName('Twin').count)
    // A 60 px skiff stays detailed on B but stays batched on A.
    a.sample=b.sample=()=>60/19
    pier.update(0,b,[])
    assert.ok(trips().length>0)
    pier.update(0,a,[])
    assert.equal(trips().length,0)
    pier.update(53,a,[])
    assert.notDeepEqual(picture(),first)
    pier.update(0,a,[])
    assert.deepEqual(picture(),first)
  }finally{
    pier.dispose()
    assert.equal(host.children.length,0)
  }
}))
