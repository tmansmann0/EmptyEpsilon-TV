import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {preparePaint,warmTexture} from '../client/space/paint-upload.js'

function paint(t){
  const previous=Object.getOwnPropertyDescriptor(globalThis,'ImageBitmap')
  class Bitmap {width=2048;height=2048}
  Object.defineProperty(globalThis,'ImageBitmap',{configurable:true,value:Bitmap})
  t.after(()=>{
    if(previous)Object.defineProperty(globalThis,'ImageBitmap',previous)
    else delete globalThis.ImageBitmap
  })
  const map=new T.Texture(new Bitmap())
  map.colorSpace=T.SRGBColorSpace
  map.flipY=false
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=4
  map.needsUpdate=true
  return map
}

test('large hull paint stages once per WebGL context without dirtying other displays',t=>{
  if(T.REVISION!=='187')return t.skip('Check the texture sharing path before enabling a new Three release')
  const map=paint(t),revision=map.source.version
  const material=new T.MeshStandardMaterial({map})
  preparePaint(material)
  let disposed=0
  for(const preview of [true,false]){
    const uploads=[]
    const renderer={isWebGLRenderer:true,properties:new WeakSet(),initTexture(tex){
      assert.equal(tex.source,map.source)
      assert.equal(tex.internalFormat,'SRGB8_ALPHA8')
      for(const attr of ['colorSpace','flipY','wrapS','wrapT','anisotropy','minFilter','magFilter','generateMipmaps','premultiplyAlpha','mipmapsAutoUpdate','unpackAlignment'])
        assert.equal(tex[attr],map[attr],attr)
      if(tex.isVideoTexture)tex.addEventListener('dispose',()=>disposed++)
      this.properties.add(tex)
      uploads.push(tex.isVideoTexture?'stage':'retain')
    }}
    if(preview)warmTexture(renderer,map)
    material.onBeforeRender(renderer)
    material.onBeforeRender(renderer)
    assert.deepEqual(uploads,['stage','retain'])
    assert.equal(map.internalFormat,null)
    assert.equal(map.isVideoTexture,undefined)
    assert.equal(map.source.version,revision)
  }
  assert.equal(disposed,2)
  material.onBeforeRender({isWebGPURenderer:true,initTexture(){assert.fail('WebGPU chooses its own format')}})
})

test('fallback restores the paint format and leaves normal maps and other material hooks alone',t=>{
  const map=paint(t),revision=map.source.version
  let attempts=0
  const ordinary=[]
  const renderer={isWebGLRenderer:true,properties:new WeakSet(),initTexture(tex){
    if(tex.isVideoTexture){attempts++;throw new Error('staging unavailable')}
    assert.equal(tex.internalFormat,null)
    ordinary.push(tex)
  }}
  const normal=new T.Texture(map.image)
  normal.needsUpdate=true
  warmTexture(renderer,normal)
  warmTexture(renderer,map)
  warmTexture(renderer,map)
  assert.equal(attempts,T.REVISION==='187'?1:0)
  assert.deepEqual(ordinary,[normal,map,map])
  assert.equal(map.source.version,revision)
  const material=new T.MeshPhongMaterial({map})
  const hook=()=>{}
  material.onBeforeRender=hook
  preparePaint(material)
  assert.equal(material.onBeforeRender,hook)
})
