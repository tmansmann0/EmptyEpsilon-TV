import {stepAround} from './footwork.js'
import {counterStep} from './counter.js'
import * as T from 'three'
import { createDeckActor,ghostForm } from '../cast/deck/index.js'
import { raceBy } from '../../peoples/catalog.js'
import { createCrowd } from './crowd.js'
import { actorShadow } from './actor-shadow.js'
import { sightline } from './sightline.js'
import { crewDetail,rigPixels } from './crew-detail.js'

// A pier owns its cast, including seeds, clothing and action clocks.
// Below about ten pixels use the same shared crowd buffers as the apron.
// Promote only the people visible to this lens. The close rig resumes the
// exact current cue, including a half-completed handoff or a spray.
export function pierCrew(group,wall=false) {
  const lens=sightline()
  const crowd=createCrowd({capacity:32})
  group.add(crowd.root)
  let view,marks,preview
  const inverse=new T.Matrix4(),casts=[]
  function hire(spec){
    const root=new T.Group()
    const {species,role,seed=1}=spec
    const code=(seed&0x7fffffff)||2147483647
    const f=((Math.imul(code^(code>>>13),0x6d2b79f5)>>>0)+.5)/4294967296
    const form=species==='ghost'?ghostForm(code,role,spec.form):'full'
    const stature=species==='skandar'&&seed===202602?1:(raceBy(species)?.fullBody.scale??1)*(.895+.21*f)
    root.userData={...spec,form,stature}
    const person={...spec,form}
    let rig,cast,detail,atCounter
    const sidestep=r=>counterStep(r,atCounter)
    const pivot=r=>stepAround(r,atCounter.turnStep)
    function update(t,action,transition){
      const {x,y,z}=root.position
      const size=view?view.person(x,y+1,z,2.91):Infinity
      if(size>=rigPixels){
        if(!rig) {
          if(preview&&preview.remaining--<=0){
            preview.more=true
            return
          }
          rig=createDeckActor(spec)
          detail=crewDetail(rig.root)
          Object.assign(root.userData,rig.root.userData)
          root.add(rig.root)
          cast=actorShadow(root,rig.root)
        }
        rig.root.visible=true
        detail(size)
        atCounter=transition
        const turning=transition?.turnStep&&(!transition.turnStep.travel||species==='ktlitan')
        pivot.baseAction=action
        rig.update(t,turning?pivot:transition?.counter?sidestep:action,transition)
        casts.push(cast)
      }else{
        if(rig)rig.root.visible=false
        if(!size)return
        person.x=x
        person.y=y
        person.z=z
        person.yaw=root.rotation.y
        person.action=action??role
        person.turnStep=transition?.turnStep
        person.time=t
        crowd.add(person,size*2)
      }
    }
    return {root,update,dispose(){rig?.dispose();root.removeFromParent()}}
  }
  return {hire,begin(camera,target,budget){
    casts.length=0
    preview=budget
    view=lens.set(group,camera)
    if(!view)group.updateWorldMatrix(true,false)
    inverse.copy(group.matrixWorld).invert()
    marks=target
    return view
  },finish(lamp){
    for(const cast of casts)cast(marks,inverse,lamp,wall)
    crowd.finish()
  },dispose:crowd.dispose}
}
