import {characterNPC,generateNPC} from '../../../client/npc.js'
import {neutralPose} from '../../../client/performance.js'
import {createPerformance} from '../../../client/space/cast/stage.js'

// Freeze the real call camera on this crew member's neutral pose. Orbit,
// lighting and the action clock continue to drive the deck rig alone.
export function reference(canvas,caption){
  let current
  return async data=>{
    if(!data){current=null;return}
    const {species,sex,seed,faction,uniform,character}=data
    const key=[species,sex,seed,faction,uniform,character].join('/')
    if(current?.key===key)return
    const request=current={key}
    canvas.style.visibility='hidden'
    caption.textContent='Loading hail…'
    let rig
    try{
      const npc=character?characterNPC(character):generateNPC({species,sex,seed,faction,uniform})
      rig=await createPerformance(species,null,npc)
      // A second selection might finish first, especially on the first
      // cold load of each species. Never label the old face as the new one.
      if(request!==current)return
      rig.renderPose(canvas,neutralPose())
      canvas.style.visibility=''
      caption.textContent='Hailing portrait'
    }catch(error){
      if(request!==current)return
      console.error(error)
      current=null
      caption.textContent='Hail unavailable'
    }finally{
      rig?.dispose()
    }
  }
}
