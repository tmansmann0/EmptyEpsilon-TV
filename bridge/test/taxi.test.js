import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Raycaster,Vector3} from 'three'
import {closeActor} from '../client/space/hangar/apron-detail.js'
import {taxiPassenger,alightTime,boardTime} from '../client/space/hangar/taxi-passenger.js'
import {mountHull} from '../client/space/hangar/fleet-model.js'
import {disposeAssembly} from '../client/space/hangar/assembly.js'
import {withHulls} from './fixtures/hulls.js'
import {createTaxi,taxiEntrance,taxiEnamel} from '../client/space/hangar/taxi.js'

const loaded=(title,check)=>test(title,()=>withHulls(check))
const get=(taxi,name)=>taxi.root.getObjectByName(name)
const close=(a,b)=>Math.abs(a-b)<1e-5

loaded('taxi applies a pending boarding pose and ignores a late load after disposal',async()=>{
  const gone=createTaxi(),taxi=createTaxi()
  const mounted=gone.root.children.length
  gone.dispose()
  taxi.update(19,{open:.27})
  taxi.update(20,{open:1})
  assert.equal(Boolean(await gone.ready),mounted>0)
  assert.equal(gone.root.children.length,mounted)
  const model=await taxi.ready
  assert.ok(model?.parent===taxi.root)
  assert.ok(close(get(taxi,'Boarding').rotation.z,0))
  assert.ok(get(taxi,'Glass').rotation.x>.9)
  taxi.dispose()
})

loaded('taxi flight model has five textured meshes and stays inside its stand through full motion',async()=>{
  const taxi=createTaxi()
  const model=await taxi.ready
  const body=get(taxi,'Chassis'),hood=get(taxi,'Canopy'),glass=get(taxi,'Glass')
  const step=get(taxi,'Boarding')
  assert.equal(model.children.length,5)
  assert.ok(glass.material.transparent&&glass.material.opacity>.2&&glass.material.opacity<.65)
  for(const map of ['normalMap','metalnessMap','roughnessMap','emissiveMap'])assert.ok(body.material[map]?.isTexture)
  let triangles=0
  for(const m of model.children) {
    assert.ok(m.isMesh&&m.material.map?.isTexture&&m.geometry.hasAttribute('uv'))
    for(const attr of Object.values(m.geometry.attributes))assert.ok(attr.array.every(Number.isFinite))
    assert.ok(m.geometry.index.array.every(i=>i<m.geometry.attributes.position.count))
    triangles+=m.geometry.index.count/3
  }
  assert.ok(triangles<6500)
  assert.ok(glass.material.forceSinglePass)
  const folded=step.rotation.z
  assert.ok(folded>2&&close(hood.rotation.x,0))
  for(let i=0;i<=40;i++) {
    const open=i/40
    taxi.update(i*.21,{open})
    const {min,max}=new Box3().setFromObject(taxi.root,true)
    assert.ok(close(min.y,0)&&max.y<=4.9)
    assert.ok(min.x>=-3.7&&max.x<=3.7)
    assert.ok(min.z>=-4.9&&max.z<=4.9&&max.z-min.z>6&&max.z-min.z<9)
    assert.ok(hood.matrix.equals(glass.matrix))
    if(open<.375)assert.ok(close(step.rotation.z,folded))
    if(open===1)assert.ok(max.y>4.5&&close(step.rotation.z,0))
  }
  taxi.update(-21,{open:-.5})
  assert.ok(close(hood.rotation.x,0)&&close(step.rotation.z,folded))
  taxi.dispose()
})

loaded('starboard taxi door folds out into the two usable steps below the sill',async()=>{
  const taxi=createTaxi(),ray=new Raycaster()
  await taxi.ready
  for(const open of [0,1]) {
    taxi.update(0,{open})
    taxi.root.updateMatrixWorld()
    ray.set(new Vector3(2.9,1.09,-.62),new Vector3(-1,0,0))
    const first=ray.intersectObject(taxi.root)[0]
    if(!open){
      assert.equal(first.object.name,'Boarding')
      continue
    }
    assert.ok(first.point.x<1.1)
    for(const [x,y,z] of taxiEntrance.slice(1)) {
      for(const dz of [-.37,0,.37]) {
        ray.set(new Vector3(x,y+2.12,z+dz),new Vector3(0,-1,0))
        const hit=ray.intersectObject(taxi.root)[0]
        assert.ok(hit&&close(hit.point.y,y),'blocked approach at '+x)
      }
    }
  }
  taxi.dispose()
})

loaded('individual taxi paint and motion retain shared glass, panels and texture maps',async()=>{
  const a=createTaxi({seed:3}),b=createTaxi({seed:4}),c=createTaxi({seed:3})
  await Promise.all([a.ready,b.ready,c.ready])
  const paint=taxi=>get(taxi,'Fairings').material
  assert.equal(paint(a).color.getHex(),paint(c).color.getHex())
  assert.equal(paint(a).color.getHex(),taxiEnamel(3))
  assert.notEqual(paint(a).color.getHex(),paint(b).color.getHex())
  assert.ok(paint(a).map===paint(b).map)
  for(const name of ['Chassis','Glass','Canopy','Boarding','Fairings']) {
    assert.ok(get(a,name).geometry===get(b,name).geometry)
    if(name!=='Fairings'&&name!=='Glass')assert.ok(get(a,name).material===get(b,name).material)
  }
  a.update(3,{open:1})
  assert.ok(get(a,'Glass').rotation.x>get(b,'Glass').rotation.x)
  let released=0,shared=0
  paint(a).addEventListener('dispose',()=>released++)
  get(a,'Chassis').material.addEventListener('dispose',()=>shared++)
  a.dispose()
  a.dispose()
  assert.equal(released,1)
  assert.equal(shared,0)
  b.dispose()
  c.dispose()
})


loaded('distant taxi has aligned opaque body and neutral enamel for instance colours',async()=>{
  const root=new Group(),model=await mountHull(root,'taxi-far')
  assert.equal(model.children.length,2)
  let tris=0
  for(const key of ['Chassis','Fairings']){
    const piece=model.getObjectByName(key)
    assert.ok(piece?.isMesh&&piece.parent===model)
    assert.ok(piece.position.length()<1e-5&&!piece.material.transparent&&piece.material.map)
    tris+=piece.geometry.index.count/3
  }
  assert.equal(model.getObjectByName('Fairings').material.color.getHex(),0xffffff)
  assert.ok(tris<1200)
  const {min,max}=new Box3().setFromObject(root,true)
  assert.ok(close(min.y,0)&&max.y<2.9&&min.z<-4&&max.z>3.7)
  disposeAssembly(root)
})
test('Kite passengers turn in the footwell and keep sole contact in both directions',()=>{
  const bones=['Foot.R','Foot.L','Hand.R','Hand.L','Head','Pelvis']
  for(const species of ['exuari','osari','human','kraylor']){
    const actor=closeActor({species,seed:1860250717,faction:'independent',role:'guest',form:'full'})
    const r=actor.root
    try{
      for(const board of [false,true]){
        const prev={}
        for(let i=0;i<=300;i++){
          const t=i/300*(board?boardTime:alightTime),f=taxiPassenger({},t,board)
          actor.show({x:f.x,y:f.y,z:f.z,yaw:f.yaw,action:f.sit>.999?'perch':'walk',feet:f,blend:1-f.relax,from:'idle',fromTime:0,time:t})
          r.updateMatrixWorld(true)
          for(const n of bones){
            const bone=r.getObjectByName(n),point=bone.getWorldPosition(new Vector3())
            if(i)assert.ok(point.distanceTo(prev[n])<.062,`${species} ${n} jump at ${t}`)
            prev[n]=point
            if(!n.startsWith('Foot')||f.relax)continue
            const a=n==='Foot.R'?0:2
            const sole=bone.localToWorld(new Vector3(0,-.087,.052))
            const tread=r.localToWorld(new Vector3(f[a+4],f[a+1]-f.y,f.x-f[a]))
            assert.ok(sole.distanceTo(tread)<.01,`${species} ${n} off tread at ${t}`)
          }
          assert.ok(prev['Foot.L'].distanceTo(prev['Foot.R'])>.20)
          if(!f.y)assert.equal(Math.sign(Math.sin(f.yaw)),board?-1:1)
        }
      }
    }finally{actor.dispose()}
  }
})
