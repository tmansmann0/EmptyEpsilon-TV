import {groundShadows} from './ground-shadows.js'
import {bed,liftMotion} from './hover-lift.js'
import {createLiftModel} from './lift-model.js'
import {cargoList,stowedCargo} from './freight-handling.js'

// One reserved right of way. The trolley remains in the scene while
// neither ramp is visible and during the operator’s return trip.
export function freightTrains(root,dispatch,crew,staff,props,wake){
  const model=createLiftModel(root),mesh=model.root,shadow=groundShadows(root,7,wake)
  let work,cart,cargo,run,time
  function sample(t){
    if(time===t)return cart&&work
    time=t
    const job=dispatch.active(t)
    if(job!==work){
      work=job
      if(job){
        run=liftMotion(job,crew)
        cargo=cargoList(job)
      }
    }
    if(work&&t>=run.first&&t<run.end)cart=run.at(t)
    else cart=null
    return cart&&work
  }
  staff.scheduled({sample(p,t){
    if(!sample(t))return false
    if(props.gear&&mesh.visible)stowedCargo(work,cargo,cart,t,props.gear)
    Object.assign(p,run.driver)
    return p
  }})
  if(dispatch.lanes?.length)staff.scheduled({sample(p,t){
    if(!sample(t)||!cart.mate)return false
    return Object.assign(p,cart.mate)
  }})
  return (t,eye)=>{
    mesh.visible=!!sample(t)
    if(mesh.visible){
      const px=eye?eye.sample(cart.x,cart.y,cart.z,cart.loose?.size?13:2):Infinity
      mesh.visible=!!px
      mesh.position.set(cart.x,cart.y,cart.z)
      mesh.rotation.set(cart.pitch,cart.yaw,cart.bank,'YXZ')
      if(mesh.visible)model.update(t,cart,work,cargo,px)
      if(mesh.visible&&cart.loose)for(const box of cart.loose.values()){
        if(box.y<.83)shadow.mark(box.x,.004,box.z,box.kind==='spar'?.96:.66,.55)
      }
      if(mesh.visible&&cart.y<bed+.07)shadow.mark(cart.x,0,cart.z,.91,1.93,cart.yaw)
    }
    shadow.finish()
  }
}
