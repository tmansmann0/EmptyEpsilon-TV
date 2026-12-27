import {Vector3 as V,Quaternion as Q,Euler} from 'three'
import {studs} from './service-work.js'
import {ease,clamp,mix} from './choreography.js'

const {sin,cos,min,max,PI}=Math
const up=new V(0,1,0),backwards=new Q().setFromAxisAngle(up,PI)
const ramp=(t,a,b)=>ease((t-a)/(b-a))
const window=(t,a,b,d=.57)=>ramp(t,a,a+d)*ramp(t,b,b-d)
const pose=(x,y,z,yaw=0,angle=0,tilt=0)=>({
  p:new V(x,y,z),q:new Q().setFromEuler(new Euler(-tilt,yaw,angle,'YXZ'))
})
function local(p,t){
  const q=new Q().setFromAxisAngle(up,p.yaw)
  t.p.applyQuaternion(q).add(p)
  t.q.premultiply(q)
  return t
}

function document(site,state){
  const p=state.tech[0]
  if(!p)return
  const {t,photo}=state
  // The two handles turn about their common axis. Pitch the camera
  // up at the damaged panel before tripping the shutter.
  const lift=photo?window(t,photo.at,photo.end,.92):0
  const angle=Math.atan2(site.height-1.28,Math.hypot(p.x,.67-p.z))
  const tilt=mix(-.28,angle,lift)
  const y=1.01+.27*lift+.012*sin(3.7*t),z=.404+.036*lift
  state.camera=local(p,pose(0,y,z,0,0,tilt))
  const axis=[0,cos(tilt),-sin(tilt)]
  p.service={mode:'camera',right:[-.18,y,z],left:[.18,y,z],leftAxis:axis,rightAxis:axis,
    effort:photo?window(t,photo.flash-.19,photo.flash+.18,.12):0,
    focus:[0,y+sin(tilt),z+cos(tilt)]}
  p.action=p.speed>.02?'walk':'idle'
  if(p.action==='walk')p.time=p.distance/1.15
  p.from=null
}

// The ratchet origin is its grip. Keep the socket centre on one
// fastener for a full stroke. Only turn the nut on the driving half.
const tools={driver:{yaw:-1.92,y:1.02,z:.454},wrench:{yaw:-1.26,y:1.01,z:.466}}
const reach=-.158
function operate(p,state,op){
  const {action,duration,seed}=op
  const driver=action!=='wrench',rack=driver?tools.driver:tools.wrench
  const port=op.port??(driver?1:0)
  const [cx,cy,cz]=op.cover?[reach,1.175,.522]:studs[port]
  const t=state.t-op.at
  const take=1.58,drop=duration-1.58
  const holding=t>=take&&t<=drop
  const approach=window(t,0,duration,.95)
  const turn=window(t,take+.12,drop-.12,1.42)
  const work=window(t,take+1.57,drop-1.57,.51)
  const pulse=window(t,take+2.21,drop-2.21,.33)
  const x=t-3.75
  const frequency=driver?3.64:4.73+(seed%14)/11
  const a=x*frequency
  const torque=pulse*window((x+13)%4.08,0,4.08,.34)
  // Keep free of the pump while working a low or high union. Flip
  // the handle en route, not after engaging the fastener.
  const angle=driver?0:(cy<1?PI*turn:0)+.47*sin(a)*torque
  const y=driver?cy-.086:cy-.164*cos(angle)
  const live=action==='probe'||action==='braze'
  const z=cz-(driver?.142:.114)-(live?.016:0)
  const retract=sin(turn*PI)*.109
  const gripX=mix(reach,cx,work)+(driver?0:.164*sin(angle))
  const buzz=action==='driver'?sin(t*101)*torque:0
  const right=[gripX,mix(rack.y,y,work)+.002*buzz,mix(rack.z,z,work)-retract-.039*turn*(1-work)]
  const left=[mix(.205,.312,work),mix(1.07,1.18,work),mix(.39,op.cover?.425:.572,work)]
  p.yaw=rack.yaw*approach*(1-turn)
  p.turnStep={angle:rack.yaw,progress:t<take?approach:t<duration*.5?1-turn:t<drop?turn:1-approach}
  p.service={mode:driver?'driver':'wrench',right,left,focus:[cx,cy,cz],blend:window(t,.49,duration-.49,.86),
    effort:torque*(driver?.68:.5+.47*cos(a)),rightAxis:[-sin(angle),cos(angle),0]}
  if(holding)state[driver?'driver':'wrench']=local(p,pose(...right,0,angle))
  state.socket=op.cover?-1:port
  state.torque=torque
  if(live)state[op.action]=torque
  state.turns=driver?max(0,x)*19:Math.floor(max(0,a)/(2*PI))*.21
}

// Both fork tines pass between the two palms. The part translates away
// from the face before the carrier pivots, then settles onto the forks.
// Installation follows the same constrained motion in reverse.
function handle(p,state,op){
  const u=state.t-op.at,t=op.out?u:op.duration-u
  const push=ramp(t,1.09,2.46)
  const turn=ramp(t,2.57,5.42)
  const swivel=turn-ramp(t,8.53,10.59)
  const yaw=PI*swivel
  const gripping=window(t,.06,8.48,.81)
  const h=1.12+.044*window(t,1.21,7.61,.57)
  const z=.686-.315*push+.148*ramp(t,5.49,6.62)
  // Chest leans in for the first few centimetres, then eases back.
  const y=h-.117
  p.yaw=yaw
  const offset=.111*(1-push)*ramp(t,0,.73)
  p.z=offset
  const depth=z-offset
  p.turnStep={angle:PI,progress:t>8.53?1-swivel:turn}
  p.service={mode:'transfer',right:[-.179,y,depth],left:[.179,y,depth],
    focus:[0,h,.71],blend:gripping,effort:window(t,.66,8,.39)}
  if(t<=7.61)state.part=pose(0,p.y+h,0,yaw)
  if(t<=7.61)state.part.p.add(new V(0,0,depth).applyQuaternion(state.part.q)).z+=p.z
}

export function serviceTools(data,state){
  const {t,height,tech,step,runner}=state
  const p=tech[1]
  if(data.recorded)document(data.site,state)
  for(const [name,k] of Object.entries(tools)){
    state[name]=local({x:0,y:height,z:0,yaw:k.yaw},pose(reach,k.y,k.z))
  }
  const line=data.run
  state.newPart=!!line&&t>(line.collect+line.drop)/2
  state.fault=data.kind!=='fairing'&&t<data.test.at+2.5
  state.progress=clamp((t-data.open.end)/(data.test.at-data.open.end))
  state.part=pose(0,data.site.height,.686)
  if(line&&t>line.dispatch&&t<line.deliver){
    if(t>line.drop&&t<line.collect){
      const inside=runner.inside
      state.part=pose(data.site.shop,1.51,-8.94-inside*1.05)
    }else state.part=runner.cargo
  }
  if(!p||!step)return
  const u=t-step.at
  if(step.action in tools||step.action==='probe'||step.action==='braze')operate(p,state,step)
  else if(step.action==='transfer')handle(p,state,step)
  else if(step.action==='rise'||step.action==='lower'){
    // Arm the dead-man switch, hold the lever off centre for the
    // complete stroke, then let go after the brake has engaged.
    const sign=step.action==='rise'?1:-1
    const a=state.lever=sign*.35*window(u,.89,step.duration-.72,.41)
    p.service={mode:'control',right:[-.177,.95+.166*cos(a),.428+.166*sin(a)],left:[.202,1.07,.4],
      rightAxis:[0,cos(a),sin(a)],effort:Math.abs(a)*2,blend:window(t,step.at,step.end,.69),
      focus:[-.026,1.19,.53]}
  }
  else if(step.action==='survey'||step.action==='run'){
    const active=window(u,1.1,step.duration-1.26,1.52)
    if(step.action==='survey')state.scan=active
    else state.running=active
    p.action='scan'
    p.blend=window(u,0,step.duration,.41)
  }else if(step.action==='vent'||step.action==='purge'){
    const k=window(u,.37,step.duration-.28,.66)
    const flow=window(u,1.58,step.duration-1.32,.65)
    const [x,y,z]=studs[step.port]
    // Turn the side stopcock before gas escapes. Aim the outlet
    // outboard of both hands.
    const a=.79*window(u,1.04,step.duration-1,.49)
    p.service={mode:'check',right:[x+.081*cos(a),y+.081*sin(a),z-.075],left:[.312,1.18,.572],
      rightAxis:[-sin(a),cos(a),0],focus:[x,y,z],effort:flow,blend:k}
    state.valve={x,y,z,angle:a,port:step.port}
    state.bleed=flow*(step.action==='vent'?.42:.78)
  }else if(step.action==='tablet'||step.action==='pass'){
    p.action='scan'
    p.blend=window(t,step.at,step.end,.4)
  }else if(step.action==='check'||step.action==='fault'){
    const v=step.action==='fault'?window(u,1.4,min(5.75,step.duration),.66):0
    p.service={mode:'check',right:[-.142+.072*sin(1.69*u),1.111+.052*cos(3.32*u),.51-v*.147],
      left:[.312,1.18,.418+.154*state.open-.061*v],focus:[0,1.114,.59],effort:.42+.41*sin(u*2),
      blend:window(t,step.at,step.end,.62)}
    if(v)state.bleed=v
  }
}

// A small hover courier carries one core at a time. It slows and squares
// up before extending its tines. Its payload and the forks share a single
// transform except while the mechanic or the shop carriage has it.
export function runnerAt(data,t){
  const {dispatch,drop,collect,deliver,flight}=data.run
  const {shop,level}=data.site
  const returning=t>(collect+drop)/2
  const stamp=returning?deliver-t:t-dispatch
  const u=stamp/flight
  const away=clamp((-stamp-1.24)/12.3)
  const transit=ramp(u,.08,.9)
  const approach=ramp(u,.74,.93)
  const lifting=window(u,.03,.9,.19)
  const load=window(stamp,-1.61,flight+2.07,1.39)
  const low=1-window(stamp,-.43,flight+.49,.43)
  const parked=ramp(stamp,flight+2.47,flight+9.37)+ease(away)
  const x=shop*(transit+ease(away)*(1-transit))+Math.sign(shop)*2.38*parked
  const z=-2.32-approach*4.384-lifting*2.36-away*4.985-parked*1.045
  const y=mix(level+1.12,1.51,transit)+lifting*1.26+sin(t*2.1)*.053*lifting-.074*low
    -ease(away)*(level-.39)-parked*.954
  const yaw=Math.sign(shop)*PI*(ramp(u,.115,.776)+ease(away))
  const reach=.813+(.988-.166*approach)*load
  const base=pose(x,y,z,yaw)
  // Approach the outside of the counter then slide the arm into its bay.
  base.p.z-=.601*approach
  const cargo={p:base.p.clone().add(new V(0,0,reach).applyQuaternion(base.q)),q:base.q.clone().multiply(backwards)}
  const flying=parked<.999999
  const visible=true
  const inside=1-window(stamp,flight-4.01,flight+4.82,1.62)
  const gate=window(stamp,-4.02,3.95,1.22)
  const shutter=window(t,drop-6,drop+7,1.97)+window(t,collect-7,collect+6,1.97)
  return {base,cargo,load,reach,visible,shutter,returning,inside,gate,flying,parked}
}
