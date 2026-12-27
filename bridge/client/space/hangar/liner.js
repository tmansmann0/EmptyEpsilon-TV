import * as T from 'three'
import { disposeAssembly } from './assembly.js'
import { mountHull } from './fleet-model.js'
import { livery, reflections } from './liner-art.js'
import { lighting } from './liner-hull.js'
import { mechanisms } from './liner-machines.js'
import { rig } from './salvager-rig.js'

// Metres, Y up, bow to +X. The visitor-facing loading side is +Z.
// Use the last absolute port clock even if the file arrives mid-stroke.
export function createLiner({seed=0}={}) {
  const root=new T.Group(),spec=livery(seed)
  root.name=spec.line+' '+spec.code
  let move,time=0
  const ready=mountHull(root,'liner',model=>{
    rig(model,['Ramp','Visor','Shrouds','Lines','Crane','Spreader','Carrier','Pallet','Lift','Rack'],
      [-65,0,-15],[16,30,56])
    const panels=model.getObjectByName('Livery')
    panels.material=panels.material.clone()
    panels.material.color.setHex(spec.mark)
    const pools=reflections()
    lighting(pools)
    move=mechanisms(model,pools,spec)
    model.add(pools.build())
    move(time)
  })
  return {root,ready,update(t){time=t;move?.(t)},dispose:()=>disposeAssembly(root)}
}
