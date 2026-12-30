import * as T from 'three'
import { cameraPoint } from '../screen-eye.js'
import { createModel } from './models.js'
import { classicModel } from '../classic-model.js'
import { sky } from './sky.js'
import { effects } from './effects.js'
import { ordnance } from './ordnance.js'
import { flightCamera, flightClock, fleetClock, liveHull, sample, track, targetCamera } from './flight.js'
import { flightHud } from './flight-hud.js'
import { fleet } from './fleet.js'
import { landmark, scenery } from './scenery.js'
import { createHangar } from './hangar/index.js'
import { handCamera,handSample } from './hangar/hand-flight.js'
import { inspectionUnit } from './hangar/inspection-light.js'
import { deckCamera } from './hangar/deck-camera.js'
import { deckPose, hangars, levelOff } from '../hangars.js'
import { descent,moored } from './hangar/parking.js'
import { deckViews } from '../main-screen.js'

const {degToRad:rad,clamp}=T.MathUtils
const sizes={epsilon:2.7,crown:6.4,hearthline:3.6,lantern:2.8,patrol:1.6,collector:4.2}

function vessel(o,key,glow,wake,compact=false) {
  if (o.hangar) return createHangar(o.hangar,glow,wake,compact)
  if (!o.classicModel && o.classicType==='ScanProbe') o={...o,classicModel:'SensorBuoyMKI'}
  if (!o.classicModel && o.classicType==='Artifact') o={...o,classicModel:'artifact1'}
  const original=o.classicModel && classicModel(o)
  if (original) return original
  const mesh=createModel(key)
  mesh.scale.setScalar(o.radius>0?2*o.radius:sizes[key]||2)
  return mesh
}

function engines(mesh,speed) {
  for (const sprite of mesh.userData.engineEmitter||[]) {
    sprite.visible=speed>.01
    const strength=clamp(speed*.5,0,1)
    sprite.material.opacity=.55*strength
    sprite.scale.setScalar(sprite.userData.baseScale*(.35+.36*strength))
  }
}

function playerShip(o,glow,wake) {
  const mesh=vessel(o,'epsilon',glow,wake)
  let length=o.radius>0?2*o.radius:sizes.epsilon
  let ready=!mesh.userData.ready
  // A ship's collision radius need not include the wing tips or nacelles.
  mesh.userData.ready?.then(model=>{
    ready=true
    if (!model) return
    const {radius,center}=model.geometry.boundingSphere
    length=Math.max(length,1.9*mesh.scale.x*(radius+center.length()))
  })
  const lenses=[]
  if (!o.classicModel && !o.hangar) {
    const material=new T.SpriteMaterial({map:glow,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
    for (const side of [-1,1]) {
      for (const [x,y,z,r] of [[.25,-.012,.505,.35],[.052,-.041,.389,.18]]) {
        const lens=new T.Sprite(material)
        lens.position.set(side*x,y,z)
        mesh.add(lens)
        lenses.push({lens,r})
      }
    }
    mesh.userData.dispose=()=>material.dispose()
  }
  return {mesh,get ready(){return ready},get length(){ return length },key:o.classicModel,hangar:o.hangar,update(speed){
    engines(mesh,speed)
    const thrust=clamp(Math.abs(speed)*.4,0,1.45)
    for (const {lens,r} of lenses) {
      lens.scale.setScalar(r*(.7+.67*thrust))
      lens.material.opacity=.46+.37*thrust
    }
  }}
}

function remove(scene,mesh) {
  if (!mesh?.isObject3D) return
  scene.remove(mesh)
  mesh.userData.dispose?.()
}

// A single sector per output, even when a bulkhead divides it into many windows.
// Auxiliary displays only change the camera and what sits between it and the crew.
export function exterior(scene,camera,{porthole=false,borrowHangar,compact=false}={}) {
  const background=sky(scene,camera,compact)
  const fx=effects(scene,background.glow)
  const combat=ordnance(scene,camera,background.glow)
  const rig=flightCamera(camera,porthole),manualEye=handCamera()
  const bearing=targetCamera()
  const clock=flightClock()
  const shipsClock=fleetClock()
  const field=scenery(scene,camera)
  const ships=fleet(scene,camera)
  const normalNear=camera.near
  const inspection=porthole?null:inspectionUnit(scene,scene.userData.wake,.01)
  const contacts=new Map()
  const player={},pose={},eyePosition={}
  const location=new T.Vector3()
  let pilot,own,hud,stamp=0,eyeTime=0,launchHost
  function spawn(o) {
    let mesh
    if (o.classicType==='Mine') {
      mesh=new T.Sprite(new T.SpriteMaterial({map:background.glow,transparent:true,
        color:0x7bb5ff,blending:T.AdditiveBlending,depthWrite:false}))
      mesh.userData.dispose=()=>mesh.material.dispose()
      mesh.userData.update=time=>{mesh.scale.setScalar(.55+.12*Math.sin(time*5))}
    } else mesh=landmark(o,scene.userData.wake) || vessel(o,o.model,background.glow,scene.userData.wake,compact)
    mesh.userData.ready?.then(()=>scene.userData.wake?.())
    scene.add(mesh)
    return mesh
  }
  function syncPilot(game) {
    pilot=game?track(pilot,game.player,game.time):null
  }
  function sync(game,relayed=false) {
    const gapLimit=relayed?.95:.35
    shipsClock.receive(relayed?game?.time:undefined)
    combat.sync(game,gapLimit)
    if (!game || pilot?.current?.id!==game.player.id)launchHost=undefined
    syncPilot(game)
    if (!compact && !porthole && game?.player.berth?.host)launchHost=game.player.berth.host
    let far=700
    stamp++
    for (const o of game?.legacyScenery||[]) field.include(o,stamp)
    for (const o of game?.objects||[]) {
      if ((!game.classic && o.kind==='planet') || field.include(o,stamp)) continue
      let c=contacts.get(o.id)
      const planet=o.kind==='planet' || o.classicType==='Planet'
      if (planet) {
        // Native rendering adds another 25,000 m depth slice as needed.
        // Keep the near plane's precision on maps without distant planets.
        const depth=Math.hypot(o.x-game.player.x,o.y-game.player.y,o.z||0)+1.5*(o.radius||0)
        if (depth>far) far=Math.ceil(depth/250)*250
      }
      const surface=planet && [o.radius,o.cloudRadius,o.atmosphereRadius,o.surfaceTexture,
        o.cloudTexture,o.atmosphereTexture,o.atmosphereColor].join('|')
      if (!c || c.model!==o.model || c.classic!==o.classicModel || c.kind!==o.kind || surface!==c.surface || c.hangar!==o.hangar) {
        if (c) remove(scene,c.mesh)
        c={model:o.model,classic:o.classicModel,kind:o.kind,radius:o.radius||.5*(sizes[o.model]||2),surface,hangar:o.hangar}
        contacts.set(o.id,c)
      }
      c.tick=track(c.tick,o,game.time,gapLimit)
      // A pilot often turns away for a few seconds after launch. Keep
      // one recently visited deck in approach range, detached so Three
      // skips its matrix updates. Drop it normally on departure or reset.
      if (launchHost===o.id && (!hangars[o.hangar] ||
        Math.hypot(o.x-game.player.x,o.y-game.player.y)>78*hangars[o.hangar].scale))launchHost=undefined
      if (game.classic && c.mesh && !c.mesh.visible && game.time-c.lastSeen>5) {
        if (launchHost===o.id) c.mesh.removeFromParent()
        else {
          remove(scene,c.mesh)
          c.mesh=null
        }
      }
      c.stamp=stamp
    }
    if (far!==camera.far) { camera.far=far; camera.updateProjectionMatrix() }
    field.prune(stamp)
    for (const [key,{mesh,stamp:seen}] of contacts) {
      if (seen===stamp) continue
      if(key===launchHost)launchHost=undefined
      remove(scene,mesh)
      contacts.delete(key)
    }
    if (own && (!game || own.key!==game.player.classicModel || own.hangar!==game.player.hangar)) {
      remove(scene,own.mesh)
      own=null
    }
  }
  function flight(game,dt,elapsed,pitch,yaw,reduced,{chase,still,low,eye},time,fleetTime) {
    sample(pilot,time,player)
    const at=Number.isFinite(time)?time:game.time
    eyeTime=at
    const pass=handSample(pilot,at,game.player.berth)
    const exit=!pass&&game.player.apronExit
    const arc=exit&&levelOff(exit,at,contacts.get(exit.host)?.tick.current,player)
    const dockHost=pass&&contacts.get(pass.host)?.tick.current
    const dockStyle=dockHost?.hangar
    const scale=hangars[dockStyle]?.scale
    const sinking=scale?descent(pass,at):0
    const height=sinking?moored(game.player,scale)*sinking:0
    const quay=yaw===undefined && deckViews.includes(game.view)
    const gallery=quay && game.player.hangar
    const near=(quay||inspection) && pass?.phase==='parked' ? .002 : pass || gallery ? .017 : normalNear
    if(camera.near!==near){camera.near=near;camera.updateProjectionMatrix()}
    const jitter=game.events.findLast(e=>e.to?.id===(game.player.id??'player') && (e.type==='impact'||e.type==='collision'))
    const force=jitter?.type==='collision'?clamp(jitter.speed*.17,.08,.48):1
    const shake=jitter && !reduced?force*clamp(1-(elapsed-jitter.time)*2.8,0,1):0
    const live=liveHull(game)
    if ((chase || gallery) && live && !own) {
      own=playerShip(game.player,background.glow,scene.userData.wake)
      own.mesh.userData.ready?.then(()=>scene.userData.wake?.())
      scene.add(own.mesh)
    }
    const travel=rig.perspective(chase && own?.ready,dt,reduced||still)
    if (own) {
      // The hull is below the bottom edge when the eye passes this point.
      own.mesh.visible=live && (!!gallery || travel>=.28)
      if (own.mesh.visible) {
        if(gallery) {
          own.mesh.position.set(player.x,0,-player.y)
          own.mesh.rotation.set(0,-rad(player.heading),0,'YXZ')
        }
        own.update(player.speed)
      }
    }
    if (yaw===undefined) {
      const target=game.view==='target' && contacts.get(game.target)
      yaw=bearing(game,player,target && sample(target.tick,time,pose))
    }
    // Keep the camera boom in place for the blast, but never keep drawing
    // a destroyed ship or manufacture a hull in an empty initial sector.
    const follow=!gallery && travel>0 && own
    const bay=pass?T.MathUtils.smoothstep(deckPose(pass,at).depth,-6.8,-2):
      arc?.boom?arc.boom*T.MathUtils.smoothstep(arc.depth,-6.8,-2):0
    if(eye)cameraPoint(game.player,eye,player,eyePosition)
    rig.update(player,follow?own.mesh:null,own?.length,pitch,yaw,shake,elapsed,dt,reduced||still,
      game.classic?game.player.radius:0,travel,eye && eyePosition,
      bay,sinking,height)
    if(pass?.phase==='manual')manualEye(camera,follow?own.mesh:null,player,game.player,pass,at,reduced)
    else if(arc)manualEye(camera,follow?own.mesh:null,player,game.player,arc,at,reduced)
    else if(sinking) {
      if(follow)own.mesh.position.y=height
      camera.position.y+=height
      camera.updateMatrixWorld()
    }
    if(quay)deckCamera(camera,player,game.player,at,reduced,game.view,dockStyle,dockHost?.traffic)
    inspection?.draw(game,at,camera,reduced||!live||quay||chase||yaw!==0)
    if(own?.hangar && own.mesh.visible)own.mesh.userData.update(at,game.player,0,game.player,yaw,camera.coordinateSystem===T.WebGPUCoordinateSystem,camera)
    field.draw(elapsed,follow && live?rig.obstructs:null,low)
    const horizontal=-Math.sin(camera.rotation.y),vertical=-Math.cos(camera.rotation.y)
    for (const c of contacts.values()) {
      const {tick,radius,model}=c,o=tick.current
      sample(tick,pass?.host===o.id?time:fleetTime,pose)
      const departure=levelOff(o.apronExit,at)
      location.set(pose.x,departure?departure.y*hangars[departure.style].scale:o.z||0,-pose.y)
      if (c.mesh) c.mesh.visible=false
      if (o.bayHost && (contacts.get(o.bayHost)?.tick.current.deck?.length ||
        o.bayHost===game.player.id && own?.mesh.visible)) continue
      if (!field.visible(location,1.5*radius) || (follow && live && !o.hangar && rig.obstructs(location,radius))) continue
      // Native render lists cut off objects below 1/500 at their depth
      // along the viewing direction, including wide and side projectors.
      const depth=(location.x-camera.position.x)*horizontal+(location.z-camera.position.z)*vertical
      if (game.classic && o.id!==game.target && depth>500*(o.collisionRadius || radius)) continue
      // This camera still owns its sky, target, contact list and chase
      // ship. Share just the station already sampled by the bow this frame.
      if(o.hangar && borrowHangar?.(o,yaw))continue
      const distance2=location.distanceToSquared(camera.position)
      // Do not fetch a packed ship and four textures for a speck on
      // the horizon. Keep selected targets at full detail at any range.
      if (o.kind==='ship' && o.id!==game.target &&
          distance2>(radius*(low?60:160))**2) {
        field.distant(location,pose.heading,radius)
        continue
      }
      c.lastSeen=game.time
      const speed=Math.hypot(pose.vx,pose.vy)
      if (!o.hangar && o.classicModel && (o.kind==='ship' || o.kind==='station') &&
          ships.draw(c,location,pose.heading,speed,game.time,distance2<(radius*(low?30:82))**2)) continue
      const mesh=c.mesh??=spawn(o)
      if(!mesh.parent)scene.add(mesh)
      mesh.visible=true
      mesh.position.copy(location)
      mesh.rotation.y=-rad(pose.heading)
      if(o.hangar)mesh.userData.update(at,o,distance2,game.player,quay?0:yaw,camera.coordinateSystem===T.WebGPUCoordinateSystem,camera,tick)
      else mesh.userData.update?.(elapsed,o,distance2)
      engines(mesh,speed)
      if (model==='collector' && !game.classic) mesh.rotation.z=elapsed*.14
    }
    field.commit()
    ships.commit(game.time)
  }

  function reset() {
    inspection?.dispose()
    rig.reset()
    bearing()
    clock()
    sync(null)
    ships.commit()
    fx(null,0)
  }
  function draw(game,dt,elapsed,now,pitch,yaw,reduced,options={}) {
    const at=clock(pilot,elapsed,dt,options.still)
    const fleetTime=shipsClock.sample(at,dt)
    if (game) flight(game,dt,elapsed,pitch,yaw,reduced,options,at,fleetTime)
    else {
      inspection?.dispose()
      rig.reset()
      field.draw(0)
      field.commit()
    }
    const labels=game && options.hud && liveHull(game)
    if (labels) hud??=flightHud(scene,camera)
    hud?.(labels?game:null,player,contacts)
    background.update(game,player,now,elapsed,reduced)
    fx(game?.classic?null:game,elapsed)
    if (game) combat.draw(game,options.still?game.time:elapsed,player,contacts,own?.mesh,options.low,reduced,fleetTime)
  }
  // These three fixed cameras look into the very hall the window has
  // already updated this frame. Keep one crew, one welding arm and one
  // absolute clock even as two projected feeds crossfade. Carrier CCTV
  // and free flight retain their own visibility sets and exterior camera.
  function deckScene(eye,game,view,reduced) {
    // WebGPU packs skin indices and bone buffers differently. Its FSR
    // window cannot lend those buffers to the WebGL projector.
    if(camera.coordinateSystem!==eye.coordinateSystem)return
    const {berth}=game.player
    if(!berth || !['parked','launch'].includes(berth.phase))return
    const dock=contacts.get(berth.host)
    if(!dock?.mesh?.visible || !dock.hangar)return
    if(eye.near!==.002 || eye.far!==camera.far) {
      eye.near=.002
      eye.far=camera.far
      eye.updateProjectionMatrix()
    }
    deckCamera(eye,player,game.player,eyeTime,reduced,view,dock.hangar,dock.tick.current?.traffic)
    dock.mesh.userData.selectView?.(eye)
    return scene
  }
  deckScene.prepare=(queue,game)=>{
    const pass=game.player.berth
    const dock=pass&&camera.coordinateSystem===T.WebGLCoordinateSystem&&contacts.get(pass.host)
    queue.prepare(scene,dock?.mesh?.visible&&dock.hangar?dock.mesh:null,pass,eyeTime)
  }
  deckScene.borrow=(eye,host,yaw)=>{
    if(camera.coordinateSystem!==eye.coordinateSystem)return
    const dock=contacts.get(host.id)
    if(!dock?.mesh?.visible||dock.hangar!==host.hangar)return
    dock.mesh.userData.selectView(eye,false,yaw)
    return dock.mesh
  }
  return {sync,syncPilot,reset,draw,deckScene}
}
