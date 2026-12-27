import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { faces, stories, roster, program, cargoJobs } from '../client/port-stories.js'
import { shift, direct, workers } from '../client/space/hangar/shift.js'
import { flightCamera } from '../client/space/flight.js'
import { berths, dispatch, lanePlan, unusualLoad } from '../client/space/hangar/causeway.js'

const crew={seed:73,activity:'inspection',species:['skandar','ghost','osari'],robots:['loader','tug']}
const jobs=(side='bow',seed=73,extra={})=>roster({...crew,seed,...extra},side)
function stage(name,extra={},props={}) {
  const cast={...crew,...extra,scenes:{bow:[name]}}
  return direct({...roster(cast,'bow').entry(0),...props},cast)
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
const cue=(s,key)=>s.events.find(e=>e.name===key)?.at

test('a half-hour visit mixes work with leisure, without replaying a story on the same face',()=>{
  assert.equal(stories.length,new Set(stories).size)
  for(const activity of ['honours','reception','freight','inspection','maintenance'])for(const seed of [0,2,5,73,4294967295]) {
    const shifts=faces.map(side=>jobs(side,seed,{activity}))
    const cycle=new Set()
    for(const r of shifts) {
      const seen=new Set()
      let streak=0,prev
      for(let i=0;i<stories.length;i++) {
        const job=r.entry(i)
        assert.equal(r.at(Math.max(0,job.start)),i)
        assert.equal(r.at(job.start+job.duration-.0001),i)
        assert.ok(job.duration>=70&&job.duration<=94)
        assert.ok(!seen.has(job.name))
        seen.add(job.name)
        if(i<12)cycle.add(job.name)
        const rest=job.kind==='plaza'
        streak=rest===prev?streak+1:1
        assert.ok(streak<=2)
        prev=rest
        assert.equal(job.down,r.entry(i+1).up)
      }
      assert.ok(r.entry(stories.length).start>1800)
      assert.deepEqual(seen,new Set(stories))
    }
    assert.equal(cycle.size,stories.length)
    for(let i=0;i<stories.length;i++) {
      const four=shifts.map(r=>r.entry(i))
      assert.equal(new Set(four.map(j=>program(j.name))).size,4)
      assert.equal(four.filter(j=>j.kind==='plaza').length,2)
    }
  }
})

test('the lift never drops a worker or cuts off their trip home, even on the shortest jobs',()=>{
  for(const side of faces)for(const seed of [2,31,148]) {
    const visit={...crew,seed,robots:seed%2?[]:crew.robots}
    const r=roster(visit,side),clock=shift(visit,side)
    for(let i=0;i<stories.length;i++) {
      const order=r.entry(i),end=order.start+order.duration
      const {script:s,local}=clock(end-4)
      assert.equal(s.job.id,order.id)
      assert.ok(s.rate<=1.5)
      for(const id of ['chief','mate','buyer','seller','officer']) {
        const path=s.cast[id]
        assert.ok(path.at<=local,order.name+' '+id)
        assert.ok(distance(path.start,path.pose(local))<.001,order.name+' '+id)
        for(const piece of path.pieces) {
          assert.ok(Number.isFinite(piece.yaw+piece.at+piece.end+piece.distance))
          assert.ok(piece.end>piece.at)
        }
      }
      if(!visit.robots.length)for(const role of ['courier','tractor','rescue'])assert.ok(!s.cast[role])
      assert.ok(Math.abs(clock(end-.0001).pit-clock(end).pit)<.00001)
    }
  }
})

test('late, paused and reconnected windows sample identical actors, motion and effects',()=>{
  function frame(clock,t) {
    const {script:s,local,pit}=clock(t)
    return {id:s.job.id,pit,events:s.events,
      people:Object.values(s.cast).map(p=>p.pose(local)),
      lights:Object.keys(s.lights).map(k=>s.read(k,local))}
  }
  for(const side of faces) {
    const step=shift(crew,side)
    for(const t of [0,19.42,19.42,363.05,1834.112,4800.4,112.24,1.7]) {
      assert.deepEqual(frame(step,t),frame(shift(crew,side),t))
    }
  }
})

test('the receiving palm opens on the donor clock for couriers, sales, gifts and both race winners',()=>{
  function pair(s,from,to,at) {
    const a=s.cast[from].pose(at),b=s.cast[to].pose(at)
    assert.equal(a.action,'handoff')
    assert.equal(b.action,'receive')
    assert.ok(Math.abs(a.seconds-b.seconds)<1e-6)
    assert.ok(Math.abs(Math.cos(a.yaw-b.yaw)+1)<1e-6)
    return a.seconds
  }
  for(const name of ['parts','starter','delivery'])for(const robots of [[],crew.robots]){
    const s=stage(name,{robots},{market:'cash'})
    const at=cue(s,name==='delivery'?'meal delivered':'courier handoff')
    const seconds=pair(s,robots.length?'courier':'runner','chief',at)
    assert.ok(seconds>=1.45 && seconds<=1.64)
    assert.equal(s.read('received',at+.34),1)
    assert.equal(s.read('package',at+.34),0)
    pair(s,'seller','buyer',cue(s,'cash')+1.54)
  }
  for(const name of ['homecoming','award','flowers']){
    const s=stage(name)
    const at=cue(s,name)+3.61+1.55
    pair(s,'chief','mate',at)
    assert.ok(s.read('gift',at)>0 && s.read('kept',at)>0)
  }
  for(const winner of [1,-1]){
    const s=stage('exhibition',{}, {choose:xs=>xs[0]===-1?winner:xs[0]})
    const [giver,taker]=winner>0?['mate','chief']:['chief','mate']
    const at=s.cast[giver].pieces.find(p=>p.action==='handoff').at
    pair(s,giver,taker,at+1.55)
  }
  const s=stage('short',{}, {market:'refusal'})
  assert.equal(s.cast.buyer.pieces.some(p=>p.action==='receive'),false)
  assert.equal(s.cast.chief.pose(cue(s,'part collected')-.2).action,'handoff')
})

test('a fire brings real responders, or spreads before going out, then the same engineer repairs and tests',()=>{
  for(const [helper,nozzle] of [['robot','rescue'],['engineer','chief'],['partner','mate'],['engineer',undefined]]) {
    const s=stage('fire',{}, {helper,fault:nozzle?'smoke':'flame'})
    assert.equal(s.nozzle,nozzle)
    const start=cue(s,'ignition'),end=cue(s,'contained')
    assert.ok(cue(s,'diagnostic')<start && start<end && end<cue(s,'repair') && cue(s,'repair')<cue(s,'ignition test'))
    assert.equal(s.read('fire',start+2),1)
    assert.equal(s.read('fire',end),0)
    assert.ok(s.read('smoke',end)>0)
    assert.equal(s.cast.chief.pose(cue(s,'repair')+1).action,'repair')
    if(nozzle) {
      const t=cue(s,'foam')+1
      assert.equal(s.cast[nozzle].pose(t).action,'spray')
      assert.ok(s.read('foam',t)>0 && s.read('fire',t)>0)
    } else {
      assert.ok(s.read('spread',start+5)>0)
      assert.equal(s.read('foam',start+5),0)
    }
  }
})

test('cargo crosses the open ramp before a seal, inspection or impound',()=>{
  for(const name of cargoJobs) {
    const s=stage(name),closed=cue(s,'sealed')
    const path=s.cast.chief
    let inside=false
    for(const p of path.pieces)if(p.y>.55) {
      inside=true
      assert.equal(s.read('open',p.at),1)
      assert.ok(p.end<=closed)
    }
    assert.ok(inside)
    assert.equal(s.read('open',closed+2.1),0)
    if(['impound','arrest','stowaway','quarantine'].includes(name)) {
      assert.ok(cue(s,'manifest check')<cue(s,'detained') && cue(s,'detained')<cue(s,'impounded'))
      assert.equal(s.read('transfer',closed),1)
    }
  }
})

test('casting honours empty piers, different species and explicit lists with stable seeds',()=>{
  assert.deepEqual(workers({...crew,species:[]},'bow'),[])
  const custom={...crew,scenes:{port:[],bow:['lunch','cup']}}
  assert.deepEqual(workers(custom,'port'),[])
  const people=workers(custom,'bow')
  assert.notEqual(people.find(a=>a.id==='seller').species,people.find(a=>a.id==='buyer').species)
  assert.deepEqual(people,workers(custom,'bow'))
  const r=roster(custom,'bow')
  assert.deepEqual([0,1,2,3].map(i=>r.entry(i).name),['lunch','cup','lunch','cup'])
  assert.notEqual(r.entry(0).id,r.entry(2).id)
})

test('one continuous service road and a single very rare load for the entire stay',()=>{
  let count=0,seed
  for(let i=0;i<16384;i++)if(unusualLoad(i)){count++;seed=i}
  assert.ok(count>65 && count<194)
  for(const radius of [.08,.39,.84,1.68]) {
    const route=lanePlan(berths({radius}))
    for(const piece of route.pieces)for(const d of [piece.start,piece.end,piece.turn]) {
      const a=route.sample(d-.0001),b=route.sample(d+.0001)
      assert.ok(distance(a,b)<.0003)
      assert.ok(Math.cos(a.yaw-b.yaw)>.99999)
    }
    const move=dispatch({...crew,seed},route),loads=new Set()
    for(let i=0;i<1800;i+=4)for(const v of move(i))if(v.kind==='ladder')loads.add(v.id)
    assert.equal(loads.size,1)
    assert.deepEqual(dispatch({...crew,seed,robots:[]},route)(unusualLoad(seed).at),[])
  }
})

test('berthing preserves the installed lens, orientation and camera point',()=>{
  const camera=new T.PerspectiveCamera(92,16/9,.01,500)
  camera.zoom=1.27
  camera.updateProjectionMatrix()
  const optics=camera.projectionMatrix.clone()
  const mount={x:12,y:19,z:.03},pilot={x:11,y:19,heading:43}
  const rig=flightCamera(camera,true)
  const sample=progress=>rig.update(pilot,null,0,-.07,-90,0,9,1/30,false,.3,0,mount,progress,progress,-2.4)
  sample(0)
  const orientation=camera.quaternion.clone(),pos=camera.position.clone()
  for(const fraction of [.2,.7,1,.4,0]){
    sample(fraction)
    assert.ok(camera.position.equals(pos))
    assert.ok(camera.quaternion.equals(orientation))
    assert.ok(camera.projectionMatrix.equals(optics))
    assert.equal(camera.zoom,1.27)
  }
})

test('the counter reserves room for different body plans and keeps the buyer outside the customer footprint',async()=>{
  const {counterSeats}=await import('../client/space/hangar/pier.js')
  for(const species of ['ktlitan','ghost','arlenian']) {
    assert.deepEqual(counterSeats([{id:'chief',species}]),[6.76])
    assert.deepEqual(counterSeats([{id:'buyer',species}]),[5.16])
  }
  assert.deepEqual(counterSeats([{id:'chief',species:'human'},{id:'buyer',species:'osari'}]),[5.16,6.76])
  for(const name of stories){
    const cast={...crew,scenes:{starboard:[name]}}
    const job=roster(cast,'starboard').entry(0)
    const {cast:{buyer}}=direct(job,cast)
    for(let time=0;time<=buyer.at;time+=.2) {
      const {x,z}=buyer.pose(time)
      assert.ok(Math.hypot(x-8.84,z+7.59)>2,name+' at '+time)
    }
  }
})
