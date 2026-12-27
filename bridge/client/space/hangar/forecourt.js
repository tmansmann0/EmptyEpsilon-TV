import * as T from 'three'
import {seedOf} from '../../hangar-traffic.js'
import {forecourtChassis} from './forecourt-chassis.js'

const {PI,sin,cos,atan2,hypot,sqrt}=Math
const sides=[-1,1]
const {smoothstep,euclideanModulo}=T.MathUtils
const paints=[0xe96324,0x0aabb1,0xe3a628,0xde4531]
const axis=new T.Vector3(0,0,1)

// Local metres. During transfer the upper face of the service socket
// sits on this fixed point. Match to the underside of a parked wing.
export const forecourtSocket=Object.freeze([2.4,5.2,-3.55])

function runningGear({base,joint}) {
  const wheels=[]
  const axles=[['Drive',5.791,[-1.529,0,1.529]],['Load',1.818,[-1.367,1.367]]]
  for(const s of sides)for(const [label,x,stations] of axles)for(const z of stations)
    wheels.push(joint(base,label+' bogie '+s+' '+z,s*x,.562,z,'Bogie'+wheels.length))
  const beacon=joint(base,'Amber bar',-4.509,3.537,.831,'Beacon')
  const dial=joint(base,'Meter',6.143,2.433,1.237,'Gauge')
  return (t,travel,flow)=>{
    base.position.z=travel
    for(const wheel of wheels)wheel.rotation.x=travel/.562
    beacon.scale.y=.044+.956*(.5+.5*sin(9*t))**3
    dial.rotation.x=-1.78+flow*(2.807+.192*sin(8*t))
  }
}

function umbilical({base,joint}) {
  // A powered reel feeds the hose from the pump. Overlap successive
  // sections at each bend so the line stays continuous as it unspools.
  const path=new T.CubicBezierCurve3(new T.Vector3(4.077,2.166,-2.374),
    new T.Vector3(4.077,1.861,-3.243),new T.Vector3(4.725,0,-3.771),new T.Vector3(2.958,0,-3.55))
  const links=Array.from({length:14},(_,i)=>joint(base,'Line '+i,0,0,0,'Hose'+i))
  const pulses=Array.from({length:3},(_,i)=>joint(base,'Flow '+i,0,0,0,'Flow'+i))
  const start=new T.Vector3(),end=new T.Vector3(),v=new T.Vector3()
  return (t,h,flow)=>{
    path.v3.y=h
    path.v2.y=h-.681
    path.getPoint(0,start)
    for(let i=0;i<links.length;i++) {
      const hose=links[i]
      path.getPoint((i+1)/links.length,end)
      v.subVectors(end,start)
      hose.position.copy(start)
      hose.scale.z=v.length()
      hose.quaternion.setFromUnitVectors(axis,v.normalize())
      start.copy(end)
    }
    for(let i=0;i<pulses.length;i++) {
      const band=pulses[i],u=euclideanModulo(t*.609+i/pulses.length,1)
      path.getPoint(u,band.position)
      path.getPoint(Math.min(u+.012,1),end)
      band.quaternion.setFromUnitVectors(axis,v.subVectors(end,band.position).normalize())
      band.scale.setScalar(.01+.99*flow*smoothstep(u,0,.061)*smoothstep(1-u,0,.061))
    }
  }
}

// Each link points down local +Z. Its pivot is the actual transverse
// pin in the Blender file. Solve the elbow in the YZ plane.
function arm(r) {
  const {base,joint}=r
  const [x,y,z]=forecourtSocket
  const y0=1.716,z0=-.619,A=2.127,B=2.148
  const lower=joint(base,'Shoulder',0,0,0,'Lower')
  const upper=joint(base,'Elbow',0,0,0,'Upper')
  const coupling=joint(base,'Coupling',x,0,z,'Coupling')
  joint(coupling,'Socket',0,.57,0)
  const collar=joint(coupling,'Valve',0,.278,0,'Valve')
  const line=umbilical(r)
  return (t,lift,flow)=>{
    const tip=y-.57-2.462*(1-lift),dy=tip-y0,dz=z-z0
    const d=hypot(dy,dz),a=(d*d+A*A-B*B)/(2*d),h=sqrt(A*A-a*a)
    const ey=y0+(a*dy-h*dz)/d,ez=z0+(a*dz+h*dy)/d
    lower.position.set(x,y0,z0)
    lower.rotation.x=-atan2(ey-y0,ez-z0)
    upper.position.set(x,ey,ez)
    upper.rotation.x=-atan2(tip-ey,z-ez)
    coupling.position.y=tip
    collar.scale.y=.015+flow*(.81+.17*sin(t*7))
    line(t,tip,flow)
  }
}

// A meter reader rolls between three inspection points. It pauses to
// plug its probe into the two low access ports during each transfer.
function attendant({root,joint}) {
  const cart=joint(root,'Meter reader',0,0,3.713,'Reader')
  const wheels=sides.map((s,i)=>joint(cart,'Skate '+s,.364*s,.221,0,'Skate'+i))
  const head=joint(cart,'Lookout',0,1.304,0,'Head')
  const eyes=joint(head,'Readout',0,0,.421,'Eyes')
  const probe=joint(cart,'Probe',0,.729,-.359,'Probe')
  const reach=hypot(.337,.694)
  probe.rotation.x=atan2(.337,.694)
  return (t,p)=>{
    const left=smoothstep(p,2.01,7.632),right=smoothstep(p,12.38,16.37),home=smoothstep(p,20.72,29.26)
    const x=-5.76*(1-left)+4.452*right-10.212*home
    const check=smoothstep(p,7.68,8.61)-smoothstep(p,11.41,12.35)+smoothstep(p,16.42,17.33)-smoothstep(p,19.64,20.68)
    cart.position.x=x
    for(const wheel of wheels)wheel.rotation.z=-x/.221
    probe.scale.z=.109+(reach-.109)*check
    head.rotation.y=.484*sin(t*1.063)+.583*(sin(PI*left)+sin(PI*right)-sin(PI*home))
    head.rotation.x=-.126+.109*cos(t*2.54)+.263*check
    eyes.scale.y=1-.941*(.5+.5*cos(t*1.94))**87
  }
}

export function createForecourt({seed=0}={}) {
  const id=seedOf('forecourt',seed),trim=paints[id%paints.length],phase=(id%30000)/1000
  const r=forecourtChassis(trim)
  const drive=runningGear(r),couple=arm(r),read=attendant(r)
  const ready=r.load()
  function update(seconds=0) {
    const t=seconds+phase,p=euclideanModulo(t,30)
    const travel=.386*(1-smoothstep(p,.538,2.863)+smoothstep(p,26.212,29.38))
    const lift=smoothstep(p,3.14,6.83)-smoothstep(p,22.57,25.996)
    const flow=smoothstep(p,6.893,7.36)-smoothstep(p,21.932,22.466)
    drive(t,travel,flow)
    couple(t,lift,flow)
    read(t,p)
  }
  update(0)
  return {root:r.root,ready,update,dispose:r.dispose}
}
