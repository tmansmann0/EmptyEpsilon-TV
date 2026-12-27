import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {pressureWave} from '../client/space/hangar/phase.js'
import {warpWake} from '../client/space/hangar/warp-wake.js'

test('a small hull gets a continuous, high-density phase wave and crossing time controls the fade',()=>{
  const group=new T.Group()
  const wave=pressureWave(group)
  const mesh=group.children[0],g=mesh.geometry
  const {position,uv}=g.attributes
  const ship={x:1.53,y:.63,depth:0,crossing:0,radius:.24}
  wave.update([ship],4,2)
  assert.equal(mesh.visible,true)
  const lane=g.drawRange.count
  assert.ok(lane>=32_000)
  assert.ok(mesh.material.map.image.width>=1024)
  const first=position.array.slice(0,position.updateRanges[0].count)
  assert.ok(first.every(Number.isFinite))
  const samples=first.length/3
  assert.equal(uv.updateRanges[0].count,samples*2)
  assert.ok(Math.max(...first.filter((v,i)=>i%3===2))>.12)
  wave.update([{...ship,outbound:true}],4,2)
  for(let i=0;i<samples;i++)assert.ok(Math.abs(first[3*i+2]+position.getZ(i))<1e-6)
  wave.update(Array.from({length:6},()=>({...ship,x:10.23})),4,2)
  assert.equal(g.drawRange.count,lane*5)
  for(let i=0;i<samples*5;i++)assert.ok(position.getX(i)<=10.241)
  wave.update([{...ship,crossing:2}],4,4)
  assert.equal(mesh.visible,false)
  assert.equal(g.drawRange.count,0)
  wave.update([ship],4,2)
  assert.deepEqual(first,position.array.slice(0,first.length))
  wave.dispose()
  assert.equal(group.children.length,0)
})

test('departure flash and trail stay attached at the exit and reset on a seek',()=>{
  const group=new T.Group()
  const wake=warpWake(group)
  const [tail,flash]=wake.root.children
  const sample=t=>wake.update(t,4.7,.9,-5,-22,.73)
  sample(-1)
  assert.ok(!wake.root.visible)
  sample(.23)
  assert.deepEqual(wake.root.position.toArray(),[4.7,.9,-5])
  assert.equal(tail.scale.z,17)
  assert.ok(tail.material.opacity>.5&&flash.material.opacity>.9)
  assert.ok(tail.geometry.index.count<=300)
  const width=flash.scale.x
  sample(.64)
  assert.ok(flash.scale.x<width)
  sample(1)
  assert.ok(!wake.root.visible)
  sample(.23)
  assert.equal(flash.scale.x,width)
  wake.dispose()
  assert.equal(group.children.length,0)
})
