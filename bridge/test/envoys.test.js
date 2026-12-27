import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createModel, disposeModels } from '../client/space/models.js'
import { withHulls } from './fixtures/hulls.js'
import { mountHull, releaseHulls } from '../client/space/hangar/fleet-model.js'

const sizes={votive:98,meridian:93,needle:27,carapace:42,queen:200,relay:72}
const lifts={votive:3.7,meridian:1.12,needle:.84,carapace:1.26,queen:5.82,relay:.38}
const jobs={votive:'purge',meridian:'align',needle:'nozzle',carapace:'molt',queen:'brood',relay:'boot'}
const views=[[1,0,0],[0,1,0],[0,0,1],[1,1,0],[1,0,1],[0,1,1],[1,1,1],[1,1,-1],[-1,1,1],[-1,1,-1]]
const bounds=items=>items.reduce((box,obj)=>box.expandByObject(obj,true),new T.Box3())
const cost=items=>items.reduce((n,m)=>n+m.geometry.index.count/3,0)

async function eachLine(t,verify){
  await withHulls(async()=>{
    const root=new T.Group()
    t.after(()=>{releaseHulls(root);disposeModels()})
    const scene=await mountHull(root,'envoys')
    assert.equal(scene.children.length,28)
    for(const [name,size] of Object.entries(sizes)){
      const get=suffix=>scene.getObjectByName(name+'-'+suffix)
      const mechanism=[get('work'),get('work2')].filter(Boolean)
      const original=createModel(name).children
      const hull=[get('hull'),...mechanism],gear=get('gear'),far=get('far')
      const lift=lifts[name]+bounds(original).getSize(new T.Vector3()).y*size*.5
      verify({name,size,lift,original,mechanism,hull,gear,far,scene})
    }
  })
}

// Orthographic scan conversion compares filled areas AND vacuum between
// parts. A bounding-box check alone can miss missing rings or fused limbs.
function stencil(shapes,dir,shift,unit,pixels=144){
 const mask=new Uint8Array(pixels*pixels)
 const forward=new T.Vector3(...dir).normalize()
 const right=forward.clone().cross(Math.abs(forward.y)===1?new T.Vector3(0,0,1):new T.Vector3(0,1,0)).normalize()
 const up=right.clone().cross(forward)
 const p=new T.Vector3(),scale=pixels*0.73/unit
 for(const {geometry:g} of shapes){
  const {position:v}=g.attributes, ix=g.index.array, a=new Float64Array(v.count),b=new Float64Array(v.count)
  for(let i=0;i<v.count;i++) {
   p.fromBufferAttribute(v,i)
   p.y-=shift
   a[i]=pixels/2+right.dot(p)*scale
   b[i]=pixels/2+up.dot(p)*scale
  }
  for(let i=0;i<ix.length;i+=3){
   const y0=b[ix[i]],y1=b[ix[i+1]],y2=b[ix[i+2]]
   const lo=Math.max(0,Math.ceil(Math.min(y0,y1,y2)-.5))
   const hi=Math.min(pixels,Math.ceil(Math.max(y0,y1,y2)-.5))
   for(let j=lo;j<hi;j++){
    const y=j+.5
    let left=Infinity,right=-Infinity
    for(let k=0;k<3;k++){
     const u=ix[i+k],v=ix[i+(k+1)%3]
     if((b[u]<=y)===(b[v]<=y))continue
     const x=a[u]+(y-b[u])*(a[v]-a[u])/(b[v]-b[u])
     left=Math.min(left,x)
     right=Math.max(right,x)
    }
    if(left<right)mask.fill(1,j*pixels+Math.max(0,Math.ceil(left-.5)),j*pixels+Math.min(pixels,Math.ceil(right-.5)))
   }
  }
 }
 return mask
}
function similarity(a,b){
 let intersection=0,union=0
 for(let i=0;i<a.length;i++){intersection+=a[i]&b[i];union+=a[i]|b[i]}
 return intersection/union
}

test('refits preserve their fleet dimensions, class profiles and negative space',async t=>{
  await eachLine(t,({name,size,lift,original,hull,gear,far})=>{
    const measured=bounds(hull)
    const extents=measured.getSize(new T.Vector3())
    const centre=measured.getCenter(new T.Vector3())
    assert.ok(Math.abs(Math.max(...extents.toArray())-size)<.012,name)
    assert.ok(Math.hypot(centre.x,centre.z)<.016,name)
    // Compare the fitted ships against their source, accounting for the
    // swept ring stays, stinger fins, arm combs and nursery abdomen. LOD
    // agreement below always includes the physical landing gear.
    const minimum={meridian:.85,needle:.88,carapace:.845,queen:.74}[name]??.90
    for(const direction of views){
      const expected=stencil(original,direction,0,1)
      const agreement=similarity(expected,stencil(hull,direction,lift,size))
      assert.ok(agreement>minimum,name+' along '+direction+' had '+agreement+' silhouette overlap')
      const docked=stencil([...hull,gear],direction,lift,size)
      const simplified=similarity(docked,stencil([far],direction,lift,size))
      assert.ok(simplified>.80,name+' distant profile along '+direction+' had '+simplified+' overlap')
    }
  })
})

test('flight hulls, moving hardware, detachable gear and grounded LOD share one PBR atlas',async t=>{
  await eachLine(t,({name,original,hull,gear,far,scene})=>{
    const paint=scene.children[0].material
    for(const slot of ['map','normalMap','emissiveMap','roughnessMap','metalnessMap'])
      assert.ok(paint[slot]?.isTexture,slot)
    assert.ok(!paint.transparent)
    for(const part of [...hull,gear,far]){
      assert.equal(part.material,paint)
      assert.ok(part.isMesh&&!part.children.length&&part.matrixWorld.equals(new T.Matrix4()),part.name)
      const {uv,position}=part.geometry.attributes
      assert.ok(uv.count===position.count&&uv.array.every(x=>x>=0&&x<=1),part.name)
    }
    assert.ok(cost([...hull,gear])<cost(original),name+' deployed detail')
    assert.ok(cost([far])<cost(original)*.4,name+' distant mesh')
    assert.ok(Math.abs(bounds(hull).min.y-lifts[name])<.001,name+' belly')
    for(const item of [gear,far])assert.ok(Math.abs(bounds([item]).min.y)<.001,item.name+' on deck')
  })
})

test('the ten service contacts sit on original moving surfaces at rest and throughout their strokes',async t=>{
  await eachLine(t,({name,size,mechanism,hull})=>{
    assert.equal(mechanism.length,['meridian','votive'].includes(name)?1:2)
    for(const member of mechanism){
      const {job,axis,contact,travel,radians,pivot}=member.userData
      assert.equal(job,jobs[name])
      const a=new T.Vector3(...axis),p=new T.Vector3(...pivot),c=new T.Vector3(...contact)
      const delta=new T.Vector3(...travel)
      assert.ok(Math.abs(a.length()-1)<1e-5)
      const {index,attributes:{position}}=member.geometry
      const tri=new T.Triangle(),q=new T.Vector3()
      let error=Infinity
      for(let i=0;i<index.count;i+=3){
        tri.setFromAttributeAndIndices(position,index.getX(i),index.getX(i+1),index.getX(i+2))
        error=Math.min(error,tri.closestPointToPoint(c,q).distanceTo(c))
      }
      assert.ok(error<.001,member.name+' contact missed by '+error+' m')
      for(let j=0;j<=32;j++){
        const u=j/32
        member.quaternion.setFromAxisAngle(a,radians*u)
        member.position.copy(p).sub(q.copy(p).applyQuaternion(member.quaternion)).addScaledVector(delta,u)
        member.updateMatrixWorld()
        const moved=c.clone().applyMatrix4(member.matrixWorld)
        assert.ok(moved.y>0 && bounds([member]).min.y>0,member.name+' clearance')
        assert.ok(moved.distanceTo(c)<size*.65,member.name+' travel')
        if(j===32)assert.ok(moved.distanceTo(c)>1,member.name+' motion')
      }
    }
    assert.ok(bounds(hull).min.y>0,name+' landed hull')
  })
})

test('two independent landing rigs stow without dragging through the apron',async t=>{
  await eachLine(t,({name,gear})=>{
    const {attributes:{position,_hinge},index}=gear.geometry
    const {parts}=gear.userData
    if(!['carapace','needle'].includes(name)){
      assert.equal(parts,undefined)
      assert.equal(_hinge,undefined)
      return
    }
    assert.equal(_hinge.itemSize,1)
    assert.equal(_hinge.count,position.count)
    const tags=new Set(_hinge.array)
    assert.deepEqual([...tags].sort((a,b)=>a-b),[0,...parts.map(p=>p.id)])
    assert.equal(parts.length,name==='needle'?9:10)
    assert.equal(parts.filter(p=>p.name.startsWith('lift')).length,name==='needle'?6:0)
    for(let i=0;i<index.count;i+=3){
      const id=_hinge.getX(index.getX(i))
      assert.equal(id,_hinge.getX(index.getX(i+1)))
      assert.equal(id,_hinge.getX(index.getX(i+2)))
    }
    const v=new T.Vector3(),q=new T.Quaternion(),d=new T.Vector3()
    let feet=0
    for(const part of parts){
      const pivot=new T.Vector3(...part.pivot),axis=new T.Vector3(...part.axis)
      const travel=new T.Vector3(...part.travel)
      const points=[..._hinge.array.keys()].filter(i=>_hinge.getX(i)===part.id)
      assert.ok(points.length>=8)
      assert.ok(Math.abs(axis.length()-1)<.00001)
      for(let frame=0;frame<=64;frame++){
        const u=Math.min(1,Math.max(0,(frame/64-(part.start??0))/((part.end??1)-(part.start??0))))
        q.setFromAxisAngle(axis,part.radians*u)
        d.copy(pivot).addScaledVector(travel,u)
        let lo=Infinity
        for(const i of points){
          v.fromBufferAttribute(position,i).sub(pivot).applyQuaternion(q).add(d)
          lo=Math.min(lo,v.y)
        }
        if(frame===0&&lo<.001&&!part.name.startsWith('lift'))feet++
        assert.ok(lo>=-.00001,part.name+' at '+u)
        if(frame===64)assert.ok(lo>1.2,part.name+' fell short at full retraction')
      }
    }
    assert.equal(feet,name==='needle'?3:4)
  })
})

test('boarding and service interfaces remain specific to their operators and their hardware',async t=>{
  await eachLine(t,({name,gear,hull,mechanism})=>{
    const [x,z,nx,nz,,high]=gear.userData.access
    const station=hull[0].userData.nursery
    const ports=mechanism[0].userData.ports
    const sensor=new T.Raycaster()
    const v=new T.Vector3(),a=new T.Vector3(),q=new T.Vector3()
    const bodies=[...hull,gear]
    if(name==='queen'||name==='votive'){
      const cells=station||ports,mesh=station?hull[0]:mechanism[0]
      const {index,attributes:{position}}=mesh.geometry
      const tri=new T.Triangle()
      assert.equal(cells.length,station?24:6)
      for(let j=0;j<cells.length;j+=3){
        v.fromArray(cells,j)
        let error=Infinity
        for(let i=0;i<index.count;i+=3){
          tri.setFromAttributeAndIndices(position,index.getX(i),index.getX(i+1),index.getX(i+2))
          error=Math.min(error,tri.closestPointToPoint(v,q).distanceTo(v))
        }
        assert.ok(error<.001,name+' hardware missed by '+error+' m')
      }
    }
    if(name==='needle'||name==='carapace'){
      const span=name==='needle'?.73:1.26
      for(const offset of [-span,-.34,0,.34,span]){
        for(let h=.3;h<2.17;h+=.13){
          sensor.set(v.set(x+.37*nx+offset*nz,h,z+.37*nz-offset*nx),a.set(nx,0,nz))
          const hit=sensor.intersectObjects(bodies,false)[0]
          assert.ok(!hit||hit.distance>4,name+' approach blocked at '+offset+', '+h)
        }
      }
      if(name==='needle')assert.ok(Math.abs(high-4.545)<.001)
    }else if(name==='votive'){
      assert.ok(Math.abs(high-9.716)<.001)
      sensor.set(v.set(20.55,1.305,5.3),a.set(-1,0,0))
      assert.ok(sensor.intersectObject(gear,false)[0].distance<1)
    }else {
      assert.ok(high>25,name+' should interface above deck')
    }
  })
})
