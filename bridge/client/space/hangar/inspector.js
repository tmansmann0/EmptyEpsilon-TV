import * as T from 'three'
import { seedOf } from '../../hangar-traffic.js'
import { disposeAssembly, sides } from './assembly.js'
import { mountHull } from './fleet-model.js'
import { rig } from './salvager-rig.js'

// Camera, flight path and visible beam belong to the windshield system.
// These assemblies work in metres, local +Z from the emitter to the pane.
const tools={
  lens:['Lens','LensEye','LensCollet','LensIris','LensLeft','LensRight'],
  fork:['Fork','ForkEye','ForkMeter','ForkLeft','ForkRight','PulseLeft','PulseRight'],
  repair:['Repair','RepairEye','RepairCollet','RepairJacket','RepairGaze','UpperLeft','LowerLeft','WristLeft',
    'UpperRight','LowerRight','WristRight','ShoeA','ShoeB'],
}
const {sin,cos,min,max}=Math

function mechanism(model,kind,tint) {
  const [frame,...links]=tools[kind]
  const parts=Object.fromEntries(model.children.map(o=>[o.name,o]))
  model.clear()
  model.add(parts[frame],...links.map(id=>parts[id]))
  const shell=parts[frame].material.clone(),moving=shell.clone()
  shell.color.multiply(tint)
  moving.color.multiply(tint)
  parts[frame].material=shell
  for(const id of links)parts[id].material=moving
  rig(model,links,[-.87,-.6,-.57],[.87,.6,.95])
  // Four byte indices already fill one aligned vector. Three's WebGPU
  // path must not widen this shared stream between projection windows.
  const skin=model.children.find(o=>o.isSkinnedMesh)
  skin.name=frame+' mechanisms'
  const ids=skin.geometry.attributes.skinIndex
  skin.geometry.setAttribute('skinIndex',new T.InterleavedBufferAttribute(
    new T.InterleavedBuffer(ids.array,4),4,0))
  const joints=Object.fromEntries(skin.skeleton.bones.map(o=>[o.name,o]))
  // Links leave the master in their pivot coordinates. Neutralise the
  // inspection spread and animated keyframe used in Blender's viewport.
  for(const part of [parts[frame],...skin.skeleton.bones]){
    part.position.set(0,0,0)
    part.quaternion.identity()
  }
  return {joints,moving,flux:moving.emissiveIntensity}
}

function glance(t,a) {
  // The working pupil recentres as the beam gains power.
  return (1-a)*sin(1.23*t+1.12*sin(.86*t))
}

function focus(j,t,a,z) {
  const look=glance(t,a)
  j.LensEye.position.z=z
  j.LensIris.position.set(.017*look,.009*(1-a)*cos(t*1.39),z)
  j.LensCollet.position.set(0,.3,.131+.43*z)
  const shade=.005+.073*sin(t*1.31)-.147*a+.08*max(0,cos(t*1.95))**28
  j.LensCollet.rotation.set(shade,0,-.07*look,'YXZ')
  j.LensLeft.position.set(-.603,.044,-.085)
  j.LensLeft.rotation.set(.231*sin(1.68*t)-.193*a,0,0)
  j.LensRight.position.set(.593,-.027,-.115)
  j.LensRight.rotation.set(.145*sin(t)-.17*a,0,-.042+.031*cos(t*1.54))
}

function sweep(j,t,a,z) {
  j.ForkEye.position.z=z
  j.ForkMeter.position.set(.013*glance(t,a),0,z)
  for(const s of sides){
    const jaw=s<0?j.ForkLeft:j.ForkRight
    const pulse=s<0?j.PulseLeft:j.PulseRight
    // The outboard hubs turn on fixed transverse pins. A sliding
    // shoulder or a second shoulder axis cuts through the wing skin.
    jaw.position.set(s*.557,.078,-.055)
    jaw.rotation.x=.259-.603*a+.061*sin(2*t+s*.47)
    pulse.position.set(.006*s,-.362,.359).applyQuaternion(jaw.quaternion).add(jaw.position)
    pulse.rotation.set(-.068+.11*sin(t*4+s),-s*(.319-.16*a),0,'YXZ')
    pulse.quaternion.premultiply(jaw.quaternion)
  }
}

function mend(j,t,a,z) {
  j.RepairJacket.position.z=.49*z
  j.RepairEye.position.z=z
  j.RepairGaze.position.set(-.084,.292,-.061)
  j.RepairGaze.rotation.set(-.032+.104*sin(1.576*t),.247*glance(t,a)+.063*sin(t*3.1),.107*cos(1.762*t),'YXZ')
  j.RepairCollet.position.set(0,-.043,z)
  j.RepairCollet.rotation.z=.31*t+1.9*a
  // Forward kinematics with fixed link lengths. The elbow and tool
  // seats stay on their shafts even on a seek halfway through a stroke.
  for(const s of sides){
    const upper=s<0?j.UpperLeft:j.UpperRight
    const lower=s<0?j.LowerLeft:j.LowerRight
    const wrist=s<0?j.WristLeft:j.WristRight
    const beat=sin(2.67*t+s*1.47),lift=sin(3.1*t+s*.88)
    upper.position.set(.459*s,-.12,.056)
    upper.rotation.set(.5-.24*a+.049*beat,s*(1.05-.32*a+.046*lift),0,'YXZ')
    lower.position.set(0,0,.318).applyQuaternion(upper.quaternion).add(upper.position)
    lower.rotation.set(-.42+.054*a*beat,s*(-1.26+.48*a+.109*a*lift),0,'YXZ')
    wrist.position.set(0,0,.34).applyQuaternion(lower.quaternion).add(lower.position)
    wrist.rotation.set(-.105+.088*lift,s*(-.156-.091*a),.169*beat,'YXZ')
  }
  const joint=j.WristRight
  for(const s of sides){
    const shoe=s<0?j.ShoeA:j.ShoeB
    shoe.position.set(s*.047,0,.083).applyQuaternion(joint.quaternion).add(joint.position)
    shoe.rotation.set(0,s*(.195-.23*a+.12*sin(5.59*t)),0)
    shoe.quaternion.premultiply(joint.quaternion)
  }
}

export function createInspector({kind='lens',seed=0,wake}={}) {
  if(!Object.hasOwn(tools,kind))kind='lens'
  const root=new T.Group(),tip=new T.Object3D()
  root.name=tools[kind][0]+' inspector'
  tip.name='Emitter'
  root.add(tip)
  const id=seedOf('inspector',seed,kind)
  const phase=(id%1937)*.013
  const tint=new T.Color([0xfffaf3,0xecf8ff,0xfffffe,0xfff5e6][id>>>30])
  const [reach,start,motion]=kind==='lens'?[.128,.341,focus]:
    kind==='fork'?[.24,.31,sweep]:[.353,.358,mend]
  let joint,time=0,power=0
  function update(seconds,active=0) {
    time=seconds
    power=min(1,max(0,active))
    const a=power*power*(3-2*power)
    // Keep the same contact during texture decode and after mounting.
    const z=reach*a
    tip.position.set(0,kind==='repair'?-.043:0,start+z)
    if(!joint)return
    const t=time+phase
    motion(joint.joints,t,a,z)
    joint.moving.emissiveIntensity=joint.flux*(.65+.077*cos(3*t)+a*(.86+.133*sin(9.9*t)))
  }
  update(0)
  const ready=mountHull(root,'inspector',model=>{
    joint=mechanism(model,kind,tint)
    update(time,power)
    wake?.()
  })
  return {root,update,tip,ready,dispose(){joint=null;disposeAssembly(root)}}
}
