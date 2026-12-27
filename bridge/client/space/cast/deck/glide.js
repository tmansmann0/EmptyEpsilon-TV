import {Quaternion} from 'three'

// The deck moves the root. The optical unit, jet platform and projection
// each bank about a different centre. Their flights have no heel strike.
const {sin,cos,max,sqrt}=Math
const level=new Quaternion()

// Pause on a bearing before sweeping to the other side.
function scan(x){
  return x/sqrt(.068+x*x)
}

export function glide(r,t,running=false,clock){
  const {hip,spine,head,gait}=r
  const pace=running?1.38:gait.pace
  const cycle=running?(Number.isFinite(clock)?clock:(t+r.offset)/(.681*gait.scale**.72)):gait.cycle
  const idle=max(0,-pace),fast=max(0,pace)
  const u=t+r.offset
  if(r.floating){
    // Survey at eye level, cruise with a narrower field of attention,
    // then drop into a line of quick banked darts under the traffic.
    const v=2.31*cycle+r.a.extra
    const yaw=scan(sin(v+.87)),side=sin(v)
    const dart=cos(2*v-.46)
    const swing=.056+.061*idle-.019*fast
    hip.position.set(swing*side,
      .696+.067*idle-.137*fast+(.051+.031*idle)*sin(v-.52)+.026*fast*dart,
      .023*cos(v+.23)-.045*fast*dart)
    spine.rotation.set(0,0,0)
    head.rotation.set(.027+.126*idle+.106*fast-.048*cos(v-.5)+.078*fast*dart,
      (.142+.357*idle-.114*fast)*yaw+.069*cos(v),
      (.099+.077*idle+.193*fast)*side-.086*idle*yaw,'YXZ')
    return
  }
  if(r.ghost){
    // The heavier chassis turns on the thrust axis. The operator's
    // camera looks ahead of a turn and stays level as the hub pitches.
    const v=2.59*cycle+r.a.extra
    const lean=.087+.139*fast-.069*idle
    const bank=(.043+.038*fast+.016*idle)*sin(v)
    const yaw=(.062+.064*idle-.038*fast)*cos(v-.21)
    const lift=sin(2*v-.22)
    hip.position.set((.029+.018*idle)*sin(v),
      .919-.058*idle+.065*fast+(.029+.016*idle-.012*fast)*lift,
      .016*cos(v+.52)-.021*fast*lift)
    hip.rotation.set(lean+.016*cos(2*v),yaw,bank)
    spine.rotation.set(.021-.075*fast-.019*idle,-.41*yaw,-.42*bank)
    head.rotation.set(.045+.091*idle+.026*sin(1.8*u),
      (.095+.243*idle-.065*fast)*scan(cos(v+.34)),.023*sin(v+.7),'YXZ')
  }else{
    // The spire and its suspended crystal train bow downstream while
    // the shoulders ride high on the crest of the same travelling wave.
    const v=2.04*cycle+r.a.extra
    const rail=.071+.037*idle-.021*fast
    const lean=.139+.224*fast-.112*idle
    const swell=sin(v)
    hip.position.set(rail*cos(v+.52),
      .945+.076*idle-.018*fast+(.053+.025*idle-.019*fast)*swell,
      -.018-.033*fast-.022*cos(v))
    hip.rotation.set(lean-.047*cos(v),.069*cos(v-.12),.082*cos(v+.52))
    spine.rotation.set(-.58*lean+.027*cos(v-.35),.039*sin(v),-.053*cos(v+.24))
    head.rotation.set(.037+.033*sin(v-.63),
      (.109+.113*idle-.071*fast)*cos(v+.8),.041*sin(v+.62),'YXZ')
  }
  level.multiplyQuaternions(hip.quaternion,spine.quaternion).invert()
  head.quaternion.premultiply(level)
}
