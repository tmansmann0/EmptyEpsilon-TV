// Optional GPU regression for flight-hall depth conflicts. All assets are
// local, and no client, phone, server or live traffic is needed.
// From bridge, run node site/check-vault.mjs --browser webkit (or chromium).
// BROWSER_PATH can override the Playwright executable.
import assert from 'node:assert/strict'
import {parseArgs} from 'node:util'
import {build} from 'esbuild'
import {chromium,webkit} from 'playwright'

const {values:{browser:name}}=parseArgs({options:{browser:{type:'string',default:'chromium'}}})
assert.ok(['chromium','webkit'].includes(name))
const {outputFiles}=await build({
  stdin:{resolveDir:import.meta.dirname,contents:`
    import * as T from 'three'
    import {Station} from '../client/space/hangar/terminal-surfaces.js'
    import {vaultWalls} from '../client/space/hangar/interior.js'
    import {safety} from '../client/space/hangar/assembly.js'
    const walls=new Station({solid:true})
    vaultWalls(walls,safety)
    window.fixture={T,vault:walls.buildFixed('Flight hall walls')}
  `},
  bundle:true,write:false,format:'esm',
})
const browser=await ({chromium,webkit})[name].launch({
  headless:true,executablePath:process.env.BROWSER_PATH,args:name==='chromium'?['--enable-gpu']:[],
})
try {
  const page=await browser.newPage()
  page.on('pageerror',error=>console.error(error))
  await page.route('**/*',route=>route.request().url()==='http://127.0.0.1/'
    ?route.fulfill({contentType:'text/html',body:'<!doctype html><title>Wall pass</title>'})
    :route.abort())
  await page.goto('http://127.0.0.1/')
  await page.addScriptTag({content:outputFiles[0].text,type:'module'})
  const stats=await page.evaluate(()=>{
    const {T,vault}=window.fixture
    const w=896,h=448
    const renderer=new T.WebGLRenderer({antialias:true})
    renderer.setSize(w,h)
    const gl=renderer.getContext()
    const scene=new T.Scene()
    const camera=new T.PerspectiveCamera(10.8,w/h,.001,700)
    const sun=new T.DirectionalLight(0xffefde,1.8)
    sun.position.set(0,1,1)
    scene.add(vault,new T.AmbientLight(0xe3f0ff,1.35),sun)
    const actual=new Uint8Array(w*h*4),reference=new Uint8Array(actual.length)
    function sample(near,pixels){
      camera.near=near
      camera.updateProjectionMatrix()
      renderer.render(scene,camera)
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
    }
    const results=[]
    for(const side of [-1,1]){
      // Reproduce the follow shot with its tighter near plane, then
      // check oblique passes from both ends at the deck camera's .002.
      // The reference lens has 50–100 times finer depth resolution.
      const angles=[[4.76,3.7],[4.76,-3.7],[7.1,10.5],[2.42,15],
        [14.12,-13],[16.46,-13],[9.44,-6],[9.44,6]]
      const shots=[[side===1?4.76:7.1,3.7*side,-.62,48,.005,.001]]
      for(const [z,offset] of angles)for(const height of [-.64,.91]){
        shots.push([z,offset,height,9,.03,.002])
      }
      let maxErrors=0,total=0,minLights=Infinity,frames=0
      for(const [z,offset,height,count,step,near] of shots){
        camera.position.set(-8*side,-2.22,z+offset)
        camera.lookAt(10*side,height,z)
        for(let i=0;i<count;i++){
          frames++
          camera.position.z-=side*step
          sample(near,actual)
          sample(.1,reference)
          let errors=0,lights=0
          for(let k=0;k<actual.length;k+=4){
            if(reference[k]>200&&reference[k+1]>200)lights++
            // Allow a single MSAA sample to change at a silhouette.
            if(Math.max(Math.abs(actual[k]-reference[k]),
              Math.abs(actual[k+1]-reference[k+1]),Math.abs(actual[k+2]-reference[k+2]))>80)errors++
          }
          minLights=Math.min(minLights,lights)
          maxErrors=Math.max(maxErrors,errors)
          total+=errors
        }
      }
      results.push({side,frames,minLights,maxErrors,total})
    }
    renderer.dispose()
    return results
  })
  console.table(stats)
  for(const {side,minLights,maxErrors,total} of stats){
    assert.ok(minLights>500,'missing lit wall on side '+side)
    assert.ok(maxErrors<16&&total<96,'depth conflicts on side '+side)
  }
} finally {
  await browser.close()
}
