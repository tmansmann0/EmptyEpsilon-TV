import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createVisitorGoals} from '../client/space/hangar/visitor-goals.js'
import {createTerminalBlock} from '../client/space/hangar/terminal-block.js'
import {localPoint} from '../client/space/hangar/footways.js'
import {harbourPlan} from '../client/space/hangar/plan.js'
import {crowdAnchor} from '../client/space/hangar/crowd.js'
import {closeActor} from '../client/space/hangar/apron-detail.js'

// Open Berth, Orbital, Transit, Mixed, scenario seed 1219.
const crew={faction:'independent',seed:948191408,
  species:['human','arlenian','exuari','skandar','ghost','ktlitan','osari','kraylor']}
const plan=harbourPlan('orbital',108551986)
const sites=plan.ships.filter(s=>s.type==='control')
const near=(a,b,e=.00001)=>assert.ok(Math.abs(a-b)<e,a+' versus '+b)
const visit=(group,i)=>group.read(i*group.period-group.offset+.01)
const cue=(day,name)=>day.epoch+day.events.find(e=>e.name===name).at

function venue(t,ships=[sites[0]],species=crew.species){
  const routes=[]
  const staff={scheduled(route){routes.push({route,person:{}})}}
  const v=createVisitorGoals({plan:{ships},staff,crew:{...crew,species}})
  t.after(v.dispose)
  function play(time,eye){
    v.update(time,eye)
    for(const r of routes)r.active=!!r.route.sample(r.person,time)
  }
  return {...v,routes,play}
}

test('the visitor rides the control lift and walks only through open gates on both landings',t=>{
  const v=venue(t,sites,['ktlitan'])
  const matrix=new T.Matrix4()
  for(const g of v.groups.filter(q=>q.kind==='gallery')){
    const {slot}=g
    const block=createTerminalBlock({kind:'control',seed:slot.seed})
    const lift=block.root.getObjectByName('Passenger lift')
    const gates=block.root.getObjectByName('Landing gates')
    const crossings=new Set()
    let last,riding=0
    for(let j=0;j<=g.period*10;j++){
      const time=j/10
      block.update(time+slot.seed%218)
      v.update(time)
      const p=localPoint(slot.face,g.cast[0])
      if(last)assert.ok(Math.hypot(last.x-p.x,last.z-p.z,last.y-p.y)<.281)
      if(Math.abs(p.z+3.927)<.91){
        const upstairs=p.y>2
        gates.getMatrixAt(upstairs?3:1,matrix)
        assert.ok(matrix.elements[12]-1.174>1.08)
        crossings.add([upstairs,p.z>last.z].join(' '))
      }
      if(p.z< -4.15){
        near(p.y,lift.position.y+.034)
        if(p.y>.1&&p.y<4.57)riding++
      }
      last=p
    }
    assert.equal(crossings.size,4)
    assert.ok(riding>80)
    block.dispose()
  }
})

test('missed friends remember a solo picture, take directions and meet at the corrected display',t=>{
  const v=venue(t),[g]=v.groups
  const seen=new Set()
  for(let i=-12;i<30;i+=2){
    const first=visit(g,i),next=visit(g,i+1)
    assert.equal(next.memory.met,first.met)
    assert.equal(next.memory.picture,first.picture)
    assert.equal(next.board,first.board)
    assert.ok(next.met&&!next.wrong)
    seen.add(first.wrong?first.met?'found':'missed':'direct')
    if(first.wrong){
      v.play(cue(first,'ask directions')+4)
      const [guest,,helper]=g.cast
      assert.equal(helper.action,'point')
      assert.ok(Math.abs(localPoint(g.slot.face,guest).x+20.754)<.01)
    }
    if(!first.met){
      v.play(cue(first,'solo'))
      assert.equal(g.cast[0].action,'selfie')
      assert.ok(Math.abs(g.cast[0].x-g.cast[1].x)>25)
      v.play(cue(next,'remember empty frame')+1)
      assert.equal(g.cast[0].action,'show')
      v.play(cue(next,'portrait'))
      const [guest,friend]=g.cast
      assert.equal(guest.action,'camera')
      const p=localPoint(g.slot.face,guest),q=localPoint(g.slot.face,friend)
      near((p.x+q.x)/2,first.board)
      near(q.x-p.x,2.46)
      near(p.y,4.6)
      near(p.yaw,Math.PI/2)
    }
  }
  assert.deepEqual(seen,new Set(['found','missed','direct']))
})

test('the folding guide lands on the correct hand, including after a refusal at a rotated kiosk',t=>{
  const v=venue(t,[sites[1]])
  const g=v.groups.find(g=>g.kind==='wayfinder')
  const props=v.root.children[0],m=new T.Matrix4(),seen=new Set()
  function bird(){
    // A photo slate can precede the guide in the shared prop batch.
    for(let i=0;i<props.count;i++){
      props.getMatrixAt(i,m)
      if(Math.abs(m.getMaxScaleOnAxis()-.323)<.0001)return new T.Vector3().setFromMatrixPosition(m)
    }
    assert.fail('Missing winged guide')
  }
  for(let i=-5;i<26;i++){
    const d=visit(g,i)
    assert.equal(d.knows,visit(g,i-1).help)
    const perches=d.flight.filter(f=>f.hand!=null)
    assert.deepEqual(perches.map(p=>p.hand),d.help?[1,1,1,1,0,0]:[2,2])
    for(let j=0;j<perches.length;j+=2){
      const f=perches[j],time=d.epoch+f.at+.19
      v.play(time)
      const contact=g.cast[f.hand],p=crowdAnchor(contact)
      assert.ok(['receive','handoff'].includes(contact.action))
      p.y+=.113
      assert.ok(p.distanceTo(bird())<.0002)
      const at=d.epoch+f.at
      v.play(at-.001)
      const prev=bird()
      v.play(at+.001)
      assert.ok(prev.distanceTo(bird())<.002)
    }
    for(const e of d.events)seen.add(e.name)
  }
  for(const e of ['wrong boarding pass','follow lens','short cut','recognise regular',
    'compare passes','recall to kiosk','escort'])assert.ok(seen.has(e),e)
})

test('demonstration, response, reaction, coaching and the choice to join agree with the routine',t=>{
  const v=venue(t),g=v.groups.find(g=>g.kind==='steps')
  const outcomes=new Set(),scores=new Set()
  for(let n=0;n<36;n++){
    const d=visit(g,n)
    assert.equal(d.prior,visit(g,n-1).score)
    assert.equal(d.score,d.routine.filter(r=>r.reply===r.cue).length)
    for(const step of d.routine){
      v.play(d.epoch+step.start+1)
      assert.equal(g.cast[d.lead].action,step.cue)
      v.play(d.epoch+step.copy+1)
      assert.equal(g.cast[1-d.lead].action,step.reply)
      v.play(d.epoch+step.result+1)
      assert.equal(g.cast[2].action,step.reply===step.cue?'applaud':'shrug')
    }
    v.play(cue(d,d.joins?'spectator joins':'private rehearsal')+1)
    assert.equal(g.cast[2].action,d.joins?'pose':'camera')
    outcomes.add(d.joins)
    scores.add(d.score)
  }
  assert.equal(outcomes.size,2)
  assert.deepEqual(scores,new Set([0,1,2,3]))
})

test('only free neighbours answer the returning traveller, even on a projector without the lift',t=>{
  const v=venue(t),[gallery,map,stage]=v.groups
  for(const [g,i,event,action] of [[map,1,'show the way back','point'],[stage,2,'copy postcard','pose']]){
    let answered=false
    for(let n=0;n<36;n++){
      const d=visit(g,n)
      if(!d.events.some(e=>e.name===event))continue
      const time=cue(d,event)+2.22
      v.play(time)
      assert.equal(gallery.cast[0].action,'show')
      assert.equal(g.cast[i].action,action)
      const p=gallery.cast[0],q=g.cast[i]
      assert.ok(Math.hypot(p.x-q.x,p.z-q.z)<4)
      near(Math.cos(p.yaw-q.yaw),-1)
      const shot=structuredClone(q)
      v.play(time-347)
      v.play(time,{sample:(x,y)=>y>2?0:16})
      assert.equal(v.routes[0].active,false)
      assert.deepEqual(structuredClone(q),shot)
      answered=true
      break
    }
    assert.ok(answered)
  }
})

test('all eight nearby rigs place the palm at the shared wing and photo-slate grips',t=>{
  const pos=new T.Vector3()
  for(const species of crew.species){
    const v=venue(t,[sites[1]],[species])
    const [gallery,guide]=v.groups
    const d=visit(guide,0),landing=d.flight.find(f=>f.hand!=null)
    for(const [time,p] of [[d.epoch+landing.at+.15,guide.cast[landing.hand]],
      [cue(visit(gallery,0),'review picture')+1.2,gallery.cast[0]]]){
      v.play(time)
      const close=closeActor(p)
      close.show(p)
      close.root.updateMatrixWorld(true)
      close.root.getObjectByName('Handoff').getWorldPosition(pos)
      assert.ok(p.right&&pos.distanceTo(p.right)<.01,species+' '+p.action)
      close.dispose()
    }
  }
})

test('all ten visitors keep their identity, physical clearance and continuous paths across visits',t=>{
  const v=venue(t,[sites[0]],['ktlitan'])
  v.play(0)
  const ids=v.routes.map(r=>r.person.seed)
  assert.equal(new Set(ids).size,10)
  for(let j=0;j<2400;j++){
    const time=-121+j*.225
    v.play(time)
    for(const [i,{person:p}] of v.routes.entries()){
      assert.equal(p.seed,ids[i])
      assert.equal(p.species,'ktlitan')
      assert.equal(p.faction,crew.faction)
      assert.ok([p.x,p.y,p.z,p.yaw,p.time,p.blend].every(Number.isFinite))
      for(let k=0;k<i;k++){
        const q=v.routes[k].person
        if(Math.abs(q.y-p.y)<1.2)assert.ok(Math.hypot(q.x-p.x,q.z-p.z)>1.87)
      }
    }
  }
  for(const g of v.groups)for(let n=-10;n<=10;n++){
    const d=visit(g,n)
    for(const p of d.tracks){
      near(p.end.x,p.home[0])
      near(p.end.z,p.home[1])
      near(p.end.yaw,p.home[2])
      near(p.at,g.period)
      assert.equal(p.end.action,'idle')
      assert.ok(p.end.end-p.end.at>.5)
    }
  }
})

test('flight controls share two prop draws and give each projector the same result after seeks',t=>{
  const v=venue(t,plan.ships)
  assert.equal(v.routes.length,10*sites.length)
  assert.equal(v.root.children.length,2)
  const [props,glow]=v.root.children
  const {index,attributes}=glow.geometry
  function snapshot(){
    const range=a=>a.array.slice(0,a.updateRanges[0].count)
    return [structuredClone(v.routes.map(r=>r.person)),range(props.instanceMatrix),
      range(props.instanceColor),range(index),range(attributes.position),range(attributes.color)]
  }
  v.play(122.76)
  const shot=snapshot()
  for(let i=0;i<310;i++){
    v.play(i*2.13-200)
    const count=glow.geometry.drawRange.count
    assert.ok(props.count<=props.instanceMatrix.count)
    assert.ok(count<=index.count)
    assert.ok((props.count*props.geometry.index.count+count)/3<3500)
    const n=attributes.position.updateRanges[0].count
    assert.ok(n<=attributes.position.array.length)
    assert.ok(attributes.position.array.subarray(0,n).every(Number.isFinite))
  }
  v.play(122.76,{sample:()=>1})
  assert.ok(v.routes.every(r=>r.active))
  assert.ok(v.root.children.every(m=>!m.visible))
  v.play(122.76,{sample:()=>0})
  assert.ok(v.routes.every(r=>!r.active))
  v.play(122.76)
  assert.deepEqual(snapshot(),shot)
  v.dispose()
  v.play(122.76)
  assert.ok(v.routes.every(r=>!r.active))
  const empty=venue(t,plan.ships,[])
  empty.play(303)
  assert.equal(empty.routes.length,0)
  assert.ok(empty.root.children.every(m=>!m.visible))
})
