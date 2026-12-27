import * as T from 'three'
import {Assembly,steel,safety,dark,silver,ice,black} from './assembly.js'
import {signals} from './breakdown-signals.js'
import {hitch} from './duty-watch.js'
import {createInspector} from './inspector.js'

const {sin,cos,PI}=Math
const Y=new T.Vector3(0,1,0)
const lit={depthWrite:false,transparent:true,toneMapped:false,blending:T.AdditiveBlending}

// Hearthline has a freight well between the two aft shoulders. The rails
// and winch are fixed to the floor. The four cables shorten by exactly
// the stroke of its lifting frame. They terminate above the corner dogs.
function overhead(rig){
  const y=new Assembly()
  const {mesh,hooks}=rig.primary
  const z=rig.primary.mesh.userData.contact[2],sill=86.4
  for(const s of [-1,1]){
    const x=s*54
    y.box(dark,x,1.08,z,5.53,2.16,17)
    y.box(safety,x,2.31,z,5.64,.34,16.6)
    for(const end of [-1,1]){
      y.box(steel,x,44.8,z+end*4,2.3,85.2,2.1)
      y.box(safety,x+s*1.18,46,z+end*4,.16,78,1.53)
      y.box(dark,x,84,z+end*4,3.8,5.1,3.8)
      for(let j=0;j<6;j++){
        const h=3.2+13.44*j
        y.rod(steel,[x,h,z+end*4],[x,h+13.44,z-end*4],.337,.337,4)
      }
      y.box(safety,x,4,z+end*4,3,2.96,2.87)
      y.box(black,x,5.12,z+end*4,3.15,.61,3.06)
      y.box(dark,x,5.84,z+end*4,2.8,.832,2.62)
      y.box(ice,x,6.31,z+end*4,2.54,.14,2.54)
    }
    y.box(dark,0,sill+2.93,z+s*3.6,114,2.71,2.64)
    y.box(safety,0,sill+2.98,z+s*4.98,111,1.37,.25)
    y.box(steel,0,sill+4.44,z+s*3.6,114,.48,2.81)
    y.box(steel,s*53,sill+4.68,z,7.34,1.46,13.6)
    const guide=hooks.find(pin=>Math.sign(pin.x)===s).x
    y.box(dark,guide,sill+1.52,z,2.72,4.18,13.4)
    y.box(safety,guide,sill+.89,z,2.99,1.44,13.95)
  }
  for(const pin of hooks)y.box(silver,pin.x,sill-.54,pin.z,1.74,.87,2.16)
  const parent=rig.close.parent
  parent.add(y.buildFixed('Freight bridge',8))
  const cables=signals(parent,'Hoist ropes',false,64)
  const shade=new T.Color(0x28323c),p=new T.Vector3()
  return (stowed=false)=>{
    cables.begin()
    for(const pin of hooks){
      p.copy(pin)
      if(!stowed)p.applyQuaternion(mesh.quaternion).add(mesh.position)
      cables.tube(pin.x,sill-.81,pin.z,p.x,p.y-.02,p.z,.108,shade,1,.108,6)
    }
    cables.finish()
  }
}

// Soft vertical plumes with radial falloff. A small vertex stream shares
// a draw across both exhausts. No point sprites or screen-space streaks.
function purge(rig,steam){
  const count=steam?11:7
  const emitters=[rig.primary,rig.secondary].filter(Boolean)
  const steps=16,verts=[],colors=[],indices=[]
  for(const part of emitters)for(let row=0;row<=count;row++){
    const u=row/count
    for(let i=0;i<steps;i++){
      const a=verts.length/3,b=i+1===steps?a+1-steps:a+1
      if(row)indices.push(a-steps,a,b,b,b-steps,a-steps)
      const edge=1-u
      const v=steam?.225*edge:edge*edge
      colors.push(steam?.72:.34+.66*edge,steam?.85:.66+.34*edge,1,v)
      verts.push(0,0,0)
    }
  }
  const shape=new T.BufferGeometry(),points=new T.Float32BufferAttribute(verts,3)
  points.setUsage(T.DynamicDrawUsage)
  shape.setAttribute('position',points)
  shape.setAttribute('color',new T.Float32BufferAttribute(colors,4))
  shape.setIndex(indices)
  const material=new T.MeshBasicMaterial({...lit,vertexColors:true,side:T.DoubleSide,forceSinglePass:true})
  const cloud=new T.Mesh(shape,material)
  cloud.name=steam?'Pressure release':'Static run'
  cloud.frustumCulled=false
  rig.close.add(cloud)
  return (t,{power})=>{
    cloud.visible=power>.002
    if(!cloud.visible)return
    material.opacity=power
    let n=0
    for(const {contact:p} of emitters){
      for(let row=0;row<=count;row++){
        const u=row/count
        const l=(steam?13:emitters.length>1?2.76:9)*u*power
        const r=steam?(2+u*6):(emitters.length>1?.516:1.31)*(1-.67*u+.093*sin(u*15-t*9))
        for(let i=0;i<steps;i++){
          const theta=2*PI*i/steps
          const w=r*(1+.145*u*sin(3*theta+t*2-4*u))
          points.setXYZ(n++,p.x+cos(theta)*w+(steam?.25*l*sin(t*.93+u):0),
            p.y+(steam?l:sin(theta)*w),p.z+(steam?sin(theta)*w*.63+l*.29:l))
        }
      }
    }
    points.needsUpdate=true
  }
}

function inspection(rig,slot,wake) {
  const {model}=slot
  const kind=model==='carapace'?'fork':'repair'
  const contact=new T.Vector3()
  const unit=createInspector({kind,seed:slot.seed,wake})
  const anchor=unit.root
  const aim=new T.Matrix4(),delta=new T.Vector3()
  const beam=new T.Mesh(new T.CylinderGeometry(.025,.012,1,6,1,true),
    new T.MeshBasicMaterial({...lit,color:kind==='fork'?0x67ffcd:0x99deff}))
  beam.name='Probe contact'
  rig.close.add(anchor,beam)
  return {dispose:unit.dispose,update(t,state,ppm){
    const {attention}=state
    anchor.visible=ppm>2.4
    beam.visible=anchor.visible&&attention>.018
    if(!anchor.visible)return
    const p=contact.copy(rig.primary.contact)
    const {position:a}=anchor
    const phase=t*.84+slot.seed%24
    if(model==='frontier')a.set(p.x+1.71*cos(phase*.57),p.y+.93+.71*sin(phase),p.z+4.3-attention*2)
    else if(model==='carapace')a.set(24.58-.37*attention,p.y+.54+sin(phase),p.z+cos(phase*.39)*2)
    else hitch(t,state,rig.primary,p,a)
    aim.lookAt(p,a,Y)
    anchor.quaternion.setFromRotationMatrix(aim)
    unit.update(t,attention)
    if(!beam.visible)return
    delta.copy(unit.tip.position).applyQuaternion(anchor.quaternion).add(a)
    beam.position.addVectors(delta,p).multiplyScalar(.5)
    delta.subVectors(p,delta)
    beam.scale.y=delta.length()
    beam.quaternion.setFromUnitVectors(Y,delta.normalize())
    beam.material.opacity=attention*(.76+.14*cos(t*17))
  }}
}

export function yardWork(rig,slot,crew,wake){
  const model=slot.model
  const hoist=model==='hearthline'&&overhead(rig)
  const stream=model==='votive'||model==='needle'||model==='frontier'?purge(rig,model==='votive'):null
  const drone=crew.robots.length&&['frontier','carapace','hearthline'].includes(model)?inspection(rig,slot,wake):null
  return {distant:hoist?()=>hoist(true):null,update(t,state,ppm){
    if(hoist)hoist()
    stream?.(t,state)
    drone?.update(t,state,ppm)
  },dispose(){drone?.dispose()}}
}
