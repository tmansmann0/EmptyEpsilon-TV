import { media } from '../../peoples/media.js'
import * as T from 'three'
import { Performance } from '../../performance.js'
import { remoteImpact } from '../../signal.js'
import { createDamage } from './damage.js'
import { refineCharacter } from './finish.js'
import { factionBy, characterBy, raceBy, setsFor } from '../../peoples/catalog.js'
import { decodePortrait } from '../../portraits.js'

const cast={
  voss:async()=> (await import('./voss.js')).createVoss,
  nera:async()=> (await import('./nera.js')).createNera,
  sela:async()=> (await import('./sela.js')).createSela,
  human:async()=> (await import('./human.js')).createHuman,
  osari:async()=> (await import('./osari.js')).createOsari
}
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
let renderer,osariPlate

function plate() {
  if (!osariPlate) {
    const img=new Image()
    img.src=media('/assets/portraits/osari.webp')
    osariPlate=img.decode().then(()=>img).catch(error=>{osariPlate=null;throw error})
  }
  return osariPlate
}

// Give the remote camera and the officer different inertia. The operator
// loses framing on the strike, settles, then leans back into the channel.
function shake(camera,body,impact,neutral,pose) {
  camera.position.set(0,0,1400)
  camera.rotation.set(0,0,0)
  camera.zoom=1
  body.position.copy(neutral)
  body.rotation.set(0,0,0)
  if (impact && !impact.reduced) {
    const {age:t,side}=impact
    const force=impact.strength*(impact.shield?.76:1)
    const pulse=(center,width)=>Math.exp(-(((t-center)/width)**2))
    const vibration=force*(Math.exp(-3.38*t)+.19*pulse(1.25,.14)+.065*pulse(3,.3))
    const duck=force*(pulse(.34,.29)+.28*pulse(.89,.42))
    const turn=force*(pulse(1.12,.56)+.55*pulse(2.03,.3))
    const rise=force*pulse(2.8,1)
    const shakeX=(15*Math.sin(t*42)+7*Math.sin(83*t))*vibration
    const shakeY=(26*Math.sin(t*33)+8*Math.sin(t*71))*vibration
    camera.position.x=shakeX
    camera.position.y=shakeY
    camera.rotation.z=side*vibration*.058*Math.sin(21*t)
    camera.zoom=1+vibration*.28+rise*.057+.032*turn
    body.position.x+=side*(-26*duck+15*turn)
    body.position.y+=-64*duck-16*turn+.09*shakeY
    body.rotation.x=.049*duck+.033*rise
    body.rotation.z=side*(.124*duck-.047*turn+.018*rise)
    body.rotation.y=side*(.075*turn-.033*duck)
  }
  // Breathe from the chest rather than translating the entire silhouette.
  const inhale=pose.breath || 0, lean=pose.shift || 0
  body.position.y+=3.1*inhale
  body.position.x+=lean*4.8
  body.rotation.x+=.017*inhale
  // The pivot is below the sternum. A weight transfer to screen right
  // rotates the spine clockwise, carrying the head beyond the hips.
  body.rotation.z-=lean*.014
  body.rotation.y+=lean*.018
  body.scale.set(1+.0065*inhale,1+.006*inhale,1+.018*inhale)
  camera.updateProjectionMatrix()
}

function release(root,texture) {
  const resources=new Set(texture.filter(Boolean))
  root.traverse(object=>{
    if (object.geometry) resources.add(object.geometry)
    if (!object.material) return
    for (const material of [object.material].flat()) {
      resources.add(material)
      for (const v of Object.values(material)) if (v?.isTexture) resources.add(v)
    }
  })
  for (const item of resources) item.dispose()
}

// The TV draws into the CRT renderer's own GPU texture. Comms and the cast
// studio share a standalone context across contacts. Allocate it only if
// that secondary path is used, especially on devices with few WebGL contexts.
function portraitRenderer() {
  if (!renderer || renderer.getContext().isContextLost()) {
    renderer?.dispose()
    renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'})
    renderer.setSize(832,466,false)
  }
  return renderer
}

export async function createPerformance(character,frames,appearance) {
  const custom=characterBy(appearance?.character)?.model
  const model=custom || character
  const loader=Object.hasOwn(cast,model) ? cast[model]
    : raceBy(model) && appearance ? async()=> (await import('./aliens/index.js')).createAlien : null
  if (!loader) throw Error('Unknown actor')
  if (custom && !frames?.length) {
    frames=(await decodePortrait(media('/assets/portraits/'+model+'.gif'))).map(f=>f.image)
  }
  const [build,background]=await Promise.all([
    loader(),
    new T.TextureLoader().loadAsync(media(setsFor(appearance?.background||model)))
  ])
  background.colorSpace=T.SRGBColorSpace
  let texture, target
  if (frames?.length) {
    const sheet=document.createElement('canvas')
    sheet.width=832
    sheet.height=466
    sheet.getContext('2d').putImageData(frames[0],0,0)
    texture=new T.CanvasTexture(sheet)
    texture.colorSpace=T.SRGBColorSpace
  }
  const scene=new T.Scene()
  const camera=new T.OrthographicCamera(-416,416,233,-233,1,4000)
  camera.position.z=1400
  let performance=new Performance(model)
  let rig
  try {
    const skin=model==='osari'?await plate():null
    rig=await build({texture,frames,background,appearance,plate:skin})
    if (appearance?.accessory && appearance.accessory!=='none' && ['human','osari'].includes(model)) {
      const {accessories}=await import('./aliens/wardrobe.js')
      accessories(rig.root.getObjectByName('Actor'),appearance)
    }
  }
  catch (error) {
    texture?.dispose()
    background.dispose()
    throw error
  }
  scene.add(rig.root)
  const actor=rig.root.getObjectByName('Actor')
  // Pivot about the base of the chest. Each rig uses its own bind space.
  const finish=!custom && appearance ? refineCharacter(rig.root,appearance) : null
  // The insignia follows the actor, including during a ship impact.
  if (actor.userData.pinX!==undefined) {
    const icon=factionBy(appearance.faction)?.icon
    const map=icon && await new T.TextureLoader().loadAsync(media(icon)).catch(()=>null)
    if (map) {
      map.colorSpace=T.SRGBColorSpace
      const badge=new T.Mesh(new T.PlaneGeometry(34,34),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
      badge.name='Faction emblem'
      badge.position.set(actor.userData.pinX,-397,203)
      actor.add(badge)
    }
  }
  const body=new T.Group()
  body.position.copy(rig.root.worldToLocal(new T.Vector3(0,-215,0)))
  const neutral=body.position.clone()
  rig.root.add(body)
  body.attach(actor)
  const damage=createDamage(rig.root,appearance?.background)
  function renderPose(canvas,pose,empty=false,impact=null,time=-1) {
    const gpu = canvas.tvRenderer || canvas.spriteRenderer || portraitRenderer()
    if (canvas.spriteRenderer) rig.root.getObjectByName('Set').visible=false
    if (gpu.getContext().isContextLost()) throw Error('3D portrait context lost')
    actor.visible=!empty
    rig.update(pose)
    finish?.(pose)
    shake(camera,body,impact,neutral,pose)
    damage.update(impact,time)
    if (canvas.tvRenderer) {
      // Retain soft multisampled edges. The small mip levels double as
      // the light source for the frame around the main screen.
      target ||= new T.WebGLRenderTarget(832,466,{
        samples:Math.min(4,gpu.capabilities.maxSamples),
        colorSpace:T.SRGBColorSpace,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,
      })
      const previous=gpu.getRenderTarget()
      gpu.setRenderTarget(target)
      try { gpu.render(scene,camera) }
      finally { gpu.setRenderTarget(previous) }
      canvas.rigTexture=target.texture
    } else {
      gpu.render(scene,camera)
      const ctx=canvas.getContext('2d')
      if (canvas.spriteRenderer) ctx.clearRect(0,0,canvas.width,canvas.height)
      ctx.drawImage(gpu.domElement,0,0,canvas.width,canvas.height)
      canvas.frameChanged=true
    }
    canvas.rigShown=true
    const {calls,triangles}=gpu.info.render
    return {calls,triangles}
  }
  let last=-Infinity, resting=false, previousCue, gameTime, sampledAt, revision, frozen
  return {
    renderPose,
    draw(canvas,t,level,shape,state){
      const {game,settings}=state
      const hail=game?.hail
      const cue=hail?.performance
      const motionReduced=settings.reduced || reducedMotion.matches
      const listening=!level && performance.pause>.29 && (!hail.impact || game.time-hail.impact.time>=8)
      const hz=settings.quality==='low' ? listening?15:20 : listening?24:30
      const paused=state.status!=='running' || !!state.replay?.hold
      const jumped=revision!==state.replay?.revision || game.time<gameTime || game.time-gameTime>.65
      if (!jumped && paused && frozen && canvas.rigShown && game.time===gameTime) return
      if (!jumped && t-last<1000/hz-2) return
      const directed=cue && cue.until>game.time ? cue : null
      if (jumped || game.time!==gameTime) {gameTime=game.time; sampledAt=t}
      const missionTime=gameTime+(paused?0:Math.min(.125,Math.max(0,(t-sampledAt)/1000)))
      const hit=remoteImpact(game,missionTime,motionReduced)
      if (!jumped && motionReduced && canvas.rigShown && resting && !level && !directed && !previousCue && !hit) return
      if (jumped || (paused && state.replay)) {
        // Discard the old pose when the operator jumps across a line or hit.
        performance=new Performance(model)
        resting=false
      }
      frozen=paused
      revision=state.replay?.revision
      previousCue=directed
      last=t
      const pose=performance.step(t,level,shape,hail,missionTime,motionReduced,hit,jumped || paused)
      resting=!hit && performance.pause>2.5 && !directed && Object.entries(pose).every(([k,v])=>k==='time' || Math.abs(v)<.002)
      renderPose(canvas,pose,false,hit,motionReduced?-1:missionTime)
    },
    dispose(){
      release(scene,[texture,background])
      scene.clear()
      target?.dispose()
      renderer?.renderLists?.dispose()
    }
  }
}
