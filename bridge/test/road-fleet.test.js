import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Matrix4,Raycaster,Vector2,Vector3} from 'three'
import {withHulls} from './fixtures/hulls.js'
import {mountHull,releaseHulls} from '../client/space/hangar/fleet-model.js'
import {disposeAssembly} from '../client/space/hangar/assembly.js'
import {fleet} from '../client/space/hangar/busway.js'
import {doorCentres} from '../client/space/hangar/busway-fleet.js'
import {motorPool} from '../client/space/hangar/motor-pool.js'
import {runningBoards} from '../client/space/hangar/running-boards.js'
import {gripX,gripZ} from '../client/space/hangar/rider.js'

function kit(name,check) {
  test(name,()=>withHulls(async()=>{
    const depot=new Group()
    try {
      const model=await mountHull(depot,'road-fleet')
      assert.ok(model)
      check(model)
    } finally {releaseHulls(depot)}
  }))
}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} should be ${b}`)
const bounds=o=>new Box3().setFromObject(o,true)
const shot=(objects,x,y,z,direction)=>new Raycaster(new Vector3(x,y,z),new Vector3(...direction)).intersectObjects(objects)[0]?.point

kit('road kit is 11 identity meshes with one opaque PBR atlas and no degenerate UVs',model=>{
  const limits={bus:346,shuttle:570,tractor:272,trailer:156,courier:778,leaf:18,axle:88,
    'bus-low':80,'tractor-low':80,'trailer-low':80,'courier-low':132}
  assert.deepEqual(model.children.map(o=>o.name).sort(),Object.keys(limits).sort())
  const surface=model.children[0].material
  assert.ok(!surface.transparent&&surface.map&&surface.emissiveMap&&surface.normalMap&&surface.roughnessMap&&surface.metalnessMap)
  for(const o of model.children) {
    assert.ok(o.isMesh&&!o.isSkinnedMesh&&o.material===surface&&o.matrix.equals(new Matrix4()),o.name)
    const g=o.geometry,index=g.index.array,{position,uv}=g.attributes
    assert.ok(index.length<=limits[o.name]*3,o.name)
    assert.ok(uv.array.every(v=>v>=0&&v<=1),o.name)
    for(let i=0;i<index.length;i+=3) {
      const [a,b,c]=[0,1,2].map(j=>new Vector2().fromBufferAttribute(uv,index[i+j]))
      assert.ok(Math.abs(b.sub(a).cross(c.sub(a)))>1e-10,o.name)
      const [u,v,w]=[0,1,2].map(j=>new Vector3().fromBufferAttribute(position,index[i+j]))
      assert.ok(v.sub(u).cross(w.sub(u)).length()>1e-7,o.name)
    }
  }
})

kit('full and baggage tractor cab shoulders receive all four unscaled handrail returns',model=>{
  const cab=model.getObjectByName('tractor').clone()
  for(const scale of [[1,1,1],[.846,.823,.821]]){
    cab.scale.set(...scale)
    cab.updateMatrixWorld()
    for(const x of [-gripX,gripX])for(const y of [1.22,2.101]){
      const hit=shot([cab],x,y,gripZ,[0,0,-1])
      assert.ok(hit&&hit.z>.8105&&hit.z<gripZ,`rail contact at ${x} ${y} scale ${scale}`)
    }
  }
})

test('the step borrows one fleet finish with nondegenerate UVs and no visible donor meshes',()=>withHulls(async()=>{
  const root=new Group(),depot=new Group()
  try {
    const source=await mountHull(depot,'road-fleet')
    const trains=Array.from({length:24},(_,start)=>({start,cars:[{kind:'tractor'}]}))
    runningBoards(root,{trains},{seed:14,species:['human']},{scheduled(){}})
    const board=root.getObjectByName('Crew steps and grab rails')
    await board.userData.ready
    assert.equal(board.material,source.getObjectByName('tractor').material)
    assert.equal(board.children.length,0)
    const {index,attributes:{uv,normal}}=board.geometry
    assert.ok(normal&&uv.array.every(v=>v>=0&&v<=1))
    for(let i=0;i<index.count;i+=3){
      const [a,b,c]=[0,1,2].map(j=>new Vector2().fromBufferAttribute(uv,index.array[i+j]))
      assert.ok(Math.abs(b.sub(a).cross(c.sub(a)))>1e-10)
    }
  } finally {disposeAssembly(root);releaseHulls(depot)}
}))

test('the fleet switches detail at sixty physical output pixels and respects a culled projection',()=>withHulls(async()=>{
  const root=new Group(),pool=motorPool(root),pose=new Matrix4()
  const car={kind:'tractor',sx:1,sy:1,sz:1,color:0xffffff}
  const route=pool.route(root,[{trains:[{cars:[car]}]}],fleet)
  try {
    pool.begin()
    pool.finish()
    await pool.ready
    for(const [px,near,far] of [[59,0,1],[61,1,0],[0,0,0],[undefined,1,0]]){
      pool.begin({sample:()=>82,projected:()=>px===undefined?undefined:px/car.span})
      route.vehicle(car,pose)
      pool.finish()
      assert.equal(root.getObjectByName('Busway tractor').count,near)
      assert.equal(root.getObjectByName('Busway tractor · distant').count,far)
    }
  } finally {pool.dispose();disposeAssembly(root)}
}))

kit('rolling tyres meet all half-tracks and the low models include their own wheels',model=>{
  const wheel=model.getObjectByName('axle').clone()
  for(const key of ['bus','shuttle','tractor','trailer','courier']) {
    const {tyres,track}=fleet[key==='shuttle'?'bus':key]
    const car=model.getObjectByName(key)
    const far=model.getObjectByName(key==='shuttle'?'bus-low':key+'-low')
    const b=bounds(far)
    close(b.min.y,0)
    assert.ok(bounds(car).min.y>0)
    for(const [x,r,w=track] of tyres) {
      wheel.position.set(x,r,0)
      wheel.scale.set(r,r,w)
      const a=bounds(wheel)
      close(a.min.y,0)
      close(a.max.y,2*r)
      close(a.max.z,w)
      close(a.min.z,-w)
      for(const s of [-1,1]) {
        const hit=shot([car],x,r,2*s,[0,0,-s])
        close(hit.z,.767*w*s)
        close(shot([far],x,-1,(w-.015)*s,[0,1,0]).y,0)
      }
    }
  }
})

kit('single-case courier encloses its lens, clears swept tyres and couples the trailer through an open fork',model=>{
  const car=model.getObjectByName('courier')
  const flank=(x,y,sign)=>shot([car],x,y,sign*2,[0,0,-sign])
  const above=(x,z)=>shot([car],x,2,z,[0,-1,0])
  const nose=y=>shot([car],2,y,0,[-1,0,0]).x
  // Measure in the plane of the tilted lens. The brow projects beyond the glass.
  close(nose(.686),1.41)
  assert.ok(nose(.909)+.22*(.909-.686)>nose(.686)+.03)
  assert.ok(above(.38,0).y<above(.67,0).y-.12)
  assert.ok(above(.67,0).y<above(1.05,0).y-.08)
  assert.ok(flank(1.09,.69,1).z>flank(.47,.69,1).z+.08)
  for(const sign of [-1,1]) {
    for(const [x,r] of fleet.courier.tyres.slice(0,2)) {
      assert.ok(above(x,sign*.548).y>2*r+.08)
      for(let i=0;i<48;i++) {
        const a=i*Math.PI/24
        const hit=flank(x+Math.cos(a)*r,r+Math.sin(a)*r,sign)
        assert.ok(!hit||Math.abs(hit.z)<.767*fleet.courier.track+1e-5)
      }
    }
    assert.ok(above(.176,sign*.124).y>.26)
    assert.ok(above(.084,sign*.061).y>.29)
  }
  close(above(.084,0).y,.301)
  close(above(-.05,0).y,.2475)
  assert.equal(above(.208,0),undefined)
  close(above(-.865,0).y,1.022)
})

kit('the shuttle opens both vestibules onto the .411 m platform route, and express buses stay sealed',model=>{
  const local=model.getObjectByName('shuttle'),bus=model.getObjectByName('bus')
  const leaf=model.getObjectByName('leaf'),panel=bounds(leaf)
  close(panel.min.x,-.3205)
  close(panel.max.x,.3205)
  close(panel.min.y,.3465)
  close(panel.max.y,2.6935)
  for(const x of doorCentres) {
    for(const d of [-.46,0,.46]) {
      for(const z of [.43,.858,1.32])close(shot([local],x+d,1,z,[0,-1,0]).y+.067,.411)
      for(const y of [.431,1.11,1.64,2.48]) {
        close(shot([local],x+d,y,3,[0,0,-1]).z,.2865)
        assert.ok(shot([bus],x+d,y,3,[0,0,-1]).z>1.39)
      }
    }
    for(const open of [0,1]) {
      const pair=[-1,1].map(s=>{
        const door=leaf.clone()
        door.position.set(x+s*(.321+.639*open),0,1.526)
        door.updateMatrixWorld()
        return door
      })
      for(const d of [-.47,-.02,.02,.47]) {
        const p=shot([...pair,local],x+d,1.74,3,[0,0,-1])
        close(p.z,open?.2865:1.549)
      }
    }
  }
})
