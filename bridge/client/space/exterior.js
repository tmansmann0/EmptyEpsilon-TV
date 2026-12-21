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

const {degToRad:rad,clamp}=T.MathUtils
const sizes={epsilon:2.7,crown:6.4,hearthline:3.6,lantern:2.8,patrol:1.6,collector:4.2}

function vessel(o,key) {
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

function playerShip(o,glow) {
  const mesh=vessel(o,'epsilon')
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
  if (!o.classicModel) {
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
  return {mesh,get ready(){return ready},get length(){ return length },key:o.classicModel,update(speed){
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
export function exterior(scene,camera,{porthole=false}={}) {
  const background=sky(scene,camera)
  const fx=effects(scene,background.glow)
  const combat=ordnance(scene,camera,background.glow)
  const rig=flightCamera(camera,porthole)
  const bearing=targetCamera()
  const clock=flightClock()
  const shipsClock=fleetClock()
  const field=scenery(scene,camera)
  const ships=fleet(scene,camera)
  const contacts=new Map()
  const player={},pose={},eyePosition={}
  const location=new T.Vector3()
  let pilot,own,hud,stamp=0
  function spawn(o) {
    let mesh
    if (o.classicType==='Mine') {
      mesh=new T.Sprite(new T.SpriteMaterial({map:background.glow,transparent:true,
        color:0x7bb5ff,blending:T.AdditiveBlending,depthWrite:false}))
      mesh.userData.dispose=()=>mesh.material.dispose()
      mesh.userData.update=time=>{mesh.scale.setScalar(.55+.12*Math.sin(time*5))}
    } else mesh=landmark(o,scene.userData.wake) || vessel(o,o.model)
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
    syncPilot(game)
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
      if (!c || c.model!==o.model || c.classic!==o.classicModel || c.kind!==o.kind || surface!==c.surface) {
        if (c) remove(scene,c.mesh)
        c={model:o.model,classic:o.classicModel,kind:o.kind,radius:o.radius||.5*(sizes[o.model]||2),surface}
        contacts.set(o.id,c)
      }
      c.tick=track(c.tick,o,game.time,gapLimit)
      if (game.classic && c.mesh && !c.mesh.visible && game.time-c.lastSeen>5) {
        remove(scene,c.mesh)
        c.mesh=null
      }
      c.stamp=stamp
    }
    if (far!==camera.far) { camera.far=far; camera.updateProjectionMatrix() }
    field.prune(stamp)
    for (const [key,{mesh,stamp:seen}] of contacts) {
      if (seen===stamp) continue
      remove(scene,mesh)
      contacts.delete(key)
    }
    if (own && (!game || own.key!==game.player.classicModel)) {
      remove(scene,own.mesh)
      own=null
    }
  }
  function flight(game,dt,elapsed,pitch,yaw,reduced,{chase,still,low,eye},time,fleetTime) {
    sample(pilot,time,player)
    const jitter=game.events.findLast(e=>e.to?.id===(game.player.id??'player') && (e.type==='impact'||e.type==='collision'))
    const force=jitter?.type==='collision'?clamp(jitter.speed*.17,.08,.48):1
    const shake=jitter && !reduced?force*clamp(1-(elapsed-jitter.time)*2.8,0,1):0
    const live=liveHull(game)
    if (chase && live && !own) {
      own=playerShip(game.player,background.glow)
      own.mesh.userData.ready?.then(()=>scene.userData.wake?.())
      scene.add(own.mesh)
    }
    const travel=rig.perspective(chase && own?.ready,dt,reduced||still)
    if (own) {
      // The hull is below the bottom edge when the eye passes this point.
      own.mesh.visible=travel>=.28 && live
      if (own.mesh.visible) own.update(player.speed)
    }
    if (yaw===undefined) {
      const target=game.view==='target' && contacts.get(game.target)
      yaw=bearing(game,player,target && sample(target.tick,time,pose))
    }
    // Keep the camera boom in place for the blast, but never keep drawing
    // a destroyed ship or manufacture a hull in an empty initial sector.
    const follow=travel>0 && own
    rig.update(player,follow?own.mesh:null,own?.length,pitch,yaw,shake,elapsed,dt,reduced||still,
      game.classic?game.player.radius:0,travel,eye && cameraPoint(game.player,eye,player,eyePosition))
    field.draw(elapsed,follow && live?rig.obstructs:null,low)
    const horizontal=-Math.sin(camera.rotation.y),vertical=-Math.cos(camera.rotation.y)
    for (const c of contacts.values()) {
      const {tick,radius,model}=c,o=tick.current
      sample(tick,fleetTime,pose)
      location.set(pose.x,o.z||0,-pose.y)
      if (c.mesh) c.mesh.visible=false
      if (!field.visible(location,1.5*radius) || (follow && live && rig.obstructs(location,radius))) continue
      // Native render lists cut off objects below 1/500 at their depth
      // along the viewing direction, including wide and side projectors.
      const depth=(location.x-camera.position.x)*horizontal+(location.z-camera.position.z)*vertical
      if (game.classic && o.id!==game.target && depth>500*(o.collisionRadius || radius)) continue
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
      if (o.classicModel && (o.kind==='ship' || o.kind==='station') &&
          ships.draw(c,location,pose.heading,speed,game.time,distance2<(radius*(low?30:82))**2)) continue
      const mesh=c.mesh??=spawn(o)
      mesh.visible=true
      mesh.position.copy(location)
      mesh.rotation.y=-rad(pose.heading)
      mesh.userData.update?.(elapsed,o,distance2)
      engines(mesh,speed)
      if (model==='collector' && !game.classic) mesh.rotation.z=elapsed*.14
    }
    field.commit()
    ships.commit(game.time)
  }

  function reset() {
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
      rig.reset()
      field.draw(0)
      field.commit()
    }
    const labels=game && options.hud && liveHull(game)
    if (labels) hud??=flightHud(scene,camera)
    hud?.(labels?game:null,player,contacts)
    background.update(game,player,now,elapsed,reduced)
    fx(game?.classic?null:game,elapsed)
    if (game?.classic) combat.draw(game,options.still?game.time:elapsed,player,contacts,own?.mesh,options.low,reduced,fleetTime)
  }
  return {sync,syncPilot,reset,draw}
}
