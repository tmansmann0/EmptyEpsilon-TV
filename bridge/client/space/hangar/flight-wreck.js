import * as T from 'three'
import {classicModel} from '../../classic-model.js'
import {disposeAssembly} from './assembly.js'
import {fractureShadow} from './fracture-shadow.js'
import {ground} from './parking.js'
import {fracture} from './flight-fracture.js'
import {signals} from './breakdown-signals.js'
import {dust} from './skid-effects.js'
import {plume} from './plume.js'
import {ease} from './choreography.js'

const V=T.Vector3
const {min,max,sin,cos,exp}=Math
const hot=new T.Color(0xff9c49),weld=new T.Color(0xffe690)

function panelGeometry(source,part,ratio){
  const geo=new T.BufferGeometry(),count=part.index.length
  for(const name of ['position','normal','uv']){
    const old=source.attributes[name]
    if(!old)continue
    const attr=new T.Float32BufferAttribute(new Float32Array(count*old.itemSize),old.itemSize)
    for(let i=0;i<count;i++)attr.copyAt(i,old,part.index[i])
    geo.setAttribute(name,attr)
  }
  geo.scale(ratio,ratio,ratio)
  geo.translate(-part.center.x,-part.center.y,-part.center.z)
  geo.computeBoundingSphere()
  return geo
}

// The source remains in the ordinary model cache. Only the cut surfaces
// and the charred finish belong to this scene. No intact duplicate hull.
export function flightWreck(parent,scale,observer,gpu,wake){
  const model=classicModel(observer)
  if(!model)return
  const k=100*scale,pass=observer.berth,{at}=pass.wreck
  const root=new T.Group(),eye=new V(),seat=new V(),spot=new V()
  root.name='Flight deck · hull loss'
  root.scale.setScalar(1/k)
  parent.add(root)
  let state,disposed=false
  const flares=signals(root,'Torn conduits',true,3000)
  const smoke=dust(root)
  function burn(part,delay,strength){
    const group=new T.Group()
    root.add(group)
    const render=plume(group,gpu,true)
    // Pick a vertex on the exposed top of this part once. Keep it in
    // local space as the part rolls. The rising gases stay upright.
    const port=part.nodes.reduce((a,b)=>a.y>b.y?a:b)
    return t=>{
      const age=t-delay
      group.visible=age>0&&age<33
      if(!group.visible)return
      const {position,quaternion}=part.mesh
      group.position.copy(port).applyQuaternion(quaternion).add(position)
      const rise=ease(age/.34),glow=rise*ease((17-age)/7)
      const flux=rise*ease((33-age)/15)
      group.scale.setScalar(strength*(.9+.75*exp(-age*1.48)))
      render(0,-.208,age*1.34,glow*(.92+.08*sin(age*37)),.12*glow,.72*flux,0,0)
      group.children[0].position.y=0
      const {x,y,z}=group.position
      flares.flare(x,y,z,0,1,0,4.5*strength,hot,glow*1.3)
    }
  }
  model.userData.ready.then(source=>{
    if(!source||disposed)return
    const ratio=model.scale.x*100
    const s=fracture(source.geometry,ratio,pass,k)
    const paint=source.material.clone()
    paint.side=T.DoubleSide
    paint.shininess=8
    const smokePuffs=[]
    for(const part of s.pieces){
      const mesh=new T.Mesh(panelGeometry(source.geometry,part,ratio),paint)
      mesh.name='Fracture · '+part.key
      part.mesh=mesh
      part.sample(0,mesh.position,mesh.quaternion)
      root.add(mesh)
      const n=part.dim.length()
      // A short trail emitted on separation. Velocity decays in the air.
      for(let i=0;i<8;i++){
        const c=part.nodes[i%part.nodes.length]
        const delay=.034*i+.012*part.key
        part.sample(delay,spot,mesh.quaternion)
        const {x,y,z}=seat.copy(c).applyQuaternion(mesh.quaternion).add(spot)
        smokePuffs.push({t:delay,x,y,z,r:min(16,n*.13)*(1+.18*sin(i*17)),life:2.27+.31*i,
          vx:part.v.x*.39,vz:part.v.z*.39,phase:i*3+part.key,shade:.2+.1*i,soot:i%4!==1})
      }
    }
    const largest=s.pieces.slice().sort((a,b)=>b.mass-a.mass)
    const flames=largest.slice(0,2).map((p,i)=>burn(p,.12+.46*i,min(8,p.dim.length()*.069)*(1-.26*i)))
    state={...s,paint,smokePuffs,flames,shadow:fractureShadow(root,s.pieces,ground(scale)*100)}
    wake?.()
  })
  function update(t,camera){
    const age=t-at
    root.visible=!!state&&age>=0
    if(!root.visible)return
    const {center,pieces,paint,events,smokePuffs,flames,size}=state
    // The bridge camera survives in the crew's final frame of reference.
    // Never put a backface of the ship through its front or side windows.
    if(camera)root.worldToLocal(eye.setFromMatrixPosition(camera.matrixWorld))
    const inside=camera&&eye.distanceTo(center)<size.length()*.58
    const char=ease(age/1.1)
    paint.color.setScalar(1-.62*char)
    paint.emissive.setScalar((paint.emissiveMap?1:0)*(1-char))
    flares.begin()
    for(const part of pieces){
      const {mesh}=part
      part.sample(age,mesh.position,mesh.quaternion)
      mesh.visible=!inside||mesh.position.distanceTo(eye)>part.dim.length()*.73+12
      if(age<1.6){
        const {x,y,z}=seat.copy(part.nodes[0]).applyQuaternion(mesh.quaternion).add(mesh.position)
        const power=2.6*exp(-3.5*age)
        flares.flare(x,y,z,0,1,0,part.dim.length()*.58,hot,power)
      }
    }
    state.shadow()
    for(const fire of flames)fire(age)
    let flashes=0
    for(const {time,point,speed,normal} of events){
      const u=age-time
      if(u<0||u>.8)continue
      if(flashes++>=25)break
      const power=min(1,speed/12)*(1-u/.8)**2
      const {x,y,z}=point
      flares.flare(x,y,z,normal.x,normal.y,normal.z,min(17,1.2*speed),hot,power*2.31)
      for(let i=0;i<10;i++){
        const angle=i*2.39+time*56,reach=min(41,8+speed)*(.67+.33*sin(i*13))
        const v=u*reach,l=max(0,u-.038)*reach
        const dx=cos(angle)+normal.x,dy=.12+.26*Math.abs(sin(i))+normal.y*.21,dz=sin(angle)+normal.z
        flares.tube(x+v*dx,y+v*dy-4.9*u*u,z+v*dz,x+l*dx,y+l*dy-4.9*u*u,z+l*dz,
          .12,i&1?weld:hot,3.3*power,.01,3)
      }
    }
    flares.finish()
    smoke(smokePuffs,age)
  }
  return {at,root,update,dispose(){
    disposed=true
    disposeAssembly(root)
    model.userData.dispose()
  }}
}
