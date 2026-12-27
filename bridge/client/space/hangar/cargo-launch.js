import * as T from 'three'
import { seedOf } from '../../hangar-traffic.js'
import { disposeAssembly } from './assembly.js'
import { mountHull } from './fleet-model.js'
import { reflections } from './liner-art.js'
import { rig } from './salvager-rig.js'

const {sin,cos,atan2,PI}=Math
const {smoothstep,lerp,clamp}=T.MathUtils

function setup(model,type,id) {
  rig(model,['Bow','Ramp','Cylinders','Rams'],[-3.3,0,-10.5],[3.3,4.5,2.5])
  function part(key,name,local=false) {
    const mesh=model.getObjectByName(key)
    mesh.name=name
    if(local)mesh.material=mesh.material.clone()
    return mesh
  }
  const door=part('Ramp','Loading ramp')
  const outer=part('Cylinders','Cylinder pair'),inner=part('Rams','Ram pair')
  const engines=part('Engines','Lift engines',true),beacon=part('Alerts','Caution lamps',true)
  const paint=part('Livery','Shoulder enamel',true)
  const colors=[[0xff6c30,0xff9938],[0xffb533,0xd7462e],[0x388bd9,0x20ac9d]]
  paint.material.color.setHex(colors[type][(id>>>10)%2])
  const bow=part('Bow','Forward pressure module')
  // Keep the cabin joint at -5.4 metres and the rear deck invariant.
  bow.scale.z=[.958,.831,1.119][type]
  bow.position.z=-5.4*(1-bow.scale.z)
  outer.position.set(0,2.044,-.071)
  const light=reflections()
  for(const s of [-1,1]) {
    light.add(s*.851,1.964,-5.039,.548,1.71,0xffa053,.44,true)
    light.add(s*.467,.628,-2.601,1.863,5.034,0xffba76,.21)
    light.add(s*1.571,2.424,-.009,.391,.956,0xff9b4a,.52,true)
    light.add(s*1.534,2.968,-.006,.471,.446,0xffb361,.41,true)
  }
  const lamps=light.build()
  lamps.name='Work lighting'
  model.add(lamps)
  function move(t,open,power,alarm) {
    // Slide clear of the gasket first. Solve the telescopic rams directly
    // from the two pins so a seek works even halfway through the stroke.
    const a=lerp(-PI/2,atan2(.6,2.4),smoothstep(open,.1,1))
    door.position.set(0,.62,-.218*(1-smoothstep(open,0,.1)))
    door.rotation.x=a
    inner.position.set(0,.62-.505*sin(a),door.position.z+.505*cos(a))
    inner.rotation.x=outer.rotation.x=atan2(outer.position.y-inner.position.y,
      inner.position.z-outer.position.z)
    const charge=clamp(power,0,1)*(.964+.036*sin(19*t))
    engines.material.emissiveIntensity=.119+3.57*charge
    engines.material.color.setScalar(.35+.65*charge)
    const pulse=(.5+.5*cos(PI*2*t))**3
    beacon.material.emissiveIntensity=.061+clamp(alarm,0,1)*(.143+4.1*pulse)
  }
  return move
}

// The rear sill is at (0,.62,0), with the deployed lip at (0,.02,2.4).
// The three berth variants are freight, heavy tug and express courier.
export function createCargoLaunch({seed=0,variant}={}) {
  const id=seedOf('launch',seed)
  const type=Number.isInteger(variant)?Math.abs(variant)%3:id%3
  const root=new T.Group()
  root.name='Cargo launch '+(10+id%90)
  let move,time=0,gate=0,thrust=0,signal=0
  const ready=mountHull(root,'cargo-launch',model=>{
    move=setup(model,type,id)
    move(time,gate,thrust,signal)
  })
  function update(t,{open=0,power=0,alarm=0}={}) {
    time=t
    gate=open
    thrust=power
    signal=alarm
    move?.(t,open,power,alarm)
  }
  return {root,ready,update,dispose:()=>disposeAssembly(root)}
}
