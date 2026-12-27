import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import * as T from 'three'
import { withHulls } from './fixtures/hulls.js'
import { hullExtents } from '../client/hull-extents.js'
import { harbourPlan,offset } from '../client/space/hangar/plan.js'
import { center,floorGeometry,occupy,release } from '../client/space/hangar/floor.js'
import { shadowIndex,shadowRect,shadowSize } from '../client/space/hangar/shadow-data.js'
import { groundShadows } from '../client/space/hangar/ground-shadows.js'
import { landingGear } from '../client/space/hangar/landing-gear.js'
import { cradles } from '../client/space/hangar/cradles.js'
import { disposeAssembly,safety } from '../client/space/hangar/assembly.js'
import { Station } from '../client/space/hangar/terminal-surfaces.js'
import { vaultWalls } from '../client/space/hangar/interior.js'
import { deckPreparation } from '../client/space/hangar/prepare.js'
import { pierCrew } from '../client/space/hangar/pier-crew.js'
import { sightline } from '../client/space/hangar/sightline.js'
import { mountHull } from '../client/space/hangar/fleet-model.js'
import { parkedFleet } from '../client/space/hangar/parked-fleet.js'
import { motorPool } from '../client/space/hangar/motor-pool.js'
import { fleet } from '../client/space/hangar/busway.js'
import { expressDeck } from '../client/space/hangar/road-surface.js'

const close=(a,b,epsilon=1e-4)=>assert.ok(Math.abs(a-b)<epsilon,a+' vs '+b)

test('both walls keep the lighting, grilles, rails and pipe joints clear of their backing at long range',t=>{
  const walls=new Station({solid:true})
  vaultWalls(walls,safety)
  const root=walls.buildFixed('Vault test')
  t.after(()=>disposeAssembly(root))
  assert.equal(root.children.length,1)
  const mesh=root.children[0]
  assert.equal(mesh.material.side,T.FrontSide)
  assert.ok(mesh.geometry.index.count/3<=4376)
  // One depth step at the opposite diagonal of a 24-bit inspection view.
  // Express that distance in the same local units as the chamber.
  const gap=37**2/(.001*2**24*1.3)
  const ray=new T.Raycaster()
  for(const s of [-1,1])for(let i=0;i<8;i++){
    const z=1.25+2.34*i
    const check=(x,h,u)=>{
      ray.set(new T.Vector3(s*9.5,h,z+u),new T.Vector3(s,0,0))
      const [panel,next]=ray.intersectObject(mesh)
      assert.ok(panel)
      close(panel.point.x,s*x)
      if(next)assert.ok(next.distance-panel.distance>2*gap,'overlap at '+panel.point.toArray())
    }
    for(let j=-2;j<=2;j++)for(const offset of [-.11,0,.11]){
      check(10.0685,.581,1.17+j*.355+offset)
    }
    check(9.6675,-.147,1.46)
    check(9.699-.021*Math.sqrt(.75),.016,1.71)
    check(9.681,-.05,.001)
    // Look at the underside of the diagonal light from the deck. A
    // second tube inside the rib would give us two nearly equal depths.
    const ridge=new T.Vector3(s*(9.89+8.71)/2,(1.42+2.693)/2,z)
    const inward=new T.Vector3(s*1.273,1.18,0).normalize()
    ray.set(ridge.addScaledVector(inward,-1),inward)
    const [lamp,behind]=ray.intersectObject(mesh)
    close(lamp.distance,1-(.226+.161)*Math.sqrt(.75)/2)
    if(behind)assert.ok(behind.distance-lamp.distance>2*gap)
    for(let j=0;j<5;j++)check(9.93-.064*Math.sqrt(.75),2+j*.144,.54)
    check(9.823,.135,.03)
    check(9.823,-.63,.116)
    if(i===7)continue
    if((i+(s===1?1:0))%3===1){
      check(9.97,-1.48,1.21)
      check(9.97,-.835,1.21)
      check(9.823,-.643,1.21)
      for(const edge of [-1,1]){
        check(9.823,-1.233,1.17+edge*.90)
        // Rake across the orange pillar into the door. No bright end
        // face should sit immediately behind the dark jamb or vice versa.
        const seam=1.17+edge*.995
        for(const offset of [-.012,.012]){
          ray.set(new T.Vector3(s*9.823,-.88,z+seam+offset),new T.Vector3(s,0,edge*.39).normalize())
          ray.ray.origin.addScaledVector(ray.ray.direction,-1)
          const [surface,hidden]=ray.intersectObject(mesh)
          close(surface.distance,1)
          if(hidden)assert.ok(hidden.distance-surface.distance>gap)
        }
      }
    }else{
      for(let j=0;j<4;j++){
        const h=-.482-j*.137
        const face=9.983-.053*Math.sqrt(.75)
        // Just inside each end of the run and halfway along it.
        for(const u of [.176,1.17,2.164])check(face,h,u)
        for(const u of [.49,1.818])check(9.805,h,u)
        // No orange end face or clamp can continue behind the skin
        // of the pipe. The clearance ray above alone cannot see that.
        ray.set(new T.Vector3(s*(face+.006),h,z+.02),new T.Vector3(0,0,1))
        ray.far=2.3
        assert.equal(ray.intersectObject(mesh).length,0)
        ray.far=Infinity
      }
      // Probe across each grille, including the upper strip that can
      // still be seen above the parked ships from the Kite taxi stands.
      for(const edge of [-1,1])for(const u of [-.35,0,.35])for(const h of [-1.825,-1.528,-1.203]){
        check(9.963,h,1.17+edge*.515+u)
      }
    }
  }
  for(const halo of walls.halos){
    const surface=halo.y===-.75?9.823:9.6675
    assert.ok(surface-Math.abs(halo.x)>2*gap)
  }
})

test('each eligible hull and handling vehicle has a padded, nonempty coverage map',()=>{
  const png=readFileSync(new URL('../client/assets/hangar/grounding.png',import.meta.url))
  const [w,h]=shadowSize
  assert.equal(png.readUInt32BE(16),w)
  assert.equal(png.readUInt32BE(20),h)
  assert.equal(png[25],0)
  const start=33,n=png.readUInt32BE(start)
  const data=inflateSync(png.subarray(start+8,start+8+n))
  assert.equal(data.length,(w+1)*h)
  for(const key of Object.keys(hullExtents))if(hullExtents[key][5]<=180)
    assert.ok(shadowRect[shadowIndex[key]],key)
  for(const key of ['taxi','shop-craft','shop-craft-interceptor','ferry','racers','liner',
    'cargo-launch','overhaul','salvager','forecourt','freight-tug','port','port-ramp',
    'road-bus','road-tractor','road-trailer','road-courier','shoe','sill','pool','plinth'])
    assert.ok(shadowRect[shadowIndex[key]],key)
  for(const [ox,oz,l,d,u,v,a,b] of shadowRect) {
    assert.ok([ox,oz,l,d].every(Number.isFinite)&&l>0&&d>0)
    assert.ok(u>=0&&v>=0&&u+a<=w&&v+b<=h)
    let peak=0
    for(let row=0;row<b;row++){
      const index=(v+row)*(w+1)+u+1
      const strip=data.subarray(index,index+a)
      assert.equal(strip[0]+strip[a-1],0)
      for(const p of strip)peak=Math.max(p,peak)
      if(!row||row===b-1)assert.ok(!strip.some(Boolean))
    }
    assert.ok(peak>10)
  }
})

test('visiting ship shadow follows the asymmetric mesh pivot, heading, size and lift',()=>{
  const root=new T.Group(),other=new T.Group()
  const step=cradles(root,1.3)
  const mesh=root.children[0]
  groundShadows(other,1)
  const texture=mesh.material.alphaMap
  assert.equal(texture,other.children[0].material.alphaMap)
  let released=0
  texture.addEventListener('dispose',()=>released++)
  const id='WespeScoutBlue',[ox,oz,w,d]=shadowRect[shadowIndex[id]]
  const ship={classicModel:id,radius:hullExtents[id][5]/50,x:-4,depth:3,yaw:90,phase:'parked',at:0}
  step(30,[ship])
  const {position,color}=mesh.geometry.attributes
  close(position.getX(0),ship.x-oz*.02/1.3)
  close(position.getZ(0),ship.depth+ox*.02/1.3)
  close(position.getX(3),ship.x-(oz+d)*.02/1.3)
  close(position.getZ(3),ship.depth+(ox+w)*.02/1.3)
  assert.equal(color.getW(0),1)
  step(30,[{...ship,phase:'launch',at:28.49,dockedAt:0}])
  close(color.getW(0),.25,.004)
  step(36,[{...ship,phase:'launch',at:28.49,dockedAt:0}])
  assert.equal(mesh.geometry.drawRange.count,0)
  assert.equal(mesh.visible,false)
  disposeAssembly(root)
  assert.equal(released,0)
  disposeAssembly(other)
  assert.equal(released,1)
})

test('the lit deck spans every dormant stand and opens only at working lifts, including angled piers',()=>{
  const ray=new T.Raycaster()
  for(const style of ['orbital','carrier']) {
    const plan=harbourPlan(style,2552150947)
    const {geometry,sync}=floorGeometry(plan)
    const mesh=new T.Mesh(geometry)
    const hit=(site,u,v)=>{
      const p=offset(site,u,v)
      ray.ray.origin.set(p.x*.01/plan.scale,center-p.z*.01/plan.scale,2)
      ray.ray.direction.set(0,0,-1)
      return ray.intersectObject(mesh).length>0
    }
    const owners=plan.platforms.map(()=>({}))
    for(const [i,zone] of plan.platforms.entries()) {
      assert.ok(hit(zone,-6.35,-7.11))
      if(i%2)occupy(zone,owners[i])
    }
    sync()
    for(const [i,zone] of plan.platforms.entries()) {
      assert.equal(hit(zone,-6.35,-7.11),!(i%2))
      assert.ok(hit(zone,0,6.25))
      if(i%2){
        occupy(zone,zone)
        release(zone,owners[i])
      }
    }
    sync()
    for(const [i,zone] of plan.platforms.entries()){
      assert.equal(hit(zone,-6.35,-7.11),!(i%2))
      release(zone,zone)
    }
    sync()
    for(const zone of plan.platforms)assert.ok(hit(zone,-6.35,-7.11))
    geometry.dispose()
    mesh.material.dispose()
  }
})

test('frustum density uses deck metres and the actual cropped projector lens on both backends',()=>{
  for(const system of [T.WebGLCoordinateSystem,T.WebGPUCoordinateSystem]){
    const camera=new T.PerspectiveCamera(90,2,.001,30)
    camera.coordinateSystem=system
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const group=new T.Group()
    group.scale.setScalar(.01)
    group.position.z=-1
    const lens=sightline().set(group,camera)
    close(lens.sample(0,0,0,1),5.4)
    assert.equal(lens.sample(0,0,200,1),0)
    assert.equal(lens.sample(210,0,0,2),0)
    assert.ok(lens.sample(201,0,0,3))
    camera.setViewOffset(1920,960,960,0,960,960)
    lens.set(group,camera)
    assert.equal(lens.sample(-100,0,0,1),0)
    close(lens.sample(100,0,0,1),5.4)
  }
})

test('FSR and WebGL projections share packed joint ids without converting them to integer vertex inputs',()=>withHulls(async()=>{
  for(const name of ['freight-tug','ferry']) {
    const a=new T.Group(),b=new T.Group()
    const original=await mountHull(a,name),projection=await mountHull(b,name)
    const body=original.getObjectByName('Mechanism')
    const joints=body.geometry.attributes.skinIndex
    assert.equal(joints,projection.getObjectByName('Mechanism').geometry.attributes.skinIndex)
    assert.ok(joints.isInterleavedBufferAttribute)
    assert.equal(joints.data.stride,4)
    assert.equal(joints.array.BYTES_PER_ELEMENT,1)
    assert.ok(joints.array.every(x=>x<body.skeleton.bones.length))
    disposeAssembly(a)
    disposeAssembly(b)
  }
}))

test('different lenses retain independent detail choices in the same frame',()=>withHulls(async()=>{
  const root=new T.Group(),fleet=parkedFleet(root)
  const site={x:0,z:0,yaw:0,seed:19,type:'taxi',w:8,d:7}
  fleet.add(site,site,()=>0)
  fleet.prepare()
  const front={camera:{},sample:()=>18},side={camera:{},sample:()=>20}
  const far=root.getObjectByName('taxi · distant')
  await far.userData.ready
  fleet.update(100,front)
  assert.ok(far.children.every(part=>part.count===1))
  fleet.update(100,side)
  const close=root.children.find(o=>o!==far)
  await close.userData.ready
  await Promise.resolve()
  side.sample=()=>18
  for(let n=0;n<4;n++) {
    fleet.update(100,front)
    assert.equal(close.visible,false)
    fleet.update(100,side)
    assert.equal(close.visible,true)
    assert.ok(far.children.every(part=>!part.visible))
  }
  fleet.update(101,{sample:()=>0})
  assert.equal(close.visible,false)
  fleet.dispose()
  disposeAssembly(root)
}))

test('cross-street traffic shares batches and follows the incline at both distances',()=>withHulls(async()=>{
  const root=new T.Group(),pool=motorPool(root)
  const near=new T.Group(),far=new T.Group()
  root.add(near,far)
  near.position.z=-80
  far.position.z=-500
  const car={kind:'bus',sx:1,sy:1,sz:1,color:0x9edeee}
  const a=pool.route(near,[{trains:[{cars:[car]}]}],fleet)
  const b=pool.route(far,[{trains:[{cars:[{...car}]}]}],fleet)
  const lens={sample:(x,y,z)=>-800/z}
  const pose=new T.Matrix4().makeRotationZ(.125)
  pool.begin(lens)
  pool.finish()
  await pool.ready
  pool.begin(lens)
  a.start()
  b.start()
  assert.equal(a.vehicle(car,pose),true)
  assert.equal(b.vehicle(car,pose),false)
  pool.finish()
  assert.equal(root.getObjectByName('Busway bus').count,1)
  assert.equal(root.getObjectByName('Busway bus · distant').count,1)
  const shadow=root.getObjectByName('Apron shadows')
  const p=shadow.geometry.attributes.position
  close((p.getY(2)-p.getY(0))/(p.getX(2)-p.getX(0)),Math.tan(.125))
  pool.begin({sample:()=>0})
  a.vehicle(car,pose)
  b.vehicle(car,pose)
  pool.finish()
  assert.equal(shadow.visible,false)
  assert.equal(root.getObjectByName('Busway bus').visible,false)
  pool.dispose()
  disposeAssembly(root)
}))

test('tyre tracks, fasteners and lane markings share colour and height maps at any street length',()=>{
  const a=expressDeck(80,20),b=expressDeck(2400,20)
  assert.equal(a.geometry.index.count,b.geometry.index.count)
  assert.ok(a.geometry.index.count<=60)
  assert.equal(a.material.map,b.material.map)
  assert.equal(a.material.bumpMap,b.material.bumpMap)
  let releases=0
  a.material.bumpMap.addEventListener('dispose',()=>releases++)
  for(const road of [a,b]){
    road.geometry.dispose()
    road.material.dispose()
  }
  assert.equal(releases,1)
})

test('instanced shoes meet the tile and the surveyed hull even below housing height',()=>withHulls(async()=>{
  const deck=new T.Group()
  const points=[.34,2,12].map((y,i)=>({x:i*7,z:-i*13,y,w:1.4,yaw:i*.67}))
  const gear=landingGear(deck,points)
  await gear.root.userData.ready
  const m=new T.Matrix4()
  function range(name,i,lo,hi){
    const mesh=gear.root.getObjectByName('Stand · '+name)
    assert.ok(mesh.visible)
    assert.equal(mesh.count,points.length)
    mesh.getMatrixAt(i,m)
    const box=new T.Box3().setFromBufferAttribute(mesh.geometry.attributes.position).applyMatrix4(m)
    close(box.min.y,lo)
    close(box.max.y,hi)
    close(m.elements[12],points[i].x)
    close(m.elements[14],points[i].z)
  }
  for(const density of [31,2,44]) {
    gear.select({sample:()=>density})
    points.forEach(({w,y},i)=>{
      const h=Math.min(w,y)
      if(density===2)range('Low',i,0,y)
      else {
        range('Foot',i,0,.56*h)
        range('Piston',i,.56*h,y-.22*h)
        range('Seat',i,y-.22*h,y)
      }
    })
  }
  gear.select({sample:()=>0})
  assert.ok(gear.root.children.every(o=>!o.visible))
  gear.select(null)
  range('Foot',0,0,.56*points[0].y)
  disposeAssembly(deck)
}))

test('a preview spreads rig creation across ticks, while a requested view is always immediate',()=>{
  const group=new T.Group(),team=pierCrew(group)
  const marks={stamp(){}}
  const agents=[17,18,19].map(seed=>team.hire({seed,species:'human',role:'inspect',faction:'navy'}))
  for(const a of agents)group.add(a.root)
  function run(budget) {
    team.begin(null,marks,budget)
    for(const a of agents)a.update(.72,'inspect')
    team.finish()
    return agents.map(a=>a.root.children.length)
  }
  try {
    const budget={remaining:1,more:false}
    assert.deepEqual(run(budget),[1,0,0])
    assert.equal(budget.more,true)
    assert.deepEqual(run({remaining:1,more:false}),[1,1,0])
    assert.deepEqual(run(),[1,1,1])
    assert.deepEqual(run({remaining:0,more:false}),[1,1,1])
  } finally {
    for(const a of agents)a.dispose()
    team.dispose()
  }
})

test('camera preload borrows geometry, yields to live views and drops cancelled or released textures',()=>{
  const scene=new T.Scene(),dock=new T.Group()
  const pass={host:'dock',style:'orbital',lane:0,bay:4,phase:'enter',crew:{seed:77}}
  scene.add(dock)
  const texture=()=>{
    const t=new T.DataTexture(new Uint8Array([2,3,4,255]),1,1)
    t.needsUpdate=true
    return t
  }
  const map=texture(),bump=texture(),detail=texture()
  const m=new T.MeshBasicMaterial({map})
  const mesh=new T.Mesh(new T.BoxGeometry(),m)
  mesh.frustumCulled=false
  const m2=new T.MeshStandardMaterial({map,normalMap:detail,bumpMap:bump})
  const other=new T.Mesh(mesh.geometry,m2)
  other.frustumCulled=false
  dock.add(mesh,other)
  const jobs=[]
  const prior={}
  let rt=prior,draws=0,scans=0
  const renderer={
    initTexture(t){jobs.push(t)},
    setRenderTarget(value){rt=value},
    getRenderTarget(){return rt},
    compile(group,lens,world){
      assert.equal(lens.isCamera,true)
      assert.equal(world,scene)
      assert.equal(rt.width,1)
      assert.equal(rt.height,1)
      assert.deepEqual(group.children,[mesh,other])
      assert.equal(mesh.parent,dock)
      draws++
    }
  }
  dock.userData.selectView=(lens,preview)=>{
    assert.equal(preview.remaining,1)
    assert.ok(lens.position.toArray().every(Number.isFinite))
    if(!scans++)preview.more=true
  }
  const queue=deckPreparation(renderer)
  const tick=t=>queue.prepare(scene,dock,pass,t)
  tick(1)
  assert.equal(scans,0)
  tick(3)
  assert.equal(draws,0)
  tick(3.05)
  assert.equal(draws,1)
  assert.equal(rt,prior)
  detail.dispose()
  tick(3.1)
  assert.deepEqual(jobs,[map])
  tick(3.125)
  assert.deepEqual(jobs,[map,bump])
  tick(5)
  assert.equal(draws,1)
  assert.deepEqual(dock.children,[mesh,other])
  queue.prepare(scene,null,null,5.1)
  tick(6)
  tick(8)
  assert.equal(draws,2)
  queue.cancel()
  tick(8.1)
  assert.deepEqual(jobs,[map,bump])
  renderer.compile=()=>{throw new Error('driver error')}
  assert.throws(()=>tick(10),/driver error/)
  assert.equal(rt,prior)
  queue.cancel()
  for(const obj of [map,bump,detail,m,m2,mesh.geometry])obj.dispose()
})

test('different GLBs share image uploads and release the atlas after the last user',t=>withHulls(async()=>{
  const fleet=await import('../client/space/hangar/fleet-model.js?sharedSheets')
  const names=['liner','salvager','transfer-port','cargo-launch','shop-craft-far','shop-craft-interceptor-far']
  const holders=names.map(()=>new T.Group())
  const models=await Promise.all(names.map((name,i)=>fleet.mountHull(holders[i],name)))
  const maps=models.map((root,i)=>{
    const bytes=readFileSync(new URL('../client/assets/hangar/'+names[i]+'.glb',import.meta.url))
    const json=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)))
    for(const {uri} of json.images){
      assert.match(uri,/^[a-z-]+\.jpg$/)
      const jpeg=readFileSync(new URL('../client/assets/hangar/'+uri,import.meta.url))
      assert.equal(jpeg.readUInt16BE(),0xffd8)
    }
    const all=new Set()
    root.traverse(n=>{
      const m=n.material
      if(m)for(const tex of [m.map,m.normalMap,m.emissiveMap,m.roughnessMap,m.metalnessMap])if(tex)all.add(tex)
    })
    return all
  })
  const union=list=>new Set(list.flatMap(set=>Array.from(set)))
  assert.equal(union(maps.slice(0,4)).size,4)
  assert.equal(union(maps.slice(4)).size,1)
  assert.equal(union(maps).size,5)
  let disposed=0
  for(const map of union(maps))map.addEventListener('dispose',()=>disposed++)
  t.mock.timers.enable({apis:['setTimeout']})
  const retire=async(...ids)=>{
    for(const i of ids)fleet.releaseHulls(holders[i])
    t.mock.timers.tick(8001)
    await new Promise(resolve=>setImmediate(resolve))
  }
  await retire(1,3,4)
  assert.equal(disposed,0)
  await retire(2,5)
  assert.equal(disposed,1)
  await retire(0)
  assert.equal(disposed,5)
}))

test('moving feet stay anchored while an engine flare reverses the cast direction in deck space',()=>{
  const group=new T.Group(),team=pierCrew(group)
  group.position.set(9,4,-90)
  group.rotation.y=1.4
  group.scale.setScalar(.01)
  const actor=team.hire({seed:179,species:'human',role:'repair',faction:'navy'})
  group.add(actor.root)
  function project(x,t){
    const marks=[]
    team.begin(null,{stamp:(...args)=>marks.push(args)})
    actor.update(t,'walk')
    team.finish({intensity:.03,position:{x,z:0}})
    assert.ok(marks.every(([,x,y,z,a,w,d,opacity])=>[x,y,z,a,w,d,opacity].every(Number.isFinite)))
    const feet=marks.filter(([,x,h])=>h===.026).map(([,x,y,z])=>[x,z])
    const limbs=marks.filter(([,x,h])=>h===.028)
    return {feet,reach:limbs.reduce((sum,row)=>sum+row[1],0)/limbs.length}
  }
  try {
    const left=project(-2,.13),right=project(2,.13)
    assert.ok(left.feet.length>0)
    assert.deepEqual(left.feet,right.feet)
    assert.ok(left.reach>.45&&right.reach<-.45)
    assert.notDeepEqual(right.feet,project(2,.39).feet)
  } finally {
    actor.dispose()
    team.dispose()
  }
})

test('walkers roll heel to toe in a single contact patch per foot, including the Skandar bound rig',()=>{
  const group=new T.Group(),team=pierCrew(group)
  group.rotation.y=1.45
  group.scale.setScalar(.01)
  group.position.set(-28,2,80)
  const roster=[
    {species:'skandar',faction:'independent',seed:202602},
    {species:'human',faction:'usn',sex:'female',outfit:'cocktail',seed:31},
    {species:'osari',faction:'tide',outfit:'evening',seed:94},
    {species:'kraylor',seed:38},{species:'exuari',seed:89},
    {species:'ghost',form:'floating',seed:55},
  ]
  for(const spec of roster){
    const actor=team.hire({...spec,role:'walk'})
    group.add(actor.root)
    const stamps=[]
    function sample(time,yaw){
      stamps.length=0
      actor.root.rotation.y=yaw
      team.begin(null,{stamp:(...args)=>stamps.push(args)})
      actor.update(time,'walk')
      team.finish()
      return stamps.filter(([name,,height])=>name==='shoe' && height===.026)
    }
    try {
      const ratios=[],raised=[],planted=[]
      for(let i=0;i<48;i++){
        const feet=sample(i/48,0)
        if(spec.form==='floating'){
          assert.equal(feet.length,0)
          continue
        }
        assert.ok(feet.length<=2,spec.species)
        assert.ok(feet.some(s=>s[7]>.8),spec.species+' lost contact at '+i)
        const rotated=sample(i/48,Math.PI/2)
        assert.equal(rotated.length,feet.length)
        for(const [k,[,x,,z,a,w,d,strength]] of feet.entries()){
          const other=rotated[k]
          close(other[1],z)
          close(other[3],-x)
          close(Math.sin(other[4]),Math.cos(a))
          close(other[5],w)
          close(other[6],d)
          close(other[7],strength)
          ratios.push(d/w)
          if(strength>.9)planted.push(w)
          if(strength<.3)raised.push(w)
        }
      }
      if(spec.form!=='floating'){
        assert.ok(Math.min(...ratios)<.7*Math.max(...ratios),spec.species+' rigid footprint')
        assert.ok(raised.length && planted.length,spec.species+' missing footfall or lift')
        assert.ok(Math.min(...raised)>Math.max(...planted)*1.15,spec.species+' sharp shadow in midair')
      }
    }finally{actor.dispose()}
  }
  team.dispose()
})
