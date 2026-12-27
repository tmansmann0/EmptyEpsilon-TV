import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {largeCases,transitCases} from '../client/space/hangar/transit-cases.js'

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' differs from '+b)

// Probe the actual triangles along the palm normal. The hand must be centred
// on a bar with a clear pocket behind it, not buried in the cargo wall.
function grip(mesh,axis,s,x,y,z,centre,radius,gap){
  const dir=new T.Vector3()
  dir[axis]=-s
  const hits=new T.Raycaster(new T.Vector3(x,y,z),dir).intersectObject(mesh,false)
  const coords=hits.map(hit=>s*hit.point[axis])
  close(coords[0],centre+radius)
  close(coords.find(v=>v<centre),centre-radius)
  const wall=coords.find(v=>v<centre-radius-.001)
  assert.ok(wall>0&&wall<=centre-radius-gap+1e-6)
}

test('large cases fit their transport envelopes and share the regular texture sheet',()=>{
  const regular=transitCases()
  assert.equal(regular.length,4)
  const cases=largeCases(regular[0].material)
  assert.deepEqual(cases.map(o=>o.type),['trunk','spar'])
  for(const {type,geometry:g,material} of cases){
    assert.equal(material,regular[0].material)
    const half=type==='trunk'?[.283,.283,.292]:[.531,.216,.168]
    g.computeBoundingBox()
    const {min,max}=g.boundingBox
    for(const [i,extent] of half.entries()){
      close(min.getComponent(i),-extent)
      close(max.getComponent(i),extent)
    }
    assert.equal(g.attributes.position.count,g.attributes.uv.count)
    assert.ok(g.attributes.uv.array.every(v=>v>=0&&v<=1))
    const mesh=new T.Mesh(g,material)
    for(const y of [-.045,0,.045])for(const s of [-1,1]){
      if(type==='trunk')grip(mesh,'x',s,s*.35,y,0,.273,.010,.030)
      else for(const x of [-.306,.306])grip(mesh,'z',s,x,y,s*.25,.160,.008,.040)
    }
  }
  for(const {geometry} of [...regular,...cases])geometry.dispose()
  regular[0].material.dispose()
})
