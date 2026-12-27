import * as T from 'three'

const {cos,sin,PI}=Math
const tau=PI*2

// One indexed strip per ring or tube, batched across a service scene.
// Opaque fittings and translucent light need separate depth policies. The
// geometry is allocated once and only the written ranges are uploaded.
export function signals(parent,name,glowing,capacity=glowing?448:320){
  const geometry=new T.BufferGeometry()
  const stream=()=>new T.BufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage)
  const position=stream(),color=stream()
  const index=new T.BufferAttribute(new Uint16Array(capacity*6),1).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position',position)
  geometry.setAttribute('color',color)
  geometry.setIndex(index)
  const material=new T.MeshBasicMaterial({
    vertexColors:true,side:T.DoubleSide,transparent:glowing,depthWrite:!glowing,
    blending:glowing?T.AdditiveBlending:T.NormalBlending,forceSinglePass:true,
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.name=name
  // Frustum and pixel tests are performed on the entire ship before a
  // scene is sampled. The swept data has no single static bounding sphere.
  mesh.frustumCulled=false
  mesh.visible=false
  parent.add(mesh)
  let count=0,indices=0
  const n=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3()
  function axes(x,y,z){
    n.set(x,y,z).normalize()
    if(Math.abs(n.y)<.97)u.set(n.z,0,-n.x).normalize()
    else u.set(1,0,0).cross(n).normalize()
    v.crossVectors(n,u)
  }
  function point(x,y,z,c,power){
    position.setXYZ(count,x,y,z)
    color.setXYZ(count++,c.r*power,c.g*power,c.b*power)
  }
  function tri(a,b,c){
    index.array[indices++]=a
    index.array[indices++]=b
    index.array[indices++]=c
  }
  function join(start,i,segments){
    const a=start+2*i,b=start+((i+1)%segments)*2
    tri(a,a+1,b)
    tri(a+1,b+1,b)
  }
  function tube(x,y,z,x1,y1,z1,r,c,intensity=1,r1=r,segments=4){
    if(r<=0||intensity<=.001)return
    axes(x1-x,y1-y,z1-z)
    const start=count
    for(let i=0;i<segments;i++){
      const a=tau*i/segments,h=cos(a),k=sin(a)
      const dx=u.x*h+v.x*k,dy=u.y*h+v.y*k,dz=u.z*h+v.z*k
      const light=glowing?intensity:intensity*(.733+.26*dy+.14*dx)
      point(x+r*dx,y+r*dy,z+r*dz,c,light)
      point(x1+r1*dx,y1+r1*dy,z1+r1*dz,c,light)
      join(start,i,segments)
    }
  }
  // Soft axial falloff in a single draw with the sparks. Crossed strips
  // avoid the hard edge of a cone when an exhaust is seen in profile.
  function jet(x,y,z,ax,ay,az,length,width,c,intensity){
    if(length<=.001||width<=.001||intensity<=.001)return
    axes(ax,ay,az)
    for(let j=0;j<4;j++){
      const a=j*PI/4,h=cos(a),k=sin(a)
      const dx=u.x*h+v.x*k,dy=u.y*h+v.y*k,dz=u.z*h+v.z*k
      for(let i=0;i<=7;i++){
        const f=i/7,d=length*f,start=count
        const r=width*(.58+f*.82)
        for(let edge=-1;edge<=1;edge++){
          point(x+d*ax+r*edge*dx,y+d*ay+r*edge*dy,z+d*az+r*edge*dz,c,edge?0:intensity*(1-f)**2)
        }
        if(i)for(let l=start;l<start+2;l++){
          tri(l-3,l-2,l)
          tri(l-2,l+1,l)
        }
      }
    }
  }
  function ring(x,y,z,ax,ay,az,r,w,c,intensity=1,segments=16){
    if(w<=0||r<=0||intensity<=.001)return
    axes(ax,ay,az)
    const start=count
    for(let i=0;i<segments;i++){
      const a=tau*i/segments,h=cos(a),k=sin(a)
      const dx=u.x*h+v.x*k,dy=u.y*h+v.y*k,dz=u.z*h+v.z*k
      point(x+r*dx,y+r*dy,z+r*dz,c,intensity)
      point(x+(r+w)*dx,y+(r+w)*dy,z+(r+w)*dz,c,intensity)
      join(start,i,segments)
    }
  }
  // Additive contact flare. Two dimming rings carry the falloff within
  // the same effect batch as the sparks. The axis is the surface normal.
  function flare(x,y,z,ax,ay,az,r,c,power){
    if(r<=0||power<=.001)return
    axes(ax,ay,az)
    const center=count,steps=15
    point(x,y,z,c,power)
    const start=count
    for(let i=0;i<steps;i++){
      const a=tau*i/steps,h=cos(a),k=sin(a)
      const dx=r*(u.x*h+v.x*k),dy=r*(u.y*h+v.y*k),dz=r*(u.z*h+v.z*k)
      point(x+.21*dx,y+.21*dy,z+.21*dz,c,power*.138)
      point(x+dx,y+dy,z+dz,c,0)
      tri(center,start+2*i,start+2*((i+1)%steps))
      join(start,i,steps)
    }
  }
  function bead(x,y,z,r,c,power=1,h=r){
    if(r<=0||power<=.001)return
    const k=count
    point(x,y+h,z,c,power)
    point(x,y-h,z,c,power*(glowing?1:.44))
    for(let i=0;i<4;i++){
      const a=i*PI/2
      point(x+r*cos(a),y,z+r*sin(a),c,power*(glowing?1:.77+.19*cos(a)))
      const b=k+2+i,d=k+2+(i+1)%4
      tri(k,b,d)
      tri(k+1,d,b)
    }
  }
  function pennant(x,y,z,x1,y1,z1,dx,dy,dz,c){
    const k=count
    point(x,y,z,c,1)
    point(x1,y1,z1,c,.95)
    point(x+.5*dx,y+.61*dy,z+.57*dz,c,.53)
    point(x+dx,y+dy,z+dz,c,1)
    tri(k,k+1,k+2)
    tri(k+2,k+1,k+3)
  }
  function upload(buffer,n){
    buffer.clearUpdateRanges()
    buffer.addUpdateRange(0,n)
    buffer.needsUpdate=true
  }
  return {tube,jet,ring,bead,flare,pennant,mesh,
    begin(){count=indices=0},
    finish(){
      if(count>capacity||indices>index.count)throw Error(name+' exceeds the service effect budget')
      mesh.visible=indices>0
      geometry.setDrawRange(0,indices)
      if(!indices)return
      upload(position,3*count)
      upload(color,3*count)
      upload(index,indices)
    },
  }
}
