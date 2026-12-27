// Optional real WebGL check. Uses the project's Three build and a shipped
// 2K hull sheet. All browser requests stay inside this Playwright process.
import {chromium,webkit} from 'playwright'
import {parseArgs} from 'node:util'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

const {values:{browser:name}}=parseArgs({options:{browser:{type:'string',default:'chromium'}}})
assert.ok(['chromium','webkit'].includes(name))
const browser=await ({chromium,webkit})[name].launch({
  headless:true,executablePath:process.env.BROWSER_PATH,args:name==='chromium'?['--mute-audio','--enable-gpu']:[],
})
try {
  const page=await browser.newPage()
  const origin='http://127.0.0.1'
  const files=new Map([
    ['/three.module.js','../node_modules/three/build/three.module.js'],
    ['/three.core.js','../node_modules/three/build/three.core.js'],
    ['/paint-upload.js','../client/space/paint-upload.js'],
    ['/paint.jpg','../client/assets/hangar/dockyard-pigment.jpg'],
  ])
  await page.route('**/*',route=>{
    const url=new URL(route.request().url())
    if(url.origin!==origin)return route.abort()
    if(url.pathname==='/')return route.fulfill({contentType:'text/html',
      body:'<script type="importmap">{"imports":{"three":"/three.module.js"}}</script>'})
    const file=files.get(url.pathname)
    return file?route.fulfill({path:fileURLToPath(new URL(file,import.meta.url))}):route.abort()
  })
  await page.goto(origin)
  const result=await page.evaluate(async()=>{
    const T=await import('three')
    const {preparePaint,warmTexture}=await import('/paint-upload.js')
    const image=await createImageBitmap(await (await fetch('/paint.jpg')).blob(),
      {imageOrientation:'none',colorSpaceConversion:'none',premultiplyAlpha:'none'})
    const normal=new T.Texture(image),paint=new T.Texture(image)
    for(const t of [normal,paint]){
      t.colorSpace=T.SRGBColorSpace
      t.flipY=false
      t.needsUpdate=true
    }
    const material=new T.MeshStandardMaterial({map:paint})
    const version=paint.source.version
    preparePaint(material)
    const display=new T.WebGLRenderer(),projection=new T.WebGLRenderer()
    display.initTexture(normal)
    const staged=material.onBeforeRender!==T.Material.prototype.onBeforeRender
    if(!staged)throw Error('Staging inactive on this Three revision. Recheck the upload path.')
    material.onBeforeRender(display)
    warmTexture(projection,paint)
    const levels=1+Math.floor(Math.log2(Math.max(image.width,image.height)))
    function pixels(renderer,texture,level){
      const gl=renderer.getContext(),fb=gl.createFramebuffer()
      const w=Math.max(1,image.width>>level),h=Math.max(1,image.height>>level)
      const bytes=new Uint8Array(w*h*4)
      gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,
        renderer.properties.get(texture).__webglTexture,level)
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Missing mip '+level)
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
      gl.bindFramebuffer(gl.FRAMEBUFFER,null)
      gl.deleteFramebuffer(fb)
      if(gl.getError()!==gl.NO_ERROR)throw Error('GL read failed at mip '+level)
      return bytes
    }
    let count=0
    for(let level=0;level<levels;level++){
      const before=pixels(display,normal,level)
      for(const eye of [display,projection]){
        const after=pixels(eye,paint,level)
        for(let i=0;i<before.length;i++)if(before[i]!==after[i])throw Error('Texel mismatch at mip '+level+' byte '+i)
      }
      count+=before.length/4
    }
    if(paint.source.version!==version||paint.internalFormat!==null)throw Error('Shared image state changed')
    const allocations=()=>[display,projection].map(r=>r.info.memory.textures)
    const loaded=allocations()
    normal.dispose()
    paint.dispose()
    material.dispose()
    image.close()
    const freed=allocations()
    display.dispose()
    projection.dispose()
    return {three:T.REVISION,levels,count,loaded,freed}
  })
  assert.deepEqual(result.loaded,[2,1])
  assert.deepEqual(result.freed,[0,0])
  console.log(name,'Three r'+result.three,result.count,'texels match across',result.levels,'mip levels in two contexts. All textures released.')
}finally{
  await browser.close()
}
