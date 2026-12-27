// Clip real triangles at each cell edge before measuring. Testing just
// vertices omits long fuselage spans with only two modelling stations.
// Source axes are X right, Y up, Z aft. Output is in decimetres.
function clip(poly,axis,edge,sign){
  const out=[]
  let a=poly.at(-1)
  for(const b of poly){
    const inside=(b[axis]-edge)*sign>=0
    if(inside!==((a[axis]-edge)*sign>=0)){
      const fraction=(edge-a[axis])/(b[axis]-a[axis])
      out.push(a.map((v,i)=>v+(b[i]-v)*fraction))
    }
    if(inside)out.push(b)
    a=b
  }
  return out
}

export function volumes(geometry,unit=100){
  const pos=geometry.attributes.position,indices=geometry.index
  const count=indices?.count??pos.count
  const {min:lo,max:hi}=geometry.boundingBox
  const cells=new Map()
  const columns=7,rows=10
  const dx=(hi.x-lo.x)/columns,dz=(hi.z-lo.z)/rows
  if(!dx||!dz)return []
  const span=(min,max,origin,size,limit)=>[
    Math.max(0,Math.min(limit-1,Math.floor((min-origin)/size))),
    Math.max(0,Math.min(limit-1,Math.floor((max-origin)/size))),
  ]
  for(let i=0;i+2<count;i+=3){
    const tri=[i,i+1,i+2].map(n=>{
      const j=indices?indices.getX(n):n
      return [pos.getX(j),pos.getY(j),pos.getZ(j)]
    })
    const xx=tri.map(v=>v[0]),zz=tri.map(v=>v[2])
    const [left,right]=span(Math.min(...xx),Math.max(...xx),lo.x,dx,columns)
    const [front,back]=span(Math.min(...zz),Math.max(...zz),lo.z,dz,rows)
    for(let x=left;x<=right;x++)for(let z=front;z<=back;z++){
      let poly=tri
      if(left!==right)poly=clip(clip(poly,0,lo.x+x*dx,1),0,lo.x+(x+1)*dx,-1)
      if(front!==back)poly=clip(clip(poly,2,lo.z+z*dz,1),2,lo.z+(z+1)*dz,-1)
      if(!poly.length)continue
      const id=columns*z+x
      if(!cells.has(id))cells.set(id,[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity])
      const limits=cells.get(id)
      for(const p of poly)for(let j=0;j<3;j++){
        limits[j]=Math.min(limits[j],p[j])
        limits[3+j]=Math.max(limits[3+j],p[j])
      }
    }
  }
  const out=[]
  for(const [,values] of [...cells].sort((a,b)=>a[0]-b[0])){
    const bounds=values.map((v,i)=>i<3?Math.floor(v*unit*10):Math.ceil(v*unit*10))
    if([0,1,2].filter(i=>bounds[3+i]-bounds[i]<1).length>=2)continue
    out.push(bounds)
  }
  return out
}
