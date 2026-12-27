import {seedOf} from '../../hangar-traffic.js'
import {crowdAnchor} from './crowd.js'
import {ease,mix} from './choreography.js'
import {route,walk,wait,home,right,left,beat} from './visitor-routes.js'

const {PI,sin,cos,atan2}=Math
export const shelf=[-28.53,1.32,-4.71]

// A guide can land on a neighbour being sampled by a different lens.
// Solve the grip in building space from their track and permanent identity,
// independently of whether that neighbour's crowd body is currently visible.
export function perch(flight,track,{seed,species,faction},hand,start){
  const actor={seed,species,faction}
  let grip
  function palm(t){
    track.pose(t,actor)
    actor.time=actor.seconds
    return grip=crowdAnchor(actor,'right',grip)
  }
  for(const at of [start+1.41,start+1.8]){
    const {x,y,z}=palm(at)
    flight.push({at,x,y:y+.113,z,hand,palm})
  }
}

const helped=(key,round)=>seedOf(key,'flight',round)%5!==0

// A folding guide from the route map under the west stair. It can read
// the wrong boarding pass, get distracted by a camera, or show the way.
function errand(key,round,period,cast,postcard){
  const seed=seedOf(key,'flight',round)
  const knows=helped(key,round-1)
  const help=helped(key,round)
  const request=(seed>>>7)%3
  const shift=-.93*((seed>>>15)%3)
  const guest=route(-24.13,-1.48,left),local=route(-7.18,-1.48,left)
  const clerk=route(-28.53,-3.59,PI)
  const tracks=[guest,local,clerk],events=[],flight=[]
  const mark=(name,at=guest.at)=>events.push({name,at})
  const node=(at,x,y,z)=>flight.push({at,x,y,z})
  const land=(i,start)=>perch(flight,tracks[i],cast[i],i,start)
  node(0,...shelf)
  guest.hold(4.61+(seed>>>10)%4,'inspect',-.38*PI)
  clerk.hold(2.01,'point',PI)
  walk(clerk,-26.94,-1.52)
  clerk.until(guest.at,guest.at-clerk.at>1.15?'greet':'idle',right)
  mark('request route')
  beat(clerk,guest,3.5,'chat','show')
  node(guest.at,...shelf)
  node(guest.at+1.55,-28.53,2.32,-.68)
  beat(clerk,guest,3.51,'point','shrug',right,.76)
  node(guest.at,-22.52,1.58,-.38)
  const mid=request===1?-19.23:-17.77
  walk(guest,mid,-1.37)
  walk(local,-11.4+shift,-1.37,'stroll')
  walk(clerk,-22.56,-1.53,'stroll')
  wait(local,guest.at,seed,left,knows?['wave','idle','point']:['game','inspect'])
  node(guest.at,-15.28,1.74,-.38)
  if(request===1){
    mark('wrong boarding pass')
    guest.hold(2.57,'panic',right).hold(2.52,'point',right)
    local.hold(2.57,'scan',left).hold(2.52,knows?'laugh':'shrug',left)
    node(guest.at-2.61,-12.24+shift,1.49,-.98)
    node(guest.at,-11.91+shift,1.92,-.62)
  }else if(request===2){
    mark('follow lens')
    beat(guest,local,4.5,'camera',knows?'pose':'wave')
    node(guest.at-2.4,-12.41+shift,1.87,-.62)
    node(guest.at,-15.84,1.74,-.81)
  }else{
    mark('short cut')
    beat(guest,local,3.65,'wave',knows?'greet':'inspect')
  }
  const marker=-14.27+shift
  walk(guest,marker,-1.37,request===1?'hurry':'walk')
  local.until(guest.at,knows?'greet':'idle',left)
  wait(clerk,guest.at,seed,right)
  if(help){
    mark(knows?'recognise regular':'compare passes')
    beat(guest,local,3.57,knows?'chat':'show',knows?'laugh':'scan')
    node(guest.at,-12.19+shift,1.63,-.41)
    mark('call guide')
    const take=guest.at
    beat(guest,local,3.16,'idle','receive')
    land(1,take)
    node(guest.at,-12.38+shift,1.75,-1.31)
    mark('send back')
    const offer=guest.at
    guest.hold(1.33,'idle',right).hold(3.19,'receive',right)
    local.hold(3.14,'handoff',left).until(guest.at,'greet',left)
    land(1,offer)
    land(0,offer+1.33)
    node(guest.at,-13.19+shift,1.77,-.33)
    beat(guest,local,3.36,'relief','laugh')
    // A bad pass sometimes sends them back to the west counter. Walk
    // in the same order even when the guest now leads the way.
    mark('escort')
    const rebook=request===1&&(seed>>>21)%2
    const to=rebook?-19.59:knows?-9.47:-11.58
    walk(local,to+2.87,-1.37)
    walk(guest,to,-1.37)
    node(guest.at,to+(rebook?-1.14:4.11),1.74,-.42)
    if(rebook){
      mark('replace the pass')
      beat(guest,local,4.29,'scan','point',PI,left)
      beat(guest,local,2.81,'relief','salute')
    }else if(!knows){
      mark('confirm the route')
      beat(guest,local,3.71,'inspect','point',PI,1.94)
      beat(guest,local,2.47,'greet','wave')
    }else{
      const swap=request===2
      mark(swap?'take the other portrait':'photograph the guide')
      beat(guest,local,3.9,swap?'pose':'camera',swap?'camera':'pose')
      beat(guest,local,3.24,swap?'cheer':'show',swap?'show':'cheer')
    }
    beat(guest,local,2.17,'greet','salute')
    clerk.hold(4.31,'idle',right).hold(2.7,'salute',right)
  }else{
    mark('decline')
    beat(guest,local,3.4,'negotiate','shrug')
    node(guest.at,-13.45+shift,1.81,-.29)
    walk(local,-7.66,-1.37).hold(3.52,'inspect',PI)
    mark('recall to kiosk')
    clerk.until(guest.at,'idle',right).hold(3.88,'wave',right)
    guest.hold(2.56,'shrug',left)
    walk(guest,-19.88,-1.47,'hurry')
    node(guest.at,-20.49,2.11,-.64)
    clerk.until(guest.at,'point',right)
    const recall=guest.at
    beat(clerk,guest,3.61,'receive','idle')
    land(2,recall)
    node(guest.at,-21.51,1.83,-.72)
    beat(clerk,guest,4.29,'show','inspect')
    beat(clerk,guest,2.61,'point','relief')
    mark('follow map')
    walk(guest,-10.76,-1.37).hold(4.25,'scan',PI)
    node(guest.at,-9.67,1.71,-.64)
  }
  mark('return guide')
  const end=guest.at
  node(end+5.11,-23.74,2.72,-.64)
  node(end+6.57,-28.53,2.52,-.58)
  node(end+7.96,...shelf)
  wait(clerk,end-3.5,seed,right,['camera','idle','inspect','point'])
  walk(clerk,-26.92,-1.63)
  guest.hold(2.02,'wave',left)
  home(guest,period,seed)
  home(clerk,period,seed>>>2)
  home(local,period,seed>>>4,'walk',!postcard.shared&&{...postcard,events})
  return {tracks,events,flight,knows,help}
}

function wing(day,t,cast,kit){
  if(!kit)return
  const flight=day.detour&&t>=day.detour[0].at?day.detour:day.flight
  let i=0
  while(i+1<flight.length&&flight[i+1].at<=t)i++
  const a=flight[i],b=flight[i+1]??a
  const u=a===b?0:ease((t-a.at)/(b.at-a.at))
  const held=a.hand!=null&&a.hand===b.hand
  const air=i>0&&a!==b&&!held
  const arc=air?sin(PI*u):0
  const p=held?a.palm(t):null
  const x=held?p.x:mix(a.x,b.x,u),z=held?p.z:mix(a.z,b.z,u)+.13*arc
  const y=held?p.y+.113:mix(a.y,b.y,u)+.71*arc
  const yaw=.54*arc*atan2(b.x-a.x,b.z-a.z)
  kit.pivot(x,z,yaw)
  const clock=t+day.epoch
  const flap=mix(.94+.06*cos(clock*4),.23+.72*sin(clock*20),ease(arc*4))
  const teal=0x067d87,brass=0xedac39,ice=0x9affff
  kit.box(teal,0,y,0,.164,.162,.323)
  kit.light(ice,0,y+.04,.164,.104)
  if(kit.fine)kit.box(brass,0,y-.023,.193,.078,.045,.132,0,0,.23)
  for(const s of [-1,1]){
    const span=.21*cos(flap),h=.21*sin(flap)
    kit.box(brass,s*(.051+span),y+h,0,.42,.043,.183,0,s*flap)
    if(kit.fine){
      // Trailing feathers hinge with the main wing. A forked tail and
      // contrasting wingtip lights show which way the guide is turning.
      kit.box(teal,s*(.051+.77*span),y+.77*h,-.123,.321,.038,.079,0,s*flap)
      kit.box(brass,s*.064,y+.025,-.198,.082,.029,.192,-s*.42,0,.25)
      kit.light(ice,s*(.051+1.84*span),y+1.84*h,0,.069)
    }
  }
  if(air)kit.pool(0x5af9ff,0,y,0,.92,.58,.22*ease(arc*4),true)
  kit.pivot()
}

export function wayfinder(slot,key){
  const period=91+key%21
  return {kind:'wayfinder',x:-12,radius:20,period,offset:key%period,roles:['map reader','regular','clerk'],
    helped:round=>helped(key,round),
    plan:(round,cast,postcard,end=period)=>errand(key,round,end,cast,postcard),play:wing}
}
