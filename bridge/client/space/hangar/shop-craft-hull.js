import * as T from 'three'
import { mountHull } from './fleet-model.js'

// Workshop variants share one packed set of maps and a common bench.
// Their offsets on the Blender presentation floor aren't flight poses.
export function airframe(root,fast,{top,bottom}) {
  const frame=new T.Group(),motor=new T.Group(),rotor=new T.Group(),coils=new T.Group()
  const rails=new T.Group()
  rails.name='Extraction rails'
  frame.name='Airframe'
  motor.name='Exchange engine'
  rotor.name='Impeller'
  coils.name='Plasma windings'
  motor.add(coils,rotor)
  root.add(frame,motor,rails)
  const prefix=fast?'Interceptor':'Courier'
  let drive,winding,charge=0
  function power(value) {
    charge=value
    if(winding) {
      winding.color.setScalar(charge)
      winding.emissiveIntensity=2.47*charge
    }
    if(drive) {
      drive.color.setScalar(.017+.591*charge)
      drive.emissiveIntensity=2.7*charge
    }
  }
  const ready=mountHull(frame,'shop-craft',model=>{
    // Bind moving parts in cartridge space, even when an operator has
    // already begun extracting the cartridge while the file was loading.
    const cassette=model.getObjectByName('Cartridge')
    const fan=model.getObjectByName('Impeller')
    const lamps=model.getObjectByName('Windings')
    const slide=model.getObjectByName('Slide')
    cassette.name='Exchange engine / enamel'
    fan.name='Impeller / enamel'
    lamps.name='Plasma windings / light'
    for(const part of [cassette,fan,lamps,slide])part.position.set(0,0,0)
    rails.add(slide)
    motor.add(cassette)
    rotor.add(fan)
    coils.add(lamps)
    winding=lamps.material=lamps.material.clone()
    for(const part of [...model.children]) {
      if(!part.name.startsWith(prefix)) {
        part.removeFromParent()
        continue
      }
      part.position.set(0,0,0)
      const name=part.name.slice(prefix.length)
      if(name==='Upper'||name==='Lower') {
        part.name=name+' shutter / shell'
        const hinge=name==='Upper'?top:bottom
        hinge.add(part)
      } else if(name==='Glass') {
        part.material=part.material.clone()
        part.material.forceSinglePass=true
        part.material.depthWrite=false
      } else if(name==='Drive') {
        drive=part.material=part.material.clone()
      }
    }
    power(charge)
  })
  return {ready,power,motor,rotor,rails}
}
