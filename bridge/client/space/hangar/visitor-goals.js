import {Vector3} from 'three'
import {seedOf} from '../../hangar-traffic.js'
import {relative} from './passengers.js'
import {crowdAnchor} from './crowd.js'
import {tidelineKit} from './tideline-kit.js'
import {gallery} from './visitor-gallery.js'
import {wayfinder} from './visitor-wayfinder.js'
import {steps} from './visitor-steps.js'
import {sharedBreaks} from './visitor-breaks.js'

// Each party replaces part of the old ten-person Flight Control crowd.
// Local metre-space routes belong to the building, never the camera.
function party(slot,staff,story,upper){
  const {face}=slot,{cast,kind,roles,offset,period,plan,play,radius}=story
  const c=Math.cos(face.yaw),s=Math.sin(face.yaw)
  const centre=relative(face,story.x,-1.73,kind==='gallery'?4.6:1)
  let active=false,current
  for(const body of cast){
    staff.scheduled({sample(person){return active&&Object.assign(person,body)}})
  }
  const grips=cast.map(()=>new Vector3())
  function read(t){
    const round=Math.floor((t+offset)/period)
    if(current?.round!==round){
      const epoch=round*period-offset
      // Each ground activity is shorter than the next complete visit
      // upstairs. At most one traveller can approach during this break.
      let visit=upper?.read(epoch)
      if(visit&&visit.epoch+visit.review<epoch)visit=upper.read(epoch+period)
      const postcard=visit&&{at:visit.epoch+visit.review-epoch,shared:visit.met}
      current=plan(round,cast,postcard)
      current.round=round
      current.epoch=epoch
    }
    return current
  }
  function update(t,eye,kit){
    const size=eye?eye.sample(centre.x,centre.y,centre.z,radius):Infinity
    active=size>0
    if(!active)return
    const day=read(t),u=t-day.epoch
    for(let i=0;i<cast.length;i++){
      const p=day.tracks[i].pose(u,cast[i])
      const {x,z}=p
      p.x=face.x+c*x+s*z
      p.z=face.z+c*z-s*x
      p.yaw+=face.yaw
      p.right=null
      p.serving=p.action==='handoff'||p.action==='receive'
      p.prop=kind!=='gallery'||i!==0||p.action!=='show'
      p.time=p.action==='idle'?t:p.seconds
      if(p.from==='idle')p.fromTime=t
    }
    // Bodies remain in the normal crowd at distance. The lens only
    // decides whether the small props are worth submitting.
    if(size<1.65)kit=null
    kit?.at(face,size)
    play(day,u,cast,kit)
    for(let i=0;i<cast.length;i++){
      const p=cast[i]
      // Override the close rig's generic inspection and exchange poses.
      // The slate and the small wings stay on the crowd's exact grips.
      if(!p.prop||p.serving)p.right=crowdAnchor(p,'right',grips[i])
      if(kit&&(p.action==='camera'||p.action==='selfie'))kit.flash(p,1-Math.abs(p.time-2.1)*8)
    }
  }
  return {kind,slot,cast,roles,period,offset,read,update,retire(){active=false}}
}

export function createVisitorGoals({plan,staff,crew}){
  const sites=crew.species.length?plan.ships.filter(s=>s.face&&s.type==='control'):[]
  const kit=tidelineKit(Math.max(1,sites.length)),groups=[]
  kit.root.name='Flight Control · visitors'
  for(const slot of sites){
    const key=seedOf('visitors',slot.seed,crew.seed)
    function troupe(name,build){
      const id=seedOf(key,name)
      const story=build(slot,id)
      story.cast=story.roles.map(role=>{
        const seed=seedOf(id,role)
        return {seed,species:crew.species[seed%crew.species.length],faction:crew.faction,
          role:'guest',form:'full',outfit:role==='clerk'?'uniform':'off-duty'}
      })
      return story
    }
    const upper=party(slot,staff,troupe('gallery',gallery))
    const [map,stage]=sharedBreaks(key,troupe('wayfinder',wayfinder),troupe('steps',steps))
    groups.push(upper,party(slot,staff,map,upper),party(slot,staff,stage,upper))
  }
  let disposed=false
  return {groups,root:kit.root,update(t,eye){
    if(disposed)return
    kit.begin()
    for(const group of groups)group.update(t,eye,kit)
    kit.finish()
  },dispose(){
    if(disposed)return
    disposed=true
    for(const group of groups)group.retire()
    kit.dispose()
  }}
}
