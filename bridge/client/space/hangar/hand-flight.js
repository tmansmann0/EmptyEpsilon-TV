import * as T from 'three'
import { hullSize, hangars } from '../../hangars.js'

const {clamp,degToRad:rad}=T.MathUtils

// Use the same two snapshots and delay as the main flight interpolator.
// A fresh connection, reassignment and a new pass start a new interval.
export function handSample(tick,t,pass,field='berth'){
  if(pass?.phase!=='manual'||!tick)return pass
  const older=t<tick.start && tick.older
  const start=older?tick.before:tick.start,end=older?tick.start:tick.time
  if(!(end>start))return pass
  const get=s=>field==='deck'?s?.deck?.find(o=>o.phase==='manual'&&o.at===pass.at&&o.track===pass.track&&
    !!o.own===!!pass.own&&o.classicModel===pass.classicModel):s?.berth
  const a=get(older||tick.previous),b=get(older?tick.previous:tick.current)
  if(a?.phase!=='manual'||b?.phase!=='manual'||a.at!==pass.at||b.at!==pass.at||a.track!==pass.track||b.track!==pass.track)return pass
  const k=clamp((t-start)/(end-start),0,1)
  const result={...pass}
  for(const name of ['x','y','depth','thrust','pitch','roll','yaw']){
    const diff=b[name]-a[name]
    result[name]=a[name]+(name==='yaw'||name==='roll'?(diff%360+540)%360-180:diff)*k
  }
  return result
}

// Camera offsets and the side projectors share a single rigid frame.
// Only the distant boom is horizon-stabilized. Keep the front glass and
// the side windows bolted to the hull as the flight computer levels it.
export function handCamera(){
  const turn=new T.Quaternion(),flat=new T.Quaternion(),angle=new T.Euler()
  const arm=new T.Vector3(),origin=new T.Vector3(),axis=new T.Vector3(0,1,0)
  return (camera,ship,player,craft,pass,time,reduced)=>{
    const scale=hangars[pass.style].scale
    const height=pass.y*scale,heading=rad(player.heading)
    origin.set(player.x,0,-player.y)
    turn.setFromEuler(angle.set(rad(pass.pitch),-heading,rad(pass.roll),'YXZ'))
    if(ship){
      ship.quaternion.copy(turn)
      ship.position.y=height
    }
    flat.setFromAxisAngle(axis,heading)
    turn.multiply(flat)
    arm.subVectors(camera.position,origin)
    if(!ship){
      // The generic collider on some EE models is much longer than the
      // nose. The bridge cannot cross a bulkhead ahead of the craft.
      const h=hullSize(craft)
      arm.applyQuaternion(flat)
      arm.x=clamp(arm.x,-h.wing*.92,h.wing*.92)
      arm.z=clamp(arm.z,-h.nose*.95,h.tail*.95)
      arm.applyQuaternion(flat.invert()).applyQuaternion(turn)
      camera.quaternion.premultiply(turn)
    }else if(pass.phase==='manual'||pass.boom){
      // Prevent an elevated chase camera punching through the roof or
      // crossing a side wall while a pilot tries to recover from a spin.
      flat.setFromAxisAngle(axis,heading-rad(pass.yaw))
      arm.applyQuaternion(flat)
      const x=pass.x*scale,z=pass.depth*scale
      // The ship clears the field several seconds before a long boom.
      // Release the camera when its own eye clears the frame.
      const weight=pass.phase==='manual'?1:pass.boom*T.MathUtils.smoothstep(arm.z+z,-1.9*scale,-.5*scale)
      const y=arm.y+weight*(clamp(arm.y+height,-2.19*scale,2.23*scale)-height-arm.y)
      const dx=arm.x+weight*(clamp(arm.x+x,-9.75*scale,9.75*scale)-x-arm.x)
      const dz=arm.z+weight*(Math.min(arm.z+z,18.32*scale)-z-arm.z)
      const redirect=Math.abs(dx-arm.x)+Math.abs(dz-arm.z)+Math.abs(y-arm.y)>.001
      arm.set(dx,y,dz).applyQuaternion(flat.invert())
      if(redirect && arm.lengthSq()>.01){
        camera.position.copy(origin).add(arm)
        camera.lookAt(origin)
      }
    }
    camera.position.copy(origin).add(arm)
    camera.position.y+=height
    if(!reduced){
      let impact=0
      for(const hit of pass.hits??[]){
        const t=time-hit.at
        if(t>=0&&t<1.4)impact+=hit.force*Math.sin(t*31)*Math.exp(-t*4.9)
      }
      camera.rotateX(.044*impact)
      camera.rotateZ(.035*impact)
    }
    camera.updateMatrixWorld()
  }
}
