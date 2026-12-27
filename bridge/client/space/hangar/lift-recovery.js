import {Euler,Vector3 as V,Quaternion as Q} from 'three'
import {handle,gripX,railHeight} from './lift-load.js'
import {sideSteps} from './tread.js'
import {offset} from './plan.js'
import {clamp,ease} from './choreography.js'

const {sin,cos,min,max,abs,PI}=Math
const up=new V(0,1,0)
const axes=new Euler(0,0,0,'YXZ')
const yaw=(a)=>new Q().setFromAxisAngle(up,a)
const floor=(p,n)=>p.set(p.x,max(p.y,n),p.z)

export function resetGrip(p){
  p.parcel=false
  p.parcelGrip=p.reach=p.fromReach=undefined
  p.reachAcross=0
  p.reloading=false
  p.release=null
  p.left=p.right=null
}

function carry(p,item,port){
  const t=p.distance??0
  const length=(p.species==='ktlitan'?.773:.418)+(item.kind==='trunk'?.114:item.kind==='spar'?.085:0)
  const height=(p.species==='ktlitan'?1.04:1.084)+min(1,p.speed||0)*.021*sin(t*8.95)
  const dx=p.x-port.x,dz=p.z-port.z,c=cos(port.yaw),s=sin(port.yaw)
  return new V(dx*c-dz*s+length*sin(p.yaw-port.yaw),height,dx*s+dz*c+length*cos(p.yaw-port.yaw))
}

function grip(p,item,loc,weight,face,lifting=0,low=0){
  if(weight<=0)return
  p.parcel=true
  p.parcelGrip=weight
  p.reachAcross=lifting
  const width=item.kind==='spar'?.306:.273
  const dz=item.kind==='spar'?-.16:0
  // The handles turn with the fallen package, even on an end or on
  // its side. Catch the underside at the boot if one is face down.
  for(const side of [-1,1]){
    const end=new V(side*width*face,0,dz*face).applyQuaternion(loc.rotation).add(loc)
    end.y=max(.068,end.y-low)
    p[side<0?'right':'left']=end
  }
}

// A transfer has a single object. The receiver takes the underside
// first and slides their hands up to the grips after the giver lets go.
// Both skinned and distant actors target those same two world points.
function parcel(r,port,driver,helper,age,response,park,bed,flip){
  const {item,down,flight,recovery:k}=r
  const {bend,share,set,pass,stow,side,reverse}=k
  if(reverse)flip=PI-flip
  const face=flip?-1:1
  const u=age-response.start
  if(u>=set+.68)return
  let centre,rot
  if(u<bend){
    const pose=flight.at(age)
    centre=pose.p
    rot=pose.q
  }else if(u<share+.91){
    const lift=ease((u-bend-1.08)/1.15)
    const hand=ease((u-share+.34)/.81)
    const goal=carry(helper,item,port)
    centre=down.p.clone().lerp(goal,lift)
    // Roll a tipped case level as it leaves the floor. Lift the low
    // corner with the case so it never rotates through the tile.
    rot=down.q.clone().slerp(yaw(helper.yaw-port.yaw+flip),lift)
    // Keep the end of the rise explicit during the next step. An
    // omitted reach means a *full* crouch to the ordinary stoop pose.
    helper.reach=ease((u-bend)/.98)*(1-lift)
    if(lift<1){
      const v=up.clone().applyQuaternion(rot.clone().invert())
      floor(centre,abs(v.x)*item.size[0]+abs(v.y)*item.size[1]+abs(v.z)*item.size[2])
    }
    centre.lerp(new V(pass.x,1.075,pass.z),hand)
  }else{
    const reaching=ease((u-stow)/1.19)
    centre=new V(pass.x,1.075,pass.z).lerp(carry(driver,item,port),ease((u-share-.91)/.66))
    const z=park.z+item.z
    centre.lerp(new V(park.x+item.rail*side,bed+item.size[1],z),reaching)
    centre.y+=.043*sin(PI*reaching)
    rot=yaw(driver.yaw-port.yaw+PI+flip)
  }
  const a=offset(port,centre.x,centre.z)
  a.y=centre.y
  a.kind=item.kind
  a.rotation=rot.premultiply(yaw(port.yaw))
  if(u>=bend&&u<share+1.52){
    const reach=ease((u-bend+.02)/.88)*ease((share+1.52-u)/.58)
    grip(helper,item,a,reach,face)
  }
  if(u>=share&&u<set+.68){
    const reach=ease((u-share)/.73)*ease((set+.68-u)/.57)
    grip(driver,item,a,reach,-face,reach*ease((u-stow)/1.19),.113*(1-ease((u-share-.93)/.59)))
  }
  return u<set?a:null
}

function walk(p,track,u,origin){
  resetGrip(p)
  track.pose(u,p)
  p.reloading=true
  if(p.from==='stoop')p.reach=p.fromReach=0
  // At release the grips have already faded to the unladen pose.
  // Starting the next fade from the default tray would lift both arms.
  if(p.from==='tray'&&p.action!=='serve'&&p.action!=='tray')p.from='idle'
  p.time=p.seconds
  p.lift=p.grip=false
  p.road=null
  const pos=offset(origin,p.x,p.z,p.yaw)
  Object.assign(p,pos)
}

// The motion and the hand targets are sampled together, before either
// visibility or level of detail is considered. A second projector may
// join during a throw, a pickup, or the shared hold.
export function rescueMotion(job,bed){
  const hit=job.out.impact
  const {point,yaw:heading,response,spill,step,time,pace}=hit
  const port={...point,yaw:heading}
  const {start,seal,reset,flank}=response
  const flip=response.flip
  const loose=new Map()
  const shuffle=sideSteps((p,t)=>{
    const d=1-ease(t/reset)
    p.x=spill.rest.x*d
    p.z=spill.rest.z*d
  },.237)
  function active(t){return t>=hit.start&&t<hit.end}
  function move(cart,t){
    if(!active(t))return
    const dt=max(0,t-step),age=t-time,u=age-start
    cart.road=null
    cart.turn=cart.speed=cart.bank=cart.pitch=0
    cart.distance=hit.foot
    cart.y=bed
    let x=0,z=0,turn=0
    if(age<0){
      cart.speed=pace*min(1,dt/.56)
      z=dt<.56?dt*.5*cart.speed:pace*(dt-.28)
      cart.distance+=z
      cart.road={look:-.48*hit.sign*ease((t-hit.start)/.53),startle:ease((age+1.34)/.62),age}
    }else{
      const {p,q}=spill.deck.at(age)
      const f=clamp((u-seal)/reset)
      const remain=1-ease(f)
      x=p.x*remain
      z=p.z*remain
      cart.y=p.y
      axes.setFromQuaternion(q,'YXZ')
      cart.pitch=axes.x
      cart.bank=axes.z
      turn=axes.y
      cart.distance+=abs(p.x)*ease(f)
      cart.speed=abs(p.x)*6*f*(1-f)/reset
    }
    Object.assign(cart,offset(port,x,z,turn))
    return true
  }
  function people(cart,p,m,t){
    if(!active(t))return
    const age=t-time,u=age-start
    if(age<start){
      Object.assign(m,offset(port,flank,-job.trail))
      m.speed=0
      m.blend=0
      p.grip=ease((-u)/.34)
      return
    }
    if(u<seal){
      walk(p,response.driver,u,port)
      walk(m,response.helper,u,port)
      if(p.from==='push'&&p.blend<1){
        p.release={look:-.48*hit.sign,startle:ease((start+1.34)/.62),age:start}
        p.fromTime=(hit.foot+hit.advance+start*pace)/1.15
      }
      if(m.from==='idle'&&u<.9)m.fromTime=t-job.depart
      const grip=ease((u-seal+.76)/.76)
      if(grip>0){
        p.action='push'
        p.turnStep=null
        p.lift=true
        p.grip=grip
        p.left=offset(cart,gripX,handle)
        p.right=offset(cart,-gripX,handle)
        p.left.y=p.right.y=bed+railHeight
      }
    }else{
      const d=u-seal
      if(d<reset){
        // The field can translate sideways. The two people still
        // have to sidestep the full distance back to the crossing.
        const turnStep=shuffle(d)
        for(const a of [p,m]){
          a.speed=cart.speed
          a.time=t-(a===p?job.loadAt:job.depart)
          a.distance=cart.distance
          a.turnStep=turnStep
        }
        const pos=offset(cart,flank,-job.trail)
        Object.assign(m,pos)
        m.action='idle'
        m.from=null
        m.blend=1
      }
    }
    if(age>=0&&u<seal){
      // Use local positions for the carry path. Grips are in world
      // space, independent of the LOD or the camera doing the drawing.
      loose.clear()
      for(const r of spill.loads){
        const k=r.recovery
        if(u>=k.set+.68)continue
        const obj=parcel(r,port,p,m,age,response,spill.rest,bed,flip)
        if(obj)loose.set(r.item.lot,obj)
      }
      cart.loose=loose
    }
  }
  return {move,people,flank}
}
