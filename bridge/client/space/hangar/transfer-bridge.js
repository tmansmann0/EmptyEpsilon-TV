import * as T from 'three'
import { cabinetInset } from '../../hangars.js'
import { mountHull } from './fleet-model.js'

// One longitudinal sleeve in metres, pivot at the leading return.
// The last .484 m of travel runs inside the ship's terminal fitting.
const depth=.68,seat=.484,overlap=.064
const {abs,atan2,ceil,hypot,max,min,PI,sign}=Math

export function bridge(root,hit,curb,wake) {
  const side=sign(hit.x),air=side<0,base=air?1.29:.639
  const x=side*(curb-cabinetInset),dx=hit.x-x,dy=hit.y-base
  const length=hypot(dx,dy)
  const count=min(8,max(2,ceil(length/6.12)))
  const section=(length-min(seat,length*seat/depth))/count
  let apply,contact=0
  mountHull(root,'transfer-bridge',model=>{
    const type=air?'Air':'Fuel'
    const source=model.getObjectByName(type)
    const seal=model.getObjectByName(type+'Seal')
    model.clear()
    model.name=air?'Passenger bridge':'Propellant feed'
    model.position.set(x,base,hit.z)
    model.rotation.set(-atan2(dy,abs(dx)),-side*PI/2,0,'YXZ')
    // The final sleeve emerges from inside its predecessor at its
    // original length. Stop completed sections at their return lips.
    const sleeves=new T.InstancedMesh(source.geometry,source.material,count)
    sleeves.name=type+' sleeves'
    sleeves.instanceMatrix.setUsage(T.DynamicDrawUsage)
    const w=air?1.59:.58,h=air?1.21:.58
    sleeves.boundingBox=new T.Box3(new T.Vector3(-w,-h,-.08),new T.Vector3(w,h,length))
    sleeves.boundingSphere=sleeves.boundingBox.getBoundingSphere(new T.Sphere())
    seal.rotation.set(0,0,0)
    const m=new T.Matrix4()
    model.add(sleeves,seal)
    apply=()=>{
      model.visible=contact>.003
      if(!model.visible)return
      const end=length*contact,cover=min(1,end/depth)
      const travel=max(.00001,end-cover*seat)
      seal.position.set(0,0,end)
      seal.scale.set(1,1,cover)
      sleeves.count=min(count,ceil(travel/section))
      for(let j=0;j<sleeves.count;j++){
        const extension=min(travel,(j+1)*section)
        const radius=1-.017*j
        const span=min(extension,section+overlap)
        sleeves.setMatrixAt(j,m.makeScale(radius,radius,span).setPosition(0,0,extension))
      }
      sleeves.instanceMatrix.needsUpdate=true
    }
    apply()
    wake?.()
  })
  return u=>{
    const next=min(1,max(0,u))
    if(contact===next)return
    contact=next
    apply?.()
  }
}
