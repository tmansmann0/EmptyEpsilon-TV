import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { withHulls } from './fixtures/hulls.js'
import { bridge } from '../client/space/hangar/transfer-bridge.js'
import { disposeAssembly } from '../client/space/hangar/assembly.js'
import { berths } from '../client/space/hangar/causeway.js'
import { fittings } from '../client/space/hangar/fittings.js'
import { sockets } from '../client/space/hangar/couplings.js'
import { cabinetInset } from '../client/hangars.js'

const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-5,x+' != '+y)

test('both service arms sample late arrival and release their copies independently',async t=>{
  await withHulls(async()=>{
    const root=new T.Group(),departed=new T.Group()
    t.after(()=>disposeAssembly(root))
    const ship={classicModel:'AtlasHeavyFighterBlue'}
    const {ports}=sockets(ship,1)
    const curb=berths(ship)[1].r
    let woken=0
    const wake=()=>woken++
    const [a,b]=ports.map(hit=>bridge(root,hit,curb,wake))
    bridge(departed,ports[0],curb,wake)
    disposeAssembly(departed)
    a(.14)
    a(.74)
    b(0)
    assert.equal(await departed.userData.ready,null)
    await root.userData.ready
    assert.equal(departed.children.length,0)
    assert.equal(woken,2)
    const passenger=root.getObjectByName('Passenger bridge')
    const feed=root.getObjectByName('Propellant feed')
    assert.ok(passenger.visible&&!feed.visible)
    assert.equal(passenger.children.length,2)
    assert.equal(feed.children.length,2)
    const sleeve=passenger.getObjectByName('Air sleeves')
    assert.equal(sleeve.material,feed.getObjectByName('FuelSeal').material)
    for(const key of ['map','normalMap','roughnessMap','emissiveMap','metalnessMap'])
      assert.ok(sleeve.material[key]?.isTexture)
    const pose=()=>[sleeve.count,...sleeve.instanceMatrix.array.slice(0,sleeve.count*16)]
    const before=pose()
    const version=sleeve.instanceMatrix.version
    a(.74)
    assert.equal(sleeve.instanceMatrix.version,version)
    a(1)
    a(0)
    b(1)
    assert.ok(!passenger.visible&&feed.visible)
    a(.74)
    assert.deepEqual(pose(),before)
    let freed=false,discarded=false
    sleeve.addEventListener('dispose',()=>{freed=true})
    sleeve.geometry.addEventListener('dispose',()=>{discarded=true})
    disposeAssembly(root)
    assert.ok(freed&&!discarded)
  })
})

test('nested collars stay seated and stop at each sampled ship socket in either direction',async()=>{
  await withHulls(async()=>{
    const seen=new Set(),matrix=new T.Matrix4(),pos=new T.Vector3()
    for(const classicModel of Object.keys(fittings)){
      const ship={classicModel}
      const {ports}=sockets(ship,1.3)
      const curb=berths(ship)[1].r
      for(const hit of ports){
        const key=[curb,hit.x,hit.y,hit.z].join()
        if(seen.has(key))continue
        seen.add(key)
        const root=new T.Group()
        const change=bridge(root,hit,curb)
        const model=await root.userData.ready
        const [stack,tip]=model.children
        const side=Math.sign(hit.x)
        const start=new T.Vector3(side*(curb-cabinetInset),side<0?1.29:.639,hit.z)
        const target=new T.Vector3(hit.x,hit.y,hit.z)
        const reach=start.distanceTo(target)
        const {position}=tip.geometry.attributes
        let edge=-Infinity
        for(let i=0;i<position.count;i++)edge=Math.max(edge,position.getZ(i))
        near(edge,0)
        for(const u of [.004,.05,.125,.33,.499,.73,1,.999,.679,.111]){
          change(u)
          root.updateMatrixWorld()
          const contact=tip.localToWorld(pos.set(0,0,edge))
          near(contact.distanceTo(start.clone().lerp(target,u)),0)
          assert.ok(stack.count>0&&stack.count<=8)
          assert.ok((stack.count*stack.geometry.index.count+tip.geometry.index.count)/3<1000)
          let last=0,width=Infinity
          for(let j=0;j<stack.count;j++){
            stack.getMatrixAt(j,matrix)
            const a=matrix.elements
            assert.ok(a[0]>0&&a[0]<width)
            width=a[0]
            const from=a[14]-a[10]
            if(j===0)near(from,0)
            assert.ok(from<last+.00001&&a[14]>last)
            last=a[14]
          }
          assert.ok(last<=reach*u&&last>=reach*u-.68*tip.scale.z)
        }
        disposeAssembly(root)
      }
    }
    assert.ok(seen.size>=20)
  })
})
