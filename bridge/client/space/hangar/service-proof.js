// Independent pressure history. A repair can pass the torque checks and
// still fail when the line is charged. Each result is sampled by time.
import {Vector3 as V,Quaternion as Q} from 'three'
import {seedOf} from '../../hangar-traffic.js'
import {ease,clamp,mix,delta} from './choreography.js'
import {basketFall,workerFall} from './service-fall.js'
import {dock,flightLeg,sortie} from './response-station.js'
import {workshopCall,apronIdentity} from './skid-emergency.js'

const {sin,cos,PI,min,max}=Math
const ramp=(t,a,b)=>ease((t-a)/(b-a))
const up=new V(0,1,0)
export const proofResults=Object.freeze({
  steady:'Pressure steady',leak:'Seal leak',crew:'Flash fire',bot:'Feed fire',burst:'Manifold rupture'
})

export function pressureCase(seed,kind,choice,site,crew){
  const service=kind==='rebuild'?1:kind==='exchange'?.79:kind==='valve'?.57:.12
  const roll=(seedOf(seed,'manifold proof')%10000)/(10000*service)
  let type=Object.hasOwn(proofResults,choice)?choice:
    roll<.024?'burst':roll<.084?'bot':roll<.151?'crew':roll<.346?'leak':'steady'
  // The split litter has no supports for a carapace or an articulated
  // chassis. Do not strand a casualty if no compatible responders exist.
  const biped=['human','osari','kraylor','exuari','skandar']
  if(type==='burst'&&(site.slot.z<260||!biped.includes(apronIdentity(site.slot,crew,6).species)))type='bot'
  return type
}

export function pressureFailure(type,site,station,crew,leave,seed,at){
  const f={type,at,leave,site}
  const s=site.direction
  const shock=.922+.164*((seedOf(seed,'burst load')%1000)/1000)
  f.intensity=shock
  if(type==='burst'){
    f.worker=workerFall(site,shock)
    f.lift=basketFall(site.level,shock)
    f.call=workshopCall(site,crew,station,leave,f)
  }
  if(type==='burst'||type==='bot'){
    // A different tender from the initial engine responder. Hold to
    // the side of the aircraft so the nozzle has a clear shot.
    const x=4.33*s,y=site.height+1.46,z=-3.94
    const pos=u=>{
      const wave=sin(u*1.64)*ramp(u,0,1.8)*ramp(u,13,10.4)
      return site.point(x-.166*s*wave,y+.34*wave,z-.57*wave)
    }
    const aim=u=>site.point(.06+.126*cos(u*4),site.height+.068+.11*sin(u*3.9),.497)
    const heading=Math.atan2(-x,.5-z)+site.yaw
    const opts={height:1.33,heading,fast:true,clearance:9.8}
    const id=dock.reserve
    const start=at+1.28+flightLeg(station,id,pos(0),opts).duration
    const end=start+13.13
    const route=sortie(station,id,leave+start,pos(0),leave+end,pos(14),opts)
    Object.assign(route,{name:'reserve',kind:'fork',scale:1.47})
    const elapsed=t=>t-leave-start
    const pump=t=>{
      const u=elapsed(t)
      return ramp(u,.79,1.56)*ramp(u,10.95,10.28)*(1-.87*ramp(u,4,4.26)*ramp(u,4.74,4.51))
    }
    f.responder={first:route.at,last:route.end,route,position:t=>pos(elapsed(t)),
      aim:t=>aim(elapsed(t)),pump,flight:.38}
    f.spray=start+1.17;f.out=start+8.58;f.safe=end+1.92
  }else if(type==='crew'){
    f.spray=at+3.75;f.out=at+8.47;f.safe=at+12.71
  }else f.safe=at+5.18
  return f
}

// Mounted bottle lives on the lift and stays in its pocket until
// both hands have reached the grips. The exact barrel transform is
// used for the spray origin, including the nozzle's sideways sweep.
function handBottle(state,f,p,u){
  const grab=ramp(u,1.35,2.21)*ramp(u,12.08,11.29)
  const raised=ramp(u,2.21,2.82)*ramp(u,11.29,10.76)
  const aim=ramp(u,2.81,3.66)*ramp(u,10.74,9.84)
  const knock=ramp(u,.02,.63),step=ramp(u,.25,1.31)
  const back=ramp(u,12.09,13.47)
  const walk=step-back
  const yaw=-.756*aim
  p.x=1.096*walk
  p.z=(-.42*knock-.045*step-.211*aim)*(1-back)
  p.action='idle'
  p.yaw=yaw
  p.time=u
  p.from=null
  if(u<.86)p.incident={mode:'duck',phase:ramp(u,0,.83),blend:sin(PI*clamp(u/.86))}
  if(grab||raised){
    const h=1.054+.137*raised-.083*aim
    const reach=.431-.126*raised+.102*aim
    const right=[-.157,h,reach]
    const tilt=aim*(.063+.065*cos(3.54*u))
    const left=[-.014,h+.122*sin(tilt),reach+.122*cos(tilt)]
    p.service={mode:'check',right,left,focus:[0,h,1.33],rightAxis:[0,1,0],leftAxis:[0,1,0],
      effort:aim*.42,blend:grab}
    const bottle=state.bottle
    bottle.q.setFromAxisAngle(up,yaw).multiply(new Q().setFromAxisAngle(new V(1,0,0),-tilt))
    bottle.p.fromArray(right).applyAxisAngle(up,yaw).add(p)
    state.tip=new V(.143,.063,.257).applyQuaternion(bottle.q).add(bottle.p)
  }
  state.handSpray=ramp(u,3.75,4.12)*ramp(u,9.79,9.34)*(1-.76*ramp(u,6.55,6.72)*ramp(u,7.1,6.92))
}

export function pressureState(d,s){
  const f=d.proof
  s.bottle={p:new V(.939,s.height+1.054,-.034),q:new Q()}
  if(!f)return
  const {at,type,site}=f
  const t=s.t,u=t-at
  if(u< -4.2)return
  const failure=type!=='steady'
  const surge=ramp(u,-4.2,-.03)
  const hold=1-ramp(t,d.test.at,d.test.at+2.2)
  s.gauge=mix(.61,failure?.992:.886,surge)-(failure?.917*ramp(u,0,.21)*hold:0)
  if(!failure)return
  if(u<0)return
  s.blow=ramp(u,0,.102)*ramp(t,f.safe,f.safe-2.62)
  if(type==='leak')s.bleed=max(s.bleed||0,s.blow)
  else{
    s.fire=ramp(u,0,.142)*ramp(t,f.out,f.spray+.32)
    s.steam=ramp(t,f.spray,f.spray+1.08)*ramp(t,f.out+4.31,f.out+.18)
    s.smoke=ramp(u,.07,.91)*ramp(t,f.out+5.97,f.out-1.04)
    s.flashback=ramp(u,0,.033)*ramp(u,type==='burst'?.72:.38,.054)
  }
  if(type==='crew'&&u<13.47)handBottle(s,f,s.tech[1],u)
  if(type!=='burst')return
  if(t<f.reset){
    s.topple=f.lift.frame(u,f.right-at)
    const k=t-f.right
    s.stabilize=ramp(k,-2.19,-.35)*ramp(k,14.73,13.27)
  }
  const c=f.call,clock=t+f.leave
  const actor=clock<c.transfer.at?f.worker.pose(u):c.at(clock).patient
  let hurt=actor
  if(clock>=c.transfer.at){
    const yaw=f.worker.end.yaw
    hurt={...actor,x:f.worker.end.x+actor.x*cos(yaw)+actor.z*sin(yaw),
      z:f.worker.end.z+actor.z*cos(yaw)-actor.x*sin(yaw),yaw:actor.yaw+yaw}
  }
  if(t>=f.relief){
    s.tech[0]=s.tech[1]
    s.tech[1]=null
  }
  if(clock<c.route.end-.28)s.tech[1]=hurt
  else {s.tech[1]=null;s.evacuated=true}
}
