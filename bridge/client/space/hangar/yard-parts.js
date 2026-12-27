import * as T from 'three'
import {preparePaint} from '../paint-upload.js'

// Combine just the rigs that cover enough screen pixels for their joints
// to move. One stream for the painted mechanisms, a second for the belts.
// A berth with 120 scheduled couriers usually has only one or two close
// enough to need this storage. Grow to the visible high-water mark.
export function movingParts(root,name,paint) {
  const material=paint.clone()
  preparePaint(material)
  material.vertexColors=true
  const mesh=new T.Mesh(new T.BufferGeometry(),material)
  mesh.name=name
  mesh.frustumCulled=false
  mesh.visible=false
  root.add(mesh)
  const stride=11
  let stream,index,vertices=0,indices=0
  function grow(v,k) {
    const data=new Float32Array(T.MathUtils.ceilPowerOfTwo(v)*stride)
    const refs=new Uint32Array(T.MathUtils.ceilPowerOfTwo(k))
    if(stream) {
      data.set(stream.array.subarray(0,vertices*stride))
      refs.set(index.array.subarray(0,indices))
    }
    stream=new T.InterleavedBuffer(data,stride).setUsage(T.DynamicDrawUsage)
    index=new T.BufferAttribute(refs,1).setUsage(T.DynamicDrawUsage)
    const g=new T.BufferGeometry()
    g.setIndex(index)
    g.setAttribute('position',new T.InterleavedBufferAttribute(stream,3,0))
    g.setAttribute('normal',new T.InterleavedBufferAttribute(stream,3,3))
    g.setAttribute('uv',new T.InterleavedBufferAttribute(stream,2,6))
    g.setAttribute('color',new T.InterleavedBufferAttribute(stream,3,8))
    mesh.geometry.dispose()
    mesh.geometry=g
  }
  function add(parts,light,travel) {
    let v=vertices,k=indices
    for(const part of parts) {
      v+=part.geometry.attributes.position.count
      k+=part.geometry.index.count
    }
    if(!stream||v>stream.count||k>index.count)grow(v,k)
    const data=stream.array,refs=index.array
    let target=vertices*stride
    for(let i=0;i<parts.length;i++) {
      const part=parts[i],g=part.geometry,m=part.matrixWorld.elements
      const pos=g.attributes.position.array,n=g.attributes.normal.array,uv=g.attributes.uv.array
      const source=g.index.array,offset=travel?.[i]??0
      for(let j=0;j<source.length;j++)refs[indices++]=vertices+source[j]
      // Rigid transforms only, so the same basis rotates the normals.
      // Apply each track's V offset to both its colour and normal map.
      for(let p=0,t=0;p<pos.length;p+=3,t+=2) {
        const x=pos[p],y=pos[p+1],z=pos[p+2],a=n[p],b=n[p+1],c=n[p+2]
        data[target++]=m[0]*x+m[4]*y+m[8]*z+m[12]
        data[target++]=m[1]*x+m[5]*y+m[9]*z+m[13]
        data[target++]=m[2]*x+m[6]*y+m[10]*z+m[14]
        data[target++]=m[0]*a+m[4]*b+m[8]*c
        data[target++]=m[1]*a+m[5]*b+m[9]*c
        data[target++]=m[2]*a+m[6]*b+m[10]*c
        data[target++]=uv[t]
        data[target++]=uv[t+1]+offset
        data[target++]=light
        data[target++]=light
        data[target++]=light
      }
      vertices+=g.attributes.position.count
    }
  }
  function upload(attribute,count) {
    attribute.clearUpdateRanges()
    attribute.addUpdateRange(0,count)
    attribute.needsUpdate=true
  }
  return {
    add,
    begin(){vertices=indices=0},
    finish(){
      mesh.visible=indices>0
      mesh.geometry.setDrawRange(0,indices)
      if(!indices)return
      upload(stream,vertices*stride)
      upload(index,indices)
    },
    dispose(){
      mesh.removeFromParent()
      mesh.geometry.dispose()
      material.dispose()
    },
  }
}
