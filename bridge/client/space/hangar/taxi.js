// The enamel fairings change by operator. The cockpit, underside and step
// all use shared geometry and materials from the fleet loader.
import {Group,MathUtils} from 'three'
import {mountHull} from './fleet-model.js'
import {disposeAssembly} from './assembly.js'

const enamel=[0xffac31,0x16bba7,0xe55642,0x4481db,0xf0e4ca,0x9270db]
const fold=Math.PI/2+Math.atan2(.515,.56)

export function taxiEnamel(seed) {return enamel[(seed>>>0)%enamel.length]}

// Foot positions in local metres, from the apron up to the starboard sill.
export const taxiEntrance=Object.freeze([
  [2.38,0,-.62],[1.906,.258,-.62],[1.636,.515,-.62],[1.38,.772,-.62]
].map(Object.freeze))

export function createTaxi({seed=0}={}) {
  const root=new Group()
  root.name='Kite sky taxi'
  let current=0,pose,stripe,disposed=false
  const ready=mountHull(root,'taxi',model=>{
    stripe=model.getObjectByName('Fairings')
    const hood=model.getObjectByName('Canopy'),glass=model.getObjectByName('Glass')
    const step=model.getObjectByName('Boarding')
    // The windscreen is one convex skin. A separate back-face pass
    // would draw the entire curved canopy twice.
    glass.material=glass.material.clone()
    glass.material.forceSinglePass=true
    stripe.material=stripe.material.clone()
    stripe.material.color.setHex(taxiEnamel(seed))
    pose=open=>{
      hood.rotation.x=glass.rotation.x=.927*MathUtils.smoothstep(open,0,.875)
      step.rotation.z=fold*(1-MathUtils.smoothstep(open,.375,1))
    }
    pose(current)
  })
  return {
    root,ready,
    update(_seconds,{open=0,operator}={}){
      if(operator!==undefined&&operator!==seed){
        seed=operator
        stripe?.material.color.setHex(taxiEnamel(seed))
      }
      if(disposed||current===open)return
      current=open
      pose?.(open)
    },
    dispose(){
      if(disposed)return
      disposed=true
      disposeAssembly(root)
    }
  }
}
