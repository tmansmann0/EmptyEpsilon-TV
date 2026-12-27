import * as T from 'three'
import { disposeAssembly, sides } from './assembly.js'
import { mountHull } from './fleet-model.js'
import { sightline } from './sightline.js'
import { offset } from './plan.js'
import { seedOf } from '../../hangar-traffic.js'

const {min,max,round,PI}=Math
const rail=1.85
const smooth=t=>(t=min(1,max(0,t)),t*t*(3-2*t))

// Coordinates are metres along a street. A train runs both directions
// on its own guide beam, stopping at real platforms before reversing.
export function timetable(length,line=0) {
  const count=max(3,round(length/445)+1)
  const interval=(length-102)/(count-1)
  const gap=8.5+line*1.31
  const accelerate=6.5
  const flight=interval/23+accelerate
  const stop=flight+gap
  const period=(count-1)*stop*2
  const stations=Array.from({length:count},(_,i)=>51+i*interval)
  function sample(t) {
    const age=(t%period+period)%period
    const j=Math.floor(age/stop)
    const direction=j>=count-1?-1:1
    const index=direction<0?2*(count-1)-j:j
    const phase=age-j*stop
    const open=smooth((phase-.46)/.82)*smooth((gap-phase-.48)/.81)
    const u=max(phase-gap,0)
    const x=u<accelerate?u*u*11.5/accelerate:
      u>flight-accelerate?interval-(flight-u)**2*11.5/accelerate:23*(u-accelerate*.5)
    return {x:stations[index]+direction*x,index,phase,direction,open}
  }
  return {period,stations,sample,gap}
}

function passengers(people,origin,x,h,id){
  const level=h+1.046
  for(const s of sides) {
    // The end lifts and the same boarding lanes are used by real passengers.
    for(let j=-1;j<=1;j++) {
      const u=17*j
      people.traveller(origin,'concourse-'+x+'-'+s+'-'+j,[
        [x+u-6,s*5.78,level,2.1,'inspect',0],
        [x+u-1,s*5.63,level],[x+u+3.12,s*4.67,level,7.32,'greet',s>0?PI:0],
        [x+u+6,s*5.58,level,5.1,'scan',PI/2],
      ])
    }
    for(let j=-4;j<=4;j++) {
      const u=j*6.8+(id%2?.539:0)
      people.traveller(origin,'queue-'+x+'-'+s+'-'+j,[
        [x+u,s*4.448,level,6.25,'idle',s>0?PI:0],
        [x+u,s*4.448,level,3.17,'scan',-PI/2]])
    }
  }
}

// The editable master reserves its first three atlas rows for enamel,
// doors and route markers. Move only those UV islands. The shared maps,
// unpainted meshes and the fleet loader's original UVs remain immutable.
function finish(template,hue){
  const g=template.geometry
  if(!hue)return g
  const copy=g.clone(),uv=copy.attributes.uv
  // glTF measures V from the top of the image, Blender from the bottom.
  for(let i=0;i<uv.count;i++)if(uv.getY(i)<.125)uv.setY(i,uv.getY(i)+hue*.125)
  return copy
}

function batch(root,source,name,count,hue=0){
  const mesh=new T.InstancedMesh(finish(source,hue),source.material,count)
  mesh.name=name
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false
  mesh.count=0
  root.add(mesh)
  return mesh
}

// The camera can be a shifted projector lens. Batch the visible spans
// rather than giving the entire kilometre-long rail one bounding box.
function infrastructure(root,parts,stations,length,h,hue){
  const sites=[],passes=[]
  function site(set,x,y,r,scaleX=1,scaleY=1,sampleX=x,sampleY=y) {
    const matrix=new T.Matrix4().makeScale(scaleX,scaleY,1).setPosition(x,y,0)
    const item={x:sampleX,y:sampleY,r,matrix}
    set.push(item)
    sites.push(item)
    return item
  }
  function group(key,cells,title,level,colour=0) {
    const draw=batch(root,parts[key],title,cells.length,colour)
    const indices=new Int16Array(cells.length).fill(-1)
    passes.push(()=>{
      let count=0,changed=false
      for(let i=0;i<cells.length;i++) {
        const cell=cells[i]
        if(!cell.level||level&&cell.level!==level)continue
        if(indices[count]!==i){
          draw.setMatrixAt(count,cell.matrix)
          indices[count]=i
          changed=true
        }
        count++
      }
      if(changed||count!==draw.count)draw.boundingSphere=draw.boundingBox=null
      draw.visible=count>0
      draw.count=count
      if(changed)draw.instanceMatrix.needsUpdate=true
    })
  }
  const piers=[],lifts=[],stops=[],beams=[]
  function pier(x,lift) {
    site(piers,x,0,h*.5+5,1,h/18.77,x,h*.5)
    if(lift)site(lifts,x,0,8)
  }
  for(let i=0;i<stations.length;i++){
    const x=stations[i]
    site(stops,x,h,37.3)
    for(const s of sides)pier(x+s*33.5,true)
    if(!i)continue
    const a=stations[i-1]+33.5
    const spans=Math.ceil((x-33.5-a)/74),gap=(x-33.5-a)/spans
    for(let j=1;j<spans;j++)pier(a+j*gap,false)
  }
  const n=Math.ceil(length/64),span=length/n
  for(let j=0;j<n;j++)site(beams,j*span,h,span*.51+1,span,1,(j+.5)*span)
  group('Track',beams,'Guide beams')
  group('Lift',lifts,'Lower lift entrances',2)
  group('Pier',piers,'Bridge piers',2,hue)
  group('LightPier',piers,'Distant piers',1)
  group('Platform',stops,'Platform shelters',2,hue)
  group('LightPlatform',stops,'Distant shelters',1,hue)
  return eye=>{
    for(const p of sites){
      const size=eye?eye.sample(p.x,p.y,0,p.r):Infinity
      p.level=size>5.5?2:size>0?1:0
    }
    for(const visible of passes)visible()
  }
}

function carriages(parent,parts,hue,side,h,phase) {
  const root=new T.Group()
  root.name='Interchange shuttle'
  root.position.set(0,h,side*rail)
  parent.add(root)
  function body(key){
    const frame=new T.Mesh(finish(parts[key],hue),parts[key].material)
    frame.name=key
    root.add(frame)
    return frame
  }
  const close=body('Coach'),far=body('LightCoach')
  const doors=batch(root,parts.Door,'Platform doors',32,hue)
  const wheels=batch(root,parts.Wheel,'Wheelsets',16)
  doors.count=32
  wheels.count=16
  const m=new T.Matrix4()
  let lastOpen,lastX
  return {phase,draw(p,eye){
    root.position.x=p.x
    const size=eye?eye.sample(p.x,h+2,side*rail,33.78):Infinity
    root.visible=!!size
    if(!size)return
    close.visible=wheels.visible=size>5
    far.visible=!close.visible
    // The 32 sliding leaves remain independently visible even in the
    // light body. Once stopped, neither instance stream is rewritten.
    if(lastOpen!==p.open){
      const gap=.382+.782*p.open
      let i=0
      for(let car=0;car<4;car++)for(const d of sides){
        const x=(car-1.5)*15.3+d*4.52
        for(const z of sides)for(const hand of sides){
          doors.setMatrixAt(i++,m.makeTranslation(x+hand*gap,2.183,z*1.547))
        }
      }
      lastOpen=p.open
      doors.boundingSphere=doors.boundingBox=null
      doors.instanceMatrix.needsUpdate=true
    }
    if(wheels.visible&&p.x!==lastX){
      m.makeRotationZ(-p.x/.315)
      let i=0
      for(let car=0;car<4;car++)for(const d of sides){
        const x=(car-1.5)*15.3+d*4.52
        for(const z of sides)wheels.setMatrixAt(i++,m.setPosition(x,.31,z*1.27))
      }
      lastX=p.x
      wheels.boundingSphere=wheels.boundingBox=null
      wheels.instanceMatrix.needsUpdate=true
    }
  }}
}

export function createTram(street,line,people,key){
  const {length}=street
  const root=new T.Group(),lens=sightline()
  const h=[18.77,22.19,13.23][line]
  const track=timetable(length,line)
  const hue=(line+key%3+3)%3
  const origin=offset(street,-length*.5)
  root.name='Passenger line '+(line+1)
  // Register every itinerary synchronously. Personnel are managed by
  // the hall's crowd renderer, independently of model or lens readiness.
  for(const [i,x] of track.stations.entries())passengers(people,origin,x,h,i)
  let draw,time=0,eye
  const ready=mountHull(root,'tram',model=>{
    const parts=Object.fromEntries(model.children.map(mesh=>[mesh.name,mesh]))
    model.clear()
    const fixed=new T.Group()
    fixed.name='Interchange platforms'
    model.add(fixed)
    const visible=infrastructure(fixed,parts,track.stations,length,h,hue)
    const trains=sides.map((s,i)=>carriages(model,parts,(hue+i)%3,s,h,
      (seedOf(key,line,s)%340)*.047+(i?.514:.16)*track.period))
    draw=()=>{
      visible(eye)
      for(const train of trains)train.draw(track.sample(time+train.phase),eye)
    }
    draw()
  })
  return {root,ready,update(t,camera){
    time=t
    eye=lens.set(root,camera)
    draw?.()
  },dispose(){disposeAssembly(root)}}
}
