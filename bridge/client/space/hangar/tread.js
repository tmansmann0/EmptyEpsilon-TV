// A step is defined in deck space. The two diagonal tetrapods alternate
// support. During stance, cancel the body's entire change of bearing and
// position since touchdown. During swing, aim at the centre of the next
// support interval. All values follow station time, even after a camera cut.
const {floor,ceil,min,max,abs,sin,cos,PI}=Math
const ease=x=>x*x*(3-2*x)

// position(out,t) writes horizontal metres along the wearer's axes.
// Sample the path at each support interval's centre, including the
// adjacent intervals. A planted mark therefore stays still in world
// space even while moving diagonally or reversing behind a counter.
export function sideSteps(position,step=.307){
  const steps={sidestep:true,left:{},right:{},look:0}
  const before={},after={},now={look:0}
  function foot(mark,t,beat){
    const index=floor((t/step-beat)/2)*2+beat
    const lift=min(1,max(0,t/step-index)),f=ease(lift)
    position(before,(index-.5)*step)
    position(after,(index+1.5)*step)
    const x=after.x-before.x,z=after.z-before.z
    mark.x=before.x+x*f-now.x
    mark.z=before.z+z*f-now.z
    mark.up=.078*min(1,Math.hypot(x,z)/.325)*sin(PI*lift)**2
  }
  return t=>{
    now.look=0
    position(now,t)
    steps.x=now.x
    steps.z=now.z
    foot(steps.left,t,0)
    foot(steps.right,t,1)
    position(before,t-.213)
    position(after,t+.213)
    steps.speed=min(1,Math.hypot(after.x-before.x,after.z-before.z)/.444)
    steps.look=now.look+.46*(after.x-before.x)
    steps.weight=(steps.right.up-steps.left.up)/.078
    return steps
  }
}

export function hiveStep(step,side,row,x,z,scale,out){
  if(step.sidestep){
    const mark=(row%2?-side:side)>0?step.left:step.right
    out.x=x+mark.x/scale
    out.y=.035+mark.up
    out.z=z+mark.z/scale
    out.yaw=0
    out.lift=mark.up/.078
    return out
  }
  const {angle,progress,travel=0}=step
  const n=step.steps??max(2,ceil(abs(angle)/.223),ceil(abs(travel)/.35))
  const phase=progress*n
  const lead=(row+(side>0?1:0))%2
  const index=floor((phase-lead)/2)*2+lead
  const u=min(1,max(0,phase-index))
  const t0=index<=1?0:index>=n?1:(index-.5)/n
  const t1=index<0?0:index>=n-2?1:(index+1.5)/n
  const now=ease(progress),a=ease(t0),b=ease(t1)
  const anchor=a+(b-a)*ease(u)
  const yaw=(anchor-now)*angle
  const dz=travel*(anchor-now)/scale
  const lift=sin(PI*u)**2
  out.x=x*cos(yaw)+z*sin(yaw)+side*.031*lift
  out.y=.035+(.116+.012*(3-row))*lift
  out.z=z*cos(yaw)-x*sin(yaw)+dz
  out.yaw=yaw
  out.lift=lift
  return out
}
