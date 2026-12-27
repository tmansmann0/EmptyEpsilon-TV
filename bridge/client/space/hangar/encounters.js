import {seedOf} from '../../hangar-traffic.js'
import {transition} from './choreography.js'

const {abs,atan2,cos,sin,hypot,min,max,floor,PI}=Math
const ease=u=>u*u*(3-2*u)
const wrap=a=>atan2(sin(a),cos(a))
const names=['inspect','scan','point','greet','idle','salute']
const answers=['idle','inspect','greet','idle','idle','scan']

// Allocate a working destination to each person, not a moving ring of
// people. Destinations supplied by a stop are in that stop's own metres.
// Elsewhere spread out away from the group along the open apron. On an
// elevated gangway travel lengthwise only.
function errand(x,z,y,angle,r,index,station){
  if(station)return station[index]
  const reach=r+2.36+index*.573
  const side=sin(angle)>=0?1:-1
  if(y>1)return [x+side*reach,z,PI,'scan','inspect']
  const a=x+reach*sin(angle),b=z+reach*cos(angle)
  return [a,b,angle+(index%2?1:-1)*1.14,names[index%names.length],index%2?'point':'greet']
}

// Each round finishes back at the meeting point, so a late-joining
// window needs only one round, regardless of how long the visit lasts.
export function encounter(anchor,x,z,y,angle,r,i,count,key,mood,home,station){
  const [tx,tz,heading,job,follow]=errand(x,z,y,angle,r,i,station)
  const cx=cos(anchor.yaw),sx=sin(anchor.yaw)
  const dx=anchor.x+tx*cx+tz*sx-home.x,dz=anchor.z+tz*cx-tx*sx-home.z
  const dist=hypot(dx,dz),bearing=atan2(dx,dz),dest=anchor.yaw+heading
  const period=station?64+key%11:42+key%13
  const stride={angle:0,progress:0,travel:0}
  let last,sequence
  function plan(round){
    const salt=seedOf(key,round,'call')
    const seed=seedOf(salt,i)
    const phases=[]
    let yaw=home.yaw,at=0,d=0
    function add(action,duration,angle=0,to=d){
      if(duration<.001)return
      phases.push({at,duration,action,yaw,angle,d,to})
      yaw+=angle;at+=duration;d=to
    }
    function face(a){
      const angle=wrap(a-yaw)
      add('idle',abs(angle)<.001?0:.24+.91*abs(angle),angle)
    }
    function travel(to){
      add('walk',dist*(1.09+.002*(seed%88)),0,to)
    }
    // One speaker, a response, then the group breaks ranks. Sometimes
    // someone goes straight to work, sometimes they wait for a reply.
    const rank=(salt+i)%count
    const speak=rank===0?mood:rank===1?'point':answers[seed%answers.length]
    add(speak,2.7+seed%31*.055)
    add(rank===1?mood:'idle',rank*2.72+(seed>>>11)%33*.093)
    if(rank===count-1)add('greet',2.98)
    face(bearing)
    travel(1)
    face(dest)
    add(job,4.4+(seed>>>15)%46*.122)
    add('idle',1.18+seed%15*.147)
    add(follow,(station?5.1:3.7)+(seed>>>6)%21*.164)
    face(bearing+PI)
    travel(0)
    face(home.yaw)
    // Shorten the optional conversation, never a step, when an outlying
    // intake or a long turn puts this round over its time slot.
    if(at>period-.45){
      const spare=phases.reduce((s,p)=>s+(p.d===p.to&&!p.angle?p.duration:0),0)
      const fraction=Math.max(.05,1-(at-period+.45)/spare)
      at=0
      for(const p of phases){
        p.at=at
        if(p.d===p.to&&!p.angle)p.duration*=fraction
        at+=p.duration
      }
    }
    if(period-at>7)add((seed&64)?'greet':'inspect',3.3)
    if(period-at>7)add((seed&1)?'scan':'idle',4.57)
    if(period-at>5)add((seed&2)?'point':mood,3.14)
    add('idle',period-at)
    return phases
  }
  return {period,sample(p,t){
    const round=floor(t/period)
    if(last!==round){last=round;sequence=plan(round)}
    const phase=t-round*period
    let k=0
    while(k+1<sequence.length&&phase>=sequence[k+1].at)k++
    const a=sequence[k],time=phase-a.at,u=min(1,max(0,time/a.duration))
    const f=ease(u),distance=a.d+(a.to-a.d)*f
    p.yaw=a.yaw+a.angle*f
    p.x=home.x+dx*distance;p.y=home.y;p.z=home.z+dz*distance
    p.action=a.action
    const moving=a.d!==a.to
    p.time=moving?dist*f/1.15:a.action==='idle'?t:time
    p.turnStep=null
    const prev=sequence[k-1]
    if(a.angle||p.species==='ktlitan'&&(moving||prev?.action==='walk')){
      stride.progress=u
      stride.angle=a.angle
      stride.travel=moving?dist:0
      p.turnStep=stride
    }
    // Turning one's feet should not drop a gesture at the shoulders.
    const from=prev?.action??'idle'
    const before=from==='walk'?dist/1.15:from==='idle'?t:prev.duration+time
    transition(p,from,before,time,a.duration,a.angle,moving?dist/a.duration:0)
    return p
  }}
}
