import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3,Quaternion} from 'three'
import {harbourPlan} from '../client/space/hangar/plan.js'
import {departures,stopPoint,runout,expressModel} from '../client/space/hangar/turnaround.js'
import {skidNeighbours,skidWatch,incidentPose} from '../client/space/hangar/skid-watch.js'
import {contactPair} from '../client/space/hangar/skid-contact.js'
import {solveSkid} from '../client/space/hangar/skid-dynamics.js'
import {skidEffects,fuelLeak} from '../client/space/hangar/skid-effects.js'
import {skidCrew} from '../client/space/hangar/skid-crew.js'

const config={seed:108551986,mode:'transit',at:0,limit:360,stay:[6,12],gap:[2,6]}
const crew={seed:948191408,faction:'independent',species:['human','ktlitan','osari'],robots:['tug']}
const plan=harbourPlan('orbital',config.seed,false,crew,config.limit)
function stations(map=plan){
  return [...skidNeighbours(map,config)].map(([slot,target])=>{
    const tt=departures(config,slot)
    const watch=skidWatch(slot,target,config,tt)
    const stop=stopPoint(slot,6.86)
    const at=i=>watch.incident(i).at
    return {slot,target,tt,watch,at,stop,turn(i){return watch.read(at(i))},
      pose(e,age){return incidentPose({...e,age},slot,target,stop,map.scale)}}
  })
}
const [center,port]=stations()
const near=(x,y,e=1e-6)=>assert.ok(Math.abs(x-y)<e,x+' vs '+y)
const m=(a,b)=>a.clone().sub(b).length()

test('only an assigned pair on an open transit apron can have a ground incident',()=>{
  for(const mode of ['parked','scheduled','autonomous']){
    assert.equal(skidNeighbours(plan,{...config,mode}).size,0)
  }
  assert.equal(skidNeighbours(plan,{...config,limit:59}).size,0)
  assert.equal(skidNeighbours(plan,undefined).size,0)
  assert.equal(skidNeighbours({...plan,ships:plan.ships.filter(s=>s!==port.target)},config).has(port.slot),false)
  for(const type of ['carrier','orbital']){
    const rows=stations(harbourPlan(type,config.seed,false,crew,360))
    assert.equal(rows.length,2)
    for(const {watch,tt,slot} of rows)for(let i=0;i<90;i++){
      const e=watch.incident(i)
      assert.ok(e.at-i*tt.total>32)
      assert.ok(e.at+e.leave+tt.flight<(i+1)*tt.total)
      assert.equal(tt(e.at).i,e.i)
      assert.equal(tt(e.at).outbound,false)
      assert.equal(expressModel(slot,e.i).startsWith('WespeScout'),slot.classicModel.startsWith('WespeScout'))
      near(tt(e.at+e.leave+.5).age,.5)
      assert.equal(tt(e.at+e.leave+.5).outbound,true)
      assert.equal(watch.read(e.at-40),undefined)
      assert.equal(watch.read(e.at+e.leave+tt.flight+.001),undefined)
    }
  }
})

test('the same landing can clear by centimetres or strike a real parked hull after a 10% speed change',()=>{
  const e=center.turn(6)
  const r=e.solve,first=r.sample(0),last=r.sample(20)
  assert.equal(r.impacts.length,0)
  near(m(first.b.p,last.b.p),0)
  const pair=contactPair('WespeScout',center.target.type)
  const gap=pair.query(last.a,last.b,1).gap
  assert.ok(gap>.45&&gap<.85,gap)
  assert.ok(last.a.v.length()<.04)
  assert.equal(r.tracks.slice(4).flat().length,0)
  const h=solveSkid(center.slot,center.target,{...e.initial,speed:e.initial.speed*1.1})
  const start=h.sample(0),finish=h.sample(20),j=h.impacts[0]
  assert.ok(j.j>30000&&j.lost>10000)
  assert.ok(h.clearance>.02)
  assert.ok(m(start.b.p,finish.b.p)>1)
  assert.ok(start.b.q.angleTo(finish.b.q)>.01)
  const after=h.sample(j.time+.04)
  assert.ok(after.b.v.dot(j.normal)<0)
  assert.ok(after.b.w.length()>.008)
  assert.ok(h.tracks.slice(4).some(tr=>tr.length>3))
  near(m(h.sample(j.time-.06).b.p,start.b.p),0)
  for(const k of h.impacts)assert.ok(k.lost>=-1e-6)
})

test('free fall, separate shoes, skipped skid marks, roll, rest and ignition are continuous',()=>{
  for(const [row,n] of [[center,5],[port,1]]){
    const e=row.turn(n),r=e.solve
    const {a}=r.sample(.25)
    near(a.v.y,-e.initial.sink-9.81*.25)
    near(a.v.x,e.initial.speed*Math.sin(e.initial.course))
    const tracks=r.tracks.slice(0,4)
    assert.ok(new Set(tracks.map(t=>t[0].t)).size>1)
    assert.ok(tracks.some(t=>t.some((p,i)=>i>0&&p.t-t[i-1].t>.04)))
    assert.ok(r.compression>.1&&r.compression<.74)
    assert.ok(r.impacts[0].time>r.touch)
    assert.ok(r.duration<8&&r.sample(10).a.v.length()<.04)
    for(const at of [-6.85,0,r.duration,e.leave,e.leave+7.65]){
      const left=row.pose(e,at-.0001),right=row.pose(e,at+.0001)
      for(const name of ['active','parked']){
        const l=left[name],h=right[name]
        assert.ok(Math.hypot(l.x-h.x,l.y-h.y,l.z-h.z)<.022)
        near(Math.sin(l.yaw),Math.sin(h.yaw),.001)
        near(l.gear,h.gear,.001)
      }
    }
    const normal=runout(row.stop,13.7,false,plan.scale,row.slot.lane)
    const approach=row.pose(e,-6.85).active
    near(approach.z,normal.z)
    near(approach.x,normal.x)
    // A wing up against a facade needs extra time to pull away before descent.
    const {first,ready,down}=e.service.tow
    assert.ok(ready>down&&ready<20)
    assert.ok(row.pose(e,e.leave+down).parked.y>row.pose(e,e.leave+first).parked.y+.5)
    const parked=row.pose(e,e.leave+ready).parked
    near(parked.x,row.target.x)
    near(parked.z,row.target.z-row.slot.z)
    near(parked.y,0)
  }
})

test('powered descent clears the third scout on the way in',()=>{
  const other=plan.ships.find(o=>o.type==='WespeScout'&&o.z<port.slot.z&&
    Math.hypot(o.x-port.slot.x,o.z-port.slot.z)<75)
  const pair=contactPair(port.target.type,other.type)
  const parked={p:new Vector3(other.x,6.86,other.z),q:new Quaternion().setFromAxisAngle(new Vector3(0,1,0),other.yaw)}
  for(const n of [0,1,2]){
    const e=port.turn(n)
    for(let t=-2;t<.6;t+=.04){
      const a=port.pose(e,t).active
      const p=new Vector3(0,6.86,0).applyQuaternion(a.q).add(new Vector3(a.x,a.y,a.z+port.slot.z))
      assert.equal(pair.query({p,q:a.q},parked,2.1),null)
    }
  }
})

test('four windows can seek across a collision, its effects and the response without replay history',()=>{
  const e=port.turn(1),hit=e.solve.impacts[0].time
  for(const rate of [24,60,120]){
    const lens=stations()[1]
    for(let t=-28;t<-7;t+=1/rate)lens.watch.read(e.at+t)
    const solve=lens.turn(1).solve
    assert.deepEqual(solve.sample(hit+.02),e.solve.sample(hit+.02))
    for(const [i,part] of solve.parts.entries()){
      const p=new Vector3(),q=new Quaternion(),a=new Vector3(),b=new Quaternion()
      part.sample(hit+.31,p,q)
      e.solve.parts[i].sample(hit+.31,a,b)
      assert.deepEqual([p,q],[a,b])
    }
  }
  const parent=new Group(),effects=skidEffects(parent,port.slot)
  const routes=[]
  const staff={scheduled(r){routes.push(r)},gathering(){}}
  skidCrew(staff,crew,port.slot,port.target,config,port.watch)
  function render(age){
    effects.update({...e,age})
    const snapshot=effects.root.children.map(m=>[m.name,m.visible,m.geometry?.drawRange.count])
    return [snapshot,routes.map(r=>r.sample({},e.at+age-port.slot.seed%93))]
  }
  const mid=render(hit+.055)
  assert.ok(mid[0].some(([n,b,k])=>n==='Hot filings'&&b&&k>600))
  assert.ok(render(9)[1].some(p=>p.action==='run'))
  render(-3)
  assert.equal(effects.root.visible,false)
  assert.deepEqual(render(hit+.055),mid)
  const tail=render(12)[0]
  assert.ok(tail.find(([n])=>n==='Shoe abrasion')[2]>0)
  assert.equal(render(e.leave-2)[0].find(([n])=>n==='Hot filings')[1],false)
  effects.dispose()
  assert.equal(parent.children.length,0)
})
