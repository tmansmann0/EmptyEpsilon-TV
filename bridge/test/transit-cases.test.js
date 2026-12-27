import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {shiftGear,caseType} from '../client/space/hangar/shift-gear.js'
import {cargoList,stowedCargo} from '../client/space/hangar/freight-handling.js'

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' differs from '+b)
const cases=root=>root.children[0].children.filter(o=>o.userData.caseType)

test('each delivery case fits the same berth and has open grips on the two hand targets',t=>{
  const root=new T.Group(),gear=shiftGear(root,4)
  t.after(()=>gear.dispose())
  gear.begin()
  for(let lot=0;lot<4;lot++)gear.parcel({x:0,y:0,z:0},lot)
  gear.finish()
  const batches=cases(root)
  assert.equal(new Set(batches.map(o=>o.material)).size,1)
  assert.equal(new Set(batches.map(o=>o.geometry)).size,4)
  for(const mesh of batches){
    assert.ok(mesh.isInstancedMesh&&mesh.visible&&mesh.count===1)
    const g=mesh.geometry
    g.computeBoundingBox()
    const {min,max}=g.boundingBox
    close(min.y,-.164);close(max.y,.164)
    close(min.x,-.283);close(max.x,.283)
    assert.ok(min.z>=-.170001&&max.z<=.170001)
    assert.equal(g.attributes.uv.count,g.attributes.position.count)
    assert.ok(g.attributes.uv.array.every(a=>a>=0&&a<=1))
    for(const side of [-1,1])for(const y of [-.04,0,.04]){
      const ray=new T.Raycaster(new T.Vector3(side*.31,y,0),new T.Vector3(-side,0,0))
      const hits=ray.intersectObject(mesh,false)
      const x=hits.map(hit=>hit.point.x*side)
      close(x[0],.283)
      close(x.find(px=>px<.28),.263)
      assert.ok(x.find(px=>px<.26)<=.233,'at least 30 mm behind the grip')
    }
  }
})

test('a six-case consignment keeps its contents and bed angle across pickup, travel and seeks',t=>{
  const root=new T.Group(),gear=shiftGear(root,6)
  t.after(()=>gear.dispose())
  const job={seed:913544,start:0,arrive:400,spacing:36,count:6,sa:1,sb:-1,
    from:{pad:{s:1}},to:{pad:{s:1}}}
  const cargo=cargoList(job),types=cargo.map(box=>caseType(box.lot))
  assert.deepEqual([...new Set(types)].sort(),['cold','mail','plants','tools'])
  const cart={x:0,y:.868,z:0,yaw:.94,pitch:.082}
  const up=new T.Vector3(0,1,0).applyEuler(new T.Euler(cart.pitch,cart.yaw,0,'YXZ'))
  function at(time){
    gear.begin()
    stowedCargo(job,cargo,cart,time,gear)
    gear.finish()
    const result=[]
    for(const mesh of cases(root)){
      assert.equal(mesh.visible,mesh.count>0)
      for(let i=0;i<mesh.count;i++){
        const m=new T.Matrix4()
        mesh.getMatrixAt(i,m)
        const floor=new T.Vector3(0,-.164,0).applyMatrix4(m).sub(cart)
        close(floor.dot(up),0)
        result.push([mesh.userData.caseType,...m.elements])
      }
    }
    return result
  }
  const inTransit=at(300)
  assert.deepEqual(inTransit.map(([type])=>type).sort(),types.slice().sort())
  assert.deepEqual(at(700),[])
  assert.deepEqual(at(300),inTransit)
  for(const [i,box] of cargo.entries()){
    gear.begin()
    gear.parcel({x:0,y:.164,z:0},box.lot)
    gear.finish()
    assert.deepEqual(cases(root).filter(m=>m.visible).map(m=>m.userData.caseType),[types[i]])
  }
  assert.equal(caseType(),'tools')
})
