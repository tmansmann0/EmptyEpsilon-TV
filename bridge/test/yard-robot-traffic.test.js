import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Matrix4,PerspectiveCamera,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {withHulls} from './fixtures/hulls.js'
import {seedOf} from '../client/hangar-traffic.js'
import {motorPool} from '../client/space/hangar/motor-pool.js'
import {fleet,service,createBusway} from '../client/space/hangar/busway.js'
import {harbourPlan,offset} from '../client/space/hangar/plan.js'
import {apronShuttles} from '../client/space/hangar/shuttles.js'
import {carriage} from '../client/space/hangar/departures.js'
import {sightline} from '../client/space/hangar/sightline.js'
import {disposeAssembly} from '../client/space/hangar/assembly.js'
import {mountHull,releaseHulls} from '../client/space/hangar/fleet-model.js'

const close=(a,b,tol=1e-5)=>assert.ok(Math.abs(a-b)<tol,`${a} ≠ ${b}`)
const match=(a,b)=>a.elements.forEach((v,i)=>close(v,b.elements[i]))
const instance=(mesh,i=0)=>{
  const matrix=new Matrix4()
  mesh.getMatrixAt(i,matrix)
  return matrix
}
const point=(mesh,i)=>new Vector3().fromBufferAttribute(mesh.geometry.attributes.position,i)
const dark={sample:()=>0},far={sample:()=>5}
const radius=14,length=2*Math.PI*radius
const circle={length,sample:d=>({angle:Math.atan2(Math.sin(d/radius),Math.cos(d/radius))})}

// Use the normal fleet loader, without a renderer or an artificial clock.
async function convoy(kinds,road,run) {
  const root=new Group(),pool=motorPool(root)
  const lanes=[{trains:[...kinds].map(yard=>({cars:[{kind:'courier',yard,sx:1,sy:1,sz:1,color:0xffffff}]}))}]
  const route=pool.route(root,lanes,fleet,false,road)
  const cars=lanes[0].trains.map(train=>train.cars[0])
  const mesh=name=>root.getObjectByName('Busway '+name)
  function render(ppm,t=0,d=0,open=0,m=new Matrix4()) {
    pool.begin({sample:()=>4,projected:()=>ppm})
    route.start()
    const old=cars.map(car=>route.vehicle(car,m,1,t,d,open))
    pool.finish()
    return old
  }
  try {
    pool.begin(dark)
    pool.finish()
    await pool.ready
    await run({root,mesh,render})
  } finally {
    pool.dispose()
    disposeAssembly(root)
  }
}

test('a missing robot file keeps the original loaded courier available at either distance',()=>withHulls(async()=>{
  const load=GLTFLoader.prototype.loadAsync,warn=console.warn
  let failures=0
  GLTFLoader.prototype.loadAsync=async function(url,...args) {
    if(url.endsWith('/yard-robots.glb'))throw Error('fixture • missing model')
    return load.call(this,url,...args)
  }
  console.warn=(text,...args)=>{
    if(text==='Could not load hangar model yard-robots')failures++
    else warn(text,...args)
  }
  try {
    await convoy('ABC',null,({mesh,render})=>{
      assert.deepEqual(render(100),[true,true,true])
      assert.equal(mesh('courier').count,3)
      assert.equal(mesh('yard machinery'),undefined)
      assert.deepEqual(render(2),[false,false,false])
      assert.equal(mesh('courier · distant').count,3)
      assert.equal(failures,1)
    })
  } finally {console.warn=warn}
}))

test('seeded tractors rotate through each lane without changing dispatch order or headways',()=>{
  for(const sign of [-1,1]){
    const run=()=>service(1186,sign,1800,true,.35)
    const line=run()
    assert.deepEqual(line,run())
    const types=line.trains.map(t=>t.cars[0].yard).filter(Boolean)
    assert.ok(types.length>=6)
    for(let i=0;i+3<=types.length;i++)assert.equal(new Set(types.slice(i,i+3)).size,3)
    assert.ok(service(1186,sign,1800,false,.35).trains.every(t=>!t.cars[0].yard))
  }
})

test('the three designs share two animated draws and recycle road axles, with separate tyre and track contacts',()=>
  withHulls(()=>convoy('ABC',null,({root,mesh,render})=>{
    const marks=root.getObjectByName('Apron shadows')
    assert.deepEqual(render(100),[false,false,false])
    const enamel=mesh('yard machinery'),tracks=mesh('crawler belts')
    assert.equal(mesh('axle').count,6)
    assert.equal(mesh('courier').count,0)
    assert.equal(mesh('courier · distant').count,0)
    assert.equal(marks.geometry.drawRange.count,(10+8+10)*6)
    assert.equal((enamel.geometry.drawRange.count+tracks.geometry.drawRange.count)/3,
      1746+1996+1994+3*170)
    for(const item of [enamel,tracks]){
      assert.ok(item.visible&&item.material.normalMap&&item.material.map)
      const g=item.geometry
      assert.ok(g.index.array.subarray(0,g.drawRange.count).every(i=>i<g.attributes.position.count))
      assert.ok(g.attributes.position.array.every(Number.isFinite))
    }
    render(34.99)
    for(const id of 'ABC')assert.equal(mesh('yard '+id+' · distant').count,1)
    assert.equal(mesh('yard Cart · distant').count,3)
    assert.equal(mesh('axle').count,0)
    assert.equal(marks.geometry.drawRange.count,6*6)
    assert.ok(!tracks.visible&&!enamel.visible)
    render(35)
    assert.ok(enamel.visible&&tracks.visible)
    render(0)
    assert.ok(!root.children.some(o=>o.visible))
  })))

test('truck and rolling case meet at a single pin on a pitched bend at both detail levels',()=>
  withHulls(()=>convoy('A',circle,({mesh,render})=>{
    const base=new Matrix4().makeRotationY(-.89).multiply(new Matrix4().makeRotationZ(.17))
    base.setPosition(13,5.5,-8)
    const d=length*4+.011
    const pin=base.clone().multiply(new Matrix4().makeTranslation(.084,.206,0))
    const robot=pin.clone().multiply(new Matrix4().makeRotationY(-.855/radius))
      .multiply(new Matrix4().makeTranslation(.771,-.206,0))
    const cart=pin.clone().multiply(new Matrix4().makeRotationY(.8/radius))
    render(9,11,d,0,base)
    match(instance(mesh('yard A · distant')),robot)
    match(instance(mesh('yard Cart · distant')),cart)
    render(127,11,d,0,base)
    for(const [i,u] of [-.482,-1.285].entries()){
      const axis=new Matrix4().makeRotationZ(-d/.151).scale(new Vector3(.151,.151,.588))
      axis.setPosition(u,-.055,0)
      match(instance(mesh('axle'),i),axis.premultiply(cart))
    }
  })))

test('crawler belts travel independently through tangent wraps and scrub back to the same pose',()=>
  withHulls(()=>convoy('B',circle,({mesh,render})=>{
    const tracks=mesh('crawler belts'),paint=mesh('yard machinery')
    const period=1.872+.406*Math.PI
    function check(t,d) {
      render(115,t,d)
      const uv=tracks.geometry.attributes.uv
      const vertices=1+Math.max(...tracks.geometry.index.array.subarray(0,tracks.geometry.drawRange.count))
      for(const [side,w] of [-.419,.419].entries()) {
        const v=uv.getY(side*vertices/2)
        const delta=v+d*(1-w/radius)/period
        close(delta,Math.round(delta))
      }
    }
    check(2,length/2-.86)
    const before=paint.geometry.attributes.position.array.slice(),track=tracks.geometry.attributes.position.array.slice()
    check(11,length/2-.84)
    assert.notDeepEqual(tracks.geometry.attributes.position.array,track)
    check(-2,-length-.91)
    check(61,length*89+.11)
    check(2,length/2-.86)
    assert.deepEqual(paint.geometry.attributes.position.array,before)
    assert.deepEqual(tracks.geometry.attributes.position.array,track)
  })))

test('the inspection stop turns the scanner and lifts the tools while the wheels and cargo stay put',()=>
  withHulls(async()=>{
    const depot=new Group(),model=await mountHull(depot,'yard-robots')
    try {
      for(const id of 'ABC')await convoy(id,circle,({mesh,render})=>{
        const offsets={},paint=mesh('yard machinery')
        let vertex=0
        model.getObjectByName(id).traverse(part=>{
          if(!part.isMesh||part.name.startsWith('B-Belt'))return
          offsets[part.name.slice(2)]=vertex
          vertex+=part.geometry.attributes.position.count
        })
        const names=['Tilt','Mast',id==='B'?'Roll01':'WheelF1','Cart']
        if(id==='C')names.push('Upper1','Rotor0')
        offsets.Cart=vertex
        render(120,.44,19)
        const before=names.map(key=>point(paint,offsets[key]))
        render(120,.44,19,1)
        for(const [i,key] of names.entries()) {
          const distance=before[i].distanceTo(point(paint,offsets[key]))
          if(['Cart','Roll01','WheelF1'].includes(key))close(distance,0)
          else assert.ok(distance>.001,id+' '+key)
        }
        render(120,.44,19.13)
        assert.ok(point(paint,offsets[names[2]]).distanceTo(before[2])>.01)
      })
    } finally {releaseHulls(depot)}
  }))

test('Orbital runs all three designs through the apron and trunk roads in the same 4K pool',()=>withHulls(async()=>{
  const crew={seed:3279208689,species:['human'],robots:['tug']}
  const plan=harbourPlan('orbital',2552150947)
  const root=new Group(),pool=motorPool(root)
  const local=apronShuttles(plan,crew,null,pool),streets=[local]
  root.add(local.root)
  for(const street of plan.streets) {
    const road=createBusway({pool,length:street.length,covered:true,density:street.density,
      seed:seedOf(crew.seed,street.x,street.z,'loop'),robots:crew.robots})
    const p=offset(street,-street.length/2)
    road.root.position.set(p.x,0,p.z)
    road.root.rotation.y=p.yaw
    root.add(road.root)
    streets.push(road)
  }
  const mesh=id=>root.getObjectByName('Busway yard '+id+' · distant')
  function frame(eye,t) {
    pool.begin(eye)
    for(const road of streets)road.update(t,null,eye)
    pool.finish()
  }
  try {
    pool.begin(dark)
    pool.finish()
    await pool.ready
    frame(far,0)
    const before=Array.from('ABC',id=>instance(mesh(id)))
    for(const id of 'ABC'){
      const trains=local.traffic.trains.filter(t=>t.cars[0].yard===id)
      assert.ok(trains.length>3&&mesh(id).count>trains.length+3)
    }
    frame(far,1)
    for(const [i,id] of [...'ABC'].entries())assert.ok(!instance(mesh(id)).equals(before[i]))
    frame(far,0)
    for(const [i,id] of [...'ABC'].entries())match(instance(mesh(id)),before[i])
    const train=local.traffic.trains.find(t=>t.cars[0].yard==='B')
    const p=carriage(plan.roads,train.run-1.5,3)
    const camera=new PerspectiveCamera(59,16/9,.1,2500)
    camera.position.set(p.x+p.s*43,p.y+4,p.z+p.c*43)
    camera.lookAt(p.x,p.y+.7,p.z)
    camera.updateMatrixWorld(true)
    camera.userData.outputHeight=2160
    const lens=sightline().set(root,camera)
    assert.ok(lens.sample(p.x,p.y,p.z,4)<35&&lens.projected(p.x,p.y,p.z,4)>35)
    frame(lens,0)
    assert.ok(root.getObjectByName('Busway crawler belts').visible)
    assert.equal(root.getObjectByName('Busway courier').count,0)
    assert.equal(root.getObjectByName('Busway courier · distant').count,0)
  } finally {
    for(const s of streets)s.dispose()
    pool.dispose()
    disposeAssembly(root)
  }
}))
