import {airframe} from './skid-airframes.js'
// A collision can leave a wing across a fallen worker's extraction path.
// Hold the *struck* hull above that path until the ambulance has taken off.
import {Vector3 as V} from 'three'
import {surfaceProbe,contactPair} from './skid-contact.js'
import {dock,flightLeg,sortie} from './response-station.js'
import {clamp,ease} from './choreography.js'

const {max,min,sqrt,atan2,cos}=Math
const smooth=t=>{const u=clamp(t);return u*u*u*(10+u*(6*u-15))}

export function accessLift(event,scene,target){
  const height=max(0,...scene.injured.map(w=>w.route.lift??0))
  if(!height)return
  const {response:r,initial}=event
  const {station,site:{b}}=r
  const {parkedMass:mass}=initial
  // A jerk-limited lift. Peak acceleration is bounded by the two
  // tenders' combined reserve thrust after carrying the static load.
  const stroke=max(4.2,sqrt(5.78*height*mass/134000))
  const probe=surfaceProbe(target.type),pair=contactPair(airframe(r.site.a).model,target.type)
  probe.set(b)
  const crane=[-1,1].map((side,i)=>{
    const id=dock.jack+i
    const heading=new V(side,0,0).applyQuaternion(b.q).setY(0).normalize()
    const src=b.p.clone().addScaledVector(heading,9.86).setY(b.p.y+16.2)
    const pad=new V()
    probe.near(src,54,pad)
    const normal=src.clone().sub(pad).normalize()
    const point=src.clone().setY(src.y+12.6)
    const yaw=atan2(pad.x-point.x,pad.z-point.z)
    const opts={height:3.17,heading:yaw,fast:true,clearance:32+i*8}
    const duration=flightLeg(station,id,point,opts).duration
    return {id,pad,normal,src,point,opts,duration}
  })
  const notice=min(...scene.injured.filter(w=>w.route.lift).map(w=>w.fall.at))+1.5
  let arrive=max(event.solve.duration+1.2,...crane.map(c=>c.duration+notice))
  // A second stricken ship can lie across the wing too. Never hoist
  // against it. Check the swept stroke and wait until they separate.
  for(const check of [arrive,r.rig?.raised]){
    if(check===undefined)continue
    const {a}=r.sample(check)
    const load={...b,p:b.p.clone()}
    let free=true
    for(let k=1;k<=24;k++){
      load.p.y=b.p.y+height*k/24
      if(pair.query(a,load,.005)){free=false;break}
    }
    if(free){arrive=check;break}
    if(check===r.rig?.raised||!r.rig)return
  }
  const lift=arrive+5.32,ready=lift+stroke
  const unit={arrive,lift,ready,stroke,height,crane}
  function travel(t){
    return height*(smooth((t-lift)/stroke)-smooth((t-unit.down)/stroke))
  }
  function finish(release){
    unit.down=max(ready+4,release+3.8)
    unit.landed=unit.down+stroke
    unit.end=unit.landed+5.32
    for(const c of crane){
      const path=sortie(station,c.id,arrive,c.point,unit.end,c.point,c.opts)
      c.path=Object.assign(path,{name:'jack'+c.id,kind:'fork',scale:3.14})
    }
  }
  function pose(c,t){
    const w=min(t-arrive,unit.end-t),up=travel(t)
    const p=c.src.clone().lerp(c.point,smooth((3.47-w)/3.47))
    p.y+=up+.054*cos(2.73*t+c.id)*ease(w/2.9)
    const target=c.pad.clone()
    target.y+=up
    return {p,target,weight:ease((w-2.68)/1.91)}
  }
  return Object.assign(unit,{finish,travel,pose})
}
