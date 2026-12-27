import * as T from 'three'
import { clamp } from './choreography.js'
import { syncSkins } from './pose-sync.js'

// The Blender artist gives each solid a hinge number. This is rigid
// weighting: every bolt on a leg shares its pivot, including the sole.
// One palette moves the legs, hatches and boarding step in one draw.
export function articulatedGear(gear){
  const {parts}=gear.userData
  const ids=gear.geometry.getAttribute('_hinge')
  if(!parts?.length||!ids)return null
  const geometry=gear.geometry.clone()
  geometry.deleteAttribute('_hinge')
  const indices=new Uint8Array(ids.count*4),weights=new Uint8Array(ids.count*4)
  const root=new T.Bone()
  root.name='Fixed bracket'
  const bones=[root]
  const number=new Map([[0,0]])
  const vec=a=>new T.Vector3().fromArray(a)
  const links=parts.map(part=>{
    const bone=new T.Bone()
    bone.name=part.name
    number.set(part.id,bones.length)
    bones.push(bone)
    root.add(bone)
    const {radians=0,start=0,end=1}=part
    const axis=vec(part.axis).normalize(),pivot=vec(part.pivot),travel=vec(part.travel)
    const hatch=/^(lift|mandible)/.test(part.name)
    return (gear,lift)=>{
      const u=clamp(((hatch?lift:gear)-start)/(end-start))
      bone.quaternion.setFromAxisAngle(axis,u*radians)
      bone.position.copy(pivot).negate().applyQuaternion(bone.quaternion).add(pivot).addScaledVector(travel,u)
    }
  })
  for(let i=0;i<ids.count;i++){
    const id=number.get(ids.getX(i))
    if(id===undefined)throw Error(gear.name+' has an unassigned landing gear component')
    indices[i*4]=id
    weights[i*4]=255
  }
  // WebGPU and WebGL both read the original four byte indices.
  geometry.setAttribute('skinIndex',new T.InterleavedBufferAttribute(new T.InterleavedBuffer(indices,4),4,0))
  geometry.setAttribute('skinWeight',new T.BufferAttribute(weights,4,true))
  const mesh=new T.SkinnedMesh(geometry,gear.material)
  mesh.name=gear.name+' · articulated'
  mesh.add(root)
  mesh.bind(new T.Skeleton(bones,bones.map(()=>new T.Matrix4())),new T.Matrix4())
  mesh.frustumCulled=false
  syncSkins(mesh)
  geometry.addEventListener('dispose',()=>mesh.skeleton.dispose())
  return {mesh,update(gear,lift){
    for(const set of links)set(gear,lift)
  }}
}
