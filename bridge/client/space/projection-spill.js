import * as T from 'three'

// The bow lives in a different renderer. Keep a small, infrequent sample of
// that canvas, but never average it with a caller, map or previous ship.
function windowLight(hold) {
  const image=document.createElement('canvas')
  image.width=64
  image.height=36
  const ctx=image.getContext('2d',{alpha:false})
  const texture=new T.CanvasTexture(image)
  texture.colorSpace=T.SRGBColorSpace
  let last, previous, sampled=-Infinity
  function sample(canvas,ms,low,light) {
    if (last===canvas && ms>=sampled && (hold ? previous===light : ms-sampled<(low?300:110))) return
    previous=light
    ctx.drawImage(canvas,0,0,image.width,image.height)
    texture.needsUpdate=true
    last=canvas
    sampled=ms
  }
  return {texture,sample,reset(){last=null}}
}

// Reuse the two CRT materials, including their actual input textures, mask,
// ordering and phosphor decay. Render only those quads to a small light map.
// No duplicate camera, full-size copy or readback from the GPU.
export function projectionSpill(meshes,holdWindow=false) {
  const sky=windowLight(holdWindow)
  const map=new T.WebGLRenderTarget(256,144,{
    depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter
  })
  const scene=new T.Scene()
  const camera=new T.Camera()
  const quads=meshes.map(mesh=>{
    const quad=new T.Mesh(mesh.geometry,mesh.material)
    quad.frustumCulled=false
    scene.add(quad)
    return quad
  })
  const uniforms={
    uWindow:{value:sky.texture},uProjection:{value:map.texture},
    uProjecting:{value:false},uFull:{value:false},uBrightness:{value:1}
  }
  function reset() {
    sky.reset()
    uniforms.uProjecting.value=uniforms.uFull.value=false
  }
  function update(renderer,canvas,ms,low,projection,light) {
    const active=!!projection.id && projection.phase>0
    const full=active && projection.phase===1
    uniforms.uProjecting.value=active
    uniforms.uFull.value=full
    if (full) sky.reset()
    else sky.sample(canvas,ms,low,light)
    if (!active) return
    for(let i=0;i<meshes.length;i++) {
      quads[i].visible=meshes[i].visible
      quads[i].renderOrder=meshes[i].renderOrder
      quads[i].material.uniforms.metering.value=true
    }
    const prior=renderer.getRenderTarget()
    try {
      renderer.setRenderTarget(map)
      renderer.render(scene,camera)
    } finally {
      for (const quad of quads) quad.material.uniforms.metering.value=false
      renderer.setRenderTarget(prior)
    }
  }
  return {uniforms,update,reset}
}
