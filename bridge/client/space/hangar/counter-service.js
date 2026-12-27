import {ease,mix,routine} from './choreography.js'
import {sideSteps} from './tread.js'

const {floor,sin}=Math
const period=57
const ramp=(t,a,d)=>ease((t-a)/d)
const pulse=(t,a,b,c,d)=>ramp(t,a,b-a)*(1-ramp(t,c,d-c))

// Join in-progress work at each end of the order. Everything between
// the two visits runs on the clerk's usual clock, even on a long stay.
function insert(guest,cues,offset){
  const timeline=[]
  const {at,take,set}=guest
  for(let cycle=floor((at+offset)/period)-1;cycle<=(set+offset)/period+1;cycle++)
    for(const [u,action] of cues)timeline.push([cycle*period+u-offset,action])
  function replace(start,end,...stop){
    let a=0,b=0
    while(timeline[a][0]<start)a++
    while(timeline[b][0]<=end)b++
    const resume=timeline[b-1][1]
    timeline.splice(a,b-a,[start,'idle'],...stop,[end,resume])
  }
  replace(at+.48,take+5.1,[at+1.32,'chat'],[take-7.75,'idle'],[take+.36,'chat'],[take+2.67,'idle'])
  replace(set-3.79,set+6,[set+3.2,'chat'],[set+5,'idle'])
  return routine(timeline)
}

// Stay at the workstation. Look at the patron before turning the
// shoulders, brace to reach across the counter, then step back when
// the cup changes hands. A till or a takeaway stand needs no crossing.
export function counterService(offset,regular,food,brewer,species){
  const cues=[[0,'idle'],[7,'chat'],[11,'idle'],[15,'scan'],[21,'idle'],
    ...food?[[24,'chat'],[31,'idle']]:[[23,'inspect'],[29,'point'],[33,'idle']],
    [38,'chat'],[45,'idle'],[49,'scan'],[54,'idle']]
  const shift=routine(cues,period)
  const assisted=species!=='kraylor'
  const hover=species==='ghost'
  const home=brewer==null?regular:brewer+(assisted?.388:.568)
  const face=Math.atan2(regular-home,2.47)
  let serving,duty
  function position(out,t){
    let lean=0
    if(serving){
      const a=t-serving.take,b=t-serving.set
      lean=assisted?.66*pulse(a,-6.83,-5.74,-4.58,-3.64)+.54*pulse(a,-3.73,-2.71,-2.21,-1.46)+
        .54*pulse(b,.11,1.01,1.65,2.4):
        pulse(a,-2.79,-1.57,-1.26,-.53)+pulse(b,-.64,.25,.39,1.53)
    }
    out.x=home
    out.z=(species==='ktlitan'?-6.371:-6.204)+.206*lean
  }
  const sample=sideSteps(position,.395)
  return (actor,t,guest)=>{
    if(guest!==serving){
      serving=guest
      if(guest)duty=insert(guest,cues,offset)
    }
    const steps=sample(t)
    const p=actor.pose(steps.x,0,steps.z,0)
    if(guest)duty(p,t)
    else shift(p,t+offset)
    p.turnStep=steps
    const u=(t+offset)-floor((t+offset)/period)*period
    const check=pulse(u,14.48,15.6,20.71,21.8)+pulse(u,48.62,49.73,53.55,54.83)
    const shiftToGuest=1-check
    steps.look=.7*face*shiftToGuest+.061*sin(t*1.88)
    steps.turn=.3*face*shiftToGuest
    steps.pitch=0
    steps.height=hover?.19:0
    steps.drift=0
    steps.bank=.023*sin(.94*t+offset)
    if(!guest)return p
    const {take,set}=guest
    const a=t-take,b=t-set
    const watch=pulse(a,-12.39,-11.82,3.12,3.86)+pulse(b,-3.69,-3.15,5,5.81)
    const work=pulse(a,-12,-11.09,3.48,4.7)+pulse(b,-3.4,-2.55,5.27,6.4)
    const panel=pulse(a,-7.42,-6.94,-4.55,-3.97)
    const cup=pulse(a,-4.54,-3.79,-.8,-.24)+pulse(b,-1.74,-1.12,2.48,3.26)
    const twist=assisted?0:pulse(a,-2.99,-1.54,-1.31,-.56)+pulse(b,-.43,.24,.38,1.76)
    steps.look=mix(steps.look,-.235-.417*panel-.421*cup-.371*twist,watch)
    steps.turn=mix(steps.turn,-.064-(assisted?0:.262)*panel+.62*twist,work)
    steps.pitch=.38*panel+.28*cup+.15*pulse(a,-9.65,-9.34,-9.28,-8.86)
    steps.bank+=(species==='ktlitan'?.199:assisted?.143:-.065)*panel-.056*twist
    if(hover)steps.drift=.074*cup
    // The second tap is a release and re-press under the same fingertip.
    const touch=pulse(a,-6.18,-5.35,-4.71,-3.85)
    if(touch){
      const press=pulse(a,-5.62,-5.35,-5.16,-4.98)+pulse(a,-4.98,-4.84,-4.71,-4.46)
      actor.grip('right',guest.u-.19,1.39,-5.8-.054*(1-press))
      p.tapping=true
      p.handWeight=touch
    }
    return p
  }
}

export function serveDrink(actor,p,guest,t,kit){
  const {u,take,set}=guest
  const a=t-take,b=t-set
  const push=ramp(a,-2.57,1.21)*(1-ramp(b,.35,1.21))
  // A shorter arm only needs to nudge the carriage out or draw it
  // home. Long-armed Kraylor can slide the cup all the way by hand.
  const assisted=p.species!=='kraylor'
  kit.brew(t,guest)
  if(assisted)kit.carriage(u,push)
  const touch=assisted?
    pulse(a,-3.35,-2.57,-2.31,-1.54)+pulse(b,.52,1.3,1.63,2.41):
    pulse(a,-3.79,-2.57,-1.36,-.11)+pulse(b,-1.01,.35,1.56,2.71)
  if(!touch)return
  p.reachAcross=(assisted?.63+1.33*push:.75+3.36*push)*touch
  actor.grip('right',u+(assisted?.067:0),1.139,(assisted?-5.7:-5.659)+.645*push)
  p.cups={right:{touch,up:0,pitch:0,slide:true}}
}
