import * as T from 'three'

// PlanetMeshGenerator in src/systems/planet.cpp subdivides an octahedron
// on the unit sphere. Native Z is vertical, and the bridge's zero heading
// lies a quarter turn from the original zero rotation. Keep longitude 0
// and 1 separate at the seam, including their duplicated pole vertices.
export function planetMesh(level) {
  const count=24*4**level
  const xyz=new Float32Array(3*count),uv=new Float32Array(2*count)
  let n=0
  function vertex(v,hint) {
    v.toArray(xyz,3*n)
    // Longitude at a pole is undefined. Use this triangle's meridian so
    // its top row samples the local texture instead of streaking to zero.
    let u=Math.abs(v.y)===1?hint:Math.atan2(-v.z,v.x)/(2*Math.PI)
    if(u<0)u+=1
    if(Math.abs(u-hint)>.5)u+=1
    uv[2*n]=u
    uv[2*n+1]=.5+Math.asin(v.y)/Math.PI
    n++
  }
  function face(a,b,c,u,v,w,remaining) {
    if(!remaining) {
      vertex(a,u)
      vertex(b,v)
      vertex(c,w)
      return
    }
    const ab=a.clone().add(b).normalize(),bc=b.clone().add(c).normalize(),ac=a.clone().add(c).normalize()
    const i=(u+v)/2,j=(v+w)/2,k=(u+w)/2
    face(a,ab,ac,u,i,k,remaining-1)
    face(ab,b,bc,i,v,j,remaining-1)
    face(ab,bc,ac,i,j,k,remaining-1)
    face(c,ac,bc,w,k,j,remaining-1)
  }
  const north=new T.Vector3(0,1,0),south=new T.Vector3(0,-1,0)
  const ring=[new T.Vector3(1,0,0),new T.Vector3(0,0,-1),new T.Vector3(-1,0,0),new T.Vector3(0,0,1)]
  for(let i=0;i<4;i++) {
    const a=ring[i],b=ring[(i+1)%4]
    face(north,a,b,(i+.5)/4,i/4,(i+1)/4,level)
    face(south,b,a,(i+.5)/4,(i+1)/4,i/4,level)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(xyz,3))
  geometry.setAttribute('normal',new T.BufferAttribute(xyz,3))
  geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
  geometry.boundingSphere=new T.Sphere(new T.Vector3(),1)
  return geometry
}

let close,near,far,refs=0
export function planetLayers() {
  refs++
  const layers=[]
  const coarse=far??=planetMesh(3)
  return {
    layer(material,size) {
      const mesh=new T.Mesh(coarse,material)
      mesh.scale.setScalar(size)
      layers.push(mesh)
      return mesh
    },
    detail(radius,distanceSquared) {
      const geometry=radius*radius*100<distanceSquared?coarse:
        radius*radius*16>distanceSquared?(close??=planetMesh(5)):(near??=planetMesh(4))
      for(const layer of layers)layer.geometry=geometry
    },
    dispose() {
      if(--refs)return
      close?.dispose()
      near?.dispose()
      far?.dispose()
      close=near=far=null
    }
  }
}
