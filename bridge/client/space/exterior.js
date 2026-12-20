import * as T from 'three'
import { createModel } from './models.js'
import { sky } from './sky.js'
import { effects } from './effects.js'

const rad=T.MathUtils.degToRad
const bearing=(from,to,f)=>from+(((to-from)%360+540)%360-180)*f
const sizes={crown:6.4,hearthline:3.6,lantern:2.8,patrol:1.6,collector:4.2}

// A single sector per output, even when a bulkhead divides it into many windows.
// Auxiliary displays only change the camera and what sits between it and the crew.
export function exterior(scene,camera) {
  const background=sky(scene,camera)
  const fx=effects(scene,background.glow)
  const contacts=new Map()
  let hdg
  function spawn(o) {
    const mesh=o.kind==='asteroid'
      ? new T.Mesh(new T.DodecahedronGeometry(.45,1),new T.MeshStandardMaterial({color:0x68656d,flatShading:true}))
      : createModel(o.model)
    mesh.scale.setScalar(sizes[o.model]||2)
    mesh.position.set(o.x,0,-o.y)
    scene.add(mesh)
    contacts.set(o.id,{mesh,heading:o.heading,model:o.model})
  }
  function sync(game) {
    const objects=new Map()
    for (const o of game?.objects||[]) if(o.kind!=='planet')objects.set(o.id,o)
    for (const [key,{mesh,model}] of contacts) {
      if (objects.has(key) && objects.get(key).model===model) continue
      scene.remove(mesh)
      if (mesh.isMesh) { mesh.geometry.dispose(); mesh.material.dispose() }
      contacts.delete(key)
    }
    for (const o of objects.values()) {
      if (!contacts.has(o.id)) spawn(o)
    }
  }
  const destination=new T.Vector3()
  function flight(game,dt,elapsed,pitch,yaw,reduced) {
    const p=game.player, f=1-Math.exp(-dt*18)
    hdg=hdg==null?p.heading:bearing(hdg,p.heading,f)
    const jitter=game.events.findLast(e=>e.to.id==='player' && e.type==='impact')
    const shake=jitter && !reduced?Math.max(0,1-(elapsed-jitter.time)*2.8):0
    camera.position.set(p.x,.12,-p.y)
    camera.rotation.set(pitch+Math.sin(elapsed*59)*.016*shake,-rad(hdg+yaw),
      Math.sin(elapsed*24)*.01*shake,'YXZ')
    camera.updateMatrixWorld()

    for (const o of game.objects) {
      if (o.kind==='planet') continue
      const c=contacts.get(o.id)
      const {mesh}=c
      destination.set(o.x,0,-o.y)
      mesh.position.lerp(destination,f)
      c.heading=bearing(c.heading,o.heading,f)
      mesh.rotation.y=-rad(c.heading)
      if (o.model==='collector') mesh.rotation.z=elapsed*.14
    }
  }

  function reset() {
    hdg=undefined
    sync(null)
    fx(null,0)
  }
  function draw(game,dt,elapsed,now,pitch,yaw,reduced) {
    if(game)flight(game,dt,elapsed,pitch,yaw,reduced)
    else hdg=undefined
    background.update(game,dt,now)
    fx(game,elapsed)
  }
  return {sync,reset,draw}
}
