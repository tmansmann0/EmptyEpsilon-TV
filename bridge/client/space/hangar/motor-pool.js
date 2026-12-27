import * as T from 'three'
import { fleetBatch } from './busway-fleet.js'
import { groundShadows } from './ground-shadows.js'
import { mountHull,releaseHulls } from './fleet-model.js'
import { yardHaulers } from './yard-haulers.js'

// One set of instance buffers for the entire network, even where five
// streets and the boarding loop are visible at once. A car's trailer has
// its own transform on a grade, but all its tyres use the car's LOD.
export function motorPool(root,wake) {
  const capacity={},near={},far={}
  const color=new T.Color(),local=new T.Matrix4()
  const depot=new T.Group()
  let eye,prepared=false,disposed=false,stock,marks,robots,haulers
  const built=[]
  function reserve(kind,n=1){
    capacity[kind]=(capacity[kind]??0)+n
  }
  function batch(node,key,count){
    const mesh=node?new T.InstancedMesh(node.geometry,node.material,count):fleetBatch(key,count)
    mesh.name='Busway '+key
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled=false
    root.add(mesh)
    built.push(mesh)
    return mesh
  }
  function install(){
    if(stock){
      const count=Object.keys(capacity).reduce((sum,k)=>sum+(['axle','leaf'].includes(k)?0:capacity[k]),0)
      // A split courier has a separately grounded case behind its pin.
      marks=groundShadows(root,count+(capacity.courier??0)+2*(capacity.axle??0),wake)
    }
    for(const kind in capacity){
      const count=capacity[kind]
      near[kind]=batch(stock?.getObjectByName(kind),kind,count)
      const distant=stock?.getObjectByName(kind==='shuttle'?'bus-low':kind+'-low')
      if(distant)far[kind]=batch(distant,kind+' · distant',count)
    }
  }
  function begin(view){
    if(!prepared){
      prepared=true
      if(typeof self==='undefined')install()
      else {
        // Begin filling instance buffers only at a frame boundary. A failed
        // request falls back to the shared, untextured work vehicles.
        mountHull(depot,'road-fleet',model=>{stock=model}).then(model=>{
          if(!disposed){
            if(!model)stock=null
            wake?.()
          }
        })
        // Leave the original courier operational until both files are
        // ready. mountHull collects both promises on the same depot.
        if(capacity.courier)mountHull(depot,'yard-robots',model=>{robots=model})
          .then(model=>{if(model&&!disposed)wake?.()})
      }
    }
    if(stock!==undefined){
      install()
      stock=undefined
    }
    if(robots&&marks){
      haulers=yardHaulers(root,robots,capacity.courier,batch,near.axle,marks)
      robots=null
    }
    eye=view
    for(const mesh of built)mesh.count=0
    haulers?.begin()
  }
  function vehicle(car,matrix,light,wheels,time,distance,roads,open) {
    const {mesh:kind,span}=car
    let mesh=near[kind]
    if(!mesh)return false
    const e=matrix.elements
    let detail=true,px=Infinity
    if(eye) {
      const x=e[12],y=e[13]+1.4,z=e[14],radius=span*.54+2.45
      px=(eye.projected?.(x,y,z,radius)??eye.sample(x,y,z,radius))*span
      if(!px || !e[5])return false
      if(px<60 && far[kind]){
        mesh=far[kind]
        detail=false
      }
    }
    if(kind==='courier'&&haulers){
      // Haulers own their steer wheels, tread rollers and cart axles.
      if(e[5])haulers.place(car,matrix,px,light,time,distance,roads,open)
      return false
    }
    if(marks&&e[5]){
      const flat=Math.hypot(e[0],e[2])
      const yaw=Math.atan2(-e[2],e[0]),pitch=Math.atan2(e[1],flat)
      marks.stamp(kind==='shuttle'?'road-bus':'road-'+kind,e[12],e[13]+.026,e[14],
        yaw,Math.hypot(flat,e[1]),Math.hypot(e[8],e[10]),1,pitch)
      // The tread meets the pitched road along each axle. Blend the
      // tiny contact patches out before the wheels become subpixel.
      if(px>105){
        const strength=.86*T.MathUtils.smoothstep(px,105,170)
        for(const [u,r,track=wheels.track] of wheels.tyres)for(const side of [-1,1]){
          const v=side*track
          marks.stamp('shoe',e[12]+u*e[0]+v*e[8],e[13]+.023+u*e[1],e[14]+u*e[2]+v*e[10],
            yaw,r*.95,.33*track,strength,pitch)
        }
      }
    }
    mesh.setColorAt(mesh.count,color.copy(car.tint).multiplyScalar(light))
    mesh.setMatrixAt(mesh.count++,matrix)
    return detail
  }
  function route(group,lanes,models,shuttle,roads) {
    for(const lane of lanes)for(const train of lane.trains)for(const car of train.cars){
      const model=models[car.kind]
      car.mesh=shuttle&&car.kind==='bus'?'shuttle':car.kind
      car.span=model.size*car.sx
      car.tint=new T.Color(car.color)
      if(car.kind==='courier'){
        car.yard??='ABC'[(capacity.courier??0)%3]
        car.phase=train.phase??0
      }
      reserve(car.mesh)
      reserve('axle',model.tyres.length)
      if(car.mesh==='shuttle')reserve('leaf',4)
    }
    // The street's immutable pose is in flight line metres. Avoid the
    // kilometre-to-metre round trip through the exterior's world matrix.
    const transform=m=>root===group?m:local.multiplyMatrices(group.matrix,m)
    return {
      start(){if(group!==root)group.updateMatrix()},
      vehicle(car,m,light=1,time=0,distance=0,open=0) {
        return vehicle(car,transform(m),light,models[car.kind],time,distance,roads,open)
      },
      part(kind,m){
        const mesh=near[kind]
        mesh.setMatrixAt(mesh.count++,transform(m))
      },
    }
  }
  function finish(){
    haulers?.finish()
    marks?.finish()
    for(const mesh of built){
      mesh.visible=mesh.count>0
      if(!mesh.visible)continue
      mesh.instanceMatrix.needsUpdate=true
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
    }
  }
  function dispose(){
    if(disposed)return
    disposed=true
    haulers?.dispose()
    for(const mesh of built){
      mesh.removeFromParent()
      mesh.dispose()
    }
    releaseHulls(depot)
  }
  return {begin,route,finish,dispose,get ready(){return depot.userData.ready}}
}
