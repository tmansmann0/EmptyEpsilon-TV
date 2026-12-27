import {randomUnit,seedOf} from '../../hangar-traffic.js'
import {ease,mix} from './choreography.js'
import {relative} from './passengers.js'
import {crowdAnchor} from './crowd.js'

const {PI,sin,cos,max,min,abs,atan2}=Math
const big=p=>p.who.species==='ktlitan'
const smooth=(t,start,end)=>ease((t-start)/(end-start))
const arc=(a,b,u)=>({x:mix(a.x,b.x,u),y:mix(a.y,b.y,u)+.052*sin(PI*u),z:mix(a.z,b.z,u)})
const item=(kit,point)=>kit?.put({kind:'cup',...point})
const note=(o,task,start,end)=>o.events.push({task,start,end})

// A cup has one owner. Between the two grip poses it travels with the
// giver, then the receiver. Once clear, correct it to the skinned palm.
export function holdDrink(p,kit,side,up,edge,grip=1){
  const hip=crowdAnchor(p,'hip'),mouth=crowdAnchor(p,'mouth')
  const t=p.time,tilt=.54*up
  const height=.144*cos(tilt)-.046*sin(tilt),depth=.046*cos(tilt)+.144*sin(tilt)
  const hand=relative({...hip,yaw:p.yaw},side*(.233+.016*sin(1.38*t)),
    (p.species==='ktlitan'?.639:.347)+.024*cos(t),.248+.018*cos(t*1.27))
  const lip=relative({...mouth,yaw:p.yaw},0,depth,-height)
  const rest=arc(hand,lip,up)
  const point=grip<1?arc(edge,rest,grip):rest
  const key=side===1?'left':'right'
  const cup={kind:'cup',held:true,seed:p.seed,up,depth,height,lift:grip,
    x:point.x,y:point.y,z:point.z,yaw:p.yaw,pitch:-tilt}
  if(side<0)p.bite=up
  p[key]=relative(cup,0,-.068*sin(tilt),.068*cos(tilt))
  const hands=p.cups??={}
  hands[key]=cup
  kit?.put(cup)
}

// Lift and lower the right hand for a real sip. A listener can start
// before the speaker finishes. The two drinking clocks are independent.
export function drink(actor,take,set,from,to,first,last,seed){
  const rng={seed},sips=[]
  for(let t=first+1.28+randomUnit(rng)*5;t<last-3.5;t+=11+randomUnit(rng)*29)
    sips.push([t,.87+.41*randomUnit(rng),.44+.76*randomUnit(rng)])
  actor.during(take,set,(p,t,kit)=>{
    let up=0
    for(const [at,rise,pause] of sips){
      if(t<at)break
      if(t<at+rise*2+pause){
        up=min(ease((t-at)/rise),ease((at+rise*2+pause-t)/rise))
        break
      }
    }
    holdDrink(p,kit,-1,up,t<take+1.12?from:to,min(ease((t-take)/1.12),ease((set-t)/1.12)))
  })
}

export function reach(actor,when,point,side=-1,out=false){
  const seconds=1.14
  const start=out?when:when-seconds
  actor.during(start,start+seconds,(p,t)=>{
    const v=out?1-ease((t-start)/seconds):ease((t-start)/seconds)
    const low=relative({...crowdAnchor(p,'hip'),yaw:p.yaw},side*.317,.119,.051)
    const key=side===1?'left':'right'
    const hands=p.cups??={}
    hands[key]={up:0,lift:0,pitch:0,touch:v}
    p[key]=arc(low,relative(point,0,0,.068),v)
  })
}

// Each street-level lift has a coffee press on either face. A pair can
// order separately, or a single walker can pick up both cups at one bay.
function press(ctx,member,sign,which,count,collect){
  const {world}=ctx
  const yaw=sign>0?PI:0
  const u=which*.862
  const where=member.path.end
  const z=sign*(big(member)?3.59:3.312)
  const back=sign*(big(member)?4.796:4.438)
  const hand=x=>world(u+x,sign*2.864,yaw,1.023)
  const centre=count===1?u+.226:u
  if(abs(where.x-centre)>.001)member.walk(centre,back)
  member.walk(centre,z)
  member.face(yaw)
  if(collect){
    member.pause(2.15,'inspect')
    member.pause(2.29,'scan')
  }
  const start=member.age
  member.pause(4.22,'idle')
  const at=start+(collect?2.94:1.28)
  const cups=[]
  for(let k=0;k<count;k++){
    const step=count===1?0:k?.172:-.172
    const point=hand(step)
    const slot=world(u+step,sign*2.456,yaw,1.023)
    reach(member,at,point,k?1:-1,!collect)
    member.during(collect?start:at,collect?at:start+4.22,(p,t,kit)=>{
      const a=collect?t-start:start+4.22-t
      item(kit,{...slot,z:mix(slot.z,point.z,ease(a/1.46)),x:mix(slot.x,point.x,ease(a/1.46))})
    })
    cups.push(point)
  }
  return {at,cups,back,centre}
}

// From an actual pair of taps, to each guest's hand, back to the return
// slots. Followers wait until the person ahead has cleared the aisle.
function atCounter(ctx,order,pair,converse,ready,seed,until){
  const {pad:{s,door}}=ctx
  const sign=-s,lane=door+2.44
  const [near,far]=pair
  const start=near.age
  const collect=[]
  for(const [i,p] of pair.entries()){
    p.walk(lane,sign*4.764,'stroll')
    if(!i)far.until(p.age+.86,'inspect')
    const q=press(ctx,p,sign,i?1:-1,1,true)
    collect.push(q)
    p.walk(i?1.198:-1.198,sign*4.425)
    p.face(i?-PI/2:PI/2)
  }
  const from=ready(near,far)
  note(order,'walk to the counter',start,from)
  converse(near,far,max(13,until-from),seed,{cups:true})
  const end=near.age
  note(order,'drinks at the counter',from,end)
  for(const i of [1,0]){
    const p=pair[i],served=collect[i]
    const q=press(ctx,p,sign,i?1:-1,1,false)
    drink(p,served.at,q.at,served.cups[0],q.cups[0],from,end,seedOf(seed,i))
    p.walk(q.centre,q.back)
    p.walk(lane,sign*4.764)
    if(i)near.until(p.age+.72,'inspect')
    p.walk(lane,p.home)
    p.face(p.home>0?PI:0)
  }
  note(order,'return the cups',end,ready(near,far))
}

// A supply rover backs into the same freight lift it used on the way
// out. It only comes for the empties after a second call. The well rises
// through the opening after the lid clears, then retracts before it shuts.
function dispatch(ctx,order,pair,collect,ready){
  const {pad:{s,door,base},world,lock,inside}=ctx
  const lane=door+2.44
  const start=ready(...pair),length=lane-inside
  const stop=start+5.2,back=stop+9.86,out=back+5.2
  const open=t=>min(smooth(t,stop,stop+.966),1-smooth(t,back-.993,back))
  const rise=t=>min(smooth(t,stop+.966,stop+2.66),1-smooth(t,back-2.76,back-.993))
  const level=t=>mix(.279,.939,rise(t))
  const parked=world(lane,0)
  const yaw=base.yaw+(s<0?PI:0)
  const path=t=>{
    const d=length*min(smooth(t,start+.9,stop),1-smooth(t,back,out-.9))
    return {...world(inside+d,0),yaw,distance:d,open:open(t),lift:level(t)}
  }
  const carts=order.carts??=[]
  carts.push({start,out,path})
  lock(start,stop-.37)
  lock(back+.33,out)
  const cups=[]
  for(const [i,p] of pair.entries()){
    const at=stop+4.27+i*1.23
    const shift=Math.sign(p.home)
    const cup=relative({...parked,yaw},.115*shift*s,shift*.062,.951)
    cups.push({at,cup})
    p.pause(3.1,i?'idle':'inspect')
    p.until(at-1.52,'inspect')
    p.pause(3.2,'idle')
    reach(p,at,cup,-1,!collect)
    p.until(out,'idle')
    p.during(collect?stop:at,collect?at:back,(actor,t,kit)=>{
      if(open(t)>0)item(kit,{...cup,y:base.y+level(t)+.012})
    })
  }
  note(order,collect?'delivery':'collect empties',start,out)
  return cups
}

function tip(ctx,order,runner,sign,collect){
  const {pad:{door,roof},inside,lock}=ctx
  const lane=door+2.44
  if(!roof){
    runner.walk(lane,sign*4.764)
    const tray=press(ctx,runner,sign,1,2,collect)
    runner.walk(tray.centre,tray.back)
    runner.walk(lane,sign*4.764)
    return tray
  }
  // Upstairs there is no kiosk. Go down to the galley and emerge with
  // the order, or carry the empties back, through the same pair of doors.
  runner.walk(lane,0)
  const start=runner.age
  runner.walk(inside,0)
  const at=runner.age+9.66
  runner.pause(21.7,'idle')
  const exit=runner.age
  runner.walk(lane,0)
  lock(start,at-7.97)
  lock(exit-1.15,runner.age)
  const pt=ctx.world(inside,0,0,1.1)
  return {at,cups:[pt,pt]}
}

function exchange(ctx,order,pair,collect,ready){
  const [runner,friend]=pair
  const {pad:{door,roof},world}=ctx
  const lane=door+2.44,sign=Math.sign(runner.home)
  const start=ready(runner,friend)
  const depth=member=>big(member)?.88:.608
  const offset=depth(runner)*sign
  const swap=world(lane+.228,0,0,1.13)
  if(collect&&roof)friend.walk(lane,-sign*1.88)
  function transfer(){
    runner.walk(lane,offset)
    runner.face(sign>0?PI:0)
    if(collect&&roof){
      friend.walk(lane,-sign*1.88)
      friend.face(atan2(-1.92,sign*1.88))
      friend.pause(5.66,'inspect')
      friend.pause(7.55,'scan')
      friend.pause(4.19,'stretch')
      friend.until(runner.age,'inspect')
    }
    friend.walk(lane,-sign*depth(friend))
    friend.face(sign>0?0:PI)
    ready(runner,friend)
    runner.pause(2.99,'idle')
    friend.pause(2.99,'idle')
    const at=runner.age-1.48
    reach(friend,at,swap,-1,!collect)
    reach(runner,at,swap,1,collect)
    return at
  }
  const at=collect?tip(ctx,order,runner,sign,true):null
  const pass=transfer()
  if(!collect&&roof){
    friend.walk(lane,-sign*1.88)
    friend.face(atan2(-1.92,sign*1.88))
    runner.until(friend.age,'idle')
  }
  const press=at??tip(ctx,order,runner,sign,false)
  // Each hand has its own cup from the press. Only the left one changes
  // hands. The right one stays with the walker, including on the way back.
  const lo=min(pass,press.at),hi=max(pass,press.at)
  runner.during(lo,hi,(p,t,kit)=>{
    const fromT=abs(t-press.at),fromP=abs(t-pass)
    holdDrink(p,kit,1,0,fromT<fromP?press.cups[1]:swap,ease(min(fromT,fromP)/1.12))
  })
  if(!collect)runner.walk(lane,offset)
  runner.face(sign>0?PI:0)
  const until=ready(...pair)
  note(order,collect?'bring a round':'take back both cups',start,until)
  return [{at:press.at,cup:press.cups[0]},{at:pass,cup:swap}]
}

// The off-watch crew come with a shared history. A friend's invitation
// can turn the first sip into a longer catch-up, with an actual third
// visitor taking the lift and eventually waving goodbye.
function company(ctx,order,pair,enter,ready,seed,until){
  const [a,b]=pair
  const {door}=ctx.pad
  const u=door+1.118
  const next=enter(ctx,ctx.person('friend','guest'),a.age)
  next.walk(u,0)
  next.face(PI/2)
  for(const p of pair){
    p.until(next.age-1.131,'idle')
    p.face(atan2(u-p.path.end.x,-p.path.end.z))
  }
  const start=max(ready(...pair),next.age)
  for(const p of [...pair,next])p.until(start)
  const stop=min(until-12,start+26+seed%89)
  const friends=[a,b,next]
  let turn=2
  while(next.age<stop-.001){
    const d=min(stop-next.age,3.27+((turn+seed)%7)*.528)
    for(const [i,q] of friends.entries())q.pause(d,turn===2?'greet':turn%3===i?'chat':
      turn%5===0?'laugh':turn%2?'inspect':'idle')
    turn++
  }
  next.pause(2.47,'greet')
  next.walk(ctx.inside,0)
  const gone=next.leave()
  note(order,'friend stays for a chat',start,gone)
  for(const p of pair){
    p.until(gone-.77,'inspect')
    p.face(p.home>0?PI:0)
  }
  ready(...pair)
}

// Participants start and finish at the ends of their own clear strip
// beside the ship. Other stands use the opposite face of the dispenser.
export function refreshments(ctx,order,a,b,helpers,seed,limit){
  const {enter,ready,converse,beat}=helpers
  const {door,s,roof}=ctx.pad
  const sign=-s,lane=door+2.44
  a.home=a.path.end.z
  b.home=b.path.end.z
  const pair=a.home*sign>0?[a,b]:[b,a]
  const choice=seedOf(seed,'invitation')%9
  const kiosk=!roof&&choice<3
  const deliver=ctx.delivery&&(roof?choice>=4:choice>=6)
  const start=ready(a,b)
  const join=!kiosk&&limit-start>232&&!!(seed&4)
  const end=min(limit-(roof?98:87),start+73+seed%149+(join?74:0))
  beat(a,b,3.4,seed&1?'point':'chat',seed&1?'inspect':'point')
  if(kiosk)return atCounter(ctx,order,pair,converse,ready,seed,end)
  for(const p of pair){
    p.walk(lane,Math.sign(p.home)*(deliver?(big(p)?1.047:.771):1.91))
    p.face(p.home>0?PI:0)
  }
  ready(...pair)
  const pickup=deliver?dispatch:exchange
  if(deliver){
    const from=ready(...pair)
    beat(a,b,5.91,seed&2?'scan':'inspect',seed&2?'inspect':'scan')
    converse(a,b,14+seed%24,seed,{lean:false})
    note(order,'order drinks',from,a.age)
  }else note(order,'offer a round',start,a.age)
  const served=pickup(ctx,order,pair,true,ready)
  for(const p of pair){
    p.walk(lane,Math.sign(p.home)*(big(p)?1.55:1.26))
    p.face(p.home>0?PI:0)
  }
  const from=ready(a,b)
  const chat=until=>converse(a,b,max(0,until-a.age),seedOf(seed,'catch up',a.age),{cups:true})
  const last=max(from+24,end)
  if(join&&last-from>67){
    chat(from+15)
    company(ctx,order,pair,enter,ready,seed,last)
  }
  chat(last)
  const stop=a.age
  note(order,'a drink together',from,stop)
  if(deliver){
    beat(a,b,3.26,'inspect','chat')
    for(const p of pair){
      p.walk(lane,Math.sign(p.home)*(big(p)?1.047:.771))
      p.face(p.home>0?PI:0)
    }
  }
  const empty=pickup(ctx,order,pair,false,ready)
  for(const [i,p] of pair.entries()){
    drink(p,served[i].at,empty[i].at,served[i].cup,empty[i].cup,from,stop,seedOf(seed,i))
    p.walk(lane,p.home)
    p.face(p.home>0?PI:0)
  }
  ready(...pair)
}
