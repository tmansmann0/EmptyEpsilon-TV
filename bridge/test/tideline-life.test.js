import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createTidelineLife,tidelineClock,tidelineStop } from '../client/space/hangar/tideline-life.js'
import { createTerminalBlock } from '../client/space/hangar/terminal-block.js'
import { harbourPlan } from '../client/space/hangar/plan.js'
import { seedOf } from '../client/hangar-traffic.js'
import { crowdAnchor } from '../client/space/hangar/crowd.js'

const species=['human','skandar','arlenian','ghost','kraylor','exuari','osari','ktlitan']
const crew={seed:173,faction:'independent',species}
const site={seed:8967153,type:'hotel',face:{x:0,z:0,yaw:0}}
const close=(x,y,e=.0001)=>assert.ok(Math.abs(x-y)<e,x+' versus '+y)

function venue(plan={ships:[site]},cast=crew) {
  const routes=[]
  const staff={scheduled(route){routes.push({route,actor:{}})}}
  const event=createTidelineLife({plan,staff,crew:cast})
  const key=seedOf('tideline',cast.seed,site.seed)
  function play(t,eye) {
    event.update(t,eye)
    for(const p of routes)p.visible=!!p.route.sample(p.actor,t)
  }
  function actor(role){
    const id=seedOf(key,role)
    return routes.find(p=>p.visible&&p.actor.seed===id)?.actor
  }
  return {...event,play,actor,key,routes}
}

test('a guest and rolling case clear the actual landing gates and ride on the lift floor',()=>{
  const hotel=createTerminalBlock(site)
  const van=hotel.root.getObjectByName('Passenger lift')
  const leaves=hotel.root.getObjectByName('Landing gates')
  const {rate,offset}=tidelineClock(site)
  const venueA=venue()
  const m=new T.Matrix4()
  const stops=new Set()
  let moving=0
  for(let j=0;j<960;j++){
    const t=(j/10)/rate-offset
    hotel.update(t+site.seed%218)
    venueA.play(t)
    const guest=venueA.actor('traveller')
    if(Math.abs(guest.z+3.927)<.36){
      const upper=guest.y>2
      leaves.getMatrixAt(upper?3:1,m)
      const opening=m.elements[12]-1.174
      assert.ok(opening>.8,'landing gate clips the traveller or 43 cm bag')
      stops.add(upper)
    }
    if(guest.z<-4.15){
      close(guest.y,van.position.y+.034)
      if(guest.y>.08&&guest.y<4.59)moving++
    }
  }
  assert.equal(stops.size,2)
  assert.ok(moving>70)
  hotel.dispose()
  venueA.dispose()
})

test('alternative reunions, the runaway lantern and the market handoff are seekable',()=>{
  const v=venue()
  const {rate,offset}=tidelineClock(site)
  const actions=new Set()
  for(let j=0;j<3;j++){
    v.play((96*j+26.5)/rate-offset)
    actions.add(v.actor('traveller').action)
    v.play((96*j+33)/rate-offset)
    const a=v.actor('traveller'),b=v.actor('waiting partner')
    assert.equal(a.action,'hug')
    assert.equal(b.action,'hug')
    close(Math.abs(a.x-b.x),.448)
    close(a.y,4.6)
  }
  assert.deepEqual([...actions].sort(),['dance','kneel','laugh'])
  const event=(3-v.key%3)%3*64-v.key%211
  v.play(event+24.13)
  const giver=v.actor('street performer')
  assert.equal(giver.action,'stoop')
  assert.equal(v.actor('regular').action,'laugh')
  const hand=crowdAnchor(giver)
  close(hand.y,.407)
  const market=46-v.key%179
  v.play(market)
  const p=crowdAnchor(v.actor('market stall'))
  const q=crowdAnchor(v.actor('game challenger'))
  assert.ok(p.distanceTo(q)<.03,'takeaway must transfer hand-to-hand')
  const sample=()=>{
    const [props,lights]=v.root.children
    return [structuredClone(v.routes.map(p=>p.actor)),
      props.instanceMatrix.array.slice(0,props.count*16),
      lights.geometry.attributes.position.array.slice(0,lights.geometry.attributes.position.updateRanges[0].count)]
  }
  const shot=sample()
  v.play(-121.44)
  v.play(763.913)
  v.play(market)
  assert.deepEqual(sample(),shot)
  v.dispose()
})

test('courier arrival marks stay uncovered throughout the show and the snack queue',()=>{
  const v=venue(),{meal,watch}=tidelineStop(site)
  let nearestMeal=Infinity,nearestShow=Infinity
  for(let i=0;i<624;i++){
    v.play(i*.37)
    for(const {actor:p} of v.routes){
      if(p.y>.3)continue
      nearestMeal=Math.min(nearestMeal,Math.hypot(meal.x-p.x,meal.z-p.z))
      nearestShow=Math.min(nearestShow,Math.hypot(watch.x-p.x,watch.z-p.z))
      assert.ok(p.z<=0||Math.abs(p.x)>15.5,'walked into the concourse wall')
    }
  }
  assert.ok(nearestMeal>.95)
  assert.ok(nearestShow>1.36)
  v.dispose()
})

test('three Tidelines share two prop draws with the same crew filters and lens as the flight line',()=>{
  for(const style of ['orbital','carrier']){
    const plan=harbourPlan(style,73)
    const count=plan.ships.filter(s=>s.type==='hotel').length
    const v=venue(plan,{...crew,species:['ktlitan']})
    assert.equal(count,3)
    assert.equal(v.routes.length,22*count)
    assert.equal(v.root.children.length,2)
    const [props,lights]=v.root.children
    const {index,attributes}=lights.geometry
    for(const seconds of [0,.315,6.74,24.23,43.118,85.367,291.711,5219.813]){
      v.play(seconds)
      for(const {actor,visible} of v.routes) {
        assert.equal(visible,true)
        assert.equal(actor.species,'ktlitan')
        assert.equal(actor.faction,crew.faction)
        assert.ok([actor.x,actor.y,actor.z,actor.yaw,actor.time].every(Number.isFinite))
        assert.notEqual(actor.action,'perch')
      }
      const draws=lights.geometry.drawRange.count
      const points=attributes.position.updateRanges[0].count/3
      assert.ok(draws<=index.count&&points<=attributes.position.count)
      assert.ok(props.count<=props.instanceMatrix.count)
      assert.ok(index.array.subarray(0,draws).every(i=>i<points))
      assert.ok(attributes.position.array.subarray(0,points*3).every(Number.isFinite))
      assert.ok(props.instanceMatrix.array.subarray(0,props.count*16).every(Number.isFinite))
      assert.ok((props.count*props.geometry.index.count+draws)/3<9000)
    }
    v.play(222,{sample(){return 0}})
    assert.ok(v.routes.every(p=>!p.visible))
    assert.ok(v.root.children.every(p=>!p.visible))
    v.play(222)
    v.dispose()
    assert.ok(v.routes.every(p=>p.route.sample(p.actor,222)===false))
  }
  const empty=venue(undefined,{...crew,species:[]})
  empty.play(4.1)
  assert.equal(empty.routes.length,0)
  assert.ok(empty.root.children.every(p=>!p.visible))
  empty.dispose()
})
test('wide guests have a clear path between the steps, counter stools and show',()=>{
  const v=venue(undefined,{...crew,species:['ktlitan']})
  let min=Infinity
  for(let i=0;i<440;i++){
    v.play(i*.493)
    const {routes}=v
    for(let j=0;j<routes.length;j++){
      const p=routes[j].actor
      for(let k=0;k<j;k++){
        const q=routes[k].actor
        if(Math.abs(q.y-p.y)<1.1)min=Math.min(min,Math.hypot(q.x-p.x,q.z-p.z))
      }
    }
  }
  assert.ok(min>1.33,'wide guests crowded to '+min+' m')
  const {rate,offset}=tidelineClock(site)
  v.play(38/rate-offset)
  const guest=v.actor('traveller')
  const seat=crowdAnchor(guest,'hip')
  const [cases]=v.root.children,m=new T.Matrix4()
  cases.getMatrixAt(0,m)
  const rack=new T.Vector3().setFromMatrixPosition(m)
  close(rack.y,seat.y+.167)
  close(Math.hypot(rack.x-seat.x,rack.z-seat.z),.498)
  v.dispose()
})
