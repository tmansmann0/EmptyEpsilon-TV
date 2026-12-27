import {Color,Group,Vector3} from 'three'
import {plume} from './plume.js'
import {clamp} from './choreography.js'

const {sin,cos,min,max,PI}=Math
const ice=new Color(0xb8eeff),foam=new Color(0xd1f7ff)
const flame=new Color(0xff7928),hot=new Color(0xffca5b),flash=new Color(0xffe4b6)
const p=new Vector3(),b=new Vector3(),d=new Vector3()
function streaks(fx,u,x,y,z,speed,count){
  if(u<0||u>1.45)return
  for(let i=0;i<count;i++){
    const k=i*7.523
    const age=u-.075*(1+cos(i*7.724))
    if(age<=0)continue
    const amount=.69+.31*sin(i*5.43)
    const angle=i*13.915
    const vx=cos(angle)*speed*amount,vy=(.43+.62*sin(angle))*speed*amount
    const vz=(.11+.71*sin(k)**2)*speed*amount
    const trail=max(0,age-.031-.024*sin(i)**2)
    const height=t=>y+t*(vy-4.905*t)
    if(height(age)<0)continue
    const life=clamp(1-age/(.21+.91*amount))
    fx.tube(x+trail*vx,height(trail),z-trail*vz,x+age*vx,height(age),z-age*vz,
      .0031,hot,life*2.17,.012*life+.001)
  }
}

function spray(s,end,fx,matter){
  const k=s.handSpray
  if(!k)return
  const {tip}=s
  d.copy(end).sub(tip)
  const stream=(v,a)=>{
    v.copy(tip).addScaledVector(d,a)
    v.y+=.147*a*(1-a)
  }
  stream(p,0)
  for(let i=1;i<=11;i++){
    const u=i/11
    stream(b,u)
    const w=(.011+.034*u)*k
    matter.tube(p.x,p.y,p.z,b.x,b.y,b.z,w,foam,.92,w+.003)
    fx.tube(p.x,p.y,p.z,b.x,b.y,b.z,w*2.11,ice,k*.21,w*2.6)
    p.copy(b)
  }
  for(let i=0;i<69;i++){
    const u=(i*.277+s.t*4.55)%1
    stream(p,u)
    const j=sin(i*219.37)**2*u*.127
    const r=i*6.93
    matter.bead(p.x+j*cos(r),p.y+j*sin(r),p.z-j*cos(r),(.009+.017*u)*k,foam,1)
  }
  for(let i=0;i<22;i++){
    const a=(i*.67+s.t*2.76)%1*.247
    matter.bead(end.x+sin(i)*a,end.y+a*(1.24*sin(i*5.34)-4.905*a),end.z-a*(.31+.67*cos(i)**2),
      .015*k,foam,.87)
  }
}

export function workshopHeat(root,gpu){
  let burn
  const source=new Vector3(),smoke=new Group()
  smoke.name='Feed coupling'
  root.add(smoke)
  return (order,s,fx,matter)=>{
    const f=order.proof
    smoke.visible=false
    if(!s.flashback&&!s.fire&&!s.smoke&&!s.steam&&!s.blow)return
    const burst=f.type==='burst'
    const t=s.t-f.at,h=order.site.height
    const factor=burst?1.07:f.type==='crew'?.41:.76
    // The live origin sits on the upper pipe union. The plume, reflected
    // light, jet and impact droplets all track this one seat.
    source.set(.135,h+.18,.521)
    if(s.handSpray)spray(s,source,fx,matter)
    if(f.type==='leak')return
    smoke.visible=true
    burn??=plume(smoke,gpu,true)
    smoke.position.copy(source)
    const expansion=burst?.89*s.flashback:0
    smoke.scale.set(factor+expansion,factor+expansion*.65,factor+expansion*.98)
    smoke.rotation.set(-.226-.27*s.flashback,PI/2,0,'XYZ')
    burn(0,-.208,s.t*1.55,s.fire*(.92+.07*sin(41*s.t)),s.fire*.157,.74*s.smoke,.84*s.steam,.31*s.steam)
    smoke.children[0].position.y=0
    const w=s.fire*factor
    for(const sign of [-1,1]){
      fx.flare(.13,h+.216,.469,sign,.11,-.56,1.5*factor,flame,.91*w)
      fx.flare(.07,h+.334,.461,.1,.04,sign,1.92*factor,flame,.94*w)
    }
    if(s.flashback){
      const r=s.flashback*factor
      fx.flare(.116,h+.17,.443,0,0,-1,2.66*factor,flash,r*4.8)
      fx.jet(.131,h+.14,.48,-.26,.07,-1,3.24*r,.93*r,flame,r*1.62)
    }
    streaks(fx,t,.12,h+.18,.493,burst?13.1:6.33,burst?78:31)
    if(burst)for(const hit of f.lift.strikes)streaks(fx,t-hit.at,0,.027,hit.z,min(hit.speed,.42*hit.speed+1.42),26)
  }
}
