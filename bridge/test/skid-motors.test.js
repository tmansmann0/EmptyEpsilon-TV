import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {withHulls} from './fixtures/hulls.js'
import {harbourPlan} from '../client/space/hangar/plan.js'
import {departures} from '../client/space/hangar/turnaround.js'
import {skidNeighbours,skidWatch} from '../client/space/hangar/skid-watch.js'
import {solveSkid} from '../client/space/hangar/skid-dynamics.js'
import {crossingPlan,axleSpecs,tractorHeight} from '../client/space/hangar/skid-traffic.js'
import {skidMotors} from '../client/space/hangar/skid-motors.js'

const config={seed:108551986,mode:'transit',at:0,limit:360,stay:[6,12],gap:[2,6]}
const crew={seed:948191408,faction:'independent',species:['human','ktlitan','osari'],robots:['tug']}
const plan=harbourPlan('orbital',config.seed,false,crew,config.limit)
const fixtures=new Map(),clear=29
function event(lane,mode='convoy',round=0){
  const id=lane+mode+round
  if(fixtures.has(id))return fixtures.get(id)
  const [slot,target]=[...skidNeighbours(plan,config)].find(([ship])=>ship.lane===lane)
  const watch=skidWatch(slot,target,config,departures(config,slot))
  const {key,initial}=watch.incident(round)
  // Recorded convoy impacts. Pin the incoming load, speed and failed
  // system so a new random flight mix cannot turn a rollover test into
  // a clear pass (or exercise one crane instead of the pair).
  if(lane===0&&mode==='convoy'){
    if(round===0)Object.assign(initial,{thruster:0,mass:127749.92748694494,speed:77.19798257602378})
    if(round===15)Object.assign(initial,{thruster:0,mass:121542.10662962869,speed:80.11158851189539})
  }
  initial.crossing=crossingPlan(slot,key,mode)
  const solve=solveSkid(slot,target,initial)
  const row={slot,solve,roadClear:clear,leave:clear+41}
  fixtures.set(id,row)
  return row
}
const hub=(matrix)=>new T.Vector3(0,tractorHeight,0).applyMatrix4(matrix)
const matrix=(mesh,i=0)=>{
  const m=new T.Matrix4()
  mesh.getMatrixAt(i,m)
  return m
}
const near=(a,b,tol=2e-5)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b)
function matches(actual,expected){
  for(let i=0;i<16;i++)near(actual.elements[i],expected.elements[i])
}
async function scene(e,fn){
  const parent=new T.Group()
  const renderer=skidMotors(parent,e.slot)
  const {root}=renderer
  const show=age=>renderer.update({...e,age})
  try{
    show(-6.85)
    const [fleet]=await renderer.ready
    assert.equal(root.position.x,e.slot.x)
    assert.equal(root.position.z,e.slot.z)
    await fn({root,renderer,show,fleet,traffic:e.solve.traffic,
      cab:root.getObjectByName('Service traffic tractor'),
      wheels:root.getObjectByName('Service traffic axle'),
      fx:root.getObjectByName('Tractor lamps and salvage beams').geometry})
  }finally{
    renderer.dispose()
    renderer.dispose()
    assert.equal(parent.children.length,0)
  }
}

test('both axes of real GLB service traffic use the solved centre, attitude and signed wheel odometer',async()=>{
  await withHulls(async()=>{
    for(const lane of [0,2])await scene(event(lane),({show,cab,wheels,fleet,traffic})=>{
      assert.equal(cab.geometry,fleet.getObjectByName('tractor').geometry)
      assert.equal(wheels.geometry,fleet.getObjectByName('axle').geometry)
      assert.equal(fleet.parent,null)
      for(const t of [-2.6,-1.28,0,.92,2.917,3.52,4.024,15.2,clear]){
        show(t)
        assert.equal(cab.count,2)
        assert.equal(wheels.count,4)
        for(const [i,c] of traffic.cars.entries()){
          const {p,q,distance}=c.sample(t)
          const base=new T.Matrix4().makeRotationFromQuaternion(q).setPosition(p)
            .multiply(new T.Matrix4().makeTranslation(0,-tractorHeight,0))
          matches(matrix(cab,i),base)
          for(const [j,[x,r]] of axleSpecs.entries()){
            const axle=base.clone().multiply(new T.Matrix4().makeTranslation(x,r,0))
              .multiply(new T.Matrix4().makeRotationZ(-distance/r))
              .scale(new T.Vector3(r,r,1.197))
            matches(matrix(wheels,2*i+j),axle)
          }
        }
      }
    })
  })
})

test('a damaged tractor clears the wing sideways before flight and lands upright on its original platform',async()=>{
  await withHulls(()=>scene(event(0),({root,show,cab,traffic,fx})=>{
    const {out}=traffic.shift,car=traffic.cars[0]
    const stopped=car.sample(clear)
    assert.ok(stopped.q.angleTo(car.sample(-3).q)>.5)
    const bot=root.getObjectByName('Fork inspector')
    const at=t=>{show(clear+t);return hub(matrix(cab))}
    near(at(-.04).distanceTo(stopped.p),0)
    assert.equal(bot.visible,false)
    near(at(5.91).distanceTo(stopped.p),0)
    const pulled=at(8.41)
    assert.ok(pulled.clone().sub(stopped.p).dot(out)>3)
    assert.ok(pulled.y-stopped.p.y<.13)
    const lifted=at(11.05)
    assert.ok(lifted.y>4.5)
    assert.ok(bot.visible)
    const nozzle=bot.getObjectByName('Emitter').position.clone().multiply(bot.scale)
      .applyQuaternion(bot.quaternion).add(bot.position)
    let gap=Infinity
    const pt=new T.Vector3(),attr=fx.attributes.position
    for(let i=0;i<fx.drawRange.count;i++){
      pt.fromBufferAttribute(attr,fx.index.getX(i))
      gap=Math.min(gap,pt.distanceTo(nozzle))
    }
    near(gap,.03)
    const returned=at(18.57)
    near(returned.distanceTo(car.start),0)
    assert.ok(new T.Vector3(0,1,0).transformDirection(matrix(cab)).y>.999)
    const first=matrix(cab)
    at(20.25)
    at(.27)
    at(18.57)
    matches(matrix(cab),first)
    at(23.83)
    assert.equal(bot.visible,false)
    assert.equal(cab.visible,false)
    at(24)
    assert.equal(root.visible,false)
  }))
})

test('undamaged trucks reverse without a tow, with grounded tyres and a continuous elevator ride',async()=>{
  await withHulls(()=>scene(event(2),({root,show,cab,wheels,traffic,renderer})=>{
    assert.equal(traffic.hits.length,0)
    assert.equal(root.getObjectByName('Fork inspector'),undefined)
    const at=t=>{show(t);return hub(matrix(cab))}
    const start=at(-2.6),half=at(-4.36)
    near(start.y-half.y,3.49/2)
    near(start.x,half.x)
    near(start.z,half.z)
    const stop=at(clear)
    const before=matrix(wheels)
    const mid=at(clear+5.3),after=matrix(wheels)
    assert.ok(mid.distanceTo(start)>2&&mid.distanceTo(stop)>2)
    near(mid.y,start.y,.002)
    assert.notDeepEqual(before.elements.slice(0,3),after.elements.slice(0,3))
    near(at(clear+15).distanceTo(start),0)
    const late=at(clear+21.035)
    near(late.y,half.y)
    renderer.update()
    assert.equal(root.visible,false)
    renderer.update({solve:{},age:1})
    assert.equal(root.visible,false)
    renderer.update({solve:event(2).solve,age:3.67})
    assert.equal(root.visible,true)
    at(1)
    assert.equal(root.visible,true)
  }))
})

test('single-vehicle headless fallback seeks without retaining an old shift or corrupting the solver',async()=>{
  const e=event(2,'solo')
  await scene(e,({show,cab,wheels,renderer,traffic,fx})=>{
    const before=traffic.cars[0].sample(0)
    for(const t of [11,-2.2,0,4.3,clear+13,3.12]){
      show(t)
      assert.equal(cab.count,1)
      assert.equal(wheels.count,2)
      assert.ok(fx.drawRange.count>0)
    }
    assert.deepEqual(traffic.cars[0].sample(0),before)
    renderer.update({...event(0),age:2})
    assert.equal(cab.count,2)
    show(2)
    assert.equal(cab.count,1)
  })
})

test('the permanent motor pool clears the front roller, the fork locker and the overhead opening independently',async()=>{
  await withHulls(()=>scene(event(0),({root,renderer,show})=>{
    const bay=root.parent.getObjectByName('Apron motor pool')
    assert.ok(bay.visible)
    bay.updateMatrixWorld(true)
    const pos=bay.children[0].geometry.attributes.position
    const closed=pos.array.slice()
    assert.ok(closed.every(Number.isFinite))
    function blocked(from,dir,far){
      const p=new T.Vector3(...from).applyMatrix4(bay.matrixWorld)
      const d=new T.Vector3(...dir).transformDirection(bay.matrixWorld)
      return new T.Raycaster(p,d,0,far).intersectObject(bay).length>0
    }
    const gate=()=>blocked([-16.4,2.77,.14],[-1,0,0],1.5)
    const rack=()=>blocked([-20.9,1.93,-5.71],[0,0,1],1.96)
    const roof=()=>blocked([-20.9,5.46,.23],[0,-1,0],2.21)
    assert.ok(gate()&&rack()&&roof())
    show(-2.6)
    assert.ok(!gate()&&rack()&&roof())
    show(6)
    assert.ok(gate()&&rack()&&roof())
    show(clear+1.5)
    assert.ok(!rack()&&roof())
    show(clear+15.3)
    assert.ok(!gate()&&rack()&&!roof())
    show(clear+21.4)
    assert.ok(gate()&&!rack())
    show(clear+23.9)
    assert.deepEqual(pos.array,closed)
    show(clear+16.3)
    renderer.update(undefined)
    assert.ok(bay.visible&&!root.visible)
    assert.deepEqual(pos.array,closed)
  }))
})

test('two hoists separate their loads, clear the displaced wing and return through the roof in order',async()=>{
  await withHulls(()=>scene(event(0,'convoy',15),({root,show,cab,traffic})=>{
    const bots=root.getObjectsByProperty('name','Fork inspector')
    assert.equal(bots.length,2)
    const {out,origin}=traffic.shift
    let minimum=Infinity
    for(let frame=0;frame<=226;frame++){
      const r=5+frame/15
      show(clear+r)
      const a=hub(matrix(cab)),b=hub(matrix(cab,1))
      minimum=Math.min(minimum,a.distanceTo(b))
      if(r>9.2&&r<10.6){
        assert.ok(a.clone().sub(origin).dot(out)>10&&b.clone().sub(origin).dot(out)>10)
      }
      if(r>16.57){
        near(a.clone().sub(origin).dot(out),0)
        near(b.clone().sub(origin).dot(out),0)
      }
      if(r>18.56&&r<19.1){
        near(a.distanceTo(traffic.cars[0].start),0)
        near(b.distanceTo(traffic.cars[1].start),0)
      }
    }
    assert.ok(minimum>4.9,'overlapping vehicle transfers')
  }))
})
