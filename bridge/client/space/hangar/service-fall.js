// A broadside blast rolls the raised platform across the line of its
// axles. Integrate the wheel, chassis and basket contacts in that plane.
// Velocity is measured in metres/second, inertia per kilogram. Saving the
// solved samples lets a side projector join halfway through a rebound.
import {Vector3 as V,Quaternion as Q} from 'three'
import {clamp,ease,mix} from './choreography.js'
import {deckZ} from './service-logistics.js'

const {abs,cos,sin,min,max,sqrt,PI,hypot}=Math
const step=1/240,g=9.81,axis=new V(1,0,0)

export function basketFall(height,shock=1){
  const y0=.36+.287*height
  const inertia=1.09+.19*height*height
  const skin=[
    [-1.032,0],[1.032,0],[-1.22,.109],[1.22,.109],
    [-1.22,.42],[1.22,.42],[-1.18,height-.15],[1.18,height-.15],
    [-1.18,height+1.09],[1.18,height+1.09]
  ]
  let x=0,y=y0,a=0,vx=0,vy=0,w=0
  const states=[],strikes=[]
  const impulse=(j,k,rx,ry)=>{
    vx+=j;vy+=k;w+=(ry*j-rx*k)/inertia
  }
  // The valve and deck rail are just over a metre above the floor of
  // the basket. A wheel brake holds until the edge actually lifts.
  impulse(3.04*shock,.41*shock,-.69,height+.86-y0)
  function contacts(){
    const c=cos(a),s=sin(a)
    return skin.map(([dx,h])=>[dx*c+(h-y0)*s,(h-y0)*c-dx*s])
  }
  function record(t){
    const low=Math.min(...contacts().map(([,ry])=>ry))
    states.push({t,x,y:max(y,-low),a,vx,vy,w})
  }
  record(0)
  for(let i=1;i<7/step;i++){
    const t=i*step
    vy-=g*step
    x+=vx*step;y+=vy*step;a+=w*step
    const feet=contacts()
    for(let pass=0;pass<6;pass++){
      for(const [rx,ry] of feet){
        if(y+ry>.0007)continue
        const approach=vy-rx*w
        if(approach>=0)continue
        const bounce=approach<-.64?.132:0
        const normal=-(1+bounce)*approach/(1+rx*rx/inertia)
        impulse(0,normal,rx,ry)
        const slip=vx+ry*w
        const friction=.68*normal
        impulse(max(-friction,min(friction,-slip/(1+ry*ry/inertia))),0,rx,ry)
        if(approach< -1.21&&t-(strikes.at(-1)?.at??-1)>.09)
          strikes.push({at:t,z:deckZ-x-rx,speed:-approach})
      }
    }
    y=max(y,-Math.min(...feet.map(p=>p[1])))
    if(i%2===0)record(t)
    if(t>1&&abs(vx)+abs(vy)+abs(w)<.009&&abs(a-PI/2)<.008)break
  }
  const last=states.at(-1)
  function sample(t){
    const i=max(0,min(states.length-2,Math.floor(t/(step*2))))
    const p=states[i],b=states[i+1],k=clamp((t-p.t)/(2*step))
    return {x:mix(p.x,b.x,k),y:mix(p.y,b.y,k),a:mix(p.a,b.a,k)}
  }
  // The carrier lifts vertically until every corner clears the swept
  // radius. Rotate under load, translate, then set down and lower.
  function frame(t,right){
    const k=t-right
    const f=sample(t)
    if(k>0){
      const raised=hypot(height+1.09-y0,1.22)+.64
      const u=ease((k-3.7)/4.58)
      f.x=last.x*(1-ease((k-4.11)/4.76))
      f.y=mix(last.y,raised,ease(k/3.44))+(y0-raised)*ease((k-9.03)/3.85)
      f.a=last.a*(1-u)
    }
    const q=new Q().setFromAxisAngle(axis,-f.a)
    const dest=new V(0,f.y,deckZ-f.x),origin=new V(0,y0,deckZ)
    const map=p=>p.sub(origin).applyQuaternion(q).add(dest)
    return {map,q,dest,angle:0,a:f.a,flat:Math.abs(f.a-PI/2)<.02&&f.y<1.24}
  }
  return {last,strikes,frame,sample}
}

// A thrown worker has a much smaller ballistic mass than the lift. The
// root follows the airborne pelvis, then friction bleeds off the skid.
export function workerFall(site,shock){
  const h=site.level,side=-site.direction
  const vy=3.39*shock,vx=side*4.76*shock,vz=-4.89*shock
  const t=(vy+sqrt(vy*vy+2*g*(h+.64)))/g
  const skid=.69,stop=t+skid
  const yaw=side*PI
  function pose(u){
    const k=clamp((u-t)/skid)
    const f=min(t,u)+skid*(k-.5*k*k)
    const phase=ease(u/1.21),rotation=ease(u/(t+.19))
    const y=max(0,h+vy*min(t,u)-.5*g*min(t,u)**2+.64*phase)
    const rebound=u<=t?0:.083*sin(PI*clamp((u-t)/.269))
    return {x:vx*f,y:y+rebound,z:vz*f,yaw:yaw*rotation,
      action:'idle',time:u,blend:1,incident:{mode:u<stop?'fall':'patient',phase,side}}
  }
  return {stop,impact:t,pose,end:pose(stop)}
}
