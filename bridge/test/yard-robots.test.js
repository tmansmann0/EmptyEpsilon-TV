import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Matrix4,Raycaster,Vector2,Vector3} from 'three'
import {withHulls} from './fixtures/hulls.js'
import {mountHull,releaseHulls} from '../client/space/hangar/fleet-model.js'

const bounds=obj=>new Box3().setFromObject(obj,true)
const origin=obj=>obj.getWorldPosition(new Vector3())
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} ≠ ${b}`)

function yard(title,check) {
  test(title,()=>withHulls(async()=>{
    const root=new Group()
    try {
      const model=await mountHull(root,'yard-robots')
      assert.ok(model)
      model.updateMatrixWorld()
      const node=name=>{
        const part=model.getObjectByName(name)
        assert.ok(part,name)
        return part
      }
      check(model,node)
    } finally {releaseHulls(root)}
  }))
}

yard('four unscaled yard robots have reusable paint and one closed distant mesh each',(model,node)=>{
  const ids=['A','B','C','D','Cart'],names=new Set()
  const paint=node('A-Hull').material,belt=node('B-Belt0').material
  assert.deepEqual(model.children.map(child=>child.name).sort(),ids.flatMap(id=>[id,id+'-far']).sort())
  assert.ok(paint!==belt&&belt.map&&belt.normalMap)
  assert.ok(paint.map&&paint.emissiveMap&&paint.normalMap&&paint.roughnessMap&&paint.metalnessMap)
  for(const root of model.children) {
    assert.ok(root.matrix.equals(new Matrix4()),root.name)
    const far=root.name.endsWith('-far')
    assert.equal(Boolean(root.isMesh),far||root.name==='Cart')
    if(!root.name.startsWith('Cart'))close(bounds(root).min.y,0)
    let triangles=0
    root.traverse(part=>{
      assert.ok(!names.has(part.name),part.name)
      names.add(part.name)
      assert.ok(part===root||part.name.startsWith(root.name+'-'))
      close(part.quaternion.w,1)
      assert.deepEqual(part.scale.toArray(),[1,1,1])
      if(!part.isMesh)return
      assert.ok(!part.isSkinnedMesh&&!part.material.transparent)
      assert.equal(part.material,part.name.startsWith('B-Belt')?belt:paint)
      const {attributes:{position,uv},index}=part.geometry
      assert.ok(uv.array.every(t=>t>=0&&t<=1),part.name)
      triangles+=index.count/3
      for(let j=0;j<index.count;j+=3){
        const id=[index.getX(j),index.getX(j+1),index.getX(j+2)]
        const [p,q,r]=id.map(i=>new Vector3().fromBufferAttribute(position,i))
        const [a,b,c]=id.map(i=>new Vector2().fromBufferAttribute(uv,i))
        assert.ok(q.sub(p).cross(r.sub(p)).length()>1e-7,part.name)
        assert.ok(Math.abs(b.sub(a).cross(c.sub(a)))>1e-10,part.name)
      }
    })
    const budget=root.name.startsWith('Cart')?(far?100:180):(far?220:2000)
    assert.ok(triangles>0&&triangles<=budget,root.name)
  }
})

yard('all three tow hinges meet the case rail and all sensor assemblies can lift and turn',(model,node)=>{
  for(const [id,lift] of [['A',.104],['B',.28],['C',.12]]) {
    const hinge=node(id+'-Hitch')
    const pivot=origin(hinge)
    close(pivot.x,-.771)
    close(pivot.y,.206)
    close(pivot.z,0)
    // Original case crossmember at X −.188 translates by −.855 m.
    const plate=bounds(hinge)
    assert.ok(plate.min.x<-.855-.188&&plate.max.x>-.855-.188)
    assert.ok(plate.min.y<.22&&plate.max.y>.22)
    const mast=node(id+'-Mast'),scan=node(id+'-Scan'),tilt=node(id+'-Tilt')
    assert.equal(scan.parent,mast)
    assert.equal(tilt.parent,scan)
    const tip=origin(tilt)
    mast.position.y+=lift
    scan.rotation.y=1.12
    tilt.rotation.z=.2
    model.updateMatrixWorld()
    close(origin(tilt).y,tip.y+lift)
    const aim=new Vector3(1,0,0).transformDirection(tilt.matrixWorld)
    assert.ok(aim.z<-.8&&aim.y>.19)
    assert.ok(origin(hinge).equals(pivot))
  }
})

yard('steering and wheel spin share a grounded pivot on both wheelbases',(_,node)=>{
  for(const [id,front,rear,halfFront,halfRear] of [['A',.222,.222,.449,.449],['C',.168,.262,.435,.439]]) {
    for(let side=0;side<2;side++) {
      const sign=side?1:-1,pivot=node(id+'-PivotF'+side)
      for(const key of ['F','R']){
        const tyre=node(id+'-Wheel'+key+side),p=origin(tyre)
        close(p.x,key==='F'?.363:-.363)
        close(p.y,key==='F'?front:rear)
        close(p.z,sign*(key==='F'?halfFront:halfRear))
        if(key==='F'){
          assert.equal(tyre.parent,pivot)
          for(const yaw of [-.30,0,.30]){
            pivot.rotation.y=yaw
            close(origin(tyre).distanceTo(p),0)
            close(bounds(tyre).min.y,0)
          }
        }
        close(bounds(tyre).min.y,0)
      }
    }
  }
  const aerial=node('A-Aerial'),rest=bounds(aerial).max.y
  aerial.rotation.z=1.2
  assert.ok(bounds(aerial).max.y<rest-.21)
})

yard('both crawler belts agree on pitch length and travel forward across the upper straight',(_,node)=>{
  const wrap=1.872+.406*Math.PI
  for(const side of [0,1]) {
    const belt=node('B-Belt'+side),{position,uv}=belt.geometry.attributes
    close(bounds(belt).min.y,0)
    close(bounds(belt).max.y,.406)
    const top=[]
    for(let j=0;j<position.count;j++)
      if(Math.abs(position.getY(j)-.406)<1e-5)top.push([position.getX(j),uv.getY(j)])
    for(const [x,v] of [[-.468,0],[.468,.936/wrap],[-.468,1]])
      assert.ok(top.some(([s,q])=>Math.abs(s-x)<1e-5&&Math.abs(q-v)<1e-5))
    for(const j of [0,1,2,3]){
      const wheel=node('B-Roll'+side+j)
      close(origin(wheel).z,side?.419:-.419)
      close(origin(wheel).y,.035+(j===1||j===2?.115:.168))
      close(bounds(wheel).min.y,.035)
    }
  }
  close(origin(node('B-Winch')).x,-.256)
})

yard('the salvage fork opens independently of the spindle and clears the steer wheels',(model,node)=>{
  const tip=node('C-Upper1'),lower=node('C-Lower1'),socket=node('C-Rotor0')
  assert.equal(tip.parent,node('C-Wrist1'))
  assert.equal(lower.parent,tip.parent)
  assert.equal(socket.parent,node('C-Wrist0'))
  const separation=()=>tip.localToWorld(new Vector3(.116,0,0)).distanceTo(
    lower.localToWorld(new Vector3(.116,0,0)))
  const shut=separation()
  tip.rotation.z=.3
  lower.rotation.z=-.3
  assert.ok(separation()>shut+.06)
  for(const side of [0,1]){
    const shoulder=node('C-Shoulder'+side),elbow=node('C-Elbow'+side),wrist=node('C-Wrist'+side)
    assert.equal(elbow.parent,shoulder)
    assert.equal(wrist.parent,elbow)
    for(const a of [-.06,.53])for(const b of [-.05,.84])for(const c of [-.18,.4]){
      shoulder.rotation.z=a
      elbow.rotation.z=b
      wrist.rotation.z=c
      model.updateMatrixWorld()
      assert.ok(bounds(wrist).min.y>bounds(node('C-WheelF'+side)).max.y)
    }
  }
})

yard('the meal bin clears a 512 by 378 mm order when the lid opens toward the rear',(model,node)=>{
  const lid=node('D-Lid'),d=node('D')
  close(origin(lid).x,-.325)
  close(origin(lid).y,.571)
  const drop=(x,z)=>new Raycaster(new Vector3(x,1.5,z),new Vector3(0,-1,0)).intersectObject(d)[0]
  assert.equal(drop(0,0).object,lid)
  assert.ok(bounds(lid).max.y>.61&&bounds(lid).max.y<.63)
  for(const side of [0,1])for(const j of [0,1,2]) {
    const wheel=node('D-Roll'+side+j),p=origin(wheel)
    close(p.x,(j-1)*.254)
    close(p.y,.092)
    close(p.z,side?.244:-.244)
    close(bounds(wheel).min.y,0)
  }
  for(const angle of [1.68,1.79,1.87]){
    lid.rotation.z=angle
    model.updateMatrixWorld()
    for(const x of [-.265,0,.247])for(const z of [-.189,0,.189]){
      const hit=drop(x,z)
      assert.equal(hit.object,node('D-Hull'))
      close(hit.point.y,.277)
    }
    assert.ok(bounds(lid).max.x<-.265)
  }
  const pole=node('D-Flag')
  close(origin(pole).y,.465)
  assert.ok(bounds(pole).max.y>1.09&&bounds(pole).max.y<1.11)
})

yard('the independent case attaches to every pin and gives rolling tyres 3 mm clearance',(model,node)=>{
  for(const key of ['A','B','C']) {
    const pin=node(key+'-Hitch')
    const cart=node('Cart').clone(),simple=node('Cart-far').clone()
    pin.add(cart,simple)
    model.updateMatrixWorld()
    const frame=bounds(cart)
    close(frame.max.x,-1.043)
    close(bounds(simple).min.y,0)
    close(frame.min.x,bounds(simple).min.x)
    close(frame.max.x,bounds(simple).max.x)
    for(const x of [-.482,-1.285])for(const sign of [-1,1]) {
      const p=cart.localToWorld(new Vector3(x,-.055,0))
      close(p.y,.151)
      const axle=new Raycaster(new Vector3(p.x,p.y,sign),new Vector3(0,0,-sign))
      close(axle.intersectObject(cart)[0].point.z,.588*.767*sign)
      const tyre=new Raycaster(new Vector3(p.x,-1,.509*sign),new Vector3(0,1,0))
      close(tyre.intersectObject(simple)[0].point.y,0)
      close(tyre.intersectObject(cart)[0].point.y,2*.151+.003)
    }
    const pivot=origin(pin)
    pin.rotation.y=.293
    model.updateMatrixWorld()
    close(origin(cart).distanceTo(pivot),0)
    close(bounds(simple).min.y,0)
    pin.remove(cart,simple)
  }
})
