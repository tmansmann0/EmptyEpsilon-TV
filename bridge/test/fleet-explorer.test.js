import test from 'node:test'
import assert from 'node:assert/strict'
import {models,templates} from '../legacy/catalog-data.js'
import {hullExtents} from '../client/hull-extents.js'
import {originals,aliases,extras,boards,shipyard} from '../tools/hangars/fleet-viewer/catalog.js'

test('stock fleet keeps every template and uses hull dimensions, not collision diameters',()=>{
  const represented=new Set([...boards.values()].flat())
  for(const [name,t] of Object.entries(templates)){
    const id=aliases.get(name),entry=originals.get(id)
    assert.equal(entry.model,t.__model_data_name,name)
    assert.ok(entry.names.includes(name))
    assert.ok(represented.has(id))
    assert.ok(!extras.has(name))
  }
  for(const [id,{model,spec,name,group}] of originals){
    const [wing,keel,roof,nose,tail]=hullExtents[model]
    assert.equal(aliases.get(name),id)
    assert.ok(boards.get(group).includes(id))
    assert.equal(spec.width,2*wing)
    assert.equal(spec.height,keel+roof)
    assert.ok(Math.abs(nose+tail-spec.length)<.051)
    assert.ok(spec.width>0&&spec.length>0&&spec.height>0)
    assert.ok(models[model].mesh_render.mesh)
  }
  for(const [key,ids] of boards)assert.equal(ids.length,new Set(ids).size,key)
  assert.equal(originals.get(aliases.get('Phobos M3P')).spec.length,203.8)
  assert.equal(aliases.get('Benedict'),aliases.get('Equipment Freighter 2'))
})

test('alternate ship paint and loose hulls stay distinct from playable templates',()=>{
  for(const name of extras){
    assert.equal(templates[name],undefined)
    assert.equal(originals.get(aliases.get(name)).unassigned,true)
  }
  for(const [group,ids] of shipyard){
    if(!group.endsWith(' finishes'))continue
    const hulls=ids.map(id=>models[originals.get(id).model].mesh_render)
    assert.equal(new Set(hulls.map(h=>h.mesh)).size,1)
    assert.equal(new Set(hulls.map(h=>h.texture)).size,ids.length)
  }
  assert.ok(extras.has('Space Frigate 6')&&extras.has('Destroyer 2 upgraded'))
})
