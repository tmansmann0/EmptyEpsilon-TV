import * as T from 'three'

// Each moving part leaves Blender in its own joint space. Retain the
// authored pivots and issue a single rigidly weighted draw per mechanism.
// The static shell and the lamps use ordinary, fleet-shared geometries.
const batches=new WeakMap()

function streams(parts) {
  const key=parts[0].geometry
  if(batches.has(key))return batches.get(key)
  let vertices=0,indices=0
  for(const {geometry} of parts){
    vertices+=geometry.attributes.position.count
    indices+=geometry.index.count
  }
  const index=vertices<65535?new Uint16Array(indices):new Uint32Array(indices)
  const position=new Float32Array(vertices*3),normal=new Float32Array(vertices*3)
  const uv=new Float32Array(vertices*2),skinIndex=new Uint8Array(vertices*4)
  const skinWeight=new Uint8Array(vertices*4)
  let v=0,k=0
  for(const [id,{geometry:g}] of parts.entries()){
    const a=g.attributes
    position.set(a.position.array,3*v)
    normal.set(a.normal.array,3*v)
    uv.set(a.uv.array,2*v)
    for(const i of g.index.array)index[k++]=i+v
    const end=v+a.position.count
    for(;v<end;v++){
      skinIndex[4*v]=id
      skinWeight[4*v]=255
    }
  }
  const data={position,normal,uv,skinIndex,skinWeight,index}
  batches.set(key,data)
  return data
}

export function rig(model,ids,min,max) {
  const parts=ids.map(id=>model.getObjectByName(id))
  const data=streams(parts)
  // The buffers are immutable across berths. Own each three.js geometry
  // and palette separately, so retiring one pad cannot evict another.
  const geometry=new T.BufferGeometry()
  for(const [key,size] of [['position',3],['normal',3],['uv',2],['skinIndex',4],['skinWeight',4]])
    geometry.setAttribute(key,new T.BufferAttribute(data[key],size,key==='skinWeight'))
  geometry.setIndex(new T.BufferAttribute(data.index,1))
  const skin=new T.SkinnedMesh(geometry,parts[0].material)
  skin.name='Handling equipment'
  const bones=parts.map(mesh=>{
    const joint=new T.Bone()
    joint.name=mesh.name
    joint.position.copy(mesh.position)
    joint.quaternion.copy(mesh.quaternion)
    joint.scale.copy(mesh.scale)
    // Keep original collision triangles available for per-link bounds.
    joint.geometry=mesh.geometry
    mesh.removeFromParent()
    model.add(joint)
    return joint
  })
  const skeleton=new T.Skeleton(bones,bones.map(()=>new T.Matrix4()))
  skin.bind(skeleton,new T.Matrix4())
  skin.boundingBox=new T.Box3(new T.Vector3(...min),new T.Vector3(...max))
  skin.boundingSphere=skin.boundingBox.getBoundingSphere(new T.Sphere())
  geometry.addEventListener('dispose',()=>skeleton.dispose())
  model.add(skin)
}
