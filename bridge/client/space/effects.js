import * as T from 'three'
import {onboardBlast} from '../ship-loss.js'
const point=({x,y},v=0)=>new T.Vector3(x,v,-y)

export function effects(scene,glow) {
  const active=new Map()
  const bolt=new T.CylinderGeometry(1,1,1,6)
  const up=new T.Vector3(0,1,0)
  let lastId=0
  function spawn(e,observer) {
    const from=point(e.from,e.from.id===observer?-.15:0)
    const to=point(e.to)
    const isBeam=e.type==='fire' && e.weapon==='beam'
    const travel=e.type==='fire' && e.weapon==='torpedo'
    const life=isBeam?.28:travel?Math.min(1.45,Math.max(.2,from.distanceTo(to)/38)):.48
    const color=e.from.id===observer?0x70e7ff:0xff7542
    const options={color,transparent:true,depthWrite:false,blending:T.AdditiveBlending}
    let mesh
    if (isBeam) {
      mesh=new T.Mesh(bolt,new T.MeshBasicMaterial(options))
      mesh.position.lerpVectors(from,to,.5)
      mesh.scale.set(.034,from.distanceTo(to),.034)
      mesh.quaternion.setFromUnitVectors(up,to.clone().sub(from).normalize())
    } else {
      mesh=new T.Sprite(new T.SpriteMaterial({...options,map:glow,color:travel?0xffab60:color}))
      mesh.position.copy(to)
    }
    scene.add(mesh)
    active.set(e.id,{mesh,life,from,to,travel,isBeam,event:e})
  }
  return (game,time)=>{
    if (!game) lastId=0
    for (const e of game?.events || []) {
      // Both mission engines share the hull and blast renderer. Story
      // weapons keep their own travel times and unshielded hull flash.
      if (e.id>lastId && game.time-e.time<1.7 && !onboardBlast(game,e) &&
          (e.type==='fire' || e.type==='impact' && !(e.absorbed>0))) spawn(e,game.player?.id??'player')
      lastId=Math.max(lastId,e.id)
    }
    for (const [key,{event,mesh,life,from,to,travel,isBeam}] of active) {
      const t=Math.max(0,(time-event.time)/life)
      if (!game || t>=1 || event.time>time+.25) {
        scene.remove(mesh)
        mesh.material.dispose()
        active.delete(key)
      } else if (travel) {
        mesh.position.lerpVectors(from,to,t)
        mesh.scale.setScalar(1.5)
      } else {
        mesh.material.opacity=(1-t)**1.4
        if (!isBeam) mesh.scale.setScalar(6*Math.sqrt(t))
      }
    }
  }
}
