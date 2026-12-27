// The hitch and the floating sled have separate bearings. At the port the
// battery sole settles onto the same .667 m plane as the station rollers.
import {Group,MathUtils,Skeleton,Sphere,Vector3} from 'three'
import {disposeAssembly} from './assembly.js'
import {mountHull} from './fleet-model.js'

const {smoothstep,clamp}=MathUtils
const {sin,cos,min,abs,PI}=Math
const stroke=5.46,radius=stroke/(28*PI)

// Each copy owns its joint matrices. The fleet loader shares the rigid
// skin geometry and all PBR materials across the road and auxiliary views.
function rig(model,seed) {
  const part=name=>model.getObjectByName(name)
  const body=part('Mechanism'),source=body.skeleton
  const skeleton=new Skeleton(source.bones.map(bone=>part(bone.name)),source.boneInverses)
  body.bind(skeleton,body.bindMatrix)
  body.boundingSphere=new Sphere(new Vector3(0,.8,0),2.52)
  const drums=Array.from({length:9},(_,i)=>part('Drum'+i))
  let angle
  const hitch=part('Hitch'),bearing=part('Follower')
  const wheels=part('Traction'),caster=part('Caster'),head=part('Pilot'),eyes=part('Optics')
  const front=part('ForwardGrip'),rear=part('RearGrip'),battery=part('Battery')
  const a=part('CellA'),b=part('CellB')
  battery.name='Battery crate'
  const phase=(seed>>>0)%1153*.035
  function update(time,distance,speed,active,load,slide){
    const t=time+phase
    wheels.rotation.x=distance/.322
    caster.rotation.x=distance/.137
    const travel=(1-active)*min(1,abs(speed))
    const tilt=(1-active)*(.053*sin(2.47*t)+.057*(1-load))
    hitch.rotation.set(tilt,.027*sin(distance*1.48)*travel,0,'YXZ')
    bearing.rotation.set(-tilt+.016*cos(t*1.795)*(1-active),.012*sin(1.3*distance)*travel,
      .018*sin(2.33*t)*(1-active))
    head.rotation.set(.073*cos(2.52*t)+.102*active,
      -.39+.48*sin(1.5*t)-active*(1.23+.139*slide),.093*active+.055*sin(1.1*t),'YXZ')
    eyes.scale.y=1-.914*smoothstep(abs(cos(t*1.266)),.988,1)

    // Grasp the trailing band. Move it onto the tongue, swing clear of
    // the case, then return the empty shoes. Pickup runs this in reverse.
    const run=min(slide,.909)*(1-smoothstep(slide,1.19,2.021))
    const release=load>0?smoothstep(slide,.871,1.108):1
    front.position.x=rear.position.x=-.387+run
    front.rotation.x=.419*release
    rear.rotation.x=-front.rotation.x
    // Fourteen whole turns keep the same witness mark at both ends.
    const spin=slide===stroke?0:-slide/radius
    if(angle!==spin){
      angle=spin
      for(const drum of drums)drum.rotation.z=angle
    }
    battery.position.x=slide
    battery.visible=load>0
    a.visible=load>1/3
    b.visible=load>2/3
  }
  return {update,dispose:()=>skeleton.dispose()}
}

export function createFreightTug({seed=0}={}) {
  const root=new Group()
  root.name='Battery shunter'
  let animate,disposed=false
  const state=[0,0,0,0,1,0]
  const ready=mountHull(root,'freight-tug',model=>{
    animate=rig(model,seed)
    animate.update(...state)
  })
  function update(t,{distance=0,speed=0,active=0,load=1,slide=0}={}) {
    if(disposed)return
    state[0]=t
    state[1]=distance
    state[2]=speed
    state[3]=clamp(active,0,1)
    state[4]=clamp(load,0,1)
    state[5]=clamp(slide,0,stroke)
    animate?.update(...state)
  }
  function dispose(){
    if(disposed)return
    disposed=true
    animate?.dispose()
    disposeAssembly(root)
  }
  return {root,ready,update,dispose}
}
