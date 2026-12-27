import * as T from 'three'
import { Assembly, steel, gold, white, safety, ice } from './assembly.js'
import { sightline } from './sightline.js'
import { fleetBatch } from './fleet-batch.js'
import { createFreightTug } from './freight-tug.js'
import { createTransferPort } from './transfer-port.js'
import { createRobot } from './robots.js'
import { createYardVehicle } from './yard-vehicles.js'
import { dispatch,lanePlan,transferPoints } from './causeway.js'

// The port's local +X runs inward from the centreline. The tug's local
// +X is the same vector on its two straight runs, on either side.
function loadingPort(root,hit,curb,seed,wake) {
  const side=Math.sign(hit.x)
  const x=side*curb,z=hit.z
  function make(lod) {
    const port=createTransferPort({side,seed,lod})
    port.root.position.set(x,0,z)
    port.root.rotation.y=side>0?Math.PI:0
    port.root.visible=false
    root.add(port.root)
    port.ready.then(model=>{
      port.loaded=!!model
      wake?.()
    })
    return port
  }
  const proxy=make(true)
  let close
  return {side,update(t,item,eye,marks){
    const size=eye?eye.sample(x-3.5*side,1,z,5.8):Infinity
    // Keep the tongue, aperture and battery moving in both versions.
    const detail=size>20||proxy.loaded===false
    if(detail&&size)close??=make(false)
    const near=!!size&&!!close?.loaded&&(detail||!proxy.loaded)
    proxy.root.visible=!!size&&!near
    if(close)close.root.visible=near
    if(!size)return
    const port=near?close:proxy
    port.update(t,item)
    if(!port.loaded)return
    const yaw=port.root.rotation.y
    marks?.stamp('port',x,.043,z,yaw)
    marks?.stamp('port-ramp',x-side*port.extension,.049,z,yaw,1,1,.94)
  },dispose(){close?.dispose();proxy.dispose()}}
}

export function roadway(root,bays,crew,accent,ports=[],wake) {
  const route=lanePlan(bays),y=new Assembly()
  const stops=crew.robots.length?transferPoints(route,ports):[]
  const drive=dispatch(crew,route,stops)
  const service=ports.map(hit=>loadingPort(root,hit,bays[1].r,crew.seed,wake))
  const point=(p,v,h=0)=>[p.x+v*Math.cos(p.yaw),p.y+h,p.z-v*Math.sin(p.yaw)]
  const n=Math.ceil(route.length/1.1)
  for(let j=0;j<n;j++) {
    const d=j*route.length/n
    const p=route.sample(d),q=route.sample((j+1)*route.length/n)
    const strip=(a,b,h,c)=>y.quad(c,point(p,a,h),point(p,b,h),point(q,a,h),point(q,b,h))
    strip(-1.745,1.745,.018,steel)
    for(const s of [-1,1]) {
      const loading=s===1&&stops.some(stop=>Math.abs(d-stop.at+1.228)<1.73)
      if(!loading)strip(s*1.37,s*1.47,.03,j%5===0?white:safety)
      if(j%12===0&&!loading)y.box(j%24?gold:ice,...point(p,s*1.686,.036),.085,.026,.083)
    }
  }
  const deck=y.buildFixed('Service loop',3.6)
  root.add(deck)
  const lens=sightline(),matrix=new T.Matrix4()
  const remote=crew.robots.length?fleetBatch(root,'freight-tug',drive(0).length,wake):null
  const pool=[]
  function vehicle(item,now) {
    const reusable=pool.find(v=>v.kind===item.kind&&v.id===item.id)
    if(reusable)return reusable
    const special=['ladder','freight','courier'].includes(item.kind)
    const unit=item.kind==='freight'?createFreightTug({seed:item.seed}):
      special?createYardVehicle(item.kind,{seed:item.seed}):createRobot(item.kind,accent)
    const wrapper={...unit,id:item.id,kind:item.kind,special,used:now}
    if(unit.ready)unit.ready.then(model=>{
      if(!model&&unit.root.parent){
        // Keep the cargo moving if an offline installation lacks the GLB.
        const fallback=createYardVehicle(item.kind,{seed:item.seed})
        unit.root.add(fallback.root)
        wrapper.update=fallback.update
        wrapper.dispose=()=>{fallback.dispose();unit.dispose()}
      }
      wrapper.loaded=true
      wake?.()
    })
    pool.push(wrapper)
    root.add(unit.root)
    return wrapper
  }
  return {
    update(time,camera,marks) {
      const eye=lens.set(root,camera)
      for(const v of pool)v.root.visible=false
      const items=drive(time)
      const active=[]
      remote?.begin()
      for(const port of service)port.update(time,items.find(m=>m.transfer===port.side),eye,marks)
      for(const item of items) {
        const cargo=item.kind==='freight'
        const size=eye?eye.sample(item.x,item.y+.91,item.z,cargo?3.28+item.slide:3.27):Infinity
        if(!size)continue
        active.push(item)
        const v=(!cargo||!remote.available||size>=24)?vehicle(item,time):null
        if(cargo&&remote.available&&!v?.loaded){
          matrix.makeRotationY(item.yaw).setPosition(item.x,item.y+.018,item.z)
          remote.write(matrix,null,item)
          continue
        }
        v.used=time
        const {root}=v
        root.visible=true
        root.position.set(item.x,item.y+.018,item.z)
        root.rotation.y=item.yaw
        if(v.special)v.update(time,item)
        else v.update(time,item.distance,0)
      }
      for(let i=pool.length-1;i>=0;i--) {
        const v=pool[i]
        if(!v.root.visible && Math.abs(time-v.used)>50) {
          v.dispose()
          pool.splice(i,1)
        }
      }
      remote?.finish()
      return active
    },
    dispose(){
      for(const v of pool)v.dispose()
      for(const port of service)port.dispose()
      remote?.dispose()
    },
  }
}
