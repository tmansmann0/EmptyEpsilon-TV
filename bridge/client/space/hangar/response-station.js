// Fixed wall infrastructure. All distances, even between the two-scale
// carrier and orbital halls, are in metres relative to the landing pad.
// +Z from a locker points through its shutter, towards the open hall.
import {Vector3 as V} from 'three'
import {ease,mix,clamp,delta} from './choreography.js'

const {PI,max,min,abs,floor,sin,cos,hypot}=Math
export const dock={fire:0,survey:1,legs:2,cut:6,sweep:12,jack:14,escort:16,return:18,
  skate:20,capstan:24,camera:26,access:27,reserve:28,medic:30,porter:34,bench:35}
// The same two craft wait in the wall, leave it, work, and return.
// Their cradle heights also set the inspection slots in the shutters.
export const onWatch=[
  {name:'fire',id:dock.fire,kind:'fork',scale:1.47,height:1.34,belly:.177,foot:.4},
  {name:'scan',id:dock.survey,kind:'lens',scale:1.05,height:1.052,belly:.366,foot:.23}
]
export const bayCount=36,columns=9,pitch=10.6,storey=9.8
export const rampX=i=>(i%columns-(columns-1)/2)*pitch
export const rampY=i=>floor(i/columns)*storey
const unit=new V(0,1,0)

export function responseStation(slot){
  const scale=slot.z>=260?130:100
  const side=slot.lane===2?1:-1
  const yaw=-side*PI/2
  // Centred in the first full-width shutter on each side of the chamber.
  const origin=new V(side*(9.966*scale-9.4)-slot.x,.71*scale,(side===1?2.417:4.757)*scale-slot.z)
  const inboard=new V(-side,0,0),right=new V(0,0,side)
  const at=(x,y,z)=>origin.clone().addScaledVector(right,x).addScaledVector(inboard,z).setY(origin.y+y)
  const home=(i,h=0)=>at(rampX(i),rampY(i)+h,0)
  return {slot,side,yaw,origin,inboard,right,at,home,scale}
}

// Inertial acceleration to the speed cap, constant-speed cruise, and
// symmetrical braking. Times are established when dispatch plans the run.
function motor(d,acc,speed){
  const a=min(speed/acc,Math.sqrt(d/acc))
  const v=a*acc,t=a+d/max(.001,v)
  function at(time){
    const x=min(max(time,0),t),r=min(x,t-x)
    if(r<a){
      const move=.5*acc*r*r
      return x>t*.5?d-move:move
    }
    return v*(x-a*.5)
  }
  return {at,t}
}

// Outbound and inbound paths are sampled analytically, including when a
// projector is opened midway through a call. No despawning at a radius.
export function flightLeg(station,id,dest,{height=0,heading=station.yaw,fast=false,heavy=false,clearance=0}={}){
  const origin=station.home(id,height)
  const distance=max(1,abs(origin.x-dest.x))
  const run=hypot(distance,dest.z-origin.z)
  const through=motor(run,fast?28:heavy?9.4:16.4,fast?89:heavy?48:65)
  // Leave perpendicular to the wall before merging into an overhead
  // lane. Do not turn across the dividers or graze an adjacent locker.
  const vertical=max(origin.y,dest.y+24,station.origin.y+47+clearance)
  const down=motor(vertical-dest.y,fast?22:heavy?7.9:13.5,fast?43:heavy?22:31)
  const dive=through.t-min(down.t*.28,through.t*.18)
  // Lift a shelf-mounted unit off its charging pads before translating.
  // Sampling this path backwards sets it down again after braking.
  const lift=onWatch.some(unit=>unit.id===id)?.54:0
  const door=1.73
  const duration=door+dive+down.t
  const yaw=station.yaw,twist=delta(yaw,heading)
  function sample(t){
    const u=t-door,d=through.at(u),a=d/run
    const k=clamp((d-13)/(run-13||1))
    const h=ease((d-13)/max(41,min(210,run*.42)))
    const offset=mix(origin.z,dest.z,ease(k))
    const drop=down.at(u-dive)
    const raised=lift*ease((t-.71)/.94)
    const p=new V(mix(origin.x,dest.x,a),mix(origin.y+raised,vertical,h)-drop,offset)
    const facing=yaw+twist*ease((a-.36)/.64)
    const open=ease(t/1.54)*(1-ease((d-15)/34))
    return {p,yaw:facing,open,resting:t<=(lift?.71:door),arrived:t>=duration,
      active:clamp((t-.61)/1.06),altitude:vertical-drop-dest.y}
  }
  return {station,id,origin,dest,duration,sample}
}

export function sortie(station,id,at,p,end,q=p,options={}){
  const out=flightLeg(station,id,p,options)
  const back=flightLeg(station,id,q,{...options,heading:options.returnHeading??options.heading})
  const launch=at-out.duration,finish=end+back.duration
  const sample=t=>t<=at?out.sample(t-launch):t>=end?back.sample(finish-t):undefined
  return {id,launch,at,end,finish,out,back,sample}
}

// A carrier leaves its rack with a vehicle on the beams. First it puts
// the tyres down, then unloads the lifting field. It waits aloft while
// the ground vehicle works, re-acquiring it only after the wheels stop.
export function delivery(station,id,at,p,end,q,heading,options={}){
  const rise=2.94
  const path=sortie(station,id,at-rise,p,end+rise,q,{heavy:true,heading,...options})
  function sample(t,pivot){
    const leg=path.sample(t)
    const origin=t<at?p:q
    const stage=leg?.p??origin
    const pickup=max(at-t,t-end)
    const power=ease((pickup-.26)/1.74)
    const climb=1-ease((pickup+4.54)/4.5)
    const anchor=stage.clone()
    const guide=leg?.yaw??heading
    // No decorative hook. The carrier tracks the real load and only
    // banks away when the load is supported on the deck.
    const angle=guide-heading
    const live=leg?.active??1
    const local=point=>point.sub(origin).applyAxisAngle(unit,angle).add(stage)
    const rig=leg||t<=at||t>=end
    const tractor=anchor.clone().add(new V(0,4.82+climb*31,0))
    if(t>=at&&t<=end){
      const frac=ease((t-at-6)/max(1,end-at-12))
      tractor.lerpVectors(p,q,frac).y+=4.82+climb*31
    }
    return {power:power*live,open:leg?.open??0,live,anchor,tractor,guide,
      elevated:!!rig,angle:rig?angle:0,local:rig?local:null,position:rig?local(pivot.clone()):pivot}
  }
  return {...path,drop:at,pickup:end,sample}
}
