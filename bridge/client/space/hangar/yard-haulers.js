import * as T from 'three'
import { movingParts } from './yard-parts.js'

const {sin,cos,atan2,atan,PI,round}=Math
const tau=2*PI
const centre=.855
const tread=1.872+.406*PI
const signs=[-1,1],rollers=[.168,.115,.115,.168]
const axles=[-.482,-1.285]
const steering={A:[.222,.222,.449,.449],C:[.168,.262,.435,.439]}
const delta=a=>atan2(sin(a),cos(a))

// Absolute odometry for the left and right tracks. The road tangent can
// wrap at a junction or at the end of a tour. Keep a sparse heading guide
// to unwrap it without integrating frame deltas or retaining camera state.
const headings=new WeakMap()
function turnSinceStart(road,d,angle) {
  let guide=headings.get(road)
  if(!guide) {
    const n=Math.ceil(road.length/12),a=new Float64Array(n+1)
    a[0]=road.sample(centre).angle
    for(let i=1;i<=n;i++) {
      const next=road.sample(centre+i*road.length/n).angle
      a[i]=a[i-1]+delta(next-a[i-1])
    }
    guide={n,a}
    headings.set(road,guide)
  }
  const {n,a}=guide,lap=Math.floor(d/road.length)
  const reference=a[round((d/road.length-lap)*n)]
  // Road angles increase towards +Z. Positive local Y rotation turns away.
  return a[0]-reference-delta(angle-reference)-lap*(a[n]-a[0])
}

// One private transform hierarchy per design, reused for all instances.
// Geometry and textures remain owned by the fleet loader.
function linkage(model,id) {
  const root=model.getObjectByName(id),joint={},parts=[],belts=[]
  root.matrixAutoUpdate=false
  root.traverse(node=>{
    joint[node.name.slice(2)]=node
    if(!node.isMesh)return
    if(node.name.startsWith('B-Belt'))belts.push(node)
    else parts.push(node)
  })
  const cart=model.getObjectByName('Cart').clone()
  joint.Hitch.add(cart)
  parts.push(cart)
  const height=joint.Mast.position.y
  const lift={A:.104,B:.28,C:.12}[id]
  const tilt={A:.21,B:.25,C:.17}[id]
  const look={A:.86,B:1.17,C:.77}[id]
  const travel=[0,0]
  function pose(matrix,t,d,yaw,bend,hitch,open) {
    root.matrix.copy(matrix)
    joint.Hitch.rotation.y=hitch
    // Short looks along the route, then a deliberate inspection of the
    // tower on the +Z curb while the dispatch clerk checks the case.
    const sweep=sin(t*.87+.8*sin(t*.63))
    const check=.5+.5*sin(t*1.49)
    joint.Mast.position.y=height+lift*(open+(1-open)*(.08+.83*check))
    joint.Scan.rotation.y=(1-open)*(look*sweep+2.6*bend)-open*(look+.17)
    joint.Tilt.rotation.z=tilt*((1-open)*sin(1.91*t)-open*(.68+.28*sin(t*3)))
    if(id==='B') {
      joint.Winch.rotation.z=.34*sin(1.42*t)+3.4*open
      for(let i=0;i<2;i++) {
        const run=d+signs[i]*.419*yaw
        travel[i]=(-run/tread)%1
        for(let j=0;j<4;j++)joint['Roll'+i+j].rotation.z=-run/rollers[j]
      }
    } else {
      const [front,rear,wf,wr]=steering[id]
      for(let i=0;i<2;i++) {
        const side=signs[i]
        joint['PivotF'+i].rotation.y=atan(.726*bend/(1+side*wf*bend))
        joint['WheelF'+i].rotation.z=-(d+side*wf*yaw)/front
        joint['WheelR'+i].rotation.z=-(d+side*wr*yaw)/rear
      }
      if(id==='A')joint.Aerial.rotation.z=.14+.061*sin(3.2*t)+.67*open
      else {
        for(let i=0;i<2;i++) {
          const reach=open*(.79+.17*sin(t*2+i*PI))
          const fold=.086+.074*sin(t*1.84+i*PI)
          joint['Shoulder'+i].rotation.z=fold+.36*reach
          joint['Elbow'+i].rotation.z=.4*fold+.73*reach
          joint['Wrist'+i].rotation.z=.073*sin(2.6*t+i)+.29*reach
        }
        joint.Rotor0.rotation.x=2*t+open*3
        joint.Upper1.rotation.z=.045+.036*sin(t*1.63)+open*(.115+.09*sin(t*4.52))
        joint.Lower1.rotation.z=-joint.Upper1.rotation.z
      }
    }
    root.updateMatrixWorld(true)
  }
  return {pose,parts,belts,travel}
}

function contact(marks,id,pose,px) {
  const e=pose.elements
  const yaw=atan2(-e[2],e[0]),pitch=atan2(e[1],Math.hypot(e[0],e[2]))
  // The cart is authored at pin height, its coverage at road height.
  const h=id==='cart'?-.206:0
  const x=e[12]+e[4]*h,y=e[13]+e[5]*h,z=e[14]+e[6]*h
  marks.stamp('yard-'+id,x,y+.026,z,yaw,1,1,1,pitch)
  if(px<=105)return
  const strength=.86*T.MathUtils.smoothstep(px,105,170)
  function tyres(u,r,w,width=.33*w) {
    for(const side of signs)marks.stamp('shoe',x+u*e[0]+side*w*e[8],y+.023+u*e[1],
      z+u*e[2]+side*w*e[10],yaw,.95*r,width,strength,pitch)
  }
  if(id==='cart')for(const u of axles)tyres(u,.151,.588)
  else if(id==='B')tyres(0,.61,.419,.17)
  else {
    const [front,rear,wf,wr]=steering[id]
    tyres(.363,front,wf)
    tyres(-.363,rear,wr)
  }
}

export function yardHaulers(root,model,count,batch,axle,marks) {
  const rig={},distant={}
  for(const id of ['A','B','C','Cart']) {
    const node=model.getObjectByName(id+'-far')
    distant[id]=batch(node,'yard '+id+' · distant',count)
    if(id!=='Cart')rig[id]=linkage(model,id)
  }
  const enamel=movingParts(root,'Busway yard machinery',rig.A.parts[0].material)
  const tracks=movingParts(root,'Busway crawler belts',rig.B.belts[0].material)
  const tractor=new T.Matrix4(),cart=new T.Matrix4(),wheel=new T.Matrix4()
  const pin=new T.Matrix4().makeTranslation(.084,.206,0)
  const drawbar=new T.Matrix4().makeTranslation(.771,-.206,0)
  const turn=new T.Matrix4(),tint=new T.Color()
  function instance(mesh,matrix) {
    mesh.setColorAt(mesh.count,tint)
    mesh.setMatrixAt(mesh.count++,matrix)
  }
  function place(car,matrix,px,light,time,d,road,open) {
    const id=car.yard,near=px>=105
    let heading=0,hitch=0,yaw=0
    if(road) {
      const forward=road.sample(d+centre).angle
      heading=delta(road.sample(d).angle-forward)
      hitch=delta(forward-road.sample(d-.8).angle)
      if(near)yaw=turnSinceStart(road,d,forward)
    }
    // Both frames turn around the very same pin. The carriage matrix
    // already contains the street's pitch and the hall-relative transform.
    cart.multiplyMatrices(matrix,pin).multiply(turn.makeRotationY(heading))
    tractor.multiplyMatrices(cart,drawbar)
    cart.multiply(turn.makeRotationY(hitch))
    contact(marks,id,tractor,px)
    contact(marks,'cart',cart,px)
    if(!near) {
      tint.setScalar(light)
      instance(distant[id],tractor)
      instance(distant.Cart,cart)
      return
    }
    const actor=rig[id]
    actor.pose(tractor,time+car.phase,d,yaw,-hitch/1.655,hitch,open)
    enamel.add(actor.parts,light)
    if(id==='B')tracks.add(actor.belts,light,actor.travel)
    // The original fleet supplies a rotating axle with both tyres.
    const r=.151,c=r*cos(d/r),s=-r*sin(d/r)
    for(const u of axles) {
      wheel.set(c,-s,0,u,s,c,0,-.055,0,0,.588,0,0,0,0,1).premultiply(cart)
      axle.setMatrixAt(axle.count++,wheel)
    }
  }
  return {
    place,
    begin(){enamel.begin();tracks.begin()},
    finish(){enamel.finish();tracks.finish()},
    dispose(){enamel.dispose();tracks.dispose()},
  }
}
