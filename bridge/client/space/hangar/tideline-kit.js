import * as T from 'three'
import { disposeAssembly } from './assembly.js'
import { crowdAnchor } from './crowd.js'

const {sin,cos}=Math
const tint=new T.Color()
const point=new T.Vector3(),origin=new T.Vector3()
const angle=new T.Euler(0,0,0,'YXZ')
const orientation=new T.Quaternion(),size=new T.Vector3()
const matrix=new T.Matrix4(),local=new T.Matrix4(),frame=new T.Matrix4()
const white=0xf8eee0,ink=0x1f3041,graphite=0x172334,amber=0xffbf51,ice=0x87f6fc

// One bevelled shoe for cases, furniture and paws. Sloping end faces
// retain shape when the subject is only a few pixels high on a projector.
function moulding() {
  const p=[],indices=[]
  for(let i=0;i<4;i++) {
    const r=i===0||i===3?.362:.5
    const y=[-.5,-.351,.351,.5][i]
    p.push(-r,y,-r,-r,y,r,r,y,r,r,y,-r)
    if(i)for(let j=0;j<4;j++){
      const a=4*i+j,b=4*i+(j+1)%4
      indices.push(a-4,b-4,a,b-4,b,a)
    }
  }
  indices.push(0,2,1,0,3,2,12,13,14,12,14,15)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

function parts(root,label,geometry,material,capacity) {
  const mesh=new T.InstancedMesh(geometry,material,capacity)
  mesh.name=label
  mesh.count=0
  mesh.setColorAt(0,tint)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  // The collection spans three widely separated hotels. The caller
  // tests each individual scene against the current projector instead.
  mesh.frustumCulled=false
  root.add(mesh)
  function add(color,x,y,z,w,h,d,yaw,roll,pitch) {
    const i=mesh.count++
    orientation.setFromEuler(angle.set(pitch,yaw,roll))
    local.compose(origin.set(x,y,z),orientation,size.set(w,h,d))
    mesh.setMatrixAt(i,matrix.multiplyMatrices(frame,local))
    mesh.setColorAt(i,tint.setHex(color))
  }
  function finish(){
    mesh.visible=mesh.count>0
    if(!mesh.visible)return
    for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
      attr.clearUpdateRanges()
      attr.addUpdateRange(0,mesh.count*attr.itemSize)
      attr.needsUpdate=true
    }
  }
  return {mesh,add,finish}
}

// Unlit props and feathered contact patches share a second draw. Vertex
// alpha handles both the edge falloff under a paw and the camera flash.
function effects(root,count) {
  const g=new T.BufferGeometry()
  const reserve=(slots,n)=>new T.BufferAttribute(new Float32Array(slots*count*n),n).setUsage(T.DynamicDrawUsage)
  const points=reserve(1280,3),rgb=reserve(1280,4)
  const index=new T.BufferAttribute(new Uint16Array(count*6144),1).setUsage(T.DynamicDrawUsage)
  g.setAttribute('position',points)
  g.setAttribute('color',rgb)
  g.setIndex(index)
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,
    side:T.DoubleSide,forceSinglePass:true,toneMapped:false}))
  mesh.name='Lanterns, glints and soft contacts'
  mesh.frustumCulled=false
  root.add(mesh)
  let vertices=0,n=0
  const ring=Array.from({length:12},(_,i)=>[.5*Math.cos(i*Math.PI/6),.5*Math.sin(i*Math.PI/6)])
  function point(x,y,z,opacity){
    const m=frame.elements
    points.setXYZ(vertices,m[0]*x+m[8]*z+m[12],y,m[2]*x+m[10]*z+m[14])
    rgb.setXYZW(vertices++,tint.r,tint.g,tint.b,opacity)
  }
  function tri(a,b,c) {
    index.array[n++]=a
    index.array[n++]=b
    index.array[n++]=c
  }
  function pool(color,x,y,z,w,h,alpha,front=false) {
    tint.setHex(color)
    const k=vertices
    point(x,y,z,alpha)
    for(let i=0;i<12;i++){
      const [u,v]=ring[i]
      point(x+w*u,front?y+v*h:y,front?z:z+v*h,0)
      tri(k,k+1+i,k+1+(i+1)%12)
    }
  }
  function light(color,x,y,z,w,h=w,d=w) {
    tint.setHex(color)
    const k=vertices
    point(x,y-h*.5,z,1)
    point(x,y+h*.5,z,1)
    for(let i=0;i<6;i++){
      const [a,b]=ring[2*i],[u,v]=ring[2*i+1]
      point(x+.88*w*a,y-.21*h,z+.88*d*b,1)
      point(x+.88*w*u,y+.21*h,z+.88*d*v,1)
      const r=k+2+2*i,s=k+2+2*((i+1)%6)
      tri(k,r,s);tri(k+1,r+1,s+1)
      tri(r,r+1,s);tri(r+1,s+1,s)
    }
  }
  function finish(){
    g.setDrawRange(0,n)
    mesh.visible=!!n
    if(!n)return
    for(const a of [points,rgb,index]){
      a.clearUpdateRanges()
      a.addUpdateRange(0,a===index?n:vertices*a.itemSize)
      a.needsUpdate=true
    }
  }
  return {light,pool,finish,begin(){vertices=n=0}}
}


// Two shared batches across every hotel, no extra draw per actor,
// no offscreen animation history and no maps uploaded by a new visit.
export function tidelineKit(count) {
  const root=new T.Group()
  root.name='Tideline · guests and performers'
  const surfaces=parts(root,'Luggage, games and market',moulding(),
    new T.MeshLambertMaterial({emissive:0x101419}),256*count)
  const glow=effects(root,count),{light,pool}=glow
  let fine=false,a,b,x0,z0,yaw0
  function begin(){surfaces.mesh.count=0;glow.begin()}
  function at(face,pixels){
    yaw0=face.yaw
    a=cos(face.yaw);b=sin(face.yaw);x0=face.x;z0=face.z
    frame.makeRotationY(face.yaw).setPosition(x0,0,z0)
    fine=pixels>=7
  }
  function pivot(x=0,z=0,yaw=0){
    frame.makeRotationY(yaw0+yaw).setPosition(x0+a*x+b*z,0,z0+a*z-b*x)
  }
  function hand(actor,key='right') {
    crowdAnchor(actor,key,point)
    const x=point.x-x0,z=point.z-z0
    return point.set(a*x-b*z,point.y,b*x+a*z)
  }
  function box(c,x,y,z,w,h,d,yaw=0,roll=0,pitch=0) {
    surfaces.add(c,x,y,z,w,h,d,yaw,roll,pitch)
  }
  function shade(x,y,z,w,d) {
    pool(0x0a1426,x,y+.009,z,w*1.39,d*1.5,.72)
  }
  // The powered tray stays extended until the guest returns the cup.
  // A small thumb tab at the back leaves the guest's side unobstructed.
  function carriage(u,slide=0){
    const z=-5.61+.645*slide,y=1.07-.027*slide
    for(const s of [-1,1])
      box(0x77888c,u+s*.088,1.046,-5.618+.3225*slide,.014,.008,.26+.645*slide)
    box(ink,u,y-.004,z,.165,.016,.181)
    box(0xb76a39,u,y+.006,z+.087,.16,.034,.018)
    box(ink,u+.095,y+.039,z-.081,.043,.089,.039)
    if(fine)light(ice,u,y+.01,z+.099,.067,.013,.009)
  }
  // Three lamps show acceptance, filling, and collection. Light from
  // the recess falls across the cup and the perforated stainless tray.
  function brew(t,{u,take,set}){
    const a=t-take,b=t-set
    if(!fine||a< -5.36||a>-.6&&b<.67||b>3.03)return
    const returned=b>0
    const k=returned?b-.67:a+5.36
    const strength=Math.min(1,k*7,(returned?3.03-b:-.6-a)*4)
    const ready=a> -3.27&&!returned
    const hue=returned?ice:ready?0x85ffd1:amber
    for(let i=0;i<3;i++)if(k>i*(returned?.62:.7)){
      const x=u-.215+.036*(returned?2-i:i)
      light(hue,x,1.373,-5.419,.022,.024,.008)
      pool(hue,x,1.373,-5.41,.042,.039,.45*strength,true)
    }
    pool(hue,u,1.072,-5.61,.16,.19,.48*strength)
    pool(hue,u,1.232,-5.69,.109,.122,.22*strength,true)
  }
  function flash(actor,power){
    if(power<=0)return
    const p=hand(actor),r=.086+.51*power
    pool(ice,p.x,p.y+.054,p.z,3.5*r,3.5*r,.48,true)
    light(white,p.x,p.y+.054,p.z,r,r,r)
    if(fine)light(ice,p.x,p.y+.054,p.z,2.56*r,.065,r)
  }
  function caseBot(x,y,z,paint,t) {
    shade(x,y,z,.63,.54)
    box(ink,x,y+.139,z,.397,.217,.355)
    box(paint,x,y+.442,z,.434,.525,.338)
    box(graphite,x,y+.744,z,.246,.096,.076)
    light(ice,x,y+.179,z+.176,.219,.059,.047)
    if(!fine)return
    box(white,x,y+.447,z,.093,.547,.351)
    box(ink,x+.119,y+.577,z+.161,.117,.104,.046,0,.22)
    light(amber,x+.117,y+.577,z+.185,.063,.061,.017)
    for(const s of [-1,1]){
      box(ink,x+s*.184,y+.091,z,.092,.181,.222,0,0,t)
      box(white,x+s*.216,y+.092,z,.064,.101,.1)
    }
  }
  // Ktlitans carry the same baggage on their long rear segment. There
  // is no space for a second wheeled body abreast in the landing gates.
  function pannier(actor,color) {
    const p=hand(actor,'hip'),yaw=actor.yaw-yaw0
    const x=p.x-.498*sin(yaw),z=p.z-.498*cos(yaw)
    box(graphite,x,p.y+.167,z,.694,.173,.551,yaw)
    box(color,x,p.y+.343,z,.592,.319,.437,yaw)
    box(white,x,p.y+.369,z,.12,.312,.46,yaw)
    box(ink,x,p.y+.526,z,.239,.06,.068,yaw)
  }
  function surprise(actor,u){
    const p=hand(actor)
    box(0x9e3552,p.x,p.y+.046,p.z,.159,.083,.182)
    const tilt=1.571*(1-u)
    box(0xb14a5d,p.x-.076+.082*sin(tilt),p.y+.091+.082*cos(tilt),p.z,.027,.171,.191,0,-tilt)
    if(u>.34){
      light(amber,p.x,p.y+.128,p.z,.088,.088,.084)
      light(white,p.x,p.y+.179,p.z,.055,.07,.056)
    }
  }
  function takeaway(actor,hue=0xec9a57) {
    const p=hand(actor)
    box(hue,p.x,p.y+.043,p.z,.156,.189,.142,actor.yaw-yaw0)
    box(white,p.x,p.y+.146,p.z,.179,.029,.159,actor.yaw-yaw0)
    if(fine)box(ink,p.x+.031,p.y+.186,p.z,.016,.092,.015,0,-.12)
  }
  return {root,at,begin,pivot,box,hand,light,pool,shade,flash,brew,carriage,caseBot,pannier,surprise,takeaway,
    get fine(){return fine},
    finish(){surfaces.finish();glow.finish()},
    dispose(){disposeAssembly(root)}}
}
