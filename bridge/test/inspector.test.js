import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createInspector } from '../client/space/hangar/inspector.js'
import { withHulls } from './fixtures/hulls.js'

const types=['lens','fork','repair']
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' differs from '+b)
function pose(model){
  model.updateMatrixWorld()
  return model.children.filter(o=>o.isBone).flatMap(o=>o.matrixWorld.elements)
}

test('contact and caller transform survive a late load, an immediate departure and a replay',()=>withHulls(async()=>{
  let woke=0
  const bot=createInspector({kind:'repair',seed:21,wake:()=>woke++})
  const retired=createInspector({kind:'lens',wake:()=>woke++})
  retired.dispose()
  bot.root.position.set(8,-5,4)
  bot.root.rotation.set(.13,1.66,-.4)
  bot.root.scale.setScalar(.01)
  bot.update(41.5,.63)
  const target=bot.tip.getWorldPosition(new T.Vector3())
  const forward=bot.tip.getWorldDirection(new T.Vector3())
  assert.equal(await retired.ready,null)
  const model=await bot.ready
  assert.equal(woke,1)
  const initial=pose(model)
  bot.update(-15,2)
  close(bot.tip.position.z,.711)
  assert.notDeepEqual(pose(model),initial)
  bot.update(41.5,.63)
  assert.deepEqual(pose(model),initial)
  close(target.distanceTo(bot.tip.getWorldPosition(new T.Vector3())),0)
  close(forward.distanceTo(bot.root.getWorldDirection(new T.Vector3())),0)
  assert.equal(model.parent,bot.root)
  bot.dispose()
}))

test('each mechanism stays in the approach envelope with its beam just clear of the optical face',()=>withHulls(async()=>{
  const p=new T.Vector3()
  for(const [k,kind] of types.entries()){
    const bot=createInspector({kind,seed:73})
    const model=await bot.ready
    const meshes=model.children.filter(o=>o.isMesh)
    assert.equal(meshes.length,2)
    const triangles=meshes.reduce((n,o)=>n+o.geometry.index.count/3,0)
    assert.ok(triangles<=1000)
    const skin=meshes.find(o=>o.isSkinnedMesh)
    assert.ok(skin.geometry.attributes.skinIndex.isInterleavedBufferAttribute)
    for(const key of ['map','emissiveMap','normalMap','roughnessMap','metalnessMap'])
      assert.ok(skin.material[key].isTexture)
    const eye=model.getObjectByName(['LensIris','ForkMeter','RepairEye'][k])
    eye.geometry.computeBoundingBox()
    const extent=new T.Box3()
    for(let frame=0;frame<130;frame++){
      bot.update(frame*.297,frame%3===0?0:frame%3===1?1:frame/130)
      bot.root.updateMatrixWorld()
      // Each rigid bone retains its pivot-space source for exact bounds.
      for(const part of model.children){
        if(part.isSkinnedMesh)continue
        const v=part.geometry.attributes.position
        for(let i=0;i<v.count;i++)
          extent.expandByPoint(p.fromBufferAttribute(v,i).applyMatrix4(part.matrixWorld))
      }
      close(eye.position.z+eye.geometry.boundingBox.max.z+.001,bot.tip.position.z)
      close(bot.tip.position.x,0)
      close(bot.tip.position.y,kind==='repair'?-.043:0)
    }
    assert.ok(extent.min.x>=-.8&&extent.max.x<=.8&&extent.max.x-extent.min.x>1.4)
    assert.ok(extent.min.y>=-.5&&extent.max.y<=.6)
    assert.ok(extent.min.z>=-.45&&extent.max.z<=[.485,.67,.765][k])
    bot.dispose()
  }
}))

test('independent inspectors share their maps and retain fixed link lengths through both strokes',()=>withHulls(async()=>{
  const a=createInspector({kind:'repair',seed:101})
  const b=createInspector({kind:'repair',seed:203})
  const [m,n]=await Promise.all([a.ready,b.ready])
  const material=model=>model.children.find(o=>o.isSkinnedMesh).material
  const left=material(m),right=material(n)
  assert.notEqual(left,right)
  assert.equal(left.map,right.map)
  let disposed=false
  left.map.addEventListener('dispose',()=>{disposed=true})
  const rest=pose(n),flux=right.emissiveIntensity
  for(let i=0;i<=64;i++){
    a.update(i*.21,1-Math.abs(i-32)/32)
    for(const side of ['Left','Right']){
      const shoulder=m.getObjectByName('Upper'+side)
      const elbow=m.getObjectByName('Lower'+side)
      const wrist=m.getObjectByName('Wrist'+side)
      close(shoulder.position.distanceTo(elbow.position),.318)
      close(elbow.position.distanceTo(wrist.position),.34)
    }
  }
  assert.deepEqual(pose(n),rest)
  assert.equal(right.emissiveIntensity,flux)
  a.dispose()
  assert.equal(disposed,false)
  b.update(3,1)
  assert.notDeepEqual(pose(n),rest)
  assert.ok(right.emissiveIntensity>flux)
  b.dispose()
}))

test('caliper pickups stay seated and the surveyor recentres its pupil during extension',()=>withHulls(async()=>{
  const fork=createInspector({kind:'fork',seed:28})
  const lens=createInspector({kind:'lens',seed:9})
  const [f,l]=await Promise.all([fork.ready,lens.ready])
  const insert=l.getObjectByName('LensIris')
  const readings=[]
  const brow=l.getObjectByName('LensCollet')
  for(const u of [0,.24,.75,1]){
    fork.update(6.4,u)
    lens.update(6.4,u)
    f.updateMatrixWorld()
    for(const side of ['Left','Right']){
      const jaw=f.getObjectByName('Fork'+side)
      const cursor=f.getObjectByName('Pulse'+side)
      const local=jaw.worldToLocal(cursor.position.clone())
      close(local.z,.359)
      close(local.x,side==='Left'?-.006:.006)
      close(local.y,-.362)
    }
    close(l.getObjectByName('LensEye').position.z,insert.position.z)
    readings.push(Math.hypot(insert.position.x,insert.position.y))
    const ahead=insert.position.z+.34
    assert.ok(brow.position.z<ahead)
  }
  assert.ok(readings.every((r,i)=>!i||r<readings[i-1]))
  close(readings.at(-1),0)
  lens.dispose()
  fork.dispose()
}))

test('Kestrel shoulder sockets clear both axles and the yellow hull throughout the sweep',()=>withHulls(async()=>{
  const kit=createInspector({kind:'fork',seed:17})
  const model=await kit.ready
  const hull=model.getObjectByName('Fork').geometry
  const p=new T.Vector3(),epsilon=1e-6
  // Prove separation on the exported triangles, not just at a handful
  // of times. Pitch around X preserves every axial and radial distance.
  const triangles=(geometry,fn)=>{
    const tri=[new T.Vector3(),new T.Vector3(),new T.Vector3()]
    for(let i=0;i<geometry.index.count;i+=3){
      for(let k=0;k<3;k++)tri[k].fromBufferAttribute(geometry.attributes.position,geometry.index.getX(i+k))
      fn(tri)
    }
  }
  const bore=Array.from({length:8},(_,i)=>new T.Vector3(0,
    Math.cos(Math.PI*(i+.5)/4),Math.sin(Math.PI*(i+.5)/4)))
  for(const [name,s] of [['Left',-1],['Right',1]]){
    const joint=model.getObjectByName('Fork'+name)
    const probe=model.getObjectByName('Pulse'+name)
    const hub=joint.position
    close(hub.x,s*.557)
    let shaft=0,socket=0
    triangles(hull,tri=>{
      // Beyond the .395 m wing, only the fitted bearing may protrude.
      // Only its narrow pin continues into the turning cup.
      const x=Math.max(...tri.map(v=>v.x*s))
      if(x<.395+epsilon)return
      shaft=Math.max(x,shaft)
      for(const v of tri)assert.ok(Math.hypot(v.y-hub.y,v.z-hub.z)<=(x>.459?.041:.087)+epsilon)
    })
    close(shaft,.474)
    triangles(joint.geometry,tri=>{
      const x=.557+Math.min(...tri.map(v=>v.x*s))
      assert.ok(x>=.459-epsilon)
      if(x>shaft+.002)return
      socket++
      // The octagonal socket's inscribed radius exceeds 49 mm. Its
      // 41 mm pin clears every wall even between the keyed frames.
      assert.ok(bore.some(n=>tri.every(v=>n.dot(v)>.049)))
    })
    assert.ok(socket>0)
    const pickups=probe.geometry.attributes.position
    for(let i=0;i<pickups.count;i++){
      p.fromBufferAttribute(pickups,i)
      // X drift is bounded by the pickup's yaw. Its fixed seat stays
      // farther from the axle than any possible lamp rotation.
      assert.ok(.563-Math.abs(p.x)-Math.sin(.319)*Math.hypot(p.y,p.z)>.395)
      assert.ok(Math.hypot(.362,.359)-p.length()>.087)
    }
    const seat=joint.position.clone()
    let lo=1,hi=-1
    for(let pass=0;pass<=32;pass++)for(let tick=0;tick<24;tick++){
      kit.update(Math.PI*tick/24,pass/32)
      close(joint.position.distanceTo(seat),0)
      close(joint.rotation.y,0)
      close(joint.rotation.z,0)
      lo=Math.min(lo,joint.rotation.x)
      hi=Math.max(hi,joint.rotation.x)
    }
    assert.ok(lo<-.40&&hi>.315)
  }
  kit.dispose()
}))

test('the Pilgrim shade clears its iris and Spar can turn its head above the workbench',()=>withHulls(async()=>{
  const survey=createInspector({kind:'lens',seed:19})
  const glazier=createInspector({kind:'repair',seed:23})
  const [l,g]=await Promise.all([survey.ready,glazier.ready])
  const p=new T.Vector3()
  function bottom(o) {
    const v=o.geometry.attributes.position
    let y=Infinity
    for(let i=0;i<v.count;i++)y=Math.min(y,p.fromBufferAttribute(v,i).applyMatrix4(o.matrixWorld).y)
    return y
  }
  for(let tick=0;tick<330;tick++){
    const time=tick*.144,stroke=(tick%11)/10
    survey.update(time,stroke);glazier.update(time,stroke)
    l.updateMatrixWorld();g.updateMatrixWorld()
    assert.ok(bottom(l.getObjectByName('LensCollet'))>.226)
    assert.ok(bottom(g.getObjectByName('RepairGaze'))>.15)
  }
  survey.dispose()
  glazier.dispose()
}))
