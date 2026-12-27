import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Matrix4,Vector3} from 'three'
import {withHulls} from './fixtures/hulls.js'
import {harbourPlan} from '../client/space/hangar/plan.js'
import {apronTraffic,carriage} from '../client/space/hangar/departures.js'
import {relative} from '../client/space/hangar/passengers.js'
import {createCrowd,crowdAnchor} from '../client/space/hangar/crowd.js'
import {porters,cabBreak} from '../client/space/hangar/porters.js'
import {footways} from '../client/space/hangar/footways.js'
import {roadside,pushCrate} from '../client/space/hangar/roadside.js'
import {skidAt} from '../client/space/hangar/spill-dynamics.js'
import {spillCratePose,spillStops} from '../client/space/hangar/spill-kit.js'

const {abs,sin,cos,PI,hypot}=Math
const crew={species:['human','kraylor','osari','ghost','ktlitan'],robots:['tug'],seed:3279208689,faction:'independent'}
const plan=harbourPlan('orbital',2552150947)
const close=(x,y,tol=2e-4)=>assert.ok(abs(x-y)<=tol,x+' vs '+y)
const near=(a,b,tol)=>{close(a.x,b.x,tol);close(a.y,b.y,tol);close(a.z,b.z,tol)}
const delta=(a,b)=>hypot(a.x-b.x,a.y-b.y,a.z-b.z)
const point=new Vector3(),m=new Matrix4()

function scene(t,one=true,volunteer=false,roster=crew){
  const calls=apronTraffic(plan,roster)
  const job=calls.incidents.find(j=>j.when>100)
  if(volunteer)job.volunteer=3571
  const traffic=one?{trains:[job.vehicle],incidents:[job]}:calls
  const root=new Group(),routes=[]
  const service=roadside({root,plan,traffic,crew:roster,staff:{scheduled:r=>routes.push(r)}})
  const batch=name=>root.getObjectByName('Roadside · '+name)
  function frame(age,density=Infinity){
    const clock=job.when+age
    calls.update(clock)
    service.update(clock,{sample:()=>density})
    return routes.map(route=>route.sample({},clock))
  }
  t.after(service.dispose)
  return {root,service,batch,frame,job,routes,calls}
}

test('truck poses follow whole graded carriages, with one instance per assigned vehicle',async t=>{
  const {root,calls,service,frame,batch}=scene(t,false)
  assert.equal(await service.ready,null)
  const trains=calls.trains.filter(q=>q.spills)
  assert.ok(trains.length>1)
  let grade=false
  for(let i=0;i<160;i++){
    frame(i*1.67,4)
    const far=batch('moving lorries'),nearby=batch('Hauler')
    assert.equal(far.count+nearby.count,trains.length)
    assert.ok(far.geometry.index.count/3<=200)
    let n=0
    for(const train of trains){
      if(train.fault&&train.faultAge>=0&&train.faultAge<30)continue
      const pose=carriage(plan.roads,train.run-train.cars[0].offset,5)
      far.getMatrixAt(n++,m)
      const e=m.elements
      const slide=train.fault?skidAt(train.faultAge,{}):{z:0,yaw:0}
      const a=cos(slide.yaw),b=sin(slide.yaw)
      near(point.setFromMatrixPosition(m),{x:pose.x+pose.s*slide.z,y:.067+pose.y,z:pose.z+pose.c*slide.z})
      close(e[0],pose.c*pose.cosine*a-pose.s*b)
      close(e[1],pose.sine*a)
      close(e[2],-pose.s*pose.cosine*a-pose.c*b)
      if(abs(e[1])>.001)grade=true
    }
    let draws=0
    root.traverseVisible(node=>{
      if(!node.isMesh)return
      if(node.isInstancedMesh)assert.ok(node.count<=node.instanceMatrix.count)
      draws++
    })
    assert.ok(draws<=12)
  }
  assert.ok(grade)
  frame(1.4,0)
  root.traverseVisible(node=>assert.ok(!node.isInstancedMesh))
})

test('packed lorries keep the bed, cases, braces and boarding hardware at the curb when seeking',t=>withHulls(async()=>{
  const {job,frame,batch,service}=scene(t)
  assert.ok(await service.ready)
  for(const age of [3.15,16.4,23.29,1.31,25.7,5.4,29.6,16.4,3.15]){
    frame(age,1.7)
    const truck=batch('Hauler'),cargo=batch('Freight'),shoes=batch('Pad')
    assert.equal(truck.count,1)
    assert.equal(cargo.count,3)
    assert.ok(truck.material.map&&cargo.material.normalMap)
    if(age>2&&age<14){
      truck.getMatrixAt(0,m)
      near(point.setFromMatrixPosition(m),relative(job.base,0,1,1))
    }
    for(let i=0;i<3;i++){
      const p=spillCratePose(i,age)
      cargo.getMatrixAt(i,m)
      near(point.setFromMatrixPosition(m),relative(job.base,p.x,p.z,p.y))
    }
    if(age===16.4){
      assert.equal(shoes.count,2)
      for(let i=0;i<2;i++){
        shoes.getMatrixAt(i,m)
        near(point.setFromMatrixPosition(m),relative(job.base,i?2.274:-2.32,1.693))
      }
    }else assert.equal(shoes.count,0)
    assert.equal(batch('escape hatches').visible,age===3.15||age===29.6)
  }
  frame(30.2,1.7)
  assert.equal(batch('moving lorries').count,1)
  assert.equal(batch('Hauler').count,0)
}))

test('the volunteer uses the third route without duplicating a worker or dropping a rotating grip',t=>{
  const {routes,job,frame}=scene(t,true,true)
  assert.equal(routes.length,2)
  assert.equal(frame(23.9).filter(Boolean).length,2)
  for(const [index,stop] of spillStops.entries()){
    const person={species:'osari',seed:3571,faction:'usn',from:'run',blend:.25,fromTime:18}
    for(const elapsed of [-.8,-.32,0,.34,.67,.85,1.14,3,4.35,0]){
      const age=stop.start+elapsed
      assert.equal(pushCrate(job,index,age,person),person)
      assert.equal(person.seed,3571)
      assert.equal(person.species,'osari')
      assert.equal(person.faction,'usn')
      assert.equal(person.from,null)
      assert.equal(person.blend,1)
      const p=spillCratePose(index,age)
      if(elapsed===-.8||elapsed===4.35){
        near(person,relative(job.base,p.x,p.z+.8))
        close(person.yaw,job.base.yaw+PI)
      }
      if(elapsed<0)continue
      const center=relative(job.base,p.x,p.z,p.y,p.yaw)
      for(const key of ['left','right']){
        const hand=crowdAnchor(person,key)
        near(hand,relative(center,key==='right'?.241:-.241,.377))
      }
    }
  }
})

test('real taxi porters can cross the shoulder and return without walking through the driver or technician',()=>{
  const traffic=apronTraffic(plan,crew)
  const roster=porters(plan,crew,traffic,footways(plan))
  let visits=0
  for(const record of roster){
    if(!record.relief.length)continue
    const worker=cabBreak(record,crew)
    for(const {job} of record.relief){
      const routes=[]
      const team=roadside({root:new Group(),plan,crew,
        traffic:{trains:[job.vehicle],incidents:[job]},staff:{scheduled:r=>routes.push(r)}})
      try {
        const people=[{},{}]
        assert.equal(routes.length,2)
        visits++
        let previous
        for(let i=0;i<40*20;i++){
          const time=job.when+i/20
          const porter=worker.sample(time)
          for(let j=0;j<2;j++){
            const other=routes[j].sample(people[j],time)
            if(other)assert.ok(delta(porter,other)>1,'crossing at '+i/20)
          }
          if(previous)assert.ok(delta(porter,previous)<.16,'volunteer jumped at '+i/20)
          previous={x:porter.x,y:porter.y,z:porter.z}
        }
      }finally{team.dispose()}
    }
  }
  assert.ok(visits>0)
})

test('station crews, cab escape, fork handoffs and boarding steps play continuously',t=>{
  const {routes,job}=scene(t)
  const previous=[],actors=[{},{},{}]
  const cues=new Set()
  let deployed=0,sill=0
  for(let n=-840;n<2640;n++){
    const age=n/48,active=[]
    for(const [i,r] of routes.entries()){
      const p=r.sample(actors[i],job.when+age)
      if(!p){
        assert.equal(i,1)
        assert.ok(age<2.24||age>=29.94)
        previous[i]=null
        continue
      }
      const last=previous[i]
      if(last){
        assert.ok(delta(p,last)<.084,'jump by '+i+' at '+age)
        assert.ok(abs(Math.atan2(sin(p.yaw-last.yaw),cos(p.yaw-last.yaw)))<.275)
      }
      for(const q of active)assert.ok(delta(p,q)>1.17,'overlap at '+age)
      active.push(p)
      previous[i]={...p}
      cues.add(p.action)
      if(i===1&&p.feet){
        const f=p.feet
        if(f[3]===.24)deployed++
        if(f[1]===.5)sill++
        assert.ok([0,.24,.5,.608].some(y=>abs(y-f[1])<1e-7||abs(y-f[3])<1e-7))
      }
    }
  }
  assert.ok(deployed>9&&sill>6)
  for(const act of ['scan','guide','point','diag','stoop','push','relief','wave','applaud'])assert.ok(cues.has(act))
})

test('Ktlitan responders tuck their legs clear of fallen freight, including during retreat',t=>{
  const {job,routes}=scene(t,true,false,{...crew,species:['ktlitan']})
  const actors=[{},{},{}],crowd=createCrowd({capacity:3})
  t.after(crowd.dispose)
  for(let frame=0;frame<=27*20;frame++){
    const age=frame/20+1.5
    for(const [i,route] of routes.entries()){
      const actor=route.sample(actors[i],job.when+age)
      if(actor)crowd.add(actor)
    }
    crowd.finish()
    const cargo=spillStops.map((_,i)=>{
      const p=spillCratePose(i,age)
      const center=relative(job.base,p.x,p.z,p.y,p.yaw)
      return {...center,c:cos(center.yaw),s:sin(center.yaw)}
    })
    for(const node of crowd.root.children){
      if(node.name==='Contact shadows')continue
      const v=node.geometry.attributes.position
      for(let i=0;i<node.count;i++){
        node.getMatrixAt(i,m)
        for(let k=0;k<v.count;k++){
          point.fromBufferAttribute(v,k).applyMatrix4(m)
          for(const b of cargo){
            if(abs(point.y-b.y)>.274)continue
            const dx=point.x-b.x,dz=point.z-b.z
            if(abs(dx*b.c-dz*b.s)<.339&&abs(dx*b.s+dz*b.c)<.304)assert.fail(node.name+' at '+age)
          }
        }
      }
    }
  }
})

test('an empty dispatch makes no draws and disposal is repeatable',t=>{
  const root=new Group()
  const empty=roadside({root,plan,traffic:{trains:[],incidents:[]},crew})
  empty.update(2)
  root.traverse(node=>assert.ok(!node.isMesh))
  empty.dispose()
  const {root:lane,service,frame}=scene(t)
  frame(12.5)
  const pending=new Set()
  lane.traverse(node=>{
    if(node.isInstancedMesh){
      pending.add(node)
      node.addEventListener('dispose',()=>pending.delete(node))
    }
  })
  service.dispose()
  service.dispose()
  service.update(1)
  assert.equal(pending.size,0)
  assert.equal(lane.children.length,0)
})
