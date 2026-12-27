import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createLiftModel} from '../client/space/hangar/lift-model.js'
import {bed} from '../client/space/hangar/hover-lift.js'
import {cargoList,rollerLift,rollerX} from '../client/space/hangar/freight-handling.js'
import {caseType,transitCases} from '../client/space/hangar/transit-cases.js'

const job={seed:51,start:0,arrive:500,sa:1,sb:-1,from:{pad:{s:1}},to:{pad:{s:1}},count:6,spacing:36}
const cart={speed:.97,turn:.48,pitch:.009,y:bed+.012}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`)

test('both travelling jaws seat on each actual case before transport and on return',()=>{
  const lift=createLiftModel(new T.Group()),items=cargoList(job)
  const jaws=lift.root.getObjectByName('Lift · paired clamps')
  const pad=new T.Mesh(jaws.geometry,jaws.material)
  const ray=new T.Raycaster()
  for(const {type,geometry,material} of transitCases()){
    const {lot}=items.find(q=>caseType(q.lot)===type)
    const item={...items[0],lot}
    const box=new T.Mesh(geometry,material)
    box.rotation.y=Math.PI/2
    for(const t of [item.take+3.76,job.arrive-10,item.give-1.44]){
      lift.update(t,cart,job,[item])
      const x=rollerX(job,item,t),h=rollerLift(job,item,t)
      box.position.set(x,h+.164,item.z)
      box.updateMatrixWorld()
      assert.equal(jaws.count,2)
      for(let i=0;i<2;i++){
        jaws.getMatrixAt(i,pad.matrixWorld)
        const s=i?1:-1
        for(const end of [-1,1]){
          let contacts=0
          for(const shift of [.16,.17,.18,.19,.2]){
            const z=item.z+end*shift
            // Cast from inside towards the pad, then from outside back
            // onto the case. At least one contact and no penetration.
            ray.ray.origin.set(x,h+.042,z)
            ray.ray.direction.set(s,0,0)
            const inner=ray.intersectObject(pad)[0].point.x
            ray.ray.origin.x=x+.4*s
            ray.ray.direction.x=-s
            const outer=ray.intersectObject(box)[0].point.x
            const gap=s*(inner-outer)
            assert.ok(gap>=-1e-6,type+' clipped the clamp')
            if(gap<1e-6)contacts++
          }
          assert.ok(contacts,type+' missed the clamp')
        }
      }
    }
  }
})

test('rollers follow the active shuttle without slip, including after a distant view or a seek',()=>{
  const lift=createLiftModel(new T.Group()),items=cargoList(job),first=items[0]
  const drums=lift.root.getObjectByName('Lift · transverse drums')
  const jaws=lift.root.getObjectByName('Lift · paired clamps')
  const t=first.take+3.55
  lift.update(first.take+2,cart,job,items)
  assert.equal(jaws.count,0)
  const m=new T.Matrix4()
  drums.getMatrixAt(0,m)
  const r=-m.elements[13]
  assert.ok(r>.03&&r<.04)
  lift.update(t,cart,job,items)
  const travel=rollerX(job,first,t)-rollerX(job,first,first.take)
  const sample=drums.instanceMatrix.array.slice()
  for(let i=0;i<drums.count;i++){
    drums.getMatrixAt(i,m)
    const active=Math.abs(m.elements[14]-first.z)<.001
    close(m.elements[13]+r,active?rollerLift(job,first,t):0)
    close(m.elements[0],active?Math.cos(-travel/r):1)
    close(m.elements[1],active?Math.sin(-travel/r):0)
  }
  lift.update(job.arrive,cart,job,items)
  assert.equal(jaws.count,12)
  assert.equal(lift.root.children.filter(c=>c.visible).length,4)
  lift.update(job.arrive,cart,job,items,10)
  assert.equal(lift.root.children.filter(c=>c.visible).length,1)
  lift.update(t,cart,job,items)
  assert.deepEqual(drums.instanceMatrix.array,sample)
  lift.update(Math.max(...items.map(q=>q.give)),cart,job,items)
  assert.equal(jaws.count,0)
})

test('induction footprint stays on the apron through pitch and heave and brightens under load',()=>{
  const lift=createLiftModel(new T.Group()),items=cargoList(job)
  const {position,color}=lift.root.getObjectByName('Lift · field and indicators').geometry.attributes
  function wash(speed,cargo){
    lift.update(job.arrive,{...cart,speed},job,cargo)
    let energy=0
    for(let i=0;i<position.count;i++){
      if(position.getY(i)>-.78)continue
      close(cart.y+position.getY(i)*Math.cos(cart.pitch)-position.getZ(i)*Math.sin(cart.pitch),.023)
      energy+=color.getW(i)
    }
    return energy
  }
  const idle=wash(0,[]),laden=wash(0,items)
  assert.ok(idle>0&&laden>idle&&wash(1,items)>laden)
})
