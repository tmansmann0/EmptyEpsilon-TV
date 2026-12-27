import * as T from 'three'
import {applyAtlas} from './paint.js'

export const sides=[-1,1], tau=2*Math.PI
export const color=c=>c?.isColor ? c : new T.Color(c)
export const shade=(c,k)=>color(c).clone().multiplyScalar(k)
export const mix=(c,d,t)=>color(c).clone().lerp(color(d),t)
const {sin,cos,pow,abs,sign}=Math
const rounded=(v,k)=>sign(v)*pow(abs(v),k)

// Adjacent UV islands can be mirror-wound in a two-sided portrait mesh.
// Smooth their common normals while preserving the sign on each side.
function continuity({position:p,normal:n},[begin,end]){
  const clusters=new Map(),axis=new T.Vector3()
  for(let i=begin;i<end;i++){
    const key=Math.round(p.getX(i)*1e5)*1e10+Math.round(p.getY(i)*1e5)*1e5+Math.round(p.getZ(i)*1e5)
    const group=clusters.get(key)
    if(group)group.push(i)
    else clusters.set(key,[i])
  }
  for(const group of clusters.values()){
    if(group.length===1)continue
    const mean=new T.Vector3()
    for(const i of group){
      axis.fromBufferAttribute(n,i)
      mean.addScaledVector(axis,axis.dot(mean)<0?-1:1)
    }
    mean.normalize()
    for(const i of group){
      axis.fromBufferAttribute(n,i)
      const s=axis.dot(mean)<0?-1:1
      n.setXYZ(i,s*mean.x,s*mean.y,s*mean.z)
    }
  }
}

// A lathed pole or a rolled end can generate triangles of zero area.
// Remove only ones that stay collapsed under animation. Points on the
// same joint with no secondary weights and no blink deltas move rigidly.
function compact(skin,weights){
  const {xyz:q,joints:j,faces:f,blink}=skin
  const flex=new Uint8Array(q.length/3)
  for(const entry of blink)flex[entry[0]]=1
  for(const shape of Object.values(skin.faceKeys??{}))for(const [index] of shape)flex[index]=1
  let n=0
  for(let i=0;i<f.length;i+=3){
    const a=f[i],b=f[i+1],c=f[i+2]
    if(j[4*a]===j[4*b]&&j[4*a]===j[4*c]&&!flex[a]&&!flex[b]&&!flex[c]&&
      weights[4*a]===255&&weights[4*b]===255&&weights[4*c]===255){
      const x=3*a,y=3*b,z=3*c
      const u=q[y]-q[x],v=q[y+1]-q[x+1],w=q[y+2]-q[x+2]
      const l=q[z]-q[x],m=q[z+1]-q[x+1],r=q[z+2]-q[x+2]
      if((v*r-w*m)**2+(w*l-u*r)**2+(u*m-v*l)**2<1e-24)continue
    }
    f[n++]=a;f[n++]=b;f[n++]=c
  }
  f.length=n
}

// Every vertex is authored in the coordinate space of its joint. Identity
// inverses therefore work for all builds, even the eight-legged ones.
// One skin for opaque parts, another for light sources, one shared rig.
export class Skin {
  xyz=[]
  rgb=[]
  joints=[]
  faces=[]
  blend=[]
  blink=[]
  uv=[]
  vertex(b,x,y,z,c,gain=1){
    const i=this.xyz.length/3
    this.xyz.push(x,y,z)
    this.rgb.push(c.r*gain,c.g*gain,c.b*gain)
    this.joints.push(b.slot,0,0,0)
    return i
  }
  strip(first,n,rows,closed=true){
    for(let i=1;i<rows;i++){
      for(let j=0;j<n-(closed?0:1);j++){
        const a=first+n*(i-1)+j,b=first+n*(i-1)+(j+1)%n
        this.faces.push(a,b,a+n,b,b+n,a+n)
      }
    }
  }
  // Lower to upper stations. The optional power rounds rectangular cuts.
  loft(b,paint,path,n=12,power=1){
    const start=this.xyz.length/3,c=color(paint)
    for(const [y,w,d,x=0,z=0,g=1] of path){
      for(let j=0;j<n;j++){
        const a=tau*(j+.5)/n
        this.vertex(b,x+w*rounded(sin(a),power),y,z+d*rounded(cos(a),power),c,g*(.96+.04*cos(a)))
      }
    }
    this.strip(start,n,path.length)
  }
  // A sewn panel unwraps at the back. Weld normals, but keep the UV
  // discontinuity so the stitch lines run continuously down the garment.
  panel(b,paint,path,n=12,power=1,phase=.5,repeat=.92){
    const start=this.xyz.length/3,c=color(paint),lo=path[0][0],hi=path.at(-1)[0]
    const {w,total}=this.atlas
    for(const [y,rx,rz,x=0,z=0,g=1,dye=c] of path){
      const row=this.xyz.length/3
      for(let j=0;j<=n;j++){
        const t=((j%n)+phase)/n-.5,a=t*tau
        const i=this.vertex(b,x+rx*rounded(sin(a),power),y,z+rz*rounded(cos(a),power),dye,g*(.96+.04*cos(a))*1.49)
        this.uv[i]=[(w+428+488*(j+.5)/(n+1))/total,.04+repeat*(y-lo)/(hi-lo)]
      }
      ;(this.panelSeams??=[]).push([row,row+n])
    }
    this.strip(start,n+1,path.length,false)
  }
  oval(b,c,x,y,z,w,h,d,n=10){
    this.loft(b,c,[[-1,0,.56],[-.69,.74,.78],[-.16,1,.95],[.42,.91,1],[.82,.57,1.08],[1,0,1.08]]
      .map(([a,k,g])=>[y+h*a,w*k,d*k,x,z,g]),n)
  }
  // Polygonal pipe around a segment. A and B are the actual joint centres.
  rod(b,c,a,d,r,end=r,n=7){
    const v=new T.Vector3(...d).sub(new T.Vector3(...a)).normalize()
    const x=new T.Vector3(0,0,1)
    if(abs(v.z)>.95)x.set(1,0,0)
    x.cross(v).normalize()
    // The ring and the forward cap share the same outward winding.
    // Reversed walls used to cancel the normals at narrow fingertips.
    const y=v.clone().cross(x),base=this.xyz.length/3,t=color(c)
    for(const [p,radius,gain] of [[a,r,.81],[d,end,1]]){
      for(let j=0;j<n;j++){
        const u=cos(tau*j/n)*radius,w=sin(tau*j/n)*radius
        this.vertex(b,p[0]+x.x*u+y.x*w,p[1]+x.y*u+y.y*w,p[2]+x.z*u+y.z*w,t,gain)
      }
    }
    this.strip(base,n,2)
    for(let j=1;j<n-1;j++)this.faces.push(base,base+j+1,base+j,base+n,base+n+j,base+n+j+1)
  }
  // A cut crystal, armour plate or embroidery with a raised central ridge.
  plate(b,c,rim,rise=.006){
    const count=rim.length,t=color(c),center=[0,0,0]
    for(const v of rim)for(let k=0;k<3;k++)center[k]+=v[k]/count
    for(let j=0;j<count;j++){
      const v=rim[j],w=rim[(j+1)%count],k=.81+.21*sin(j*3.7)
      const i=this.vertex(b,...v,t,k)
      this.vertex(b,...w,t,k)
      this.vertex(b,center[0],center[1],center[2]+rise,t,k*1.44)
      this.faces.push(i,i+1,i+2)
    }
  }
  box(b,c,x,y,z,w,h,d,angle=0){
    const start=this.xyz.length/3,paint=color(c)
    for(const [v,r,k] of [[-.5,.82,.6],[-.41,1,.96],[.41,1,1],[.5,.82,1.12]]){
      for(const [i,j] of [[-.5,.5],[.5,.5],[.5,-.5],[-.5,-.5]]){
        this.vertex(b,x+i*w*r*cos(angle)-v*h*sin(angle),y+v*h*cos(angle)+i*w*r*sin(angle),z+d*j*r,paint,k)
      }
    }
    this.strip(start,4,4)
    this.faces.push(start,start+2,start+1,start,start+3,start+2,start+12,start+13,start+14,start+12,start+14,start+15)
  }
  arc(b,c,x,y,z,r,w,start=0,end=tau,n=24){
    const i=this.xyz.length/3,t=color(c)
    for(let j=0;j<=n;j++){
      const a=start+(end-start)*j/n
      for(const [s,d,k] of [[-1,0,.6],[0,1,1.3],[1,0,.82],[0,-1,.6]])
        this.vertex(b,x+(r+s*w)*cos(a),y+(r+s*w)*sin(a),z+d*w,t,k)
    }
    this.strip(i,4,n+1)
  }
  bake(skeleton,lit){
    const geometry=new T.BufferGeometry()
    const w=new Uint8Array(this.joints.length)
    for(let i=0;i<w.length;i+=4)w[i]=255
    for(const [i,slot,amount] of this.blend){
      const v=Math.round(255*amount)
      this.joints[4*i+1]=slot
      w[4*i]=255-v
      w[4*i+1]=v
    }
    geometry.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3))
    geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(this.joints,4))
    geometry.setAttribute('skinWeight',new T.Uint8BufferAttribute(w,4,true))
    compact(this,w)
    geometry.setIndex(this.faces)
    geometry.computeVertexNormals()
    if(this.panelSeams){
      const n=geometry.attributes.normal,v=new T.Vector3(),q=new T.Vector3()
      for(const [a,b] of this.panelSeams){
        v.fromBufferAttribute(n,a).add(q.fromBufferAttribute(n,b)).normalize()
        n.setXYZ(a,v.x,v.y,v.z)
        n.setXYZ(b,v.x,v.y,v.z)
      }
    }
    if(this.smoothSeams)continuity(geometry.attributes,this.smoothSeams)
    if(this.markNormals){
      const n=geometry.attributes.normal,temp=new T.Vector3(),surface=new T.Vector3()
      for(const [k,a,b,c,u,v] of this.markNormals){
        surface.fromBufferAttribute(n,a).multiplyScalar(u)
          .addScaledVector(temp.fromBufferAttribute(n,b),v)
          .addScaledVector(temp.fromBufferAttribute(n,c),1-u-v).normalize()
        n.setXYZ(k,surface.x,surface.y,surface.z)
      }
    }
    // The eyelid slot is shared by every expression track. Keep it
    // first even for an optical housing that only animates its iris.
    if(this.blink.length||this.faceKeys){
      geometry.morphTargetsRelative=true
      const shapes={Blink:this.blink,...this.faceKeys}
      geometry.morphAttributes.position=Object.entries(shapes).map(([name,points])=>{
        const delta=new Float32Array(this.xyz.length)
        for(const [i,x,y,z] of points)delta.set([x,y,z],3*i)
        const attribute=new T.BufferAttribute(delta,3)
        attribute.name=name
        return attribute
      })
    }
    const opts={side:T.DoubleSide,vertexColors:true}
    if(this.atlas){
      const {w,total}=this.atlas
      const uv=new Float32Array(2*this.xyz.length/3)
      for(let i=0;i<uv.length/2;i++){
        if(this.uv[i])uv.set(this.uv[i],2*i)
        else{
          const x=this.xyz[3*i],y=this.xyz[3*i+1],z=this.xyz[3*i+2]
          const skin=i<this.skinEnd
          const bend=Math.tanh(5.7*x+2.4*z)
          uv[2*i]=(skin?w+208+195*bend:w+672+95*bend)/total
          uv[2*i+1]=.5+.47*Math.tanh((y+(skin?0:.128))*4.3-z*1.71)
          const gain=skin?1.2:1.49
          for(let channel=0;channel<3;channel++)geometry.attributes.color.array[i*3+channel]*=gain
        }
      }
      geometry.setAttribute('uv',new T.BufferAttribute(uv,2))

    }
    const mat=lit?new T.MeshStandardMaterial({...opts,roughness:.78,metalness:.055}):
      new T.MeshBasicMaterial({...opts,toneMapped:false})
    if(this.atlas)applyAtlas(mat,this.atlas,this.satin)
    const mesh=new T.SkinnedMesh(geometry,mat)
    mesh.bind(skeleton,new T.Matrix4())
    mesh.name=lit?'Deck crew':'Running lights'
    mesh.castShadow=lit
    mesh.receiveShadow=lit
    mesh.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),1.65)
    return mesh
  }
}

export function rig(){
  const root=new T.Group(),bones=[]
  function joint(parent,name,x=0,y=0,z=0){
    const b=new T.Bone()
    b.slot=bones.length
    b.name=name
    b.position.set(x,y,z)
    bones.push(b)
    parent.add(b)
    return b
  }
  const body=new Skin(),glow=new Skin()
  const base=joint(root,'Deck')
  function finish(){
    const skeleton=new T.Skeleton(bones,bones.map(()=>new T.Matrix4()))
    const lit=body.bake(skeleton,true),light=glow.bake(skeleton,false)
    root.add(lit,light)
    return {lit,dispose(){
      for(const m of [lit,light]){
        m.geometry.dispose()
        m.material.dispose()
      }
      skeleton.dispose()
    }}
  }
  return {root,base,joint,body,glow,finish}
}
