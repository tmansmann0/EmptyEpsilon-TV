import * as T from 'three'
import { disposeAssembly } from './assembly.js'
import { reflections } from './liner-art.js'
import { mountHull } from './fleet-model.js'
import { fleet } from './salvager-kit.js'
import { davit } from './salvager-davit.js'
import { rig } from './salvager-rig.js'

// The Blender rig works in longitudinal sections, +X fore and +Z
// starboard. The mounting root remains neutral in pad coordinates.
export function createSalvager({seed=0}={}) {
  const root=new T.Group(),spec=fleet(seed)
  root.name=spec.name+' '+spec.number
  let move,time=0
  const ready=mountHull(root,'salvager',model=>{
    model.rotation.y=Math.PI/2
    rig(model,['Shoulder','Forearm','Winch','Yoke','Cables','Skiff','Scanner'],[-6,0,-9],[6,15,21])
    const pools=reflections()
    pools.add(0,.014,-1.855,49.273,25.684,0x030713,.81)
    pools.add(-5,.028,-11.657,38.154,11.264,0x030611,.77)
    pools.add(13,.023,12.424,5.623,13.553,0x020710,.763)
    pools.add(13,.018,17.42,4.666,3.991,0xffc075,.294)
    for(const s of [-1,1]) {
      pools.add(s*3.716,2.465,3.41,4.28,6.034,0xffb361,.417)
      pools.add(s*3.468,7.619,-5.212,5.31,6.533,0x67c3f2,.34,true)
      pools.add(13+s*1.191,2.439,5.821,3.765,3.544,0xffb861,.43)
      for(const [x,z,w] of [[16.773,5.386,4.056],[7.686,5.286,3.353],[12.831,-8.173,5.139]])
        pools.add(s*x,.019,z,w+2.287,4.637,0x01030a,.84)
    }
    move=davit(model,pools,spec)
    move(time)
  })
  return {root,ready,update(t){time=t;move?.(t)},dispose:()=>disposeAssembly(root)}
}
