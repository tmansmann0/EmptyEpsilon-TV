import assert from 'node:assert/strict'
import * as T from 'three'
import {mountHull,releaseHulls} from '../client/space/hangar/fleet-model.js'
import {withHulls} from './fixtures/hulls.js'

// Exercise the same loader, mesh names and units used by the hall batcher.
export async function parked(t,name,expected,budget) {
  const parent=new T.Group()
  t.after(()=>releaseHulls(parent))
  const root=await withHulls(()=>mountHull(parent,name+'-far'))
  assert.ok(root)
  const meshes=[]
  root.traverse(o=>{if(o.isMesh)meshes.push(o)})
  assert.deepEqual(meshes.map(m=>m.name).sort(),expected.slice().sort())
  let triangles=0
  root.updateMatrixWorld(true)
  for(const m of meshes) {
    assert.ok(!m.isSkinnedMesh&&m.matrixWorld.equals(new T.Matrix4()))
    assert.equal(m.material,meshes[0].material)
    assert.ok(!m.material.transparent&&!m.material.alphaTest&&m.material.map)
    assert.ok(!m.material.normalMap&&!m.material.emissiveMap&&!m.material.roughnessMap)
    const {index,attributes:{position,normal,uv}}=m.geometry
    for(const prop of [position,normal,uv]) {
      assert.ok(prop.array.every(Number.isFinite))
      assert.equal(prop.count,position.count)
    }
    assert.ok(index.array.every(i=>i<position.count))
    triangles+=index.count/3
  }
  assert.ok(triangles<=budget,name+' far triangles '+triangles)
  const bounds=new T.Box3().setFromObject(root,true)
  assert.ok(Math.abs(bounds.min.y)<1e-5)
  return {root,bounds}
}
