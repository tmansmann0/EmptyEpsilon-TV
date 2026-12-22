import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {blastOption,registerBlastGPU} from '../client/space/blast-options.js'
import {blastMaterial} from '../client/space/fsr2-blast.js'

registerBlastGPU(blastMaterial)

function blast(style,gpu,low=false,reduced=false) {
  const group=new T.Group()
  const update=blastOption(group,{id:19,x:1,y:4,size:2},low,reduced,style,gpu)
  update(.1)
  return group.children
}

test('WebGL and FSR share the same blast geometry and draw budgets at each quality',()=>{
  for (const style of ['combustion','plasma']) {
    for (const [low,reduced] of [[false,false],[true,false],[false,true]]) {
      const direct=blast(style,false,low,reduced)
      const fsr=blast(style,true,low,reduced)
      const arcs=style==='plasma'&&!reduced
      const triangles=reduced?60:(low?88:170)+(arcs?256:0)
      assert.equal(direct.length,reduced?1:arcs?3:2)
      assert.equal(fsr.length,direct.length)
      assert.equal(fsr.reduce((n,m)=>n+m.geometry.index.count/3,0),triangles)
      for (const [i,mesh] of fsr.entries()) {
        assert.equal(mesh.geometry,direct[i].geometry)
        assert.equal(mesh.material.forceSinglePass,true)
        assert.equal(mesh.material.side,direct[i].material.side)
        mesh.material.dispose()
        direct[i].material.dispose()
      }
    }
  }
})

test('the FSR motion pass keeps zero-alpha emission from the flare and plasma arcs',()=>{
  for (const {material} of blast('plasma',true)) {
    assert.ok(material.positionNode && material.colorNode)
    assert.equal(material.fragmentNode,null)
    assert.equal(material.depthWrite,false)
    assert.equal(material.premultipliedAlpha,false)
    assert.equal(material.blending,T.CustomBlending)
    assert.equal(material.blendSrc,T.OneFactor)
    assert.equal(material.blendDst,T.OneMinusSrcAlphaFactor)
    material.dispose()
  }
})
