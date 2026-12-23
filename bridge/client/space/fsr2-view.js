import * as GPU from 'three/webgpu'
import { mrt, output, texture, vec2, vec4, velocity } from 'three/tsl'
import { createFSR2 } from './fsr2/index.js'
import { inputSize } from '../graphics-settings.js'
import { registerShieldGPU } from './impact-options.js'
import { registerBlastGPU } from './blast-options.js'
import { blastMaterial } from './fsr2-blast.js'

registerShieldGPU(GPU)
registerBlastGPU(blastMaterial)

function halton(index,base) {
  let offset=0,scale=1
  while (index) {
    scale/=base
    offset+=(index%base)*scale
    index=Math.floor(index/base)
  }
  return offset-.5
}

// Feed the scene's linear HDR, depth and unjittered motion to FSR 2 in a
// single geometry pass. Tone mapping happens once, after reconstruction.
export async function fsrView(canvas,scene,camera) {
  const renderer=new GPU.WebGPURenderer({canvas,alpha:false,antialias:false})
  let fsr
  try {
    await renderer.init()
    if (!renderer.backend.isWebGPUBackend) throw Error('WebGPU adapter unavailable')
    fsr=await createFSR2(renderer.backend.device)
  } catch (err) {
    renderer.dispose()
    throw err
  }

  const hdr=new GPU.RenderTarget(1,1,{count:2,type:GPU.HalfFloatType,
    depthTexture:new GPU.DepthTexture(1,1,GPU.FloatType),samples:0})
  hdr.textures[0].name='output'
  hdr.textures[1].name='motion'
  // Three outputs current - previous in clip space. FSR expects previous -
  // current in normalized screen coordinates with +Y pointing down.
  const attachments=mrt({output,motion:vec4(velocity.mul(vec2(-.5,.5)),0,output.a)})
  // Feather transparent halos into the underlying geometry's velocity.
  attachments.setBlendMode('motion',new GPU.BlendMode(GPU.NormalBlending))
  const result=new GPU.StorageTexture()
  result.type=GPU.HalfFloatType
  result.generateMipmaps=false
  const pipeline=new GPU.RenderPipeline(renderer)
  pipeline.outputNode=texture(result)
  const native=t=>renderer.backend.get(t).texture
  const projection=new GPU.Matrix4()
  const size=new GPU.Vector2()
  let phase=0,phases=18,lastView,lastPreset,failed=false
  function onError(event) { failed=event.error || Error('WebGPU validation failed') }
  renderer.backend.device.addEventListener('uncapturederror',onError)
  renderer.backend.device.lost.then(info=>{failed=Error(info.message || 'GPU device lost')})

  function draw(deltaMs,view,settings) {
    if (failed) throw failed
    const {width:W,height:H}=renderer.getDrawingBufferSize(size)
    if (!W || !H) return
    const reset=view!==lastView || deltaMs>250 || W!==result.image.width || H!==result.image.height ||
      settings.fsrPreset!==lastPreset
    if (reset) {
      const {width:w,height:h}=inputSize(settings,W,H,true)
      hdr.setSize(w,h)
      result.setSize(W,H)
      renderer.initTexture(result)
      phases=Math.floor(8*(W/w)**2)
      phase=0
      lastView=view
      lastPreset=settings.fsrPreset
    }
    const jitterX=halton(phase+1,2),jitterY=halton(phase+1,3)
    phase=(phase+1)%phases
    if (camera.coordinateSystem!==renderer.coordinateSystem) {
      camera.coordinateSystem=renderer.coordinateSystem
      camera.updateProjectionMatrix()
    }
    projection.copy(camera.projectionMatrix)
    velocity.setProjectionMatrix(projection)
    camera.projectionMatrix.elements[8]-=2*jitterX/hdr.width
    camera.projectionMatrix.elements[9]+=2*jitterY/hdr.height
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    try {
      renderer.setRenderTarget(hdr)
      renderer.setMRT(attachments)
      renderer.render(scene,camera)
    } finally {
      renderer.setMRT(null)
      renderer.setRenderTarget(null)
      velocity.setProjectionMatrix(null)
      camera.projectionMatrix.copy(projection)
      camera.projectionMatrixInverse.copy(projection).invert()
    }
    fsr.dispatch({
      color:native(hdr.textures[0]),depth:native(hdr.depthTexture),motion:native(hdr.textures[1]),
      output:native(result),near:camera.near,far:camera.far,fovY:camera.fov*Math.PI/180,
      jitterX,jitterY,deltaMs,reset,sharpness:(settings.fsrSharpness??35)/100
    })
    pipeline.render()
  }
  function dispose() {
    renderer.backend.device.removeEventListener('uncapturederror',onError)
    fsr.dispose()
    pipeline.dispose()
    result.dispose()
    hdr.dispose()
    renderer.dispose()
  }
  canvas.dataset.backend='webgpu-fsr2'
  return {renderer,draw,dispose}
}
