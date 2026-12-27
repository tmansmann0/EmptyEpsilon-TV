import * as T from 'three'
import { warmTexture } from '../paint-upload.js'
import { deckPoint,deckPose } from '../../hangars.js'
import { deckCamera } from './deck-camera.js'

// The bridge frame has its own WebGL context. A texture visible through the
// glass has not necessarily been uploaded to the renderer that draws CCTV.
// Spread work over the approach, only after the physical eye has rendered.
// Never advance the simulation or render a second picture to prepare a feed.
const maps=['map','emissiveMap','normalMap','bumpMap','roughnessMap','metalnessMap','specularMap','alphaMap','aoMap']
const stops=['deck','concourse','workshop','deck','concourse','workshop','deck','concourse','deck','concourse']
export function deckPreparation(renderer) {
  const lens=new T.PerspectiveCamera(59,16/9,.002,700)
  const planes=new T.Frustum(),matrix=new T.Matrix4()
  const target=new T.WebGLRenderTarget(1,1,{colorSpace:T.SRGBColorSpace})
  let visit,seen=new WeakSet(),next=0,step=0
  const textures=[],shaders=[],variants=new Set()
  let lights
  const cancel=()=>{
    for(const tex of textures)tex.removeEventListener('dispose',dropped)
    textures.length=shaders.length=0
    variants.clear()
    seen=new WeakSet()
    next=step=0
    visit=undefined
    target.dispose()
  }
  function dropped({target}) {
    target.removeEventListener('dispose',dropped)
    const i=textures.indexOf(target)
    if(i>=0)textures.splice(i,1)
  }
  function enqueue(map) {
    if(!map?.isTexture||seen.has(map)||!map.version||map.isRenderTargetTexture)return
    if(map.isCubeTexture?!map.images?.[5]?.width:!map.image?.width)return
    seen.add(map)
    map.addEventListener('dispose',dropped)
    textures.push(map)
  }
  function collect(o) {
    const m=o.material
    if(!(o.isMesh||o.isPoints||o.isSprite)||!m||Array.isArray(m)||!m.visible)return
    if(o.frustumCulled&&!o.isSkinnedMesh&&!(o.isSprite?planes.intersectsSprite(o):planes.intersectsObject(o)))return
    for(const key of maps)enqueue(m[key])
    if(m.isShaderMaterial) {
      enqueue(m.uniforms.globalSky?.value)
      enqueue(m.uniforms.localSky?.value)
    }
    // Compile only one representative of each layout. Linked programs
    // are shared by the remaining instances in this context.
    const variant=[lights,o.type,m.type,m.vertexColors,m.side,m.transparent,m.flatShading,m.toneMapped,o.isSkinnedMesh,
      o.isInstancedMesh,!!o.instanceColor,o.geometry.attributes.color?.itemSize,
      o.geometry.morphAttributes?.position?.length,!!o.geometry.attributes.tangent,
      m.vertexShader,m.fragmentShader,m.customProgramCacheKey(),...maps.map(key=>!!m[key])].join('/')
    if(variants.has(variant))return
    variants.add(variant)
    shaders.push(o)
  }
  function prepare(scene,dock,pass,time) {
    if(!dock||!pass||!['enter','parked'].includes(pass.phase)){
      if(visit)cancel()
      return
    }
    const key=[pass.host,pass.bay,pass.lane,pass.crew?.seed].join('/')
    if(visit!==key) {
      if(visit)cancel()
      visit=key
      next=time+1.6
    }
    if(step<stops.length&&time>=next) {
      const berth={...pass,phase:'parked',at:time}
      const host={x:dock.position.x,y:-dock.position.z,hangar:pass.style,
        heading:-T.MathUtils.radToDeg(dock.rotation.y)}
      const pose=deckPose(berth,time)
      const pilot=deckPoint(host,pose.x,pose.depth)
      pilot.heading=host.heading+pose.yaw
      deckCamera(lens,pilot,{berth},time,true,stops[step],pass.style)
      planes.setFromProjectionMatrix(matrix.multiplyMatrices(lens.projectionMatrix,lens.matrixWorldInverse))
      // Building a full platform of close-up skeletons in one tick would
      // simply move the camera hitch to final approach. Share one new rig
      // per frame across all districts in this preview, never a live eye.
      const preview={remaining:1,more:false}
      dock.userData.selectView(lens,preview)
      if(preview.more)return
      dock.updateMatrixWorld()
      // Light counts belong to this eye. A forward window may be looking
      // away from the machine shop and use a different shader entirely.
      lights=''
      scene.traverseVisible(o=>{if(o.isLight)lights+=o.type})
      // Sky, planet and running lights belong to the exterior scene.
      // They share this lens even if the view opens inside the terminal.
      scene.traverseVisible(collect)
      if(shaders.length){
        const last=renderer.getRenderTarget()
        const group=new T.Group()
        // The compiler only reads the mesh layouts. Borrow the list for
        // traversal without reparenting any part of the live scene.
        group.children=shaders
        try{
          renderer.setRenderTarget(target)
          renderer.compile(group,lens,scene)
        }finally{
          renderer.setRenderTarget(last)
          shaders.length=0
        }
      }
      step++
      next=time+1.23
      return
    }
    if(textures.length) {
      const map=textures.shift()
      map.removeEventListener('dispose',dropped)
      warmTexture(renderer,map)
    }
  }
  return {prepare,cancel}
}
