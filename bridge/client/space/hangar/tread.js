// A step is defined in deck space. The two diagonal tetrapods alternate
// support. During stance, cancel the body's entire change of bearing and
// position since touchdown. During swing, aim at the centre of the next
// support interval. All values follow station time, even after a camera cut.
const {floor,ceil,min,max,abs,sin,cos,PI}=Math
const ease=x=>x*x*(3-2*x)

export function hiveStep(step,side,row,x,z,scale,out){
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
