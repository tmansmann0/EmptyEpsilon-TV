import {MathUtils} from 'three'
import {boarding} from './ferry-boarding.js'

const operators=[0xe87932,0x22a098,0xd84542,0x397bc1]

// Each ferry has independent transform nodes. Only the operator stripe
// and the pulsing beacon need individual copies of their materials.
export function ferryHull(model,seed) {
  const livery=model.getObjectByName('Livery')
  livery.material=livery.material.clone()
  livery.material.color.setHex(operators[(seed>>>0)%operators.length])
  const lights=model.getObjectByName('Beacon')
  lights.material=lights.material.clone()
  const gearSet=model.getObjectByName('Gear')
  const left=model.getObjectByName('FanPort'),right=model.getObjectByName('FanStarboard')
  const doors=boarding(model)
  return (time,open,gear,power,alarm)=>{
    const extension=MathUtils.smoothstep(gear,0,1)
    gearSet.position.y=2.74*(1-extension)
    gearSet.visible=extension>.001
    doors(open)
    const spin=.843*time+.563*power*Math.sin(time*1.396)
    left.rotation.z=-spin
    right.rotation.z=spin
    const pulse=.5+.5*Math.cos(time*8.45)
    lights.material.emissiveIntensity=.091+MathUtils.clamp(alarm,0,1)*(.28+3.47*pulse**4)
  }
}
