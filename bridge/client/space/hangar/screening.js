import {Matrix4,Vector3} from 'three'

// Only use rectangles wholly inside opaque masonry. Never occlude against
// glass, rolling stock, removable equipment or the spaces under a gallery.
// A pair of limiting rays in each axis encloses a pyramid behind the wall.
// Expand by a person's *whole* silhouette before rejecting it. The centre
// alone would cause hands, shadows and the tails of Ktlitans to blink out.
export function apronScreens(plan) {
  const walls=[],active=[]
  const here=new Vector3(),inverse=new Matrix4()
  function face(p,x,z,w,lo,hi) {
    const c=Math.cos(p.yaw),s=Math.sin(p.yaw)
    walls.push({x:p.x+c*x+s*z,z:p.z-s*x+c*z,w:w*.5,lo,hi,c,s})
  }
  for(const slot of plan.ships) {
    if(slot.face)face(slot.face,0,slot.type==='hotel'?-11.37:-13.9,53.9,.03,8.87)
  }
  for(const area of plan.terminalsByRail)if(area){
    face(area,0,-15.63,29.8,.025,4.63)
    face(area,6.036,-14.12,7.1,.03,3.52)
  }
  for(const p of plan.stops)if(p.kind==='tower'){
    face(p,0,-1.46,4.21,.13,11.47)
    face(p,0,-1.26,20.6,9.96,14.96)
  }
  function select(root,camera){
    active.length=0
    if(!camera)return
    here.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inverse.copy(root.matrixWorld).invert())
    for(const b of walls){
      const x=here.x-b.x,z=here.z-b.z
      const d=x*b.s+z*b.c
      if(Math.abs(d)<.3)continue
      const right=x*b.c-z*b.s
      b.sign=d<0?-1:1
      b.left=(-b.w-right)/Math.abs(d)
      b.right=(b.w-right)/Math.abs(d)
      b.top=(b.hi-here.y)/Math.abs(d)
      b.bottom=(b.lo-here.y)/Math.abs(d)
      active.push(b)
    }
  }
  function hidden(p){
    const dx=p.x-here.x,dz=p.z-here.z
    // A one metre margin around the centre line plus the depth extent
    // in the direction of each limiting ray. Leave wide props to Three.
    if(p.incident||p.ride||p.service||p.ball||p.y>1||p.socket)return false
    const r=p.species==='ktlitan'?1.7:1.2
    const low=p.y-here.y,high=low+2.65
    for(const b of active){
      const span=-b.sign*(b.s*dx+b.c*dz)
      if(span<r || (p.x-b.x)*b.s*b.sign+(p.z-b.z)*b.c*b.sign>-r)continue
      const across=dx*b.c-dz*b.s
      if(across<b.left*span+r*(1+Math.abs(b.left)) ||
         across>b.right*span-r*(1+Math.abs(b.right)))continue
      if(low>b.bottom*span+r*Math.abs(b.bottom) && high<b.top*span-r*Math.abs(b.top))return true
    }
    return false
  }
  return {select,hidden}
}
