import {tempo,walking,walkSpeeds} from './gait.js'

const {stroll,walk,hurry}=walkSpeeds
const paceOf=v=>(v-walk)/(v>walk?hurry-walk:walk-stroll)

function keySpeed(key){
  const p=key.pace??key.action
  if(walking(p))return walkSpeeds[p]
  if(Number.isFinite(p)&&p>=-1&&p<=1)return walk+p*(p>0?hurry-walk:walk-stroll)
  throw new RangeError('Expected a walking action or a pace between -1 and 1')
}

// Ease in deck metres per second. The integral of 3u² - 2u³ gives the
// distance exactly, including a ramp crossing the normal walking speed.
function velocity(k,t){
  const u=(t-k.at)/k.span
  return k.v+k.change*u*u*(3-2*u)
}
function travel(k,t){
  const dt=t-k.at,u=dt/k.span
  return k.start+dt*(k.v+k.change*u*u*(1-.5*u))
}

// One absolute clock for the director and both feet. The first key is
// distance zero. Outside the keyed range, continue at the end speeds so
// a stance can straddle either end of the shot.
export function makeWalkPlan(scale,keys,{period=1.062*scale**.74,cycle=0}={}){
  if(!keys.length||!(scale>0&&period>0)||!Number.isFinite(scale+period+cycle))
    throw new RangeError('Expected a gait and at least one walking key')
  const gait={scale,period},steps=[]
  const first=keys[0].at,last=keys[keys.length-1].at
  const initial=cycle,entry=keySpeed(keys[0]),begin=tempo(gait,paceOf(entry))
  let distance=0,speed=entry
  // Fit cadence to a quadratic in each interval. Check both quarter
  // points and split only where needed, including the stride-length cap.
  function add(k,t,h,a,m,b,depth){
    const l=tempo(gait,paceOf(velocity(k,t+h*.25)))
    const r=tempo(gait,paceOf(velocity(k,t+h*.75)))
    if(depth<16&&(Math.abs(l-(3*a+6*m-b)/8)>1e-6||Math.abs(r-(3*b+6*m-a)/8)>1e-6)){
      add(k,t,h*.5,a,l,m,depth+1)
      add(k,t+h*.5,h*.5,m,r,b,depth+1)
      return
    }
    const d=(4*m-3*a-b)/2,e=2*(a+b-2*m)/3
    steps.push({k,t,h,cycle,a,d,e})
    cycle+=h*(a+d+e)
  }
  if(!Number.isFinite(first))throw new RangeError('Expected a finite first key time')
  for(let i=1;i<keys.length;i++){
    const at=keys[i-1].at,span=keys[i].at-at
    if(!(span>0&&Number.isFinite(keys[i].at)))throw new RangeError('Expected increasing walking key times')
    const next=keySpeed(keys[i]),k={at,span,v:speed,change:next-speed,start:distance}
    add(k,at,span,tempo(gait,paceOf(speed)),tempo(gait,paceOf((next+speed)*.5)),tempo(gait,paceOf(next)),0)
    distance+=span*(speed+next)*.5
    speed=next
  }
  const end=tempo(gait,paceOf(speed))
  function find(field,value){
    let low=0,high=steps.length
    while(high-low>1){
      const i=(low+high)>>>1
      if(steps[i][field]<=value)low=i
      else high=i
    }
    return steps[low]
  }
  // Borrowed result. Keep the plan itself, not a history of its samples.
  const plan={at,distanceAtCycle},out={pace:0,cycle:0,distance:0,speed:0,plan}
  function at(t){
    if(t<=first||t>=last){
      const before=t<=first,dt=t-(before?first:last)
      out.speed=before?entry:speed
      out.distance=(before?0:distance)+dt*out.speed
      out.cycle=(before?initial:cycle)+dt*(before?begin:end)
    }else{
      const p=find('t',t),dt=t-p.t,u=dt/p.h
      out.speed=velocity(p.k,t)
      out.distance=travel(p.k,t)
      out.cycle=p.cycle+dt*(p.a+u*(p.d+u*p.e))
    }
    out.pace=paceOf(out.speed)
    return out
  }
  function distanceAtCycle(c){
    if(c<=initial)return (c-initial)*entry/begin
    if(c>=cycle)return distance+(c-cycle)*speed/end
    const p=find('cycle',c),delta=(c-p.cycle)/p.h
    // Invert the same integrated cadence, which is strictly increasing.
    let u=delta/(p.a+p.d+p.e)
    for(let i=0;i<3;i++)u-=(u*(p.a+u*(p.d+u*p.e))-delta)/(p.a+u*(2*p.d+3*u*p.e))
    return travel(p.k,p.t+u*p.h)
  }
  return plan
}
