import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { hangars,hullSize } from '../client/hangars.js'
import { serviceTrack,serviceStop } from '../client/hangar-traffic.js'
import { approachIncidents,incidentPlan,incidentState } from '../client/space/hangar/approach-incident.js'
import { bumperX,locker,padBank,watchLength } from '../client/space/hangar/approach-incident-plan.js'
import { approachSolution,arrestor,reaction,recoverySeconds,tenderCG } from '../client/space/hangar/approach-dynamics.js'
import { withHulls } from './fixtures/hulls.js'

const config=(seed,style='orbital')=>({
  mode:'transit',at:0,seed,limit:hangars[style].limit,stay:[9,29],gap:[3,13],
})
const rad=Math.PI/180
const near=(a,b,d=.0001)=>assert.ok(Math.abs(a-b)<d,a+' != '+b)
function make(style,seed,index=0){
  const traffic=config(seed,style),plan=incidentPlan(style,traffic)
  const e=plan.window(index),track=serviceTrack(style,traffic,e.sign)
  const read=t=>incidentState(e,t,track(t))
  return {traffic,plan,e,track,read}
}
function box(p,k,ferry=false){
  const {wing,nose,tail,roof,keel}=ferry?
    {wing:.19575,nose:.31384,tail:.2774,roof:.2271,keel:0}:hullSize(p)
  const b=new T.Box3(new T.Vector3(-wing,-keel,-nose),new T.Vector3(wing,roof,tail))
  const {x,y=0,depth,pitch=0,yaw=0,roll=0}=p,r=ferry?1:rad
  const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch*r,ferry?yaw:-yaw*r,roll*r,'YXZ'))
  return b.applyMatrix4(m.scale(new T.Vector3().setScalar(100*k)).setPosition(x,y,depth))
}
const outer=(b,s)=>s>0?b.max.x:-b.min.x
const inner=(b,s)=>s>0?b.min.x:-b.max.x

test('only rare transit watches fit an incident into the existing slot, even on a backwards seek',()=>{
  for(const mode of ['parked','scheduled','autonomous']){
    assert.equal(incidentPlan('orbital',{...config(2),mode}),null)
  }
  const plan=incidentPlan('orbital',config(1219))
  const fast=incidentPlan('orbital',{...config(1219),stay:[0,0]})
  const types=new Set()
  let count=0
  for(let i=0;i<640;i++){
    assert.equal(fast.window(i),null)
    const e=plan.window(i)
    if(!e)continue
    count++
    types.add(e.kind)
    assert.ok(e.begin>i*watchLength&&e.end<(i+1)*watchLength)
    assert.equal(plan.at(e.end),null)
    assert.deepEqual(plan.at(e.impact),e)
    assert.equal(plan.at(-70),null)
    assert.deepEqual(plan.at(e.impact),e)
  }
  assert.deepEqual(types,new Set(['catch','strike','graze']))
  assert.ok(count>=116&&count<255)
})

test('all eligible hulls keep the three mission lanes clear and rejoin the exact original timetable',()=>{
  for(const style of ['orbital','carrier']){
    const seen=new Set()
    for(let n=0;n<20;n++){
      const cfg=config(n,style),plan=incidentPlan(style,cfg)
      for(let j=0;j<110;j++){
        const e=plan.window(j)
        if(!e)continue
        const key=[e.sign,e.kind,e.model].join('/')
        if(seen.has(key))continue
        seen.add(key)
        const track=serviceTrack(style,cfg,e.sign)
        const s=e.sign
        for(let j=-100;j<285;j++){
          const t=e.crossing+j*.05,base=Object.freeze(track(t))
          const state=incidentState(e,t,base)
          const {ship,ferry}=state
          if(ferry){
            const b=box(ferry,e.k,true)
            assert.ok(inner(b,s)>8.2&&outer(b,s)<9.94)
            if(outer(b,s)>9.213&&b.max.z>locker.z-.546){
              assert.ok(b.min.z>locker.z-.46&&b.max.z<locker.z+.46,'ferry clears gallery jambs')
              assert.ok(b.min.y>1.218&&b.max.y<1.615)
              if(inner(b,s)<9.26)assert.ok(ferry.open>.99)
            }
          }
          if(j<0)continue
          assert.equal(ship.classicModel,e.model)
          assert.ok(ship.thrust>=0&&ship.thrust<=1)
          const b=box(ship,e.k)
          assert.ok(inner(b,s)>6.74&&outer(b,s)<10.24)
          assert.ok(b.max.y<2.28&&b.min.y>-2.24)
          if(ferry&&j<120)assert.ok(outer(b,s)<=inner(box(ferry,e.k,true),s)+.001)
        }
        const end=track(e.end)
        near(end.depth,serviceStop(s))
        assert.equal(incidentState(e,e.end,end).ship,end)
        assert.equal(end.secured,1)
      }
    }
    assert.ok(seen.size>=(style==='orbital'?48:28))
  }
})

test('the wall and wing strikes meet at a real tangent, recoil and apply opposing thrust',async()=>{
  const ferry=await withHulls(()=>new GLTFLoader().loadAsync('/assets/hangar/ferry.glb'))
  ferry.scene.updateMatrixWorld(true)
  const body=ferry.scene.getObjectByName('Airframe')
  for(const seed of [2,6,9]){
    const {e,read}=make('orbital',seed)
    const hit=read(e.impact)
    const after=read(e.impact+.482)
    const p=hit.ship
    near(p.thrust,0)
    assert.ok(after.hold>.073&&after.jets>.2)
    assert.ok(after.ship.depth>p.depth&&Math.abs(after.ship.x)<Math.abs(p.x))
    assert.ok(Math.abs(after.ship.roll)>1)
    if(e.kind==='catch'){
      assert.ok(hit.hold>.9)
      assert.equal(after.shock,0)
      continue
    }
    const [x,y,z]=e.contact
    near(p.x-e.tip[0],x)
    near(p.y+e.tip[1],y)
    near(p.depth-e.tip[2],z)
    // Conservative catalogue bounds are rounded out to the decimetre.
    const spare=hullSize(p).wing*100*e.k-Math.abs(e.tip[0])
    assert.ok(spare>=0&&spare<=.1*e.k)
    assert.ok(read(e.impact+.046).shock>.9)
    if(e.kind==='strike')near(Math.abs(x),bumperX)
    else{
      const q=hit.ferry
      near(q.x+e.ferryTip[0],x)
      near(q.y+e.ferryTip[1],y)
      near(q.depth+e.ferryTip[2],z)
      const tip=new T.Vector3().fromArray(e.ferryTip).divideScalar(e.k)
      const pos=body.geometry.attributes.position,v=new T.Vector3()
      let gap=Infinity
      for(let i=0;i<pos.count;i++){
        gap=Math.min(gap,v.fromBufferAttribute(pos,i).applyMatrix4(body.matrixWorld).distanceTo(tip))
      }
      assert.ok(gap<.003)
      assert.ok(after.ferry.reaction>.2&&after.ferry.roll*after.ship.roll<0)
    }
  }
})

function velocity(p,ferry=false){
  const v=new T.Vector3(p.vx,p.vy,p.vz)
  if(!ferry)return v
  // The GLB is registered at the feet. Momentum is about the centre of mass.
  const r=new T.Vector3(0,tenderCG,0).applyEuler(new T.Euler(p.pitch,p.yaw,p.roll,'YXZ'))
  return v.add(new T.Vector3(p.wx,p.wy,p.wz).cross(r))
}

test('a wing graze resolves a short pressure pulse and conserves both ships’ momentum before thrust',()=>{
  for(const style of ['carrier','orbital']){
    const {e}=make(style,6),f=approachSolution(e)
    assert.equal(e.kind,'graze')
    assert.ok(f.contactEnd>0&&f.contactEnd<.01)
    const start=reaction(f,0),peak=reaction(f,f.contactEnd*.5),clear=reaction(f,.04)
    assert.ok(peak.pressure>f.peak*.8)
    assert.ok(peak.heat>0&&peak.heat<clear.heat)
    assert.equal(clear.pressure,0)
    assert.equal(clear.main.control+clear.other.control,0)
    const incoming=velocity(clear.main).sub(velocity(start.main)).multiplyScalar(f.mass)
    const outgoing=velocity(clear.other,true).sub(velocity(start.other,true)).multiplyScalar(f.otherMass)
    near(incoming.distanceTo(f.impulse)/f.impulse.length(),0,1e-8)
    near(incoming.clone().add(outgoing).length()/incoming.length(),0,1e-8)
    assert.ok(incoming.x*e.sign<0&&incoming.z<0)
    assert.ok(Math.hypot(incoming.y,incoming.z)<=Math.abs(incoming.x)*f.friction)
    assert.ok(clear.main.vz>0&&clear.other.vz<0)
    assert.ok(Math.abs(clear.main.wz)>.001&&Math.abs(clear.other.wy)>.001)
    assert.equal(reaction(f,.15).tension,0)
    // The same contact on a loaded craft has a smaller change in speed.
    const recoil=freight=>{
      const solution=approachSolution({...e,freight})
      return solution.impulse.length()/solution.mass
    }
    assert.ok(recoil(1)<recoil(0))
  }
})

test('the roof arrest pulls along the gantry line, unloads and never produces collision effects',()=>{
  const {e,read}=make('orbital',2),f=approachSolution(e)
  const p=read(e.impact).ship
  const from=new T.Vector3(p.x-e.roof[0],p.y+e.roof[1],p.depth-e.roof[2])
  const head=new T.Vector3(...arrestor)
  head.x*=e.sign
  const axis=head.sub(from).normalize()
  const dv=velocity(reaction(f,.001).main).sub(velocity(reaction(f,0).main))
  near(dv.normalize().dot(axis),1,1e-8)
  assert.ok(reaction(f,.17).tension>0)
  assert.equal(reaction(f,2).tension,0)
  assert.equal(f.heat+f.work+f.rub.length,0)
  assert.ok(reaction(f,.7).main.vy>0)
  assert.ok(reaction(f,2).main.vz<reaction(f,1).main.vz)
  assert.equal(read(e.impact+2).tractor,0)
})

test('service handoffs preserve velocity and reverse seeks never overshoot the short berth',()=>{
  for(const [style,seed,index] of [['orbital',2,0],['orbital',6,0],['orbital',9,0],['carrier',4,33]]){
    const {e,read}=make(style,seed,index)
    const pos=t=>{
      const p=read(t).ship
      return new T.Vector3(p.x,p.y??0,p.depth).divideScalar(e.k)
    }
    for(const t of [e.crossing,e.impact+recoverySeconds,e.crossing+14]){
      const dt=1e-4
      const left=pos(t).sub(pos(t-dt)).divideScalar(dt)
      const right=pos(t+dt).sub(pos(t)).divideScalar(dt)
      assert.ok(left.distanceTo(right)<.08)
    }
    let last=e.stop
    for(let i=280;i>=0;i--){
      const {ship,tractor,alert}=read(e.crossing+i*.05)
      assert.ok(ship.depth<=last+1e-8)
      last=ship.depth
      assert.ok(alert<=.21)
      if(e.kind!=='catch')assert.equal(tractor,0)
    }
  }
})

test('the batched rub pad follows the moving wing through its compression stroke and rebounds on a seek',()=>{
  const {traffic,e,read,track}=make('orbital',9)
  const f=approachSolution(e),parent=new T.Group()
  assert.ok(f.contactEnd>.09&&f.contactEnd<.23)
  const peak=f.rub.reduce((a,b)=>a.compression>b.compression?a:b)
  assert.ok(peak.compression>.1&&peak.compression*e.k<padBank.stroke)
  assert.ok(f.rub.at(-1).location.z-f.rub[0].location.z>5)
  const scene=approachIncidents({style:'orbital',traffic,parent})
  const g=scene.root.getObjectByName('Rescue gantries').children[0].geometry
  const data=g.attributes.position.array,rest=data.slice()
  function show(time){
    const p=track(time)
    scene.update(time,[null,p],[null,null,null,null,p])
  }
  try{
    show(e.impact+peak.t)
    let stroke=0,moved=0
    for(let i=0;i<data.length;i++)if(data[i]!==rest[i]){
      assert.equal(i%3,0)
      assert.ok(Math.abs(rest[i]-bumperX)<.002)
      assert.ok(Math.abs(rest[i+2]-peak.location.z*e.k)<.33)
      stroke=Math.max(stroke,data[i]-rest[i])
      moved++
    }
    assert.ok(moved>40)
    near(stroke/e.k,peak.compression,.001)
    assert.ok(read(e.impact+peak.t).shock>.7)
    show(e.impact+.63)
    assert.deepEqual(data,rest)
    show(e.impact+peak.t)
    show(e.impact-.11)
    assert.deepEqual(data,rest)
  }finally{scene.dispose()}
})


test('real effects, restrained handoff to the gate, and disposal are seekable and isolated',async()=>{
  await withHulls(async()=>{
    for(const seed of [2,6,9]){
      const {traffic,e}=make('orbital',seed),parent=new T.Group()
      let wake
      const ready=new Promise(resolve=>{wake=resolve})
      const scene=approachIncidents({style:'orbital',traffic,parent,wake})
      const tracks=[-1,1].map(s=>serviceTrack('orbital',traffic,s))
      const own=Object.freeze({own:true,classicModel:e.model}),i=e.sign>0?1:0
      function render(t,block=false){
        const p=[tracks[0](t),tracks[1](t),own,own,own]
        if(block)p[i]=own
        const before=p.slice()
        const f=[p[0],own,own,own,p[1]]
        scene.update(t,p,f)
        assert.equal(p[1-i],before[1-i])
        assert.equal(p[0],f[0])
        assert.equal(p[1],f[4])
        assert.deepEqual(f.slice(1,4),[own,own,own])
        assert.deepEqual(p.slice(2),[own,own,own])
        if(block)assert.equal(p[i],own)
        return p[i]
      }
      function snapshot(){
        const ship=render(e.impact+.532)
        const effects=scene.root.getObjectByName('Emergency tractor')
        const g=effects.geometry
        assert.ok(g.drawRange.count>0)
        const points=Array.from(g.index.array.subarray(0,g.drawRange.count),j=>
          [g.attributes.position.getX(j),g.attributes.position.getY(j),g.attributes.position.getZ(j)])
        assert.ok(points.flat().every(Number.isFinite))
        // Only the missed burn should draw a line to the overhead gantry.
        assert.equal(points.some(([,y])=>y>2.1),e.kind==='catch')
        return {ship,points}
      }
      render(e.begin+.01)
      if(e.kind==='graze')await ready
      render(e.impact-.19)
      assert.equal(scene.root.getObjectByName('Emergency tractor').visible,false)
      const first=snapshot()
      render(e.impact+3.5)
      render(e.crossing-.11)
      assert.deepEqual(snapshot(),first)
      render(e.impact+.21,true)
      assert.equal(scene.root.getObjectByName('Emergency tractor').visible,false)
      for(const replacement of [null,{classicModel:'unassigned'}, {...own,own:false,phase:0}]){
        render(e.impact+.31)
        const poses=[own,own],flights=[own,own,own,own,own]
        poses[i]=flights[i*4]=replacement
        scene.update(e.impact+.33,poses,flights)
        assert.equal(poses[i],replacement)
        assert.equal(flights[i*4],replacement)
        assert.equal(scene.root.getObjectByName('Emergency tractor').visible,false)
      }
      render(e.end)
      assert.equal(scene.root.getObjectByName('Emergency tractor').visible,false)
      let draws=0
      scene.root.traverseVisible(n=>{if(n.isMesh)draws++})
      assert.equal(draws,1)
      scene.dispose()
      scene.dispose()
      assert.equal(parent.children.length,0)
    }
  })
})
