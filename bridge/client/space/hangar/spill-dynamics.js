// A planar rigid-body solve through the cross-section of the vehicle.
// +Y up, +Z kerbside. SI units throughout. The three outer tyres catch at
// z=1. Treat this contact line as a hinge until the other tyres land.
// Bake once and interpolate by station time, including backwards seeks.
const {sin,cos,abs,min,max,PI,hypot}=Math
const gravity=9.81,hz=360,dt=1/hz,half=PI/2
const mass=780,H=.886,Z=-.944,J=(H*H+Z*Z+.533)*mass
const b=.29,d=.32,boxMass=92,inertia=(b*b+d*d)*boxMass/3
const boxJ=boxMass*(1.15**2+.52**2)+inertia
const clamp=(x,u=0,v=1)=>min(v,max(u,x))
function smooth(x,start,end){
  const u=clamp((x-start)/(end-start))
  return u*u*(3-2*u)
}
const skid=4.7
export function skidAt(t,out){
  // A countersteer into the loaded shoulder. Wheel contact arrests
  // lateral travel, while the forward run brakes over another .47 s.
  const u=clamp(1+t/.6),s=smooth(t,-2.17,-.6)
  out.z=.30*skid*(u*u-s)
  out.yaw=.197*sin(PI*s)-.334*sin(PI*u)
  return out
}

function contact(p,dy,dz,ny,nz,gap,bed){
  const arm=dy*nz-dz*ny
  const lever=bed?p.y*nz-(p.z-1)*ny+arm:0
  const speed=p.vy*ny+p.vz*nz+p.w*arm-p.rollSpeed*lever
  const rebound=!bed&&speed<-.18?-p.restitution*speed:0
  p.contacts.push({dy,dz,ny,nz,arm,lever,bed,mu:bed?p.skid:p.drag,
    bias:max(rebound,-.19*gap/dt),normal:0,tangent:0})
}

function contacts(p,a,w){
  const c=cos(a),s=sin(a),u=cos(p.r),v=sin(p.r)
  const y=p.y*c+(p.z-1)*s,z=-p.y*s+(p.z-1)*c
  const cr=cos(p.r-a),sr=sin(p.r-a)
  p.contacts.length=0
  p.rollSpeed=w
  for(const h of [-b,b])for(const k of [-d,d]){
    const dy=h*u-k*v,dz=h*v+k*u
    if(p.y+dy<.0001)contact(p,dy,dz,1,0,p.y+dy,false)
    const x=z+h*sr+k*cr,gap=y+h*cr-k*sr-.86
    if(gap<0&&gap>-.235&&x<=0&&x>=-1.75)contact(p,dy,dz,c,s,gap,true)
  }
  // A sliding case can pivot on the outer lip even after its leading
  // corner has left the bed. Test that edge against the lower face too.
  const dy=.86*c-p.y,dz=1+.86*s-p.z
  const h=u*dy+v*dz,k=-v*dy+u*dz
  if(h>=-b&&h<0&&abs(k)<=d)contact(p,dy,dz,u,v,-b-h,true)
}

// Sequential impulses. Both the falling load and the moving bed react to
// the impulse. Friction is limited by the normal load at each corner.
function impulse(p,k,w,y,z,arm,lever,key,goal,limit){
  const rel=p.vy*y+p.vz*z+p.w*arm-w*lever
  const j=(goal-rel)/(1/boxMass+arm*arm/inertia+lever*lever/J)
  const total=key==='normal'?max(0,k[key]+j):clamp(k[key]+j,-limit,limit)
  const impulse=total-k[key]
  k[key]=total
  p.vy+=y*impulse/boxMass
  p.vz+=z*impulse/boxMass
  p.w+=arm*impulse/inertia
  return w-lever*impulse/J
}

const halfHeight=r=>b*abs(cos(r))+d*abs(sin(r))
function simulate(){
  // Conservation of angular momentum about the tripped tyre. The latch
  // holds for the first .13 s, then each payload moves independently.
  let a=0,w=skid*(mass*H+3*boxMass*1.15)/(J+3*boxJ)
  const boxes=[[.219,.255,.162],[.185,.367,.078],[.214,.283,.207]].map(
    ([drag,restitution,skid])=>({drag,restitution,skid,contacts:[],
      y:1.15,z:.48,w,vy:.52*w,vz:1.15*w,r:0}))
  const history=new Float64Array(10*(3*hz+1))
  for(let n=0;n<=3*hz;n++){
    const t=n/hz,c=cos(a),s=sin(a),index=10*n
    history[index]=a
    for(let i=0;i<3;i++){
      const p=boxes[i],j=index+3*i
      const settled=t>2.45&&abs(p.vz)+abs(p.vy)+abs(p.w)<.015
      history[j+1]=p.z
      history[j+2]=settled?b:p.y
      history[j+3]=settled?PI:p.r
    }
    const strapped=t<.13
    const torque=mass*gravity*(Z*c+H*s)-w*74+
      (strapped?3*boxMass*gravity*(1.15*s-.52*c):0)
    w+=dt*torque/(J+(strapped?3*boxJ:0))
    if(!strapped){
      for(const p of boxes){
        p.vy-=dt*gravity
        p.vz*=1-.027*dt
        p.w*=1-.09*dt
        contacts(p,a,w)
      }
      for(let it=0;it<10;it++)for(const p of boxes)for(const k of p.contacts){
        const {dy,dz,ny,nz,arm,lever,bed,mu,bias}=k
        w=impulse(p,k,w,ny,nz,arm,lever,'normal',bias)
        const r=dy*ny+dz*nz,l=bed?p.y*ny+(p.z-1)*nz+r:0
        w=impulse(p,k,w,-nz,ny,r,l,'tangent',0,k.normal*mu)
      }
    }
    a+=w*dt
    if(a>=half){a=half;w=w>.072?-w*.174:0}
    if(a<=0){a=0;w=0}
    for(const p of boxes){
      if(strapped){
        p.y=cos(a)*1.15+.52*sin(a)
        p.z=1+sin(a)*1.15-.52*cos(a)
        p.r=a;p.w=w;p.vz=w*p.y;p.vy=-w*(p.z-1)
      }else{
        p.y+=p.vy*dt;p.z+=p.vz*dt;p.r+=p.w*dt
      }
    }
  }
  return history
}
const fall=simulate()
const rest=3*hz*10
const bed=[-1.87,-.86,.15],side=[-.52,0,.40],twist=[-.358,.267,-.217]
export const spillStops=Object.freeze(bed.map((x,i)=>Object.freeze({
  bed:x,x:x+side[i],z:fall[rest+i*3+1],start:19+2*i,yaw:twist[i]
})))

function sample(table,i,k,u,step){
  const a=table[i+k]
  return a+u*(table[i+k+step]-a)
}

export function spilledCase(i,t,out){
  const n=clamp(t*hz,0,3*hz),j=min(3*hz-1,Math.floor(n))
  const a=j*10+i*3,u=n-j
  out.z=sample(fall,a,1,u,10)
  out.roll=sample(fall,a,3,u,10)
  out.y=max(halfHeight(out.roll),sample(fall,a,2,u,10))
  // Longitudinal slip is separate from the cross-section. The forward
  // box is constrained by its guide until it has passed the cab roof.
  const k=i===2?smooth(t,1.33,2.192):smooth(t,.694,i===1?2.21:1.872)
  out.x=bed[i]+side[i]*k
  out.yaw=twist[i]*k
  return out
}

// Points on the actual upper deck and cab roof. The same points set the
// actors' grips and the moment arms for the return stroke of the jack.
export function pushSurface(cab,a,target={}){
  const h=cab?2.101:.86,arm=cab?1.06:1.18
  target.y=h*cos(a)+arm*sin(a)
  target.z=1+h*sin(a)-arm*cos(a)
  return target
}

export function handLoad(t,a,cab){
  return (254*smooth(t,13.9,14.58)+126*smooth(t,14.72,15.16))*
    smooth(a,cab?1.16:.88,cab?1.36:1.15)
}

// Two 4.65 kN rams at their measured extension, a metered return and
// crew leaning into the exposed deck. Below the balance point gravity
// takes over, the people release and the last tyre compresses on impact.
export function recovery(helpers){
  const frames=new Float64Array(5*hz+1),target={}
  let a=half,w=0
  for(let i=0;i<frames.length;i++){
    frames[i]=a
    const t=13.5+i*dt,c=cos(a),s=sin(a)
    const z=.693*s-.086*c,y=.693*c+.086*s
    const length=hypot(z-.693,y-.042)
    const lever=(.693*y-.042*z)/length
    let torque=mass*gravity*(Z*c+H*s)
    for(let k=0;k<helpers;k++){
      const cab=k===1
      torque-=pushSurface(cab,a,target).y*handLoad(t,a,cab)
    }
    const pump=2*4650*smooth(t,14.46,14.79)*smooth(a,.32,.89)
    torque-=pump*lever+(160+2200*smooth(a,.04,.32))*w
    w+=dt*torque/J
    a+=w*dt
    if(a>=half){a=half;w=0}
    if(a<0){a=0;w=w<-.08?-w*.129:0}
  }
  return frames
}
const two=recovery(2),three=recovery(3)
export function bodyRoll(t,extra=false){
  if(t<=0||t>=18.5)return 0
  if(t>=3&&t<=13.5)return half
  const rise=t>13.5
  const n=(rise?t-13.5:t)*hz
  const i=min((rise?5:3)*hz-1,Math.floor(n))
  return rise?sample(extra?three:two,i,0,n-i,1):sample(fall,i*10,0,n-i,10)
}
