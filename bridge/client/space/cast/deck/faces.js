import {deckPortrait} from './features.js'
import * as T from 'three'
import {raceBy} from '../../../peoples/catalog.js'
import {neutralPose} from '../../../performance.js'
import {joint,features,finish} from '../human/model.js'
import {sculpt} from '../human/face.js'
import {hair} from '../human/hair.js'
import {features as fins} from '../osari/form.js'
import {paint} from '../osari/paint.js'
import {sculpt as shoal} from '../osari/face.js'
import {ornaments} from '../osari/fins.js'
import {hingeY,hingeZ} from '../osari/mouth.js'
import {finish as pigment,enamel} from '../aliens/mesh.js'
import {kraylor} from '../aliens/kraylor.js'
import {exuari} from '../aliens/exuari.js'
import {hive} from '../aliens/nonhuman.js'
import {speaker} from '../aliens/speaker.js'
import {machine} from '../aliens/ghost.js'
import heads from './heads.js'
import {humanHead,faceShape,humanIndices} from './human.js'
import {saurians} from './saurians.js'
import {osari} from './osari.js'

// Reuse the actual portrait sculptors, sockets and rigged eyelids. This
// temporary head is sampled at spawn. No portrait renderer or DOM
// needed. Each actor uses the hailing sculpt for the matching seed.
function sculptHead(a){
  const actor=new T.Group(),moves=[],id=a.species
  const atlas=joint(actor,'Atlas',0,({human:174,osari:177,ghost:222})[id]??171,0)
  const rig={actor,head:atlas.body,moves,animate:moves,a}
  if(id==='human'||id==='osari'){
    rig.paint=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
    if(id==='human'){
      rig.a=features(a)
      atlas.bone.scale.set(rig.a.width,rig.a.height,1)
      rig.source=new T.Texture()
      rig.cloth=finish(rig.a)
      rig.skin=finish(rig.a,null,rig.source)
      sculpt(rig)
      hair(rig)
    }else{
      rig.a=fins(a)
      rig.chin=joint(rig.head,'Jaw hinge',0,hingeY,hingeZ).body
      rig.finish=finish(rig.a)
      paint(rig,{},null)
      shoal(rig)
      ornaments(rig)
    }
  }else{
    rig.group=raceBy(id).sexes.find(s=>s.id===a.sex)
    rig.paint=enamel()
    rig.skin=pigment(null,a)
    rig.detail=enamel(({ktlitan:'chitin',arlenian:'crystal'})[id]||'cloth')
    const build={kraylor,exuari,ktlitan:hive,arlenian:speaker,ghost:machine}[id]
    build(rig)
  }
  return {bone:atlas.bone,pose(blink,expression){
    const state=Object.assign(neutralPose(),expression)
    state.blink=blink
    for(const move of moves)move(state)
    actor.updateMatrixWorld(true)
  }}
}

export function mountHailHead(r,scale,expressions){
  const {a,body:m,head:h}=r
  const {bone,pose}=sculptHead(a)
  pose(0)
  const fit=a.species==='human'?faceShape(a):null
  const parts=[],source=[],p=new T.Vector3(),c=new T.Color(),anchor=bone.getWorldPosition(new T.Vector3())
  const atlas=m.atlas=heads[a.species],{w,total}=atlas
  const white=[1-20/total,.5]
  bone.traverse(mesh=>{
    if(!mesh.isMesh)return
    // Keep the closed lip seam and cavity. Leave the hidden dental
    // arches and tongue in the higher-detail hailing actor.
    if(fit&&(mesh.name==='Tongue'||mesh.name.endsWith(' teeth'))||
       a.species==='osari'&&(mesh.name==='Maxillary arch'||mesh.name==='Lower teeth and tongue')){
      mesh.geometry.dispose()
      mesh.material.dispose()
      return
    }
    const g=mesh.geometry,{position,color,plate,uv}=g.attributes
    const mat=mesh.material,u=mat.uniforms
    const start=m.xyz.length/3,count=position.count
    parts.push({name:mesh.name,start,count})
    source.push(mesh)
    for(let i=0;i<count;i++){
      p.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld).sub(anchor)
      if(fit)fit(p)
      p.multiplyScalar(scale)
      c.fromBufferAttribute(color,i)
      if(mat.color)c.multiply(mat.color)
      const index=start+i
      m.uv[index]=white
      if(mesh.name==='Hair'||mesh.name==='Facial hair')m.uv[index]=null
      else if(plate&&plate.getZ(i)>0){
        m.uv[index]=[plate.getX(i)*w/total,plate.getY(i)]
        if(u.complexion)c.copy(u.complexion.value).multiplyScalar(1.15).addScalar(.23).multiplyScalar(.22+.78*plate.getZ(i))
        else c.copy(u.pigment.value).multiplyScalar(plate.getW(i)/u.normalizer.value)
      }else if(u?.kind){
        m.uv[index]=[T.MathUtils.clamp(uv.getX(i)*w,1,w-1)/total,uv.getY(i)]
      }
      m.vertex(h,p.x,p.y,p.z,c)
    }
    if(fit&&g.index)humanIndices(m,g,mesh.name,start,count)
    else if(mesh.name.startsWith('Pearlescent iris')){
      // The equator and the rear of the globe never leave the socket.
      const q=g.index.array
      for(let k=0;k<q.length;k+=3){
        if(q[k]<28&&q[k+2]<28||q[k]>=9*28&&q[k]<13*28)continue
        m.faces.push(start+q[k],start+q[k+1],start+q[k+2])
      }
    }else if(g.index)for(const i of g.index.array)m.faces.push(start+i)
    else for(let i=0;i<count;i++)m.faces.push(start+i)
  })
  // Capture in the head's local frame, before mounting moving parts on
  // their own joints. The optional tracks only sample affected regions.
  function sample(blink,track,state,regions){
    pose(blink,state)
    bone.getWorldPosition(anchor)
    for(let k=0;k<source.length;k++){
      if(regions&&!regions.includes(parts[k].name))continue
      const mesh=source[k],position=mesh.geometry.attributes.position
      for(let i=0;i<position.count;i++){
        const j=parts[k].start+i
        p.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld).sub(anchor)
        if(fit)fit(p)
        p.multiplyScalar(scale)
        p.x-=m.xyz[3*j];p.y-=m.xyz[3*j+1];p.z-=m.xyz[3*j+2]
        if(p.lengthSq()>1e-14)track.push([j,p.x,p.y,p.z])
      }
    }
  }
  if(expressions){
    m.faceKeys??={}
    for(const [name,[state,regions]] of Object.entries(expressions)){
      const track=m.faceKeys[name]=[]
      sample(0,track,state,regions)
    }
  }
  sample(1,m.blink)
  for(const mesh of source){
    mesh.geometry.dispose()
    mesh.material.dispose()
  }
  return parts
}

export function likeness(r){
  const {a}=r
  const parts=mountHailHead(r,({human:.000992,osari:.00106,kraylor:.00112,exuari:.00112})[a.species])
  if(a.species==='human')humanHead(r,parts)
  if(a.species==='osari')osari(r,parts)
  if(a.species==='human'||a.species==='osari')deckPortrait(r,parts)
  if(r.kr||r.ex)saurians(r,parts)
}
