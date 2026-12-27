import test from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4,Vector3} from 'three'
import {createVisitorGoals} from '../client/space/hangar/visitor-goals.js'
import {harbourPlan} from '../client/space/hangar/plan.js'
import {localPoint} from '../client/space/hangar/footways.js'
import {crowdAnchor} from '../client/space/hangar/crowd.js'
import {closeActor} from '../client/space/hangar/apron-detail.js'

// Open Berth • Orbital Shift • Mixed Transit • seed 1219
const crew={faction:'independent',seed:948191408,
  species:['human','arlenian','exuari','skandar','ghost','ktlitan','osari','kraylor'],
  robots:['sweeper','loader','escort','tug','attendant']}
const sites=harbourPlan('orbital',108551986,false,crew).ships.filter(s=>s.type==='control')
const visit=(g,n)=>g.read(g.period*n-g.offset+.01)
const event=(d,name)=>d.events.find(e=>e.name===name).at
const near=(a,b,e=.00001)=>assert.ok(Math.abs(a-b)<e,a+' versus '+b)

function venue(t,slot=sites[0],company=crew){
  const routes=[]
  const v=createVisitorGoals({plan:{ships:[slot]},crew:company,staff:{scheduled:r=>routes.push(r)}})
  t.after(v.dispose)
  const [gallery,map,stage]=v.groups
  const pair=[map.cast[1],stage.cast[2]]
  return {...v,gallery,map,stage,pair,routes,
    see(d,name,offset=1){
      v.update(d.epoch+event(d,name)+offset)
      return pair.map(p=>({...p,...localPoint(slot.face,p)}))
    }}
}

test('a promise carries the actual move, host and meeting place into another visit',t=>{
  const v=venue(t,sites[1]),seen=new Set()
  for(let i=1;i<=120;i++){
    const d=visit(v.map,i),{promise}=d.break
    if(!promise)continue
    const invite=v.see(d,'arrange next outing',3.86)
    assert.equal(invite[promise.host].action,promise.signal)
    assert.equal(invite[1-promise.host].action,'salute')
    const next=visit(v.map,i+1)
    assert.deepEqual(next.break.expected,promise)
    if(next.break.kind!=='kept')continue
    const [a,b]=v.see(next,'remember signal')
    assert.equal(a.action,promise.signal)
    assert.equal(b.action,promise.signal)
    near((a.x+b.x)/2,promise.x)
    near(a.z,b.z)
    assert.equal(next.break.activity,promise.activity)
    seen.add(promise.activity)
    if(promise.activity==='encore'){
      v.see(next,'shared encore',2.1)
      assert.deepEqual([...v.pair,v.stage.cast[0]].map(p=>p.action),['dance','dance','dance'])
      assert.equal(v.stage.cast[3].action,'camera')
      const third=localPoint(v.map.slot.face,v.stage.cast[0])
      near(third.x-b.x,b.x-a.x)
      near(third.z,b.z)
    }
  }
  assert.deepEqual(seen,new Set(['portrait','spotting','rehearsal','encore']))
})

test('missed dates draw the waiting friend away, then the same person has to make amends',t=>{
  const v=venue(t),offenders=new Set(),responses=new Set()
  for(let i=0;i<160;i++){
    const d=visit(v.map,i),{kind,by,expected,bond,priorBond}=d.break
    if(kind==='late'){
      const pair=v.see(d,'arrive out of breath')
      assert.equal(pair[by].action,'relief')
      assert.equal(pair[1-by].action,'shrug')
      const [a,b]=v.see(d,'make time for a selfie')
      assert.equal(by?b.action:a.action,'selfie')
      assert.ok(!d.events.some(e=>e.name==='walk together'))
      responses.add('late')
    }
    if(kind!=='missed')continue
    offenders.add(by)
    const wait=v.see(d,'wait in vain')
    assert.equal(wait[1-by].action,expected.signal)
    assert.ok(Math.abs(wait[by].x-wait[1-by].x)>7)
    assert.equal(v.see(d,'solo souvenir',2.1)[1-by].action,'selfie')
    assert.equal(bond,Math.max(0,priorBond-2))
    const busy=by?visit(v.stage,i):d
    const other=v.see(busy,by?'coach from the sidelines':'check a second route')
    assert.ok(by?other[1].x>10:other[0].x< -14)
    let next=visit(v.map,i+1)
    if(next.break.kind==='avoid'){
      const p=v.see(next,'turn away',2.32)
      assert.equal(p[by].action,'wave')
      assert.equal(p[1-by].action,'inspect')
      near(Math.cos(p[by].yaw-p[1-by].yaw),1)
      responses.add('avoid')
      next=visit(v.map,i+2)
    }
    // A loose guide can reunite them before an apology is possible.
    if(next.break.kind==='rescue')continue
    assert.equal(next.break.kind,'apology')
    assert.equal(next.break.by,by)
    assert.deepEqual(next.break.expected,expected)
    const first=v.see(next,'try their signal again')
    const second=v.see(next,'try their signal again',3.47)
    assert.equal(first[by].action,expected.signal)
    assert.equal(second[1-by].action,expected.signal)
    assert.ok(next.break.bond>bond)
    responses.add('apology')
  }
  assert.deepEqual(offenders,new Set([0,1]))
  assert.deepEqual(responses,new Set(['avoid','apology','late']))
})

test('the same guide passes between crews on either side of a projector boundary',t=>{
  const v=venue(t,sites[1]),props=v.root.children[0],matrix=new Matrix4()
  const d=Array.from({length:28},(_,i)=>visit(v.map,i)).find(d=>d.detour)
  function guide(){
    for(let i=0;i<props.count;i++){
      props.getMatrixAt(i,matrix)
      if(Math.abs(matrix.getMaxScaleOnAxis()-.323)<.0001)
        return new Vector3().setFromMatrixPosition(matrix)
    }
    assert.fail('Missing guide')
  }
  const west={sample:(x,y,z)=>localPoint(v.map.slot.face,{x,z}).x<-1?14:0}
  assert.equal(v.see(d,'startle the guide',0)[0].action,'camera')
  near(v.pair[0].time,2.1)
  const grips=d.detour.filter(f=>f.hand!=null)
  assert.deepEqual(grips.map(g=>g.hand),[1,1,1,1,0,0])
  for(const [i,p] of grips.entries()){
    const at=d.epoch+p.at
    v.update(at-.001)
    const start=guide()
    v.update(at+.001)
    assert.ok(start.distanceTo(guide())<.002)
    if(i%2)continue
    v.update(at+.17)
    const hand=crowdAnchor(v.pair[p.hand])
    hand.y+=.113
    assert.ok(hand.distanceTo(guide())<.0002)
    v.update(at-457.3)
    v.update(at+.17,west)
    assert.equal(v.routes[8].sample({}),false)
    assert.ok(hand.distanceTo(guide())<.0002)
  }
})

test('both sides of the recovery meet the rigged palm for each species',t=>{
  const point=new Vector3()
  for(const species of crew.species){
    const v=venue(t,sites[1],{...crew,species:[species]})
    const d=Array.from({length:28},(_,i)=>visit(v.map,i)).find(d=>d.detour)
    const actors=v.pair.map(closeActor)
    try{
      for(const node of d.detour.filter(n=>n.hand!=null)){
        v.update(d.epoch+node.at)
        const p=v.pair[node.hand],actor=actors[node.hand]
        actor.show(p)
        actor.root.updateMatrixWorld(true)
        actor.root.getObjectByName('Handoff').getWorldPosition(point)
        assert.ok(point.distanceTo(p.right)<.01,species+' '+p.action)
      }
    }finally{
      for(const actor of actors)actor.dispose()
    }
  }
})

// Count what a spectator could distinguish. Discard all clocks, seeds,
// waiting gestures and the pauses after both visitors have gone home.
// Round destinations to whole metres so sub-step variations cannot count.
const filler=new Set(['idle','inspect','stretch','game','scan'])
function actions(path){
  const parts=path.pieces.filter(q=>q.at>=77)
  const route=parts.slice(0,parts.findLastIndex(q=>q.ramp)+1)
  return route.filter(q=>!filler.has(q.action)).map(q=>q.ramp?
    [q.action,Math.round(q.x),Math.round(q.z)].join(' '):q.action).join('/')
}

test('twelve station hours vary actual movements and avoid consecutive repeats at each control',t=>{
  for(const slot of sites){
    const {map,stage}=venue(t,slot)
    const routes=new Set(),cues=new Set(),tasks=new Set(),places=new Set(),durations=new Set()
    let previous,priorTask,count=0
    for(let i=1;(i+1)*map.period-map.offset<=43200;i++){
      const d=visit(map,i),s=visit(stage,i)
      const pair=[d.tracks[1],s.tracks[2]]
      const key=pair.map(actions).join('|')
      const begin=Math.min(...pair.map(p=>p.pieces.find(q=>q.ramp&&q.at>=77).at))
      const end=Math.max(...pair.map(p=>p.pieces.findLast(q=>q.ramp).end))
      durations.add(Math.round(end-begin))
      if(d.break.kind==='kept'){
        const pos=pair.map(p=>p.pose(event(d,'remember signal')+1))
        places.add(Math.round((pos[0].x+pos[1].x)/2))
      }
      assert.notEqual(key,previous)
      assert.notEqual(d.break.activity,priorTask)
      previous=key
      priorTask=d.break.activity
      routes.add(key)
      cues.add(key.replaceAll(/ -?[0-9]+/g,''))
      tasks.add(priorTask)
      count++
    }
    assert.ok(count>325)
    assert.ok(routes.size>.77*count)
    assert.ok(cues.size>.6*count)
    assert.equal(tasks.size,11)
    assert.ok(durations.size>=14)
    assert.equal(places.size,3)
    t.diagnostic(slot.seed+' · '+count+' shifts, '+routes.size+' distinct routes, '+
      cues.size+' action sequences without destinations, '+Math.min(...durations)+'–'+
      Math.max(...durations)+' s, zero consecutive repeats')
  }
})

test('six camera visibility settings agree with a late join through twelve hours and backward seeks',t=>{
  const v=venue(t,sites[2]),late=venue(t,sites[2])
  const eyes=[null,{sample:()=>0},{sample:()=>1},{sample:()=>13},
    {sample:(x,h,z)=>localPoint(v.map.slot.face,{x,z}).x<0?22:0},
    {sample:(x,h,z)=>localPoint(v.map.slot.face,{x,z}).x>0?22:0}]
  const read=v=>structuredClone(v.routes.map(r=>r.sample({})))
  for(let i=0;i<=120;i++){
    const at=360*i+.17
    v.update(at)
    const first=read(v)
    for(const eye of eyes)v.update(at,eye)
    v.update(at)
    assert.deepEqual(read(v),first)
    late.update(43200-at,eyes[i%eyes.length])
    late.update(at)
    assert.deepEqual(read(late),first)
  }
})

test('large visitors finish every walk and keep the lift and one another clear',t=>{
  for(const [i,slot] of sites.entries()){
    const {gallery,map,stage}=venue(t,slot,{...crew,species:['ktlitan'],seed:i||crew.seed})
    const points=Array.from({length:8},()=>({}))
    for(let n=-30;n<105;n++){
      const m=visit(map,n),s=visit(stage,n),paths=[...m.tracks,...s.tracks]
      for(const p of paths){
        near(p.at,map.period)
        near(p.end.x,p.home[0]);near(p.end.z,p.home[1]);near(p.end.yaw,p.home[2])
        assert.equal(p.end.action,'idle')
        assert.ok(p.end.end-p.end.at>.5)
        let distance=0
        for(const q of p.pieces){
          if(q.ramp)assert.ok((q.distance-distance)/(q.end-q.at-q.ramp)<1.651)
          distance=q.distance
        }
      }
      for(let u=77;u<map.period;u+=.255){
        gallery.update(m.epoch+u)
        points[0]=localPoint(slot.face,gallery.cast[0])
        for(let j=0;j<paths.length;j++){
          const p=paths[j].pose(u,points[j+1])
          for(let k=0;k<=j;k++){
            const q=points[k]
            if(q.y<1.2&&Math.hypot(p.x-q.x,p.z-q.z)<=2.4)
              assert.fail(JSON.stringify({n,i,u,j,k,p,q}))
          }
        }
      }
    }
  }
})
