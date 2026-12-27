import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {withHulls} from './fixtures/hulls.js'
import {jointFor} from '../client/space/hangar/visiting-fleet.js'
import {visitingFlights} from '../client/space/hangar/visiting-flights.js'
import {articulatedGear} from '../client/space/hangar/articulated-gear.js'
import {shipShift} from '../client/space/hangar/ship-shifts.js'
import {envoyLife} from '../client/space/hangar/envoy-life.js'
import {createDeckActor} from '../client/space/cast/deck/index.js'

const glb=await withHulls(()=>new GLTFLoader().loadAsync('/assets/hangar/envoys.glb'))
const crew={seed:948191408,faction:'independent',
  species:['human','arlenian','exuari','skandar','ghost','ktlitan','osari','kraylor']}
const seeds={queen:2440975878,votive:2643835796,meridian:1945580497,
  needle:1473305791,carapace:3928620503,relay:3080162804}
const models=Object.keys(seeds)
const near=(a,b,d=.001)=>assert.ok(Math.abs(a-b)<d,a+' != '+b)

function berth(model,{travel=false,people=crew}={}){
  const slot={model,x:127.1,z:371.594,w:49,d:43,yaw:.837,seed:seeds[model]}
  const clock=travel?visitingFlights({visitors:[slot],scale:1},{mode:'transit',seed:1219}).get(slot):shipShift(slot)
  const pick=suffix=>glb.scene.getObjectByName(model+'-'+suffix)?.clone()
  const primary=jointFor(pick('work')),extra=pick('work2'),secondary=extra?jointFor(extra):null
  const hull=pick('hull'),gear=pick('gear'),body=new T.Group(),close=new T.Group()
  body.add(hull,primary.mesh)
  if(extra)body.add(extra)
  close.add(body,gear)
  const rig={primary,secondary,gear,body,close}
  const routes=[],staff={scheduled(route){routes.push(route)}}
  const life=envoyLife({slot,clock,staff,crew:people,rig})
  const props=close.getObjectByName('Watch · '+model)
  const c=Math.cos(slot.yaw),s=Math.sin(slot.yaw)
  function pose(p){
    if(!p)return null
    const x=p.x-slot.x,z=p.z-slot.z
    return new T.Vector3(c*x-s*z,p.y,c*z+s*x)
  }
  function update(t,ppm=48){
    const q=clock.read(t)
    primary.set(q.a)
    secondary?.set(q.b)
    life.update(t,q,ppm)
    return routes.map(r=>r.sample({},t))
  }
  function at(u,i=1){
    const epoch=clock.period*i-clock.offset
    return epoch+(u-clock.read(epoch).u)*clock.period
  }
  return {slot,clock,rig,routes,props,pose,update,life,at,hull}
}

function snapshot(props){
  const values=[]
  props.traverseVisible(m=>{
    if(!m.isMesh)return
    m.updateMatrix()
    values.push(...m.matrix.elements)
    if(m.isInstancedMesh){
      values.push(m.count,...m.instanceMatrix.array.subarray(0,m.count*16))
      if(m.instanceColor)values.push(...m.instanceColor.array.subarray(0,m.count*3))
    }
  })
  assert.ok(values.every(Number.isFinite))
  return values
}

test('the six visiting crews resume the same actions and physical poses after a time jump',()=>{
  for(const model of models){
    const {life,clock,at,update,pose,props,rig,routes}=berth(model)
    const amount=model==='needle'?3:2
    const present=update(0)
    assert.equal(present.length,amount)
    assert.equal(new Set(present.map(p=>p.seed)).size,amount)
    const seen=new Set()
    let peak=0
    for(let turn=1;turn<=100&&seen.size<5;turn++){
      const start=clock.period*turn-clock.offset
      const {variant}=clock.read(start)
      if(seen.has(variant))continue
      seen.add(variant)
      let prev=update(start-.001).map(pose)
      for(let j=0;j<=95;j++){
        const t=start+j*clock.period/95
        const people=update(t)
        const points=people.map(pose)
        let draws=0,tris=0
        props.traverseVisible(m=>{
          if(m.isMesh){
            draws++
            tris+=m.geometry.index.count/3*(m.isInstancedMesh?m.count:1)
          }
        })
        assert.ok(draws<=5&&tris<2400,model+' = '+tris+' tris in '+draws+' calls')
        peak=Math.max(peak,tris)
        for(const [i,p] of points.entries()){
          assert.equal(people[i].seed,present[i].seed)
          assert.ok(p.y>=0&&Number.isFinite(p.x+p.y+p.z+people[i].yaw))
          assert.ok(p.distanceTo(prev[i])<clock.period/95*3.1,model+' discontinuity')
          for(let k=0;k<i;k++)assert.ok(p.distanceTo(points[k])>1.7,model+' crew clearance')
        }
        prev=points
      }
      const t=at(({queen:.479,relay:.349,votive:.261,needle:.194,meridian:.481,carapace:.631})[model],turn)
      const expected=update(t),state=snapshot(props)
      update(t+clock.period*2)
      update(t-93.11,.22)
      assert.equal(props.visible,false)
      assert.deepEqual(update(t),expected)
      assert.deepEqual(snapshot(props),state)
    }
    assert.ok(peak>400&&seen.size===5,model)
    const geometries=[]
    props.traverse(m=>m.geometry?.addEventListener('dispose',()=>geometries.push(m.geometry)))
    life.dispose()
    life.dispose()
    assert.equal(props.parent,null)
    assert.equal(rig.close.children.length,2)
    assert.equal(geometries.length,new Set(geometries).size)
    assert.ok(geometries.length)
    assert.ok(routes.every(r=>!r.sample({},20)))
  }
})

test('the tender carries both keepers over the tray and sets each capsule on a real socket',()=>{
  const {life,at,update,props,pose,hull}=berth('queen')
  const eggs=props.getObjectByName('Eight dormant larvae'),deck=props.getObjectByName('Nest tender')
  const matrix=new T.Matrix4()
  for(const u of [.03,.171,.257,.324,.430,.563,.624,.68,.808,.911]){
    const keepers=update(at(u)).map(pose)
    for(const p of keepers){
      near(p.y,deck.position.y)
      assert.ok(Math.abs(p.z-deck.position.z)<1.52&&Math.abs(p.x)<3.75)
    }
    if(u<.302||u>.607)assert.equal(eggs.visible,false)
    if(eggs.visible){
      for(let i=0;i<8;i++){
        eggs.getMatrixAt(i,matrix)
        const center=new T.Vector3().setFromMatrixPosition(matrix)
        near(center.distanceTo(new T.Vector3().fromArray(hull.userData.nursery,i*3)),0)
      }
    }
  }
  life.dispose()
})

test('the cold drive receives its probe only when extended and clears it before ignition',()=>{
  const {life,at,update,props,rig,clock}=berth('needle')
  const bits=props.getObjectByName('Rotary probes')
  const matrix=new T.Matrix4(),n=new T.Vector3()
  for(const u of [.201,.472,.545,.741]){
    const t=at(u)
    update(t)
    const state=clock.read(t)
    for(let i=0;i<2;i++){
      bits.getMatrixAt(i,matrix)
      n.setFromMatrixPosition(matrix)
      const tip=i?rig.secondary.contact:rig.primary.contact
      if((i?state.b:state.a)>.998)near(n.distanceTo(tip),.022,.002)
      if(state.power>.02)assert.ok(n.y<tip.y-3.5)
    }
  }
  life.dispose()
})


test('an Exuari pilot follows the moving car through the split belly shutter and back',()=>{
  const {life,update,clock,pose,slot,rig,hull}=berth('needle',{travel:true})
  clock.read(2000)
  const {out,arrival}=clock.events.find(e=>Number.isFinite(e.out))
  const gear=articulatedGear(rig.gear)
  const pilot=createDeckActor(update(out)[2])
  const {position,_hinge}=rig.gear.geometry.attributes
  const {parts}=rig.gear.userData
  const plate=parts.find(p=>p.name==='lift-car')
  const ids=[..._hinge.array.keys()].filter(i=>_hinge.getX(i)===plate.id&&Math.abs(position.getY(i)-.214)<.0001)
  assert.ok(ids.length>=4)
  const box=new T.Box3(),sole=new T.Vector3(),caster=new T.Raycaster()
  const ceiling=hull.clone()
  ceiling.material=hull.material.clone()
  ceiling.material.side=T.DoubleSide
  for(const sign of [1,-1]){
    const anchor=sign===1?out:arrival
    for(let i=0;i<=28;i++){
      const t=anchor+sign*i*.09
      const [, ,rider]=update(t)
      const {lift,gear:retracted}=clock.read(t).flight??{lift:0,gear:0}
      assert.equal(rider.species,'exuari')
      const feet=pose(rider)
      near(feet.x,.044)
      near(feet.z,-1.727)
      gear.update(retracted,lift)
      gear.mesh.updateMatrixWorld(true)
      for(const i of ids){
        gear.mesh.getVertexPosition(i,sole)
        near(sole.y,feet.y)
      }
      pilot.root.position.copy(feet)
      pilot.root.rotation.y=rider.yaw-slot.yaw
      pilot.update(rider.time,rider.action)
      pilot.root.updateMatrixWorld(true)
      box.setFromObject(pilot.root,true)
      near(box.min.y,feet.y,.025)
      const start=feet.clone()
      for(let k=-1;k<=1;k++)for(let j=-1;j<=1;j++){
        start.set(feet.x+k*.42,0,feet.z+j*.35)
        caster.set(start,new T.Vector3(0,1,0))
        const surface=caster.intersectObject(ceiling,false)[0]
        assert.ok(surface?.point.y>box.max.y+.04)
      }
      if(box.max.y>4.1)for(const q of parts.filter(p=>p.name.startsWith('lift-shutter'))){
        assert.ok(lift>q.end,q.name+' must open before the pilot enters the well')
      }
    }
    assert.ok(!update(anchor+sign*3)[2])
    assert.ok(pose(update(anchor-sign*4)[2]).x>1)
  }
  for(let t=out-29;t<=arrival+30;t+=.21){
    const [one,two,rider]=update(t).map(pose)
    if(!rider)continue
    assert.ok(one.distanceTo(rider)>1.99&&two.distanceTo(rider)>1.99)
  }
  ceiling.material.dispose()
  pilot.dispose()
  gear.mesh.geometry.dispose()
  life.dispose()
})

test('mobile visitors leave a clear stand and ground staff wait outside the flight footprint',()=>{
  for(const [model,x] of [['relay',35.78],['carapace',21],['needle',12.78]]){
    const {life,update,clock,pose,props}=berth(model,{travel:true})
    clock.read(1900)
    const {out,arrival}=clock.events.find(e=>Number.isFinite(e.out))
    const who=update((out+arrival)/2)
    assert.ok(clock.read((out+arrival)/2).away)
    for(const person of who.slice(0,2)){
      assert.equal(person.y,0)
      assert.ok(pose(person).x>x)
    }
    if(model==='relay')assert.ok(!props.getObjectByName('Ghost identity handshake').visible)
    if(model==='carapace')assert.ok(!props.getObjectByName('Carapace hitchhikers').visible)
    life.dispose()
  }
})

test('uncrewed and restricted stations keep their original crew manifest',()=>{
  for(const species of [[],['osari']]){
    const {routes,life,update}=berth('needle',{people:{...crew,species}})
    assert.equal(routes.length,species.length*2)
    for(const p of update(37))assert.equal(p.species,'osari')
    life.dispose()
  }
})
