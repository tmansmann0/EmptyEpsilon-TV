import * as T from 'three'
import { mountHull } from './fleet-model.js'

// Seats are measured on the original hull's underside. Keep the sole on
// the floor and the upper pad at that point. Only the ram changes length,
// except in the smallest clearances, where the housing must compress too.
// Fixed stands across the entire hall share four instance buffers.
export function landingGear(parent,points,wake) {
  const root=new T.Group()
  root.name='Landing shoes'
  parent.add(root)
  const parts=[],m=new T.Matrix4()
  let initialized=false
  function select(eye,changed=false) {
    if(!parts.length||(!eye&&initialized&&!changed))return
    initialized=!eye
    for(const part of parts)part.count=0
    const [foot,ram,seat,low]=parts
    for(const {x,z,y,yaw=0,w=1,compression=0,broken=false} of points){
      const clearance=y-compression
      if(clearance<=0)continue
      const density=eye?eye.sample(x,y*.5,z,y*.5+1.31*w):Infinity
      if(!density)continue
      const c=Math.cos(yaw)*w,s=Math.sin(yaw)*w
      m.set(c,0,s,x,0,clearance,0,compression,-s,0,c,z,0,0,0,1)
      if(density*w<9) {
        low.setMatrixAt(low.count++,m)
        continue
      }
      if(broken){
        // Leave a short stub in the socket. The foot is now a separate
        // rigid body in the same coordinate system as the ships.
        m.elements[5]=w
        m.elements[13]=y
        seat.setMatrixAt(seat.count++,m)
        const length=Math.min(clearance,.64*w)
        m.elements[5]=length
        m.elements[13]=y-length
        ram.setMatrixAt(ram.count++,m)
        continue
      }
      const housing=Math.min(w,clearance)
      m.elements[5]=housing
      foot.setMatrixAt(foot.count++,m)
      m.elements[13]=y
      seat.setMatrixAt(seat.count++,m)
      m.elements[5]=clearance-.78*housing
      m.elements[13]=compression+.56*housing
      ram.setMatrixAt(ram.count++,m)
    }
    for(const part of parts) {
      part.visible=part.count>0
      if(!part.visible)continue
      if(!eye)part.computeBoundingSphere()
      part.frustumCulled=!eye
      part.instanceMatrix.clearUpdateRanges()
      part.instanceMatrix.addUpdateRange(0,16*part.count)
      part.instanceMatrix.needsUpdate=true
    }
  }
  if(points.length)mountHull(root,'landing-shoe',model=>{
    for(const key of ['Foot','Piston','Seat','Low']){
      const source=model.getObjectByName(key)
      const mesh=new T.InstancedMesh(source.geometry,source.material,points.length)
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.name='Stand · '+key
      parts.push(mesh)
      root.add(mesh)
    }
    model.removeFromParent()
    select(null)
    wake?.()
  })
  return {root,select}
}
