import {BufferGeometry,BufferAttribute,DynamicDrawUsage,Vector3 as V,Matrix4} from 'three'

// Fire on an open apron is seen from any azimuth. Slice the same local
// density field back-to-front for this eye. Fixed intersecting sheets
// expose bright stripes when a replay camera looks along one of them.
// Each plane clips the physical noise bounds to a 3–6 vertex polygon.
export function flameVolume(){
  const corners=[],edges=[]
  const capacity=64
  const g=new BufferGeometry()
  const points=new BufferAttribute(new Float32Array(capacity*6*3),3)
  points.setUsage(DynamicDrawUsage)
  g.setAttribute('position',points)
  const indices=[]
  for(let i=0;i<capacity*6;i+=6){
    for(let j=1;j<=4;j++)indices.push(i,i+j,i+j+1)
  }
  g.setIndex(indices)
  for(let i=0;i<8;i++){
    corners.push(new V(i&1?5.51:-2.03,i&2?6.5:0,i&4?2.59:-1.58))
    for(const j of [1,2,4])if(i&j)edges.push([i-j,i])
  }
  const depth=new Float64Array(8)
  const poly=Array.from({length:12},()=>new V())
  const order=[]
  const a=new V(),b=new V(),p=new V(),n=new V(),prior=new V()
  const matrix=new Matrix4()
  function face(mesh,camera){
    const m=matrix.multiplyMatrices(camera.matrixWorldInverse,mesh.matrixWorld).elements
    n.set(m[2],m[6],m[10]).normalize()
    if(n.distanceToSquared(prior)<1e-12)return
    prior.copy(n)
    a.set(0,1,0)
    if(Math.abs(n.y)>.94)a.set(1,0,0)
    b.crossVectors(n,a).normalize()
    a.crossVectors(b,n)
    let low=Infinity,high=-Infinity
    for(let i=0;i<8;i++){
      const d=depth[i]=corners[i].dot(n)
      low=Math.min(d,low)
      high=Math.max(d,high)
    }
    const total=Math.min(capacity,Math.ceil((high-low)/.172))
    let offset=0
    for(let i=0;i<total;i++){
      const h=low+(high-low)*((i+.5)/total)
      p.set(0,0,0)
      order.length=0
      for(const [j,k] of edges){
        if((depth[j]>h)===(depth[k]>h))continue
        const v=poly[order.length].lerpVectors(corners[j],corners[k],(h-depth[j])/(depth[k]-depth[j]))
        p.add(v)
        order.push(v)
      }
      p.multiplyScalar(1/order.length)
      for(const v of order)v.bearing=Math.atan2(v.dot(b)-p.dot(b),v.dot(a)-p.dot(a))
      order.sort((l,r)=>l.bearing-r.bearing)
      for(let j=0;j<6;j++){
        const v=order[Math.min(j,order.length-1)]
        points.setXYZ(offset++,v.x,v.y,v.z)
      }
    }
    g.setDrawRange(0,total*12)
    points.clearUpdateRanges()
    points.addUpdateRange(0,offset*3)
    points.needsUpdate=true
  }
  return {geometry:g,face}
}
