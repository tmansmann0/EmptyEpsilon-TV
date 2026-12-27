import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { withHulls } from './fixtures/hulls.js'
import { createTram,timetable } from '../client/space/hangar/tram.js'
import { seedOf } from '../client/hangar-traffic.js'

const near=(a,b,eps=1e-5)=>assert.ok(Math.abs(a-b)<eps,a+' != '+b)
const street=length=>({x:length/2,z:0,yaw:0,length})
const people={traveller(){}}
const matrix=(group,index)=>{
  const m=new T.Matrix4()
  group.getMatrixAt(index,m)
  return m
}
const count=root=>{
  const budget={draws:0,triangles:0}
  root.traverseVisible(m=>{
    if(!m.isMesh)return
    budget.draws++
    budget.triangles+=m.geometry.index.count/3*(m.count??1)
  })
  return budget
}

test('the line registers all passengers before a late train arrives and honours the last seek',async t=>{
  await withHulls(async()=>{
    const routes=[]
    const length=1415,line=0,key=73
    const tram=createTram(street(length),line,{traveller(...args){routes.push(args)}},key)
    t.after(tram.dispose)
    const retired=createTram(street(length),line,people,key)
    const clock=timetable(length,line)
    const delay=seedOf(key,line,-1)%340*.047+.16*clock.period
    assert.equal(routes.length,24*clock.stations.length)
    assert.equal(new Set(routes.map(([o,name])=>name)).size,routes.length)
    for(const [origin,tag,points] of routes) {
      assert.equal(origin.x,0)
      const x=Number(tag.split('-')[1])
      assert.ok(clock.stations.includes(x))
      for(const [u,z,y] of points){
        near(y,18.77+1.046)
        assert.ok(Math.abs(u-x)<30&&Math.abs(z)>3.62&&Math.abs(z)<6.51)
      }
    }
    tram.update(748)
    tram.update(3-delay)
    retired.dispose()
    assert.equal(await retired.ready,null)
    assert.equal(retired.root.children.length,0)
    const lineModel=await tram.ready
    const [,first,second]=lineModel.children
    near(first.position.x,51)
    near(first.position.z,-1.85)
    near(second.position.z,1.85)
    const left=matrix(first.getObjectByName('Platform doors'),0)
    near(left.elements[12],-1.5*15.3-4.52-.382-.782)
    const paint=first.getObjectByName('Coach').material
    for(const key of ['map','roughnessMap','normalMap','metalnessMap','emissiveMap'])assert.ok(paint[key]?.isTexture)
    assert.equal(paint,second.getObjectByName('Coach').material)
  })
})

test('the same stamped enamel changes routes without moving the cabin and roof UVs',async t=>{
  await withHulls(async()=>{
    const lines=[0,1,2].map(key=>createTram(street(1415),0,people,key))
    for(const line of lines)t.after(line.dispose)
    const models=await Promise.all(lines.map(line=>line.ready))
    const cars=models.map(m=>m.getObjectByName('Coach'))
    const uv=cars.map(c=>c.geometry.attributes.uv)
    let painted=0,plain=0
    for(let i=0;i<uv[0].count;i++){
      const v=uv[0].getY(i)
      if(v<.125)painted++
      else plain++
      for(const k of [1,2]){
        near(uv[k].getX(i),uv[0].getX(i))
        near(uv[k].getY(i),v<.125?v+k*.125:v)
      }
    }
    assert.ok(painted>50&&plain>100)
    assert.equal(cars[0].material,cars[2].material)
    const door=models[1].getObjectByName('Platform doors')
    let retired=false,paintLost=false
    door.addEventListener('dispose',()=>{retired=true})
    cars[1].material.addEventListener('dispose',()=>{paintLost=true})
    lines[1].dispose()
    assert.ok(retired&&!paintLost)
    lines[0].update(915)
  })
})

test('boarding leaves retract into real pockets while the wheels track either direction',async t=>{
  await withHulls(async()=>{
    const track=timetable(1415)
    const tram=createTram(street(1415),0,people,73)
    t.after(tram.dispose)
    const [,train]=(await tram.ready).children
    const doors=train.getObjectByName('Platform doors')
    const wheels=train.getObjectByName('Wheelsets')
    doors.geometry.computeBoundingBox()
    near(doors.geometry.boundingBox.getSize(new T.Vector3()).x,.764)
    assert.equal(doors.count,32)
    assert.equal(wheels.count,16)
    const phase=seedOf(73,0,-1)%340*.047+.16*track.period
    function seek(t){
      tram.update(t-phase)
      tram.root.updateMatrixWorld()
    }
    for(let f=-24;f<=480;f++){
      const t=f*track.period/480
      seek(t)
      const p=track.sample(t)
      near(train.position.x,p.x)
      if(p.open>0)near(p.x,track.stations[p.index])
      for(let i=0;i<16;i++){
        const wheel=matrix(wheels,i).elements
        const a=matrix(doors,2*i).elements,b=matrix(doors,2*i+1).elements
        near(wheel[0],Math.cos(-p.x/.315))
        near(wheel[1],Math.sin(-p.x/.315))
        near(wheel[13]-.315,-.005)
        near(Math.abs(wheel[14]),1.27)
        near((a[12]+b[12])/2,wheel[12])
        near(b[12]-a[12],.764+1.564*p.open)
      }
    }
    const x=51-1.5*15.3-4.52
    const ray=new T.Raycaster(new T.Vector3(x+.13,20.47,-4.14),new T.Vector3(0,0,1),0,4.61)
    const solids=[train.getObjectByName('Coach'),doors]
    seek(0)
    assert.equal(ray.intersectObjects(solids,false)[0].object,doors)
    seek(2)
    assert.equal(ray.intersectObjects(solids,false).length,0)
    const parked=[doors.instanceMatrix.version,wheels.instanceMatrix.version]
    seek(3.08)
    assert.deepEqual([doors.instanceMatrix.version,wheels.instanceMatrix.version],parked)
  })
})

test('the full route stays inside its budget and recovers on cue across camera changes',async t=>{
  await withHulls(async()=>{
    for(const [length,line] of [[1415,0],[1480,2],[1858.1,1],[1924,2]]){
      const tram=createTram(street(length),line,people,73)
      t.after(tram.dispose)
      const model=await tram.ready
      const stations=timetable(length,line).stations
      const platforms=model.getObjectByName('Platform shelters')
      assert.equal(platforms.count,stations.length)
      for(const [i,x] of stations.entries())near(matrix(platforms,i).elements[12],x,.00009)
      const all=count(model)
      assert.ok(all.draws<=10&&all.triangles<=15700)
      const cam=new T.PerspectiveCamera(49,16/9,.001,100)
      const frame=new T.Group()
      frame.scale.setScalar(.01)
      frame.add(tram.root)
      cam.position.set(length*.005,.27,18.6)
      cam.lookAt(length*.005,.18,0)
      cam.updateMatrixWorld()
      tram.update(37,cam)
      const far=count(model)
      assert.ok(far.draws<=7&&far.triangles<=3800)
      assert.equal(platforms.count,0)
      assert.equal(model.getObjectByName('Distant shelters').count,stations.length)
      assert.equal(model.getObjectByName('Platform doors').count,32)
      const later=model.children[1].position.x
      cam.lookAt(length*.005,.27,25)
      cam.updateMatrixWorld()
      tram.update(701,cam)
      assert.equal(count(model).triangles,0)
      tram.update(37)
      assert.deepEqual(count(model),all)
      near(model.children[1].position.x,later)
    }
  })
})
