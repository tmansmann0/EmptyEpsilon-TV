import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// The Blender pieces already have their own local origins and a common
// atlas. Bind each vertex to a single mechanical joint without modifying the
// loader's cached geometries, normals or UVs. One opaque draw per assembly.
export function rigidHull(model,skeleton,name,panels,radius) {
  const paint=model.getObjectByName(panels[0][0]).material.clone()
  paint.vertexColors=true
  const groups=[]
  for(const [label,bone,tint] of panels) {
    const part=model.getObjectByName(label)
    const source=part.geometry
    const group=new T.BufferGeometry()
    group.setIndex(source.index)
    for(const name of ['position','normal','uv'])group.setAttribute(name,source.attributes[name])
    const n=source.attributes.position.count
    const ids=new Uint16Array(n*4),weights=new Uint8Array(n*4)
    const colors=new Float32Array(n*3).fill(1)
    for(let i=0;i<n;i++) {
      ids[i*4]=bone.slot
      weights[i*4]=255
      if(tint)colors.set(tint.rgb,i*3)
    }
    group.setAttribute('color',new T.BufferAttribute(colors,3))
    group.setAttribute('skinIndex',new T.BufferAttribute(ids,4))
    group.setAttribute('skinWeight',new T.BufferAttribute(weights,4,true))
    groups.push(group)
    part.removeFromParent()
  }
  const hull=new T.SkinnedMesh(mergeGeometries(groups),paint)
  hull.name=name
  hull.bind(skeleton,new T.Matrix4())
  hull.boundingSphere=new T.Sphere(new T.Vector3(0,2.6,0),radius)
  model.add(hull)
}
