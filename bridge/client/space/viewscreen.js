import { shipDestroyed } from '../ship-loss.js'
import { forwardBreak } from './forward-break.js'
import { radarView } from '../main-screen.js'
import { projectionDrive, projectionRect } from './projection.js'
import { projectedCamera } from './projected-camera.js'
import * as T from 'three'
import { remoteImpact, reception } from '../signal.js'
import { createTube } from './crt.js'
import { createShield, shieldCue } from './shield.js'
import { buildBulkhead } from './bulkhead.js'
import { buildConsole } from './console.js'
import { powerState, practicals } from './practicals.js'

// Keep just a tiny, low-pass copy of the current feed. In particular, avoid
// reading a full-res frame into JS on the TV. Updating this immediately after
// the scene draw works with both WebGL and the temporal WebGPU backend.
function spill() {
  const image=document.createElement('canvas')
  image.width=64
  image.height=36
  const ctx=image.getContext('2d',{alpha:false})
  const texture=new T.CanvasTexture(image)
  texture.colorSpace=T.SRGBColorSpace
  const picture={value:texture}, brightness={value:1}, mipOffset={value:0}
  let last, sampled=-Infinity
  function sample(source,game,ms,low) {
    if (source?.isTexture) {
      picture.value=source
      mipOffset.value=Math.log2((source.image?.width||832)/64)
      last=source
      return
    }
    picture.value=texture
    mipOffset.value=0
    if (source===last && ms-sampled<(low?300:110)) return
    if (source?.tagName==='IMG' && !source.naturalWidth) return
    ctx.globalAlpha=source===last ? .46 : 1
    if (source) ctx.drawImage(source,0,0,image.width,image.height)
    else {
      ctx.fillStyle=game.hail?.onScreen?'#285346':'#173959'
      ctx.fillRect(0,0,image.width,image.height)
    }
    last=source
    sampled=ms
    texture.needsUpdate=true
  }
  function illuminate(material) {
    material.onBeforeCompile=shader=>{
      shader.uniforms.uFeed=picture
      shader.uniforms.uBrightness=brightness
      shader.uniforms.uMipOffset=mipOffset
      // Broad diffuse bounce. Faces inside the reveal see much more of
      // the luminous picture than the surfaces facing out into the room.
      shader.fragmentShader='uniform sampler2D uFeed; uniform float uBrightness, uMipOffset;\n'+shader.fragmentShader.replace(
        '#include <aomap_fragment>',`
          #include <aomap_fragment>
          vec2 st = vec2(.5,.46) - vViewPosition.xy / vec2(16.,9.);
          vec2 nearPixel = mix(st, vec2(.5), .175);
          vec3 edge = textureLod(uFeed, nearPixel, 2.4+uMipOffset).rgb;
          vec3 room = textureLod(uFeed, mix(st,vec2(.5),.44), 4.+uMipOffset).rgb;
          float incidence = max(dot(normal.xy, normalize(vec2(.5) - st)),0.);
          #ifdef USE_BUMPMAP
            // Stipple in the paint, with a much broader, fainter variation.
            float grain = texture2D(bumpMap, vBumpMapUv * .68).r - .5;
            float paint = texture2D(bumpMap, vBumpMapUv * .073).r - .5;
            float mottling = 1. + .31 * grain + .092 * paint;
            reflectedLight.directDiffuse *= mottling;
            reflectedLight.indirectDiffuse *= mottling;
          #endif
          vec3 screenLight = edge*.68 + room*.32;
          float luma = dot(screenLight, vec3(.2126, .7152, .0722));
          vec3 incoming = clamp(mix(vec3(luma),screenLight,1.37) *
            (2.6 / (1. + 10. * luma)), 0., .51);
          reflectedLight.indirectDiffuse += diffuseColor.rgb * incoming *
            (.55 + 7.15 * incidence) * uBrightness;
        `)
    }
  }
  return {sample,illuminate,brightness}
}

function createStage() {
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'})
  const node=renderer.domElement
  node.style.removeProperty('display')
  node.id='viewscreen'
  node.setAttribute('aria-hidden','true')
  document.body.append(node)
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=.95
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(T.MathUtils.radToDeg(2*Math.atan(4.5/18)),16/9,1,30)
  camera.position.z=18
  const desk=buildConsole()
  const wall=buildBulkhead()
  const enamel=desk.children[0].material
  enamel.bumpMap=wall.children[1].material.bumpMap
  enamel.bumpScale=.002
  scene.add(wall,desk)
  const feed=spill()
  scene.traverse(obj=>{ if (obj.isMesh) feed.illuminate(obj.material) })
  const lights=practicals(scene,desk)
  const tube=createTube(renderer)
  const shield=createShield()
  const glass=forwardBreak(scene)
  scene.add(tube.mesh,shield.mesh)
  // Compile the phosphor pass off the first camera switch. Its quad is
  // normally invisible until the first line has already started opening.
  void renderer.compileAsync(tube.mesh,camera,scene).catch(()=>{})
  let prev=-Infinity,previousView,steady=false,eye,usingEye=false
  function reset() {
    if (usingEye) eye.reset()
    usingEye=false
    glass.clear()
    node.hidden=true
    document.body.classList.remove('tv-feed-ready')
    node.dataset.projection='window'
    prev=-Infinity
  }
  function draw(canvas,game,ms,time,settings,reduced,cue,budget,projection,still) {
    const {quality,frame}=settings
    const view=projection.id
    const low=quality==='low'||(quality==='auto' && budget<=960)
    const cap=quality==='low'?960:quality==='high'?3840:quality==='auto'?budget:1920
    const scale=Math.min(devicePixelRatio,cap/innerWidth,cap*.75/innerHeight)
    const w=Math.round(innerWidth*scale),h=Math.round(innerHeight*scale)
    const changed=node.hidden || view!==previousView || node.width!==w || node.height!==h
    // Camera feeds share the forward view's cadence. Hails and stable
    // instruments keep their 30 Hz budget even on fast displays.
    if (!changed && !projection.moving && (low || !view.includes('/')) && ms-prev<1000/30-2) return
    const state=powerState(game,time,reduced)
    // A healthy window changes only when we resample the reflected sky.
    // Keep the last composited frame between samples. Damage, lamp pulses,
    // shields and incoming video still update at the full monitor rate.
    const quiet=frame && !view && !cue && !state.alarm && !state.fault && !state.hit
    if (quiet && steady && !changed && ms-prev<(low?400:125)) return
    steady=quiet
    previousView=view
    node.hidden=false
    prev=ms
    if (node.width!==w || node.height!==h) renderer.setSize(w,h,false)
    const signal=reception(state,remoteImpact(game,time,reduced))
    // The small optional flight radar belongs inside the projected image.
    // Wait for its top corner to clear the moving edge before showing it.
    document.body.classList.toggle('tv-feed-ready',view.includes('/') && projection.live && projection.phase>.88)
    const rect=projectionRect(frame)
    let picture
    if (view && view!=='hail' && !radarView(view)) {
      eye ||= projectedCamera(renderer)
      usingEye=true
      picture=eye.render(view,game,settings,ms,time,reduced,still,w*rect.width,h*rect.height)
    } else if (usingEye) {
      eye.reset()
      usingEye=false
    }
    const source=tube.update(game,signal,time,reduced,frame,w,h,projection,rect,picture)
    shield.update(renderer,cue,time,frame)
    glass.update(game,time,h,reduced)
    wall.visible=desk.visible=frame
    if (frame) feed.sample(source && projection.phase>.42 ? source : canvas,game,ms,low)
    feed.brightness.value=view ? .65+.35*signal.brightness**1.8 : 1
    if (node.dataset.projection!==(view||'window')) node.dataset.projection=view||'window'
    lights(state,frame,cue)
    camera.position.x=state.kick*state.side*.05
    camera.position.y=state.kick*.028
    camera.rotation.z=state.kick*state.side*.0036
    renderer.render(scene,camera)
  }
  return {node,draw,reset}
}

export function viewscreen(windowCamera) {
  let stage,failed=false,active=false
  const drive=projectionDrive()
  function capture(enabled) {
    if (enabled===active) return
    active=enabled
    // The unfiltered feed is only a fallback for machines without WebGL.
    // Keep its source canvases alive, but never let them cover the window.
    document.body.classList.toggle('tv-capture',active)
  }
  function reset() {
    drive.reset()
    stage?.reset()
    capture(false)
  }
  function draw(canvas,game,settings,ms,time,reduced,budget,channel,still) {
    if (!game || failed) return reset()
    const projection=drive.step(channel,ms,reduced)
    const cue=shieldCue(game,time,reduced,0,windowCamera)
    capture(true)
    if (!settings.frame && !projection.id && !cue && !shipDestroyed(game)) {
      if (stage && !stage.node.hidden) stage.reset()
      return false
    }
    try {
      stage ||= createStage()
      stage.draw(canvas,game,ms,time,settings,reduced,cue,budget,projection,still)
      return projection.moving
    } catch (error) {
      failed=true
      reset()
      document.querySelector('#viewscreen')?.remove()
      console.warn('Bridge surround unavailable',error)
    }
  }
  return Object.assign(draw,{reset,prepare:()=>capture(!failed)})
}
