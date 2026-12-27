import * as T from 'three'

// Convex projection of each tumbling section onto the apron. Each gets a
// contact core and a soft perimeter in a single dynamic triangle batch.
export function fractureShadow(parent,pieces,floor){
  const capacity=pieces.reduce((n,p)=>n+2*p.nodes.length+1,0)
  const pos=new T.BufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage)
  const color=new T.BufferAttribute(new Float32Array(capacity*4).fill(1),4).setUsage(T.DynamicDrawUsage)
  const idx=new T.BufferAttribute(new Uint16Array(capacity*5),1).setUsage(T.DynamicDrawUsage)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',pos)
  geometry.setAttribute('color',color)
  geometry.setIndex(idx)
  const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({
    transparent:true,depthWrite:false,color:0x020711,vertexColors:true,side:T.DoubleSide,
    forceSinglePass:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}))
  mesh.name='Debris · contact'
  mesh.frustumCulled=false
  mesh.renderOrder=-2
  parent.add(mesh)
  const all=pieces.map(part=>({part,points:part.nodes.map(()=>new T.Vector3())}))
  const hull=[]
  let count,index
  function add(p,low){
    while(hull.length>=low+2){
      const a=hull[hull.length-2],b=hull[hull.length-1]
      if((b.x-a.x)*(p.z-a.z)>(b.z-a.z)*(p.x-a.x))break
      hull.pop()
    }
    hull.push(p)
  }
  function vertex(x,z,a){
    pos.setXYZ(count,x,floor+.039,z)
    color.setW(count++,a)
  }
  function tri(a,b,c){
    idx.setX(index++,a)
    idx.setX(index++,b)
    idx.setX(index++,c)
  }
  return ()=>{
    count=index=0
    for(const {part,points} of all){
      let low=Infinity
      for(let i=0;i<points.length;i++){
        const p=points[i].copy(part.nodes[i]).applyQuaternion(part.mesh.quaternion).add(part.mesh.position)
        low=Math.min(low,p.y-floor)
      }
      points.sort((a,b)=>a.x-b.x||a.z-b.z)
      hull.length=0
      for(const p of points)add(p,0)
      const n=hull.length-1
      for(let i=points.length-2;i>=0;i--)add(points[i],n)
      hull.pop()
      if(hull.length<3)continue
      const softness=Math.max(0,low)/Math.max(1,part.dim.length())
      const opacity=.61/(1+softness*2.7)
      if(opacity<.042)continue
      let x=0,z=0
      for(const p of hull){x+=p.x;z+=p.z}
      x/=hull.length
      z/=hull.length
      const first=count
      vertex(x,z,opacity)
      const outer=1.19+Math.min(.42,softness)
      for(let i=0;i<hull.length;i++){
        const p=hull[i],dx=p.x-x,dz=p.z-z
        const a=count,b=first+1+((i+1)%hull.length)*2
        vertex(x+.81*dx,z+.81*dz,opacity*.86)
        vertex(x+outer*dx,z+outer*dz,0)
        tri(first,a,b)
        tri(a,a+1,b)
        tri(b,a+1,b+1)
      }
    }
    geometry.setDrawRange(0,index)
    mesh.visible=index>0
    for(const attr of [pos,color,idx])attr.needsUpdate=true
  }
}
