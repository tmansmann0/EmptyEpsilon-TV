import { seedOf } from '../../hangar-traffic.js'
import { relative } from './passengers.js'
import { clamp, movement } from './choreography.js'
import { createPet } from './pet.js'
import { groundShadows } from './ground-shadows.js'

const { PI, cos }=Math

// Both ends of Epsilon's ramp are on the moving cage. The vertical offset
// follows its travel, while the slope under feet follows the actual tread.
export function sill(z,a){
  return clamp((z-6.66)/.26)*(.017+.353*clamp((z-6.92)/1.726)+4.83*(1-a))
}

function excursion({variant,port,load}){
  const mirror=port?1:-1
  const left=1.29*mirror,right=-left
  const lead=movement([left,11.53,PI])
  const guest=movement([right,12.12,PI])
  const animal=variant===1||variant===2||variant===4
  const pet=animal?movement([0,10.27,PI]):null
  const far=-(3.81+load*1.35)
  const wait=variant===2||variant===4
  const target=[left,far]
  const friend=[right,1.16]
  // A commuter has brought a Whistleback. It will investigate the apron
  // before anyone else gets off. Sometimes it runs past the waiting owner.
  lead.hold(10.81,'idle').go(left,6.9).go(left,1.16)
  guest.hold(12.44,'idle').go(right,6.9).go(...friend)
  if(pet){
    const home=wait?far-5.28:far
    pet.hold(9.64).go(0,6.9,'walk',1.35).go(0,home,'run',2.85)
      .hold(wait?6.22:3.37,'idle',friend)
    lead.hold(.84,'idle',[0,home]).hold(1.67,wait?'panic':'greet',[0,home])
      .go(...target,wait?'run':'hurry',wait?2.8:1.65)
      .hold(2.68,wait?'point':'idle',wait?[0,home]:[0,far])
    guest.hold(1.18,'idle',target).hold(3.41,wait?'point':'laugh',target)
      .hold(6.66,'inspect',target)
    if(wait){
      pet.go(-2.88*mirror,far-2.36,'run',2.78)
        .hold(1.37,'idle',target)
      lead.until(pet.at-.32,'greet',[-2.88*mirror,far-2.36])
    }
    pet.go(left-.84*mirror,far,'walk',1.37)
    const at=Math.max(lead.at,pet.at)+.33
    pet.until(at,'idle',target).hold(7.4,'idle',target)
    lead.until(at,'idle',[0,far]).hold(6.82,'pet',[0,far])
      .hold(1.92,'relief',friend)
    guest.until(at+1.25,'idle',target).hold(4.63,variant===4?'cheer':'greet',target)
    // Come back for a second scratch from the other passenger. The
    // receiving hand is .6 m forward, directly over the small animal's head.
    pet.go(0,far+1.19,'walk',1.62).go(right+.84*mirror,1.16,'hurry',2.21)
      .hold(.63,'idle',friend)
    guest.until(pet.at,'idle',[0,1.16]).hold(6.43,'pet',[0,1.16])
      .hold(1.91,'laugh',[left,1.16])
    pet.hold(7.12,'idle',friend).go(0,3.88,'walk',1.34).hold(3.81,'idle',[left,1.16])
    lead.go(left,1.16).hold(1.19,'idle',friend).until(49.42,'chat',friend)
    pet.until(60,'idle',friend).go(0,8.73,'walk',1.33).go(0,10.27,'walk',.94)
      .hold(1.23,'idle',PI).until(130,'idle')
    guest.until(49.42,'idle',[left,1.16])
  }else{
    // Other visits are a quick walk-round and a joint inspection. Stay
    // on the apron side of the lift and return via the lit edge stripes.
    lead.hold(3.56,'scan',friend).go(5.18*mirror,far).hold(7.18,'inspect',[8*mirror,8])
      .hold(4.48,'scan',[0,6]).go(left,1.16).until(49.42,'idle',friend)
    guest.hold(4.58,'negotiate',[left,1.16]).go(right,far).hold(7.27,'scan',[0,10])
      .hold(4.56,'point',[5*mirror,far]).go(...friend).until(49.42,'idle',[left,1.16])
  }
  lead.hold(5.04,'idle',friend).hold(4.61,'chat').hold(5.68,'greet',[0,8])
  guest.hold(5.04,'chat',[left,1.16]).hold(4.61,'idle').hold(7.83,'idle',[0,8])
  for(const path of [lead,guest]){
    const [x,z]=path.home
    path.go(x,6.93).go(x,z).hold(1.19,'idle',PI).until(130,'idle')
  }
  return {paths:[lead,guest],pet}
}

// All three paths are sampled from the same ship clock. No arrival or
// departure depends on the visibility or previous frame of a particular TV.
export function shipboard({slot,crew,clock,staff,rig,wake}){
  if(!crew.species.length)return {update(){},dispose(){}}
  const pet=createPet(slot.seed)
  const marks=groundShadows(rig.close,1,wake)
  const size=.722
  pet.root.scale.setScalar(size)
  rig.close.add(pet.root)
  let event,turn,disposed=false
  function visit(state){
    if(turn!==state.turn){
      turn=state.turn
      event=excursion(state)
    }
    return event
  }
  for(let i=0;i<2;i++){
    const seed=seedOf(crew.seed,slot.seed,'watch',i)
    const species=crew.species[seed%crew.species.length]
    const identity={seed,species,form:'full',outfit:i?'off-duty':'uniform',faction:crew.faction}
    staff.scheduled({sample(p,t){
      if(disposed)return false
      const state=clock.read(t)
      if(!state.a)return false
      visit(state).paths[i].pose(state.elapsed,p)
      Object.assign(p,relative(slot,p.x,p.z,sill(p.z,state.a),p.yaw),identity)
      p.time=p.action==='idle'?t:p.seconds
      if(p.from==='idle')p.fromTime=t
      return p
    }})
  }
  const move={}
  return {update(t,state,ppm){
    const path=visit(state).pet
    pet.root.visible=!!path&&state.a>0&&ppm>2
    if(pet.root.visible){
      path.pose(state.elapsed,move)
      const h=sill(move.z,state.a)
      pet.root.position.set(move.x,h,move.z)
      pet.root.rotation.y=move.yaw
      const slope=move.z>=6.92&&move.z<=8.646?Math.atan(.353/1.726):0
      pet.root.rotation.x=-cos(move.yaw)*slope
      move.distance/=size
      pet.update(t,move)
      marks.stamp('pool',move.x,h+.018,move.z,-PI/2,.72,.41,.74,slope)
    }
    marks.finish()
  },dispose(){
    disposed=true
    pet.root.removeFromParent()
    pet.dispose()
  }}
}
