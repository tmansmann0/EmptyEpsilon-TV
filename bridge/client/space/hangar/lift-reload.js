import {movement,delta} from './choreography.js'
import {separationXZ} from './footways.js'

const {sin,cos,abs,PI,min,max,atan2}=Math
const bearings=[0,1,-1,2,-2,3,-3,4].map(i=>i*PI/4)
const wide=who=>who.species==='ktlitan'

// Walk around the resting boxes. The local visibility graph is rebuilt
// after each pickup. Removing a box can open up a previously blocked
// shortcut. Keep both workers on their own side of live traffic.
function route(a,b,blocks){
  function clear(p,q){
    const dx=q.x-p.x,dz=q.z-p.z
    for(const {x,z,r} of blocks){
      const t=min(1,max(0,((x-p.x)*dx+(z-p.z)*dz)/(dx*dx+dz*dz||1)))
      if((p.x+dx*t-x)**2+(p.z+dz*t-z)**2<r*r)return false
    }
    return true
  }
  if(clear(a,b))return [b]
  const points=[{...a,cost:0},{...b,cost:Infinity}]
  for(const {x,z,r} of blocks)for(const theta of bearings){
    const p={x:x+sin(theta)*r*1.09,z:z+cos(theta)*r*1.09,cost:Infinity}
    if(p.z<2.58&&clear(p,p))points.push(p)
  }
  for(;;){
    let best
    for(const p of points)if(!p.visited&&p.cost<(best?.cost??Infinity))best=p
    if(!best)return
    if(best===points[1]){
      const list=[]
      for(let p=best;p.parent;p=p.parent)list.push(p)
      return list.reverse()
    }
    best.visited=true
    for(const p of points){
      if(p.visited)continue
      const cost=best.cost+separationXZ(p,best)+.043
      if(cost<p.cost&&clear(best,p)){p.cost=cost;p.parent=best}
    }
  }
}

function face(track,yaw,action='idle'){
  const angle=abs(delta(track.end.yaw,yaw))
  if(angle>.17)track.hold(.17+.316*angle,action,yaw)
}

function follow(track,points,loaded=false){
  for(const {x,z} of points){
    const yaw=atan2(x-track.end.x,z-track.end.z)
    if(abs(delta(track.end.yaw,yaw))>.89)face(track,yaw,loaded?'tray':'idle')
    track.go(x,z,loaded?'serve':'walk',loaded?1.15:1.34)
  }
}

function approach(track,r,blocks,radius,flip){
  const {p}=r.down
  // Face the fallen handles. Taking whichever side happened to be
  // closest used to spin an already upright case through a half-turn.
  const {x,y,z,w}=r.down.q
  const upright=Math.abs(2*(x*y+z*w))>.73
  const incoming=atan2(p.x-track.end.x,p.z-track.end.z)
  const heading=upright?incoming:atan2(2*(y*w-x*z),1-2*(y*y+z*z))+flip
  // The handles are paired. A case picked up from the other side
  // keeps that orientation on the rack and through unloading.
  const near=cos(heading-incoming)<0?PI:0
  const arm=max(radius,(upright?r.depth:max(r.item.size[1],r.item.size[2]))+.213)
  const obstacle={x:p.x,z:p.z,r:min(arm-.031,max(r.depth,r.width)+.181)}
  const avoid=[...blocks,obstacle]
  for(const a of bearings){
    const yaw=heading+near+a,x=p.x-arm*sin(yaw),z=p.z-arm*cos(yaw)
    if(z>2.49||blocks.some(b=>separationXZ(b,{x,z})<b.r))continue
    const path=route(track.end,{x,z},avoid)
    if(path)return {path,yaw,reverse:cos(yaw-heading)<0}
  }
}

// Two members of the same flight crew. The operator flags down their
// companion and works the lift while the companion retrieves the
// actual fallen cases, one at a time. Both hold each one at transfer.
export function reloadPlan(job,hit,spill){
  const {sign:s,pace,advance}=hit
  const {loads,rest}=spill
  const trail=job.trail
  const start=-.83
  const driver=movement([0,advance+pace*start-trail,0],'push')
  const flank=-s*(wide(job.who)||wide(job.mate)?1.79:1.42)
  const helper=movement([flank,-trail,0])
  const hazard=driver.go(-s*1.63,.23,'run',2.85).at
  driver.hold(1.34,'panic',s*1.28)
  driver.hold(1.52,'protest',s*1.14)
  driver.hold(1.36,'wave',[flank,-trail]).hold(1.12,'point',[0,-2])
  helper.hold(hazard+.29,'idle',s*.395).hold(1.52,'panic',s*1.25)
  helper.hold(1.92,'inspect',[0,.28]).hold(.95,'salute',[0,.28])

  const forward=s*PI/2
  const flip=job.sa*job.from.pad.s===s?0:PI
  const reach=wide(job.who)?1.19:.824,other=wide(job.mate)?.86:.554
  const dock={x:rest.x-reach*s,z:rest.z}
  const give=wide(job.who)?.84:.537
  const pass={x:dock.x-give*s,z:dock.z}
  const wait={x:pass.x-other*s,z:pass.z}
  const loose=new Set(loads)
  function obstacles(skip,margin){
    const blocks=[]
    for(const r of loose)if(r!==skip){
      const {x,z}=r.down.p
      blocks.push({x,z,r:max(r.width,r.depth)+margin})
    }
    return blocks
  }
  // Approach the controls around the nose. Both workers are outside
  // the lane by the time traffic begins to move again.
  const path=route(driver.end,{x:dock.x,z:1.48},obstacles(null,.23))
  if(!path)return
  follow(driver,path)
  follow(driver,[dock])
  face(driver,forward)
  driver.hold(1.58,'scan')
  face(driver,-forward)
  let last=driver.at
  const pickup=[]
  for(let i=0;i<loads.length;i++){
    // Load the far side of each pair first. A double-length carrier
    // must wait for both of its opposite cells to be filled.
    const choices=[...loose].filter(a=>![...loose].some(b=>s*(b.item.x-a.item.x)>.01&&
      abs(a.item.z-b.item.z)<a.item.size[0]+b.item.size[0]))
    choices.sort((a,b)=>separationXZ(a.down.p,helper.end)-separationXZ(b.down.p,helper.end))
    let pick
    for(const r of choices){
      const blocks=obstacles(r,.19)
      const at=approach(helper,r,blocks,wide(job.mate)?.901:.524,flip)
      if(!at)continue
      const way=route(at.path.at(-1),wait,blocks)
      if(way){pick={r,at,way};break}
    }
    if(!pick)return
    const {r,at,way}=pick
    loose.delete(r)
    const {item}=r
    follow(helper,at.path)
    const turn=abs(delta(helper.end.yaw,at.yaw))
    if(turn>.016)helper.hold(.19+.316*turn,'idle',at.yaw)
    const bend=helper.at
    helper.hold(2.3,'stoop')
    const rise=helper.at
    follow(helper,way,true)
    face(helper,forward,'tray')
    helper.until(max(helper.at,last)+.42,'tray',forward)
    const share=helper.at
    driver.until(share,'inspect',-forward)
    helper.hold(1.52,'tray')
    driver.hold(1.58,'tray')
    // With the load now held by the receiver, the gatherer can turn
    // back for another. Keep both sets of palms on it during the lift.
    face(driver,forward,'tray')
    driver.go(dock.x,rest.z+item.z,'serve')
    face(driver,forward,'tray')
    const stow=driver.at
    driver.hold(1.87,'tray')
    driver.go(dock.x,dock.z,'walk')
    face(driver,-forward)
    last=driver.at
    r.recovery={bend,rise,share,stow,set:stow+1.19,dock,pass,side:-s,reverse:at.reverse}
    pickup.push(r)
  }
  helper.hold(2.23,'inspect',forward).hold(1.7,'relief')
  follow(helper,[{x:rest.x+flank,z:rest.z-trail-1.19}])
  helper.until(max(helper.at,last+6.12),'inspect',forward)
  follow(helper,[{x:rest.x+flank,z:rest.z-trail}])
  face(helper,0)
  driver.hold(1.81,'scan',forward).hold(1.47,'salute',-forward)
  follow(driver,[{x:dock.x,z:rest.z-trail},{x:rest.x,z:rest.z-trail}])
  face(driver,0)
  const seal=max(driver.at,helper.at)+.84
  driver.until(seal,'idle',0)
  helper.until(seal,'idle',0)
  // The floor is now clear. Walk the side-shift back to the original
  // stop line and ask for a fresh gap, never reuse the missed crossing.
  const reset=abs(rest.x)/.973+.7
  return {pickup,driver,helper,start,flank,flip,seal,reset,end:hit.time+start+seal+reset+.78}
}
