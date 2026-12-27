// All coordinates in the tractor's frame (+X forward, +Z curbside).
// This is an absolute-time stop, so a new window can join on any tread.
export const gripX=.316,gripZ=1.388,stepTop=.428
export const gripHeight=(right,scale)=>Math.min(1.995,Math.max(1.329,stepTop+(right?1.443:1.139)*scale))
const {sin,PI}=Math
const ease=(p,a,b)=>(p=Math.max(0,Math.min(1,(p-a)/(b-a))),p*p*(3-2*p))

export function rideStep(r,p,t,seed,pitch) {
  const clock=t+(seed%137)*.47
  const rock=sin(clock*1.84)+.34*sin(clock*3.72)
  const on=1-ease(p,0,.24)
  const plant=ease(p,.045,.5),follow=ease(p,.535,.979)
  const down=ease(p,.188,.563)
  // Weight goes over the trailing foot, then over the foot that landed.
  r.x=.105*Math.sin(plant*PI)-.111*Math.sin(follow*PI)
  r.y=stepTop*(1-down)
  r.z=1.771+.282*ease(p,.094,.556)+.274*ease(p,.538,.956)
  r.pitch=pitch
  r.progress=p
  r.turn=(-.84+.18*sin(clock*.76)+.47*ease(sin(clock*.42),.6,1))*on+
    .76*ease(p,.439,.92)
  r.lean=.083+.029*rock*on+.183*sin(p*PI)
  r.dip=.048+.014*rock*on+.076*sin(p*PI)+.046*sin(PI*follow)
  // Clear the safety strip with the heel before lowering the boot
  // behind the step. The second foot waits for ground contact.
  r.leftZ=1.807+.539*ease(p,.064,.36)
  r.leftY=stepTop*(1-ease(p,.276,.5))+.081*sin(plant*PI)**2
  r.rightZ=1.717+.571*ease(p,.566,.861)
  r.rightY=stepTop*(1-ease(p,.786,.979))+.079*sin(follow*PI)**2
  r.releaseLeft=ease(p,.015,.345)
  r.releaseRight=ease(p,.327,.61)
  return r
}
