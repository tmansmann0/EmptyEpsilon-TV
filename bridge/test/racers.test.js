import {parked} from './overhaul-assets.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {withHulls} from './fixtures/hulls.js'
import {fleetResource} from '../client/space/hangar/fleet-model.js'
import {createRacers,racerPaint} from '../client/space/hangar/racers.js'

const close=(x,y,tol=1e-5)=>assert.ok(Math.abs(x-y)<tol,x+' ≠ '+y)
const center=o=>new T.Vector3().setFromMatrixPosition(o.matrixWorld)
const parts=(o,name)=>{
  const result=[]
  o.traverse(p=>{if(p.name===name)result.push(p)})
  return result
}

async function build(t,seed=0){
  const meshes=[]
  const r=await withHulls(async()=>{
    const race=createRacers({seed})
    assert.ok(await race.ready)
    return race
  })
  t.after(r.dispose)
  r.root.traverse(o=>{if(o.isMesh)meshes.push(o)})
  const get=name=>r.root.getObjectByName(name)
  function sample(time){
    r.update(time)
    r.root.updateMatrixWorld(true)
  }
  return {...r,meshes,sample,get}
}

test('two skiffs and both robots stay inside the stand with clear crew lanes',async t=>{
  const {meshes,sample}=await build(t,0xffffffff)
  let triangles=0
  for(const m of meshes){
    const g=m.geometry
    assert.ok(g.index.array.every(i=>i<g.attributes.position.count))
    for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite))
    assert.ok(!m.material.isShaderMaterial)
    triangles+=g.index.count/3
  }
  assert.ok(meshes.length<=7&&triangles<33500)
  const box=new T.Box3(),p=new T.Vector3()
  let aisle=Infinity,console=Infinity
  for(let j=0;j<68;j++){
    sample(j*.399)
    for(const m of meshes){
      if(j&&!m.isSkinnedMesh&&!m.name.endsWith('Glass'))continue
      for(let i=0;i<m.geometry.attributes.position.count;i++){
        m.getVertexPosition(i,p).applyMatrix4(m.matrixWorld)
        box.expandByPoint(p)
        if(p.y<.08||p.y>2.6)continue
        aisle=Math.min(aisle,Math.abs(p.x))
        console=Math.min(console,Math.hypot(Math.abs(p.x)-11.46,p.z-10.12))
      }
    }
  }
  assert.ok(box.min.x>=-20&&box.max.x<=20)
  assert.ok(box.min.z>=-11&&box.max.z<=11)
  assert.ok(box.max.y<17)
  close(box.min.y,0)
  assert.ok(aisle>3&&console>.92)
})

test('each clamp takes its pin before extracting the loaded turbine and releases it in the open test rack',async t=>{
  const {get,sample}=await build(t)
  for(const [name,side,delay] of [['Left pit',-1,0],['Right pit',1,9.71]]){
    const bay=get(name),part=n=>bay.getObjectByName(n)
    const elbow=part('Pit elbow'),shoulder=part('Pit shoulder'),wrist=part('Pit wrist')
    const eye=part('Lifting pin'),hook=part('Chuck centre'),core=part('Turbine cartridge')
    const jaw=part('Pit jaw 1'),left=part('Test shutter -1'),right=part('Test shutter 1')
    const vane=part('Air brake')||part('Steering vane')
    const last=new T.Quaternion()
    let out=0,run=0,locked=0,sweep=0
    for(let i=0;i<=270;i++){
      sample(i*.1-3.9-delay)
      const {x,y,z}=core.position
      close(center(shoulder).distanceTo(center(elbow)),4.64)
      close(center(elbow).distanceTo(center(wrist)),4.23)
      if(i)assert.ok(shoulder.quaternion.angleTo(last)<.12)
      last.copy(shoulder.quaternion)
      if(jaw.position.x<.589)close(center(eye).distanceTo(center(hook)),0)
      if(side*x>3.641&&side*x<7.802){
        close(z,4.22)
        close(jaw.position.x,.327)
        out++
      }
      if(z<1.99){
        close(x,side*7.803)
        close(y,5.732)
        assert.ok(right.position.x-left.position.x>4)
      }
      if(z<.22&&jaw.position.x>.58){
        close(z,.209)
        run++
      }
      if(z===2.19&&jaw.position.x<.328)locked++
      if(Math.abs(vane.rotation.x)+Math.abs(vane.rotation.y)>.01){
        close(x,side*3.64)
        close(z,2.19)
        sweep++
      }
    }
    assert.ok(out>60&&run>20&&locked>2&&sweep>28)
  }
})

test('the glazing lifts away from the actual seat and both dampers keep contact at every opening angle',async t=>{
  const {get,sample}=await build(t)
  for(const [bay,offset] of [[get('Left pit'),0],[get('Right pit'),9.71]]){
    const key=offset?'Twin':'Single'
    const glass=bay.getObjectByName(key+'Glass'),frame=get('Race hulls')
    const bases=parts(bay,'Damper base'),pins=parts(bay,'Sill pin')
    assert.equal(pins.length,2)
    const latch=bay.getObjectByName('Canopy latch')
    const ray=(p,dir)=>new T.Raycaster(new T.Vector3(...p).applyMatrix4(bay.matrixWorld),
      new T.Vector3(...dir).transformDirection(bay.matrixWorld),0,2.66)
    for(let i=0;i<=47;i++){
      sample(i*.1-4.8-offset)
      for(let j=0;j<2;j++){
        const end=new T.Vector3(0,0,1).applyMatrix4(bases[j].matrixWorld)
        close(end.distanceTo(center(pins[j])),0)
      }
    }
    sample(20-offset)
    const cross=ray([-1.33,2.31,.32],[1,0,0])
    assert.equal(cross.intersectObject(glass).length,2)
    assert.ok(center(latch).y<1.8)
    sample(-offset)
    assert.equal(cross.intersectObjects([glass,frame],false).length,0)
    assert.ok(center(latch).y>6)
    const seat=ray([0,2.174,.679],[0,0,-1]).intersectObject(frame)
    assert.ok(seat[0].distance>.72&&seat[0].distance<.84)
  }
})

test('a technician can reach the centre button and both gauges respond to their own turbine',async t=>{
  const {get,meshes,sample}=await build(t)
  sample(0)
  for(const s of [-1,1]){
    const ray=new T.Raycaster(new T.Vector3(11.46*s,1.15,10.12),new T.Vector3(0,0,-1))
    const [hit]=ray.intersectObjects(meshes,false)
    close(hit.distance,.93)
    assert.equal(hit.object.name,'Racers and stands / enamel')
    const lamp=hit.object.material.emissiveMap
    assert.equal(lamp.channel,1)
    const px=Math.floor(hit.uv1.x*lamp.image.width)
    assert.ok(px>0&&lamp.image.data[4*px+1]>140)
    sample(s===1?0:9.71)
    assert.ok(get('Telemetry '+s).rotation.z<.6)
    assert.ok(get('Telemetry '+(-s)).rotation.z>2)
  }
})

test('liveries and timing are seeded, seeking is reversible and placement stays with the caller',async t=>{
  const a=await build(t,7),b=await build(t,7),c=await build(t,8)
  const paint=r=>r.get('Race hulls').geometry.attributes.color.array
  assert.deepEqual(paint(a),paint(b))
  assert.notDeepEqual(paint(a),paint(c))
  const sample=(pit,t)=>{
    pit.sample(t)
    const out=[]
    pit.root.traverse(o=>{if(o.isBone)out.push(o.matrix.toArray())})
    return out
  }
  a.root.scale.setScalar(.01)
  a.root.rotation.y=.793
  a.root.position.set(81,-9,61)
  a.root.updateMatrix()
  const pose=a.root.matrix.clone(),start=sample(a,3.35)
  assert.notDeepEqual(start,sample(a,12.12))
  assert.deepEqual(start,sample(a,3.35))
  assert.deepEqual(start,sample(b,3.35))
  assert.notDeepEqual(start,sample(c,3.35))
  assert.ok(a.root.matrix.equals(pose))
})

test('the race pit releases its shared skeleton once and leaves the common plating intact',async t=>{
  const {root,dispose}=await build(t,202602)
  new T.Group().add(root)
  const waiting=new Set()
  const watch=o=>{
    if(fleetResource(o))return
    waiting.add(o)
    o.addEventListener('dispose',()=>waiting.delete(o))
  }
  const skeleton=root.getObjectByName('Pit machinery / enamel').skeleton
  const plating=root.getObjectByName('Racers and stands / enamel').material.map
  const unexpected=()=>assert.fail('freed the shared plating')
  plating.addEventListener('dispose',unexpected)
  root.traverse(o=>{
    if(!o.isMesh)return
    if(o.isSkinnedMesh)assert.equal(o.skeleton,skeleton)
    watch(o.geometry)
    watch(o.material)
  })
  skeleton.computeBoneTexture()
  watch(skeleton.boneTexture)
  dispose()
  plating.removeEventListener('dispose',unexpected)
  assert.equal(waiting.size,0)
  assert.equal(root.parent,null)
})

test('swapping bays keeps the removable socket outboard and the other intake under the same livery',async t=>{
  const normal=await build(t),swapped=await build(t,32)
  for(const [stand,flip] of [[normal,false],[swapped,true]]) {
    stand.sample(9)
    for(const s of [-1,1]) {
      const prefix=(s>0)!==flip?'Twin':'Single'
      const bay=stand.get(s>0?'Right pit':'Left pit')
      const hull=stand.get('Race hulls')
      const mat=hull.material
      assert.ok(mat.map&&mat.normalMap&&mat.roughnessMap&&mat.metalnessMap&&mat.emissiveMap)
      assert.ok(fleetResource(mat.map))
      assert.ok(bay.getObjectByName(prefix+'Glass'))
      for(const sign of [-1,1]) {
        const from=new T.Vector3(sign*3.64,1.755,3.11).applyMatrix4(bay.matrixWorld)
        const dir=new T.Vector3(0,0,-1).transformDirection(bay.matrixWorld)
        const [hit]=new T.Raycaster(from,dir).intersectObject(hull)
        assert.ok(hit)
        close(hit.distance,3.11-(sign===s?1.503:2.359))
      }
    }
  }
})

test('parked skiffs retain separate team paint at each angled bay',async t=>{
  const colors=racerPaint(0xffffffff)
  assert.notEqual(colors.LeftLacquer,colors.RightLacquer)
  const {root,bounds}=await parked(t,'racers',['Equipment',...Object.keys(colors)],1200)
  assert.ok(bounds.min.x>=-20&&bounds.max.x<=20&&bounds.min.z>=-11&&bounds.max.z<=11)
  assert.ok(bounds.max.y>9&&bounds.max.y<10)
  const near=await build(t,0xffffffff)
  const rgb=near.get('Race hulls').geometry.attributes.color
  const match=new T.Color()
  for(const [key,hex] of Object.entries(colors)){
    const team=new T.Box3().setFromObject(root.getObjectByName(key),true)
    assert.ok(key==='LeftLacquer'?team.max.x<0:team.min.x>0)
    let found=false
    for(let i=0;i<rgb.count&&!found;i++)found=match.fromBufferAttribute(rgb,i).getHex()===hex
    assert.ok(found)
  }
})
