import * as T from 'three'

import { decodedImage } from './native-textures.js'

const base='skybox/'
const skies=new Set(['default','green','purple','simulation','void'])
const faces=['right','left','top','bottom','front','back']
const known=name=>skies.has(name) ? name : 'default'

// The camera, rather than the ship's center, determines local visibility in
// a Zone. The closest point may be a polygon vertex, even on a concave zone.
export function skyAt(game,camera,out={}) {
  out.base=known(game.skybox)
  out.local=out.base
  out.fade=0
  const x=camera.position.x,y=-camera.position.z
  for (const zone of game.objects) {
    if (!zone.localSkybox || !zone.points?.length) continue
    let inside=false,a=zone.points.at(-1),closest=Infinity
    for (const b of zone.points) {
      const dx=b.x-a.x,dy=b.y-a.y
      if ((a.y>y)!==(b.y>y) && x<(y-a.y)*dx/dy+a.x) inside=!inside
      const t=T.MathUtils.clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy || 1),0,1)
      closest=Math.min(closest,(x-a.x-t*dx)**2+(y-a.y-t*dy)**2)
      a=b
    }
    if (!inside) continue
    out.local=known(zone.localSkybox)
    out.fade=zone.skyboxFadeDistance>0 ? Math.min(1,Math.sqrt(closest)/zone.skyboxFadeDistance) : 1
    break
  }
  return out
}

export function sectorSky(scene,camera,decode=decodedImage) {
  const loaded=new Map(), state={}
  // A projected camera writes into an sRGB render target. Decode its
  // star field first, otherwise a second transfer brightens every shadow.
  const colorSpace=()=>camera.coordinateSystem===T.WebGPUCoordinateSystem || scene.userData?.linearSky ?
    T.SRGBColorSpace : T.NoColorSpace
  let backdrop,previous
  function load(name) {
    if (loaded.has(name)) return loaded.get(name)
    const cube=new T.CubeTexture()
    // WebGL samples the images in display space, as in starbox.shader.
    cube.colorSpace=colorSpace()
    cube.generateMipmaps=false
    cube.minFilter=T.LinearFilter
    loaded.set(name,cube)
    scene.userData.skyReady=Promise.all(faces.map(face=>decode(base+name+'/'+face+'.png'))).then(images=>{
      if (loaded.get(name)!==cube) {
        for (const image of images) image.close?.()
        return
      }
      cube.images=images
      cube.needsUpdate=true
      scene.userData.wake?.()
    }).catch(()=>console.warn('Could not load original skybox',name))
    return cube
  }
  function create() {
    const surface=new T.ShaderMaterial({
      uniforms:{globalSky:{value:null},localSky:{value:null},mixAmount:{value:0},decodeSky:{value:false}},
      depthTest:false,depthWrite:false,side:T.BackSide,toneMapped:false,
      vertexShader:`varying vec3 sky;
        void main() {
          sky=vec3(position.xy,-position.z);
          gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        }`,
      fragmentShader:`varying vec3 sky;
        uniform samplerCube globalSky, localSky;
        uniform float mixAmount;
        uniform bool decodeSky;
        void main() {
          if (mixAmount==0.) gl_FragColor=textureCube(globalSky,sky);
          else if (mixAmount==1.) gl_FragColor=textureCube(localSky,sky);
          else gl_FragColor=mix(textureCube(globalSky,sky),textureCube(localSky,sky),mixAmount);
          if (decodeSky) gl_FragColor=sRGBTransferEOTF(gl_FragColor);
        }`
    })
    // A deck projection reuses the window's display-space cube in the
    // frame renderer. Its sRGB target needs a linear value for this pass.
    surface.onBeforeRender=renderer=>{
      surface.uniforms.decodeSky.value=!scene.userData.linearSky && !!renderer.getRenderTarget()
    }
    const obj=new T.Mesh(new T.BoxGeometry(2,2,2),surface)
    obj.frustumCulled=false
    obj.renderOrder=-100
    scene.add(obj)
    return obj
  }
  return game=>{
    scene.userData.skyPending=false
    const gpu=camera.coordinateSystem===T.WebGPUCoordinateSystem
    if (backdrop) backdrop.visible=false
    if (!game?.classic || (loaded.size && loaded.values().next().value.colorSpace!==colorSpace())) {
      if (loaded.size) {
        for (const map of loaded.values()) {
          for (const face of map.images) face.close?.()
          map.dispose()
        }
        loaded.clear()
        previous=null
        if(backdrop) {
          const u=backdrop.material.uniforms
          u.globalSky.value=u.localSky.value=null
        }
      }
      if (!game?.classic) return null
    }
    const {base,local,fade}=skyAt(game,camera,state)
    if (gpu) {
      scene.backgroundRotation.y=Math.PI
      const next=load(fade<.5 ? base : local)
      if(next.version)previous=next
      return previous||next
    }
    const sky=backdrop??=create()
    const uniforms=sky.material.uniforms
    // Teleporting to a new ship or across a hard-edged Zone may request
    // six new images at once. Keep the last complete sky until they arrive.
    const next=load(fade===1 ? local : base)
    const overlay=load(local)
    if(next.version)previous=next
    uniforms.globalSky.value=previous||next
    uniforms.localSky.value=overlay.version?overlay:uniforms.globalSky.value
    uniforms.mixAmount.value=base!==local && overlay.version>0 ? fade : 0
    // Do not cover a receiver with an uninitialized black cubemap. The
    // normal star field can stay up until all six skybox faces are decoded.
    scene.userData.skyPending=!previous
    sky.visible=!!previous
    return null
  }
}
