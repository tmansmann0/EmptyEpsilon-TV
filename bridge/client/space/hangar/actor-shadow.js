import * as T from 'three'
import {syncSkins} from './pose-sync.js'

// The skinned pose is already sampled for the camera. Use its joint centres
// as a small articulated occluder. All strokes use the existing contact batch.
// This avoids skinning a second set of vertices or allocating a shadow map.
const {min,max,abs,hypot,atan2}=Math
const {smoothstep}=T.MathUtils

// The apron has a pure control skeleton alongside its two (sometimes
// three) skinned meshes. Three normally walks all the joints again twice:
// once for world transforms and again looking for renderable children.
// Shadows already need those exact world-space joints before either pass.
// Pier actors can have parcels parented to the palm, so leave their
// hierarchy traversable. A change of parent space always invalidates reuse.
function apronPose(root) {
  const bones=root.children.filter(o=>o.isBone)
  if(!bones.length)return
  for(const base of bones) {
    let controls=true
    base.traverse(o=>{if(!o.isBone)controls=false})
    if(!controls)return
  }
  const parent=new T.Matrix4()
  for(const base of bones) {
    base.visible=false
    const update=base.updateMatrixWorld
    base.updateMatrixWorld=function(force){
      if(root.visible && (!this.sampled || !parent.equals(root.matrixWorld)))update.call(this,force)
      this.sampled=false
    }
  }
  return ()=>{
    root.updateWorldMatrix(true,false)
    parent.copy(root.matrixWorld)
    for(const base of bones){
      base.updateWorldMatrix(false,true)
      base.sampled=true
    }
  }
}

// Match the support points in the deck rig's stride and transition solvers.
// A Skandar has both a control skeleton and a taller, bound boot assembly.
// Work in the latter's bind axes and let the joint scale size the shoe.
function sole(bone,species) {
  const sk=species==='skandar' && !!bone.bindRotation
  const heel=new T.Vector3(0,sk ? -.152 : -.087,sk ? -.058 : -.0914)
  const toe=new T.Vector3(0,heel.y,sk ? .178 : .1834)
  let tip
  if(sk) {
    const undo=bone.bindRotation.clone().invert()
    heel.applyQuaternion(undo)
    toe.applyQuaternion(undo)
    tip=new T.Vector3(0,-.146,.19).applyQuaternion(undo)
  } else if(species==='kraylor'||species==='exuari') {
    // The three articulated spurs stop just beyond the rounded sole.
    // Match saurianBoots in local bone space, before Exuari's .9 scale.
    heel.z=-.094
    toe.z=.186
    tip=new T.Vector3(0,-.06,.209)
  }
  return {bone,heel,toe,tip}
}

const soleFrame=new T.Matrix4(),back=new T.Vector3(),front=new T.Vector3(),edge=new T.Vector3()
function contact(marks,foot,inverse,base,scale) {
  soleFrame.multiplyMatrices(inverse,foot.bone.matrixWorld)
  back.copy(foot.heel).applyMatrix4(soleFrame)
  front.copy(foot.toe).applyMatrix4(soleFrame)
  if(foot.tip){
    edge.copy(foot.tip).applyMatrix4(soleFrame)
    front.lerp(edge,smoothstep(front.y-edge.y,0,.006*scale))
  }
  // This is the tight contact occlusion only. With the rolling stride
  // the sole clears by a few centimetres. The broad leg shadow below
  // still carries the silhouette after that contact has broken.
  const heel=1-smoothstep(back.y-base,.007*scale,.076*scale)
  const toe=1-smoothstep(front.y-base,.007*scale,.076*scale)
  const weight=max(heel,toe)
  if(!weight)return
  // One patch per boot. Tilt it with the foot and contract towards the
  // supporting end as the heel rises or the toes swing clear.
  const dx=front.x-back.x,dz=front.z-back.z
  const roll=(toe-heel)/weight,mid=.5+.39*roll
  const depth=hypot(dx,dz)*(1-.68*abs(roll))+.067*scale
  // Spread the same occlusion over a wider penumbra as the sole lifts.
  // Otherwise a raised toe leaves a hard dot detached from the boot.
  const width=.21*scale*foot.bone.scale.x
  const spread=2.18*max(0,min(back.y,front.y)-base-.004*scale)
  const opacity=.94*weight*(width*depth)/((width+spread)*(depth+spread))
  marks.stamp('shoe',back.x+dx*mid,base+.026,back.z+dz*mid,atan2(dx,dz),
    width+spread,depth+spread,opacity)
}

// The parent of a pier actor is posed before casting its shadow. Avoid a
// second descent into that unchanged armature during renderer traversal.
function pierPose(root,body){
  const last=new T.Matrix4(),update=body.updateMatrixWorld
  let fresh=false
  body.updateMatrixWorld=function(force){
    if(this.visible&&(!fresh||!last.equals(root.matrixWorld)))update.call(this,force)
    fresh=false
  }
  return ()=>{
    // SkinnedMesh.updateMatrixWorld also refreshes the inverse bind
    // matrix. updateWorldMatrix(..., true) alone bypasses that override.
    root.updateWorldMatrix(true,false)
    update.call(body,true)
    last.copy(root.matrixWorld)
    fresh=true
  }
}
export function actorShadow(root,body) {
  const pose=root===body?apronPose(root):body.parent===root?pierPose(root,body):null
  const hive=root.userData.species==='ktlitan'
  const ghost=root.userData.form==='floating'
  const bones=new Map(),poses=new Map(),parts=[],feet=[]
  body.traverse(o=>{
    syncSkins(o)
    if(o.isBone&&(!bones.has(o.name)||o.bindRotation))bones.set(o.name,o)
  })
  function joint(name) {
    if(!bones.has(name))return
    if(!poses.has(name))poses.set(name,{bone:bones.get(name),p:new T.Vector3(),x:0,z:0})
    return poses.get(name)
  }
  function link(a,b,width,strength) {
    const start=joint(a),end=joint(b)
    if(start&&end)parts.push({start,end,width,strength})
  }
  for(const name of bones.keys()){
    if(name.startsWith('Foot.')){
      const side=name.slice(4)
      feet.push(sole(bones.get(name),root.userData.species))
      link(name,'Shin'+side,.185,.63)
      link('Shin'+side,'Thigh'+side,.238,.44)
    }
    if(name.startsWith('Tarsus ')){
      const side=name.slice(6)
      feet.push(joint(name))
      link(name,'Tibia'+side,.088,.48)
      link('Tibia'+side,'Femur'+side,.118,.27)
    }
    if(name.startsWith('Arm.'))link(name,'Hand'+name.slice(3),.14,.26)
  }
  if(!ghost)link('Pelvis','Thorax',hive?.63:.48,.61)
  link('Thorax','Head',ghost?.49:.32,.41)

  return (marks,inverse,lamp,wall)=>{
    // A floor stamp anchored at the hips would float at bed height.
    if(root.userData.onCarrier)return
    const {x,y,z}=root.position,a=root.rotation.y
    const base=ghost&&y<.5?0:y
    const scale=root.userData.stature??1
    const w=scale*(hive?1.32:ghost?.88:.94)
    marks.stamp('pool',x+.077,base+.029,z-.035,a,w,hive?w*1.46:w,ghost?.4:.62)
    if(!feet.length&&!parts.length)return
    if(pose)pose()
    else root.updateWorldMatrix(true,true)
    // A broad overhead key normally casts short shadows. At the food
    // counter, the row of pendants casts out across the aisle. A flare
    // in an engine bay throws the mechanic's shadow away from the panel.
    let dx=.26,dz=-.17,power=.31
    if(wall&&base<.2) {
      const hot=(1-smoothstep(Math.abs(x-6.036),3.19,4.45))*(1-smoothstep(Math.abs(z+8.61),1.7,4.12))
      dx+=hot*((x-6.036)*.117-.26)
      dz+=hot*((z+8.68)*.437+.17)
      power+=.31*hot
    }
    if(lamp?.intensity>0&&base<.2){
      const u=x-lamp.position.x,v=z-lamp.position.z,d=hypot(u,v)
      const hot=min(1,lamp.intensity*38)*(1-smoothstep(d,1.7,6.85))
      dx+=hot*(u*.57-dx)
      dz+=hot*(v*.57-dz)
      power+=.54*hot
    }
    for(const j of poses.values()){
      j.p.setFromMatrixPosition(j.bone.matrixWorld).applyMatrix4(inverse)
      const h=max(0,j.p.y-base)
      j.x=j.p.x+dx*h
      j.z=j.p.z+dz*h
    }
    for(const foot of feet){
      if(!hive)contact(marks,foot,inverse,base,scale)
      else {
        const weight=1-smoothstep(foot.p.y-base,.087*scale,.32*scale)
        if(weight)marks.stamp('shoe',foot.p.x,base+.026,foot.p.z,a,.149*scale,.153*scale,weight*.94)
      }
    }
    // Softer and more diffuse as the limb rises away from the surface.
    if(base>.5)return
    for(const {start,end,width,strength} of parts){
      const u=end.x-start.x,v=end.z-start.z,length=hypot(u,v)
      const h=max(0,(start.p.y+end.p.y)*.5-base)
      const radius=width*scale+.19*h
      const opacity=power*strength*min(1,.17+1.71*length/radius)
      if(opacity<.04)continue
      marks.stamp(h<.35?'shoe':'pool',start.x+.5*u,base+.028,start.z+.5*v,
        atan2(u,v),radius,length*1.17+radius*.88,opacity)
    }
  }
}
