import test from 'node:test'
import assert from 'node:assert/strict'
import {Color,Group,Matrix4,Raycaster,Vector3} from 'three'
import {withHulls} from './fixtures/hulls.js'
import {mealCarts} from '../client/space/hangar/meal-cart.js'

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} ≠ ${b}`)
const near={sample:()=>180}
const at=(mesh,i)=>{
  const matrix=new Matrix4()
  mesh.getMatrixAt(i,matrix)
  return matrix
}
function cartTest(title,fn){
  test(title,()=>withHulls(async()=>{
    const root=new Group()
    let wakes=0
    const carts=mealCarts(root,6,()=>wakes++)
    try {
      const model=await carts.ready
      assert.ok(model&&wakes>0)
      const find=name=>root.getObjectByName(name)
      fn(carts,model,find('Delivery rovers · articulated'),find('Delivery rovers · distant'),
        find('Order signals'),find('Apron shadows'))
    } finally {
      carts.dispose()
      carts.dispose()
      assert.equal(root.children.length,0)
    }
  }))
}

cartTest('six rovers share moving equipment and six status inserts while their wells open independently',
  (carts,model,body,far,lamps,shadows)=>{
    carts.begin(near)
    for(let i=0;i<6;i++)assert.ok(carts.place(i,{x:2*i,y:.046,z:0,open:i%2,distance:i-.5}))
    carts.finish()
    assert.equal(body.geometry.drawRange.count,6*1890*3)
    assert.equal(lamps.count,6)
    assert.ok(body.visible&&lamps.visible&&!far.visible)
    assert.equal(shadows.geometry.drawRange.count,6*7*6)
    const color=new Color()
    for(let i=0;i<6;i++) {
      const ray=new Raycaster(new Vector3(i*2,2,0),new Vector3(0,-1,0))
      const hit=ray.intersectObject(body)[0]
      close(hit.point.y,.046+(i%2?.277:.618))
      lamps.getColorAt(i,color)
      assert.equal(color.getHex(),i%2?0x47ffbd:0xffae36)
    }
    // The shared GLB can still supply a distant fleet in another window.
    assert.equal(body.material.map,model.getObjectByName('D-far').material.map)
    assert.notEqual(body.material,model.getObjectByName('D-far').material)
  })

cartTest('signed wheel travel, flag bend, lid and deck incline can be sought without elapsed frame state',
  (carts,model,body,far,lamps)=>{
    const params={x:-4,y:2.4,z:7,yaw:1.23,pitch:-.135,distance:-.945,open:.72,flex:.18}
    function render(p){
      carts.begin(near)
      carts.place(2,p)
      carts.finish()
    }
    render(params)
    const node=key=>model.getObjectByName('D-'+key)
    close(node('Lid').rotation.z,1.79*.72)
    close(node('Flag').rotation.z,.18)
    for(let i=0;i<2;i++)for(let j=0;j<3;j++)
      close(node('Roll'+i+j).rotation.z,.945/.092)
    const base=new Matrix4().makeRotationY(params.yaw).multiply(new Matrix4().makeRotationZ(params.pitch))
    base.setPosition(params.x,params.y,params.z)
    at(lamps,0).elements.forEach((v,j)=>close(v,base.elements[j]))
    const anchor=node('Lid').getWorldPosition(new Vector3())
    close(anchor.distanceTo(new Vector3(-.325,.571,0).applyMatrix4(base)),0)
    const before=body.geometry.attributes.position.array.slice()
    render({x:5,z:17,distance:71.355})
    assert.notDeepEqual(body.geometry.attributes.position.array,before)
    render(params)
    assert.deepEqual(body.geometry.attributes.position.array,before)
  })

cartTest('a pickup stays articulated past the usual projected detail threshold and vanishes outside the view',
  (carts,model,body,far,lamps,shadows)=>{
    const p={x:5,z:1,yaw:Math.PI/2}
    carts.begin({sample:()=>80,projected:()=>9})
    assert.ok(carts.place(0,p))
    assert.ok(carts.place(1,{...p,x:0,open:.6}))
    assert.equal(carts.place(1,p),false)
    carts.finish()
    assert.equal(far.count,1)
    assert.ok(body.visible&&lamps.visible&&far.visible)
    assert.equal(shadows.geometry.drawRange.count,2*6)
    const nose=new Vector3(.3,0,0).applyMatrix4(at(far,0))
    close(nose.x,5)
    close(nose.z,.7)
    carts.begin({sample:()=>1,projected:()=>0})
    assert.equal(carts.place(0,p),false)
    carts.finish()
    assert.ok(!lamps.visible&&!shadows.visible&&!body.visible&&!far.visible)
  })

test('a delivery pool retired before a model can attach stays empty',()=>withHulls(async()=>{
  const root=new Group(),carts=mealCarts(root,6)
  carts.dispose()
  await carts.ready
  carts.begin(near)
  assert.equal(carts.place(1,{x:0,z:0}),false)
  carts.finish()
  assert.equal(root.children.length,0)
}))
