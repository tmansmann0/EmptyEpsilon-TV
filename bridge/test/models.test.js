import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import * as THREE from 'three'
import { asset, meshVertices } from '../client/classic-data.js'
import { models } from '../legacy/catalog-data.js'
import { createModel, disposeModels } from '../client/space/models.js'

const fleet = ['epsilon', 'crown', 'lantern', 'hearthline', 'collector', 'patrol']

test('the Atlantis anomaly loads its original mesh and texture outside the ship packs', async t => {
  const {mesh,texture}=models.artifact3.mesh_render
  const paths=[mesh,texture].map(name=>'/classic/resources/'+name)
  t.mock.method(globalThis,'fetch',async path=>{
    assert.ok(paths.includes(path),path)
    return new Response(await readFile(new URL('../..'+path.slice('/classic'.length),import.meta.url)))
  })
  assert.ok(meshVertices(mesh,await asset(mesh)).length>0)
  assert.deepEqual([...(await asset(texture)).subarray(0,4)],[137,80,78,71])
})

test('the fleet builds in Node with centered, unit-sized and finite meshes', () => {
  for (const key of fleet) {
    const ship = createModel(key)
    assert.equal(ship.name, key)
    const bounds = new THREE.Box3().setFromObject(ship)
    assert.ok(bounds.getCenter(new THREE.Vector3()).length() < 1e-6, key)
    const dimensions = bounds.getSize(new THREE.Vector3()).toArray()
    assert.ok(Math.abs(Math.max(...dimensions) - 1) < 1e-6 && Math.min(...dimensions) > 0, key)

    let triangles = 0
    assert.ok(ship.children.length <= 4, key + ' draw calls')
    for (const { geometry, material, name } of ship.children) {
      assert.ok(material.isMeshBasicMaterial || material.isMeshStandardMaterial, name)
      const { position, normal, color, uv } = geometry.attributes
      assert.equal(position.count, normal.count)
      assert.equal(position.count, color.count)
      if (material.map) assert.equal(uv.count, position.count)
      for (const attribute of Object.values(geometry.attributes)) {
        assert.ok(attribute.array.every(Number.isFinite), name)
      }
      assert.equal(geometry.index.count % 3, 0)
      assert.ok(geometry.index.array.every(i => i < position.count), name)
      triangles += geometry.index.count / 3
    }
    assert.ok(triangles > 0 && triangles <= (key === 'epsilon' ? 24000 : 10000), key)
  }
})

test('contacts move independently while sharing geometry, materials and plating', () => {
  const a = createModel('collector')
  const b = createModel('collector')
  a.position.x = 3
  a.children[0].rotation.y = 2
  assert.equal(b.position.x, 0)
  assert.equal(b.children[0].rotation.y, 0)
  assert.equal(a.children[0].geometry, b.children[0].geometry)
  assert.equal(a.children[0].material, b.children[0].material)
  const tile = a.children.find(mesh => mesh.material.map).material.map
  assert.ok(tile.isDataTexture)
  assert.equal(createModel('epsilon').children.find(mesh => mesh.material.map).material.map, tile)
})

test('disposing the fleet releases shared resources once and allows a fresh build', () => {
  const resources = new Set()
  for (const key of fleet) {
    for (const { geometry, material } of createModel(key).children) {
      resources.add(geometry)
      resources.add(material)
      if (material.map) resources.add(material.map)
    }
  }
  let count = 0
  for (const resource of resources) resource.addEventListener('dispose', () => count++)
  disposeModels()
  disposeModels()
  assert.equal(count, resources.size)
  for (const { geometry, material } of createModel('epsilon').children) {
    assert.ok(!resources.has(geometry) && !resources.has(material) && !resources.has(material.map))
  }
  disposeModels()
})
