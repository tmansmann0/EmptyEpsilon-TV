import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { createModel } from '../client/space/models.js'
import { articulatedGear } from '../client/space/hangar/articulated-gear.js'
import { fleetResource,mountHull,releaseHulls } from '../client/space/hangar/fleet-model.js'
import { withHulls } from './fixtures/hulls.js'

const lines={
  // Largest axis, original keel height, motion, detailed triangle budget.
  epsilon:[270,5.2,'service-lift',10400],
  bastion:[108,3.8,'mast-service',3600],
  frontier:[86,2.6,'drive-exchange',2900],
  sounder:[92,3.4,'dish-calibration',3450],
  hearthline:[150,4.7,'freight-hoist',5600],
  crown:[640,0,'collector-flare',6000],
  lantern:[114,1.85,'vane-trim',5500],
  patrol:[38,1.15,'iris-focus',3400],
}
const glb=await withHulls(()=>new GLTFLoader().loadAsync('/assets/hangar/diplomats.glb'))
const part=(name,key)=>glb.scene.getObjectByName(name+'-'+key)
const tris=mesh=>mesh.geometry.index.count/3
const box=mesh=>new T.Box3().setFromObject(mesh,true)
const near=(a,b,delta=1e-4)=>assert.ok(Math.abs(a-b)<delta,a+' != '+b)
const vector=a=>new T.Vector3().fromArray(a)
const atlasSize=2560

async function mapSize(image){
  // The headless loader skips decoding. Read the embedded image headers
  // so the gallery density test uses the actual delivered resolution.
  const view=new DataView(await glb.parser.getDependency('bufferView',image.bufferView))
  if(image.mimeType==='image/png')return [view.getUint32(16),view.getUint32(20)]
  assert.equal(image.mimeType,'image/jpeg')
  for(let p=2;p+8<view.byteLength;p+=2+view.getUint16(p+2)){
    const marker=view.getUint16(p)
    if(marker===0xffc0||marker===0xffc2)return [view.getUint16(p+7),view.getUint16(p+5)]
    if(marker===0xffda)break
  }
  assert.fail('missing JPEG dimensions')
}
function triangles({geometry:{index,attributes:{position}}},visit){
  const face=new T.Triangle()
  for(let i=0;i<index.count;i+=3){
    face.setFromAttributeAndIndices(position,index.getX(i),index.getX(i+1),index.getX(i+2))
    visit(face)
  }
}

test('the original eight share a packed PBR finish and independent service pivots',async()=>{
  const {json}=glb.parser
  assert.equal(json.materials.length,1)
  assert.equal(json.images.length,4)
  assert.ok(json.images.every(image=>image.bufferView!==undefined&&!image.uri))
  for(const image of json.images)assert.deepEqual(await mapSize(image),[atlasSize,atlasSize])
  assert.equal(glb.scene.children.length,31)
  const paint=part('epsilon','hull').material
  assert.ok(paint.map&&paint.normalMap&&paint.roughnessMap&&paint.metalnessMap&&paint.emissiveMap)
  assert.equal(paint.transparent,false)
  assert.equal(paint.side,T.FrontSide)
  for(const mesh of glb.scene.children){
    assert.ok(mesh.isMesh)
    assert.equal(mesh.material,paint)
    assert.ok(mesh.matrix.equals(new T.Matrix4()),mesh.name)
    const {index,attributes}=mesh.geometry
    const {position,uv,normal}=attributes
    assert.equal(position.count,uv.count)
    assert.equal(position.count,normal.count)
    for(const a of Object.values(attributes))assert.ok(a.array.every(Number.isFinite))
    assert.ok(uv.array.every(v=>v>0&&v<1))
    assert.ok(index.array.every(i=>i<position.count))
    const t=new T.Triangle(),a=new T.Vector2(),b=new T.Vector2(),c=new T.Vector2()
    for(let i=0;i<index.count;i+=3){
      const start=index.getX(i),middle=index.getX(i+1),last=index.getX(i+2)
      t.setFromAttributeAndIndices(position,start,middle,last)
      assert.ok(t.getArea()>1e-8,mesh.name+' collapsed triangle')
      a.fromBufferAttribute(uv,start)
      b.fromBufferAttribute(uv,middle)
      c.fromBufferAttribute(uv,last)
      assert.ok(Math.abs(b.sub(a).cross(c.sub(a)))>1e-13,mesh.name+' collapsed paint')
    }
  }
})

test('uniform scale follows each real hull, including the wide floating Crown',()=>{
  let sourceTotal=0,detailedTotal=0
  for(const [name,[length,gap,,budget]] of Object.entries(lines)){
    const hull=part(name,'hull'),work=part(name,'work'),gear=part(name,'gear'),far=part(name,'far')
    const body=box(hull).union(box(work)),full=body.clone()
    if(name==='crown')assert.equal(gear,undefined)
    else{
      const shoes=box(gear)
      near(shoes.min.y,0)
      assert.ok(shoes.max.y>body.min.y)
      full.union(shoes)
    }
    near(full.min.y,0)
    near(full.max.x+full.min.x,0)
    near(full.max.z+full.min.z,0)
    const size=body.getSize(new T.Vector3())
    near(Math.max(...size.toArray()),length)
    // The two exceptions are the lift frame and the fork retainers.
    near(body.min.y,({epsilon:4.8245,lantern:1.6605})[name]??gap,.002)
    const native=createModel(name)
    const natural=box(native).getSize(new T.Vector3()).multiplyScalar(length)
    for(const axis of ['x','y','z'])near(size[axis],natural[axis],length*.008)
    const detailed=tris(hull)+tris(work)+(gear?tris(gear):0)
    assert.ok(detailed<=budget,name+' exceeds detail budget')
    assert.ok(tris(far)<detailed*.35,name+' needs a cheaper distance model')
    sourceTotal+=native.children.reduce((n,m)=>n+tris(m),0)
    detailedTotal+=detailed
  }
  assert.ok(detailedTotal<sourceTotal*.85)
})

// Rasterize both original and exported triangles without a browser or GPU.
// Froth around thin surface markings is tolerated. Removing a fork, closing
// a gap, resizing an axis or grafting a different hull changes the mask.
function project(meshes,right,up,scale,offset,n=144){
  const pixels=new Uint8Array(n*n)
  for(const {geometry:{attributes:{position:p},index}} of meshes){
    const x=new Float32Array(p.count),y=new Float32Array(p.count),v=new T.Vector3()
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i)
      v.y-=offset
      x[i]=v.dot(right)*scale*n*.72+n*.5
      y[i]=v.dot(up)*scale*n*.72+n*.5
    }
    for(let i=0;i<index.count;i+=3){
      const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2)
      const u=x[b]-x[a],v=y[b]-y[a],s=x[c]-x[a],t=y[c]-y[a],det=u*t-v*s
      if(Math.abs(det)<1e-8)continue
      const x0=Math.ceil(Math.min(x[a],x[b],x[c])),x1=Math.max(x[a],x[b],x[c])
      const y0=Math.ceil(Math.min(y[a],y[b],y[c])),y1=Math.max(y[a],y[b],y[c])
      for(let j=y0;j<=y1;j++)for(let k=x0;k<=x1;k++){
        const du=((k-x[a])*t-(j-y[a])*s)/det
        if(du<0||du>1)continue
        const dv=((j-y[a])*u-(k-x[a])*v)/det
        if(dv>=0&&du+dv<=1)pixels[n*j+k]=1
      }
    }
  }
  return pixels
}
function agreement(a,b){
  let both=0,either=0
  for(let i=0;i<a.length;i++){
    both+=a[i]&b[i]
    either+=a[i]|b[i]
  }
  return both/either
}
test('original silhouettes and negative space survive front, plan, beam, low and oblique views',()=>{
  const views=[[0,0],[Math.PI/2,0],[0,Math.PI/2],[.61,.45],[-.72,-.2],[2.63,.28],[1.89,-.54]]
  for(const [name,[length,gap]] of Object.entries(lines)){
    const source=createModel(name),centre=gap+box(source).max.y*length
    let low=1,distant=1
    for(const [az,el] of views){
      const right=new T.Vector3(Math.cos(az),0,Math.sin(az))
      const up=new T.Vector3(-Math.sin(az)*Math.sin(el),Math.cos(el),Math.cos(az)*Math.sin(el))
      const ref=project(source.children,right,up,1,0)
      const body=project([part(name,'hull'),part(name,'work')],right,up,1/length,centre)
      const far=project([part(name,'far')],right,up,1/length,centre)
      low=Math.min(low,agreement(ref,body))
      distant=Math.min(distant,agreement(ref,far))
    }
    assert.ok(low>.87&&distant>.85,name+' silhouette scores '+[low,distant])
  }
})

function pose(mesh,u){
  const {pivot,axis,travel,radians}=mesh.userData
  const p=vector(pivot)
  mesh.quaternion.setFromAxisAngle(vector(axis),radians*u)
  mesh.position.copy(p).sub(p.applyQuaternion(mesh.quaternion)).addScaledVector(vector(travel),u)
  mesh.updateMatrixWorld()
}
test('every working part moves its own service contact and clears the deck throughout',()=>{
  for(const [name,[,,job]] of Object.entries(lines)){
    const moving=part(name,'work').clone()
    assert.equal(moving.userData.job,job)
    const {axis,pivot,contact,travel,radians}=moving.userData
    for(const p of [axis,pivot,contact,travel])assert.ok(p.length===3&&p.every(Number.isFinite))
    near(vector(axis).length(),1)
    assert.ok(Number.isFinite(radians))
    const start=vector(contact)
    let distance=Infinity
    const surface=new T.Vector3()
    triangles(moving,tri=>{
      distance=Math.min(distance,tri.closestPointToPoint(start,surface).distanceTo(start))
    })
    assert.ok(distance<.001,name+' contact off the working surface')
    for(let i=0;i<=20;i++){
      pose(moving,i/20)
      assert.ok(box(moving).min.y>=-1e-5,name+' hits the deck')
    }
    const end=moving.localToWorld(start.clone())
    assert.ok(end.distanceTo(start)>1,name+' lacks a visible service stroke')
    if(name==='epsilon')near(end.y,.37)
    pose(moving,0)
    near(moving.localToWorld(start.clone()).distanceTo(start),0)
  }
})

test('Epsilon has a walkable threshold and an unobstructed passenger shaft',()=>{
  const hull=part('epsilon','hull'),lift=part('epsilon','work').clone()
  const [,,z]=lift.userData.contact
  const room=(lo,hi)=>new T.Box3(new T.Vector3(-2.4,lo,z-3.18),new T.Vector3(2.4,hi,z+3.12))
  const shaft=room(.371,8.03),cabin=room(5.201,8.03)
  triangles(hull,t=>assert.ok(!shaft.intersectsTriangle(t),'blocked shaft'))
  triangles(lift,t=>assert.ok(!cabin.intersectsTriangle(t),'blocked cabin'))
  pose(lift,1)
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
  for(const x of [-2.36,0,2.36])for(const dz of [-4.91,-4.38,-3.3,-3.18,-1.5,0,3.12]){
    ray.ray.origin.set(x,7.85,z+dz)
    const [hit]=ray.intersectObjects([hull,lift])
    assert.equal(hit?.object.name,'epsilon-work')
    near(hit.point.y,.017+.353*Math.min(1,(dz+4.911)/1.726))
  }
})

test('two berths can share the mesh buffers while moving separate fittings',async t=>{
  const a=new T.Group(),b=new T.Group()
  t.after(()=>{releaseHulls(a);releaseHulls(b)})
  await withHulls(async()=>{
    const [one,two]=await Promise.all([mountHull(a,'diplomats'),mountHull(b,'diplomats')])
    assert.equal(one.children.length,31)
    for(const mesh of one.children){
      const other=two.getObjectByName(mesh.name)
      assert.notEqual(other,mesh)
      assert.equal(other.geometry,mesh.geometry)
      assert.equal(other.material,mesh.material)
      assert.ok(fleetResource(mesh.material))
      if(mesh.name.endsWith('-work')){
        pose(mesh,.83)
        assert.ok(other.matrix.equals(new T.Matrix4()))
        assert.ok(!mesh.matrix.equals(other.matrix))
      }
    }
  })
})

function rayAt(meshes,point,direction){
  const ray=new T.Raycaster(vector(point),vector(direction))
  return ray.intersectObjects(meshes)[0]?.point
}

test('three landing rigs stow clear of the keel, without welding any door to a foot',t=>{
  const lower={frontier:4.08,lantern:1.982,patrol:1.184}
  for(const id in lines){
    const mesh=part(id,'gear')
    if(!(id in lower)){
      assert.equal(mesh?.userData.parts,undefined)
      continue
    }
    const {parts}=mesh.userData
    const {index,attributes:{_hinge,position}}=mesh.geometry
    const links=new Map(parts.map(p=>[p.id,p]))
    assert.equal(links.size,parts.length)
    assert.equal(_hinge.itemSize,1)
    assert.equal(_hinge.count,position.count)
    assert.deepEqual([...new Set(_hinge.array)].sort((a,b)=>a-b),parts.map(p=>p.id))
    for(const p of parts){
      assert.ok(Number.isInteger(p.id)&&p.id>0)
      for(const v of [p.axis,p.pivot,p.travel])assert.ok(v.length===3&&v.every(Number.isFinite))
      near(vector(p.axis).length(),1)
      assert.ok(Number.isFinite(p.radians)&&p.start<p.end&&p.start>=0&&p.end<=1)
    }
    const lift=parts.filter(p=>p.name.startsWith('lift'))
    assert.equal(lift.length,id==='frontier'?3:0)
    assert.ok(parts.some(p=>Math.abs(p.radians)>1.5))
    assert.ok(parts.some(p=>Math.abs(p.axis[0])>.95&&Math.abs(p.radians)>.4))
    for(let i=0;i<index.count;i+=3){
      const link=_hinge.getX(index.getX(i))
      assert.ok(links.has(link))
      for(let j=1;j<3;j++)assert.equal(_hinge.getX(index.getX(i+j)),link)
    }
    const rig=articulatedGear(mesh)
    assert.ok(rig.mesh.isSkinnedMesh)
    t.after(()=>rig.mesh.geometry.dispose())
    const v=new T.Vector3(),actual=new T.Vector3()
    const linksAt=(fraction,car,compare=false)=>{
      if(compare){
        rig.update(fraction,car)
        rig.mesh.updateMatrixWorld(true)
      }
      const matrices={}
      for(const d of parts){
        const u=d.name.startsWith('lift')?car:fraction
        const s=T.MathUtils.clamp((u-d.start)/(d.end-d.start),0,1)
        const p=vector(d.pivot),q=new T.Quaternion().setFromAxisAngle(vector(d.axis),s*d.radians)
        const offset=p.clone().sub(p.applyQuaternion(q)).addScaledVector(vector(d.travel),s)
        matrices[d.id]=new T.Matrix4().makeRotationFromQuaternion(q).setPosition(offset)
      }
      let min=Infinity
      for(let i=0;i<position.count;i++){
        v.fromBufferAttribute(position,i).applyMatrix4(matrices[_hinge.getX(i)])
        if(compare){
          rig.mesh.getVertexPosition(i,actual)
          near(actual.distanceTo(v),0)
        }
        min=Math.min(min,v.y)
      }
      return min
    }
    for(let i=0;i<=12;i++)near(linksAt(0,i/12),0)
    near(linksAt(.214,1),0)
    for(let i=0;i<=100;i++)assert.ok(linksAt(i/100,1)>=-1e-6)
    near(linksAt(1,1,true),lower[id])
    // Seek back across the hatch, compression, lock and basket phases.
    for(const [u,car] of [[.85,1],[.55,1],[.084,1],[0,.857],[0,.36],[0,0]]){
      linksAt(u,car,true)
    }
    assert.ok(lower[id]>=box(part(id,'hull')).min.y)
  }
})

test('each boarding route lands on real decks and differs from the lift and the drone',()=>{
  for(const [name,x,z,y] of [
    ['bastion',0,-24.61,.19],['bastion',0,-19.92,2.66],
    ['sounder',17.82,-11.128+.5*7.327,.021+.5*1.157],
    ['frontier',0,-7,.108],['frontier',-.9,-8.945,.013+.045/.711*.096],
  ]){
    const floor=rayAt([part(name,'gear')],[x,y+1.95,z],[0,-1,0])
    assert.ok(floor,name+' missing step')
    near(floor.y,y)
  }
  for(const x of [-3.7,-2.5,2.5,3.7])for(const z of [31.5,35.5,40]){
    const point=rayAt([part('bastion','hull')],[x,46.8,z],[0,-1,0])
    near(point.y,43.82722)
  }
  const lane=new T.Box3(vector([-6,0,-26]),vector([6,60,-17]))
  for(const k of ['hull','gear','work'])triangles(part('sounder',k),t=>{
    assert.ok(!lane.intersectsTriangle(t),'obstructed probe launch channel')
  })
})

test('the full metre calibration beam clears the iris and the drive socket stays on the extractor',()=>{
  const shutter=part('patrol','work').clone()
  const {contact}=shutter.userData
  for(const u of [0,.2,.5,.8,1]){
    pose(shutter,u)
    for(let n=0;n<16;n++){
      const a=n*Math.PI/8
      const q=rayAt([part('patrol','hull'),shutter],
        [.5*Math.sin(a),contact[1]+.5*Math.cos(a),-22],[0,0,1])
      near(q.z,contact[2]-1.3*u)
    }
  }
  const drive=part('frontier','work')
  near(rayAt([drive],[29.5,11.656445,40],[-1,0,0]).x,25.83128)
})

test('four overhead hooks follow the tipping case while the apron and both guarded walks remain clear',()=>{
  const lift=part('hearthline','work').clone(),hull=part('hearthline','hull')
  const {hooks,pivot,travel}=lift.userData
  assert.equal(hooks.length,4)
  const bed=57.005575
  for(const sign of [-1,1]){
    // Sample a 125 mm step on a single plate in both directions. A
    // stretched strip over the full width of the bed fails this check.
    const uv=(dx,dz)=>new T.Raycaster(vector([sign*(11.18+dx),59.2,55+dz]),
      vector([0,-1,0])).intersectObject(hull)[0].uv
    const centre=uv(0,0)
    for(const edge of [uv(.125,0),uv(0,.125)])assert.ok(centre.distanceTo(edge)*8*atlasSize>90)
    const left=sign<0?-14.84:10.18
    const right=sign<0?-10.18:14.84
    const crew=new T.Box3(vector([left,bed+.005,49.94]),vector([right,bed+2.62,60.62]))
    triangles(hull,t=>assert.ok(!crew.intersectsTriangle(t),'blocked service walk'))
    for(const x of [10.22,12.62,14.83])for(const z of [49.94,54,58.39,60.61])
      near(rayAt([hull],[sign*x,bed+2.36,z],[0,-1,0]).y,bed)
    near(rayAt([hull],[sign*10.04,bed+1.81,54.6],[0,-1,0]).y,bed+1.047)
    near(rayAt([hull],[sign*12.68,bed+1.38,52],[0,0,-1]).z,49.769)
  }
  for(const angle of [0,-.022,.022]){
    const p=vector(pivot)
    lift.quaternion.setFromAxisAngle(new T.Vector3(1,0,0),angle)
    lift.position.copy(p).sub(p.applyQuaternion(lift.quaternion)).addScaledVector(vector(travel),angle?1:0)
    lift.updateMatrixWorld()
    const {min,max}=box(lift)
    assert.ok(min.x>=-9.671&&max.x<=9.671)
    assert.ok(min.z>49.14&&max.z<61.19)
    for(const hook of hooks){
      const q=lift.localToWorld(vector(hook))
      near(rayAt([lift,hull],[q.x,82,q.z],[0,-1,0]).y,q.y)
    }
    for(const x of [-7.859,7.859])for(const z of [50.8,59.52]){
      const tip=lift.localToWorld(vector([x,bed-11.12,z]))
      assert.ok(tip.y<bed&&Math.abs(tip.z-z)+.52<.798)
    }
  }
})
