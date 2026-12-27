import * as T from 'three'
import {mountHull} from './fleet-model.js'

// Controls use the same berth frame as the roadside crew. X is relative
// to the centre of one desk, Y to the apron, Z to the incident origin.
export const DESK_CONTROLS=Object.freeze([
  Object.freeze({x:-.175,y:1.080,z:6.36}),
  Object.freeze({x: .175,y:1.080,z:6.36}),
])

// Use the same yaw on both shoulders. Mirroring the second console would
// reverse the labels and put the isolator under the wrong hand.
function station({base,side,operator}){
  const c=Math.cos(base.yaw),s=Math.sin(base.yaw)
  const dx=4.55*side,dz=DESK_CONTROLS[0].z
  const x=base.x+dx*c+dz*s,y=base.y??.067,z=base.z+dz*c-dx*s
  const matrix=new T.Matrix4().makeRotationY(base.yaw).setPosition(x,y,z)
  return {matrix,operator,x:x+.428*s,y:y+.804,z:z+.428*c,near:side<0?0:1,bucket:-1}
}

// Additive markings sit 2 mm over the instrument glass and keys. They
// respond to the same operator clock as the hands, including on a seek.
// A single batch covers both desks. Culled terminals do no animation work.
function readouts(parent,count){
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    blending:T.AdditiveBlending,toneMapped:false
  }),count*7)
  mesh.name='Key and scan feedback'
  mesh.frustumCulled=false
  mesh.count=0
  mesh.visible=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  parent.add(mesh)
  const cursor=new T.Matrix4(),scale=new T.Vector3(),tint=new T.Color(),pose={}
  const mint=0x73ffea,amber=0xffc078
  function patch(site,x,y,w,h,colour,strength,key=false){
    const z=key?-.004:.427+(y-1.364)*.243
    cursor.makeRotationX(key?-Math.PI/2-Math.atan(.253):Math.atan(.243))
    cursor.scale(scale.set(w,h,1)).setPosition(x,y,z).premultiply(site.matrix)
    mesh.setMatrixAt(mesh.count,cursor)
    mesh.setColorAt(mesh.count++,tint.setHex(colour).multiplyScalar(strength))
  }
  return {begin(){mesh.count=0},draw(site,t){
    const d=site.operator?.sample(pose,t)?.desk
    if(!d)return
    const phase=d.clock-1.64
    const u=phase/2.89-Math.floor(phase/2.89)
    const power=T.MathUtils.smoothstep(phase,-.16,.12)*(1-T.MathUtils.smoothstep(phase,8.96,9.52))
    if(!power)return
    for(let i=0;i<2;i++){
      const touch=i?d.left.press:d.right.press
      if(touch>.02)patch(site,DESK_CONTROLS[i].x,1.082,.042,.034,i?mint:amber,touch*.59,true)
    }
    if(site.near){
      // Sweep the hauler, then light the corresponding range segment.
      const x=.548-.497*u
      patch(site,x,1.357,.005,.179,mint,.83*power)
      patch(site,x+.012,1.357,.021,.174,mint,.084*power)
      patch(site,-.025-.282*u,1.293,.013,.031,amber,.95*power)
    }else{
      // Chase the chevrons along the actual centre line of the apron.
      for(let i=0;i<5;i++){
        const gain=Math.max(0,1-1.45*Math.abs(5.99*u-i-.5))
        if(gain>0)patch(site,.3,1.304+i*.0196,.041,.0056,mint,gain*power)
      }
      patch(site,.115,1.419,.012,.012,amber,power*(.5+.46*Math.cos(13*u)))
    }
  },finish(){
    mesh.visible=mesh.count>0
    if(mesh.visible)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
  }}
}

// Static poses, two close-up draws for the entire apron and a shared
// distance silhouette. Only upload matrices when a visibility set changes.
export function createRoadConsoles(parent,placements,wake){
  const sites=placements.map(station),batches=[]
  const group=new T.Group()
  group.name='Shoulder consoles'
  parent.add(group)
  let lights
  const ready=mountHull(group,'road-console',model=>{
    model.removeFromParent()
    for(const name of ['Diagnostic','Scanner','Distant']){
      const src=model.getObjectByName(name)
      const mesh=new T.InstancedMesh(src.geometry,src.material,sites.length)
      mesh.name='Roadside · '+name
      mesh.count=0
      mesh.frustumCulled=false
      mesh.visible=false
      batches.push(mesh)
      group.add(mesh)
    }
    if(sites.some(p=>p.operator))lights=readouts(group,sites.length)
    update()
    wake?.()
  })
  function update(eye,t){
    if(!batches.length)return
    let change=false
    lights?.begin()
    for(const p of sites){
      const px=eye?eye.sample(p.x,p.y,p.z,1.265):Infinity
      const bucket=px<.65?-1:px<27?2:p.near
      if(px>72&&t!=null)lights?.draw(p,t)
      if(bucket===p.bucket)continue
      change=true
      p.bucket=bucket
    }
    lights?.finish()
    if(!change)return
    for(const mesh of batches)mesh.count=0
    for(const p of sites)if(p.bucket!==-1){
      const mesh=batches[p.bucket]
      mesh.setMatrixAt(mesh.count++,p.matrix)
    }
    for(const mesh of batches){
      mesh.visible=!!mesh.count
      if(mesh.visible)mesh.instanceMatrix.needsUpdate=true
    }
  }
  return {ready,update}
}
