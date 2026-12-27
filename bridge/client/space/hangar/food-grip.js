import {crowdAnchor} from './crowd.js'
import {mix} from './choreography.js'

const {sin,cos,PI,min,floor,abs}=Math
// The meal mesh loses slices from its +Z side. Turn that edge toward the
// diner. Centre the *remaining* portion on the palm as the meal disappears.
const edge=[1,.533,.085,-.27,-.604,-.856]
export function servingSize(seed,amount){
  const stage=5*(1-amount),i=min(4,floor(stage)),u=stage-i
  const dish=abs(seed|0)%3
  const radius=dish===1?.0561:.075
  const width=mix(edge[i],edge[i+1],u)
  return {offset:radius*(1-width)*.5,depth:radius*(1+width)*.5,
    height:(dish===0?.045:.037)*(1-(i===4?u*.52:0))}
}

// Far actors use the same moving endpoint as the crowd batch. A skinned
// diner replaces this placement with the final post-blend palm at draw time.
export function holdMeal(p,kit,seed,amount,plate,lift=1){
  const {offset,depth,height}=servingSize(seed,amount)
  const up=p.bite||0
  const c=cos(p.yaw),s=sin(p.yaw)
  const hip=crowdAnchor(p,'hip'),mouth=crowdAnchor(p,'mouth')
  const seated=p.action==='lounge'||p.action==='crossleg'
  const reach=(p.species==='ktlitan'?.638:seated?.26:.364)+.031*sin(p.time*1.2)
  const side=seated?-.338:-.234
  const hand={
    x:mix(hip.x+c*side+s*reach,mouth.x+s*depth,up),
    y:mix(hip.y+(seated?.393:.283)+.023*sin(p.time*1.58),mouth.y-height,up),
    z:mix(hip.z-s*side+c*reach,mouth.z+c*depth,up)
  }
  if(plate&&lift<1){
    hand.x=mix(plate.x+s*offset,hand.x,lift)
    hand.y=mix(plate.y,hand.y,lift)
    hand.z=mix(plate.z+c*offset,hand.z,lift)
  }
  p.right=hand
  p.food={kind:'burger',held:true,seed,amount,offset,depth,height,lift,
    x:hand.x-s*offset,y:hand.y,z:hand.z-c*offset,yaw:p.yaw+PI,pitch:-.14*up}
  kit?.put(p.food)
  return p.food
}
