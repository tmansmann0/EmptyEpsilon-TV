import {offset} from './plan.js'
import {separationXZ} from './footways.js'
import {seedOf} from '../../hangar-traffic.js'
import {ease,mix} from './choreography.js'
import {drink,reach} from './transfer-drinks.js'

const {PI,sin,cos,max,min,atan2}=Math
const floor=.115
const house=[-7.247,-9.32]
const seats=[-10.93,-12.23]
const big=p=>p.who.species==='ktlitan'
const sitter=p=>!['ktlitan','arlenian','ghost'].includes(p.who.species)

// Reserve one counter for one nearby landing at a time. Stay on the
// same side of the tracks. Exits and returns use the actual pedestrian
// grid, including the bay occupied by the player's ship.
export function linkCafes(plan,pads,paths){
  const choices=[]
  for(const stop of plan.stops)if(stop.kind==='tower'){
    const edge=offset(stop,-15.7,3.21)
    for(const pad of pads)if(!pad.roof&&pad.hulls.length){
      for(const sign of [-1,1]){
        const start=offset(pad.base,pad.s*(pad.door+2.44),18.79*sign)
        const distance=separationXZ(start,edge)
        if(distance<=76)choices.push({stop,pad,edge,start,sign,distance})
      }
    }
  }
  const reserved=new Set()
  for(const q of choices.sort((a,b)=>a.distance-b.distance)){
    const {pad,stop,start,edge}=q
    if(pad.cafe||reserved.has(stop))continue
    const route=paths.route(start,edge)
    if(!route)continue
    let from=start,metres=0
    for(const to of route){
      if(!paths.clear(from,to,4)){metres=Infinity;break}
      metres+=separationXZ(from,to)
      from=to
    }
    if(metres>86)continue
    reserved.add(stop)
    pad.cafe={stop,sign:q.sign,points:[start,...route],
      reserve:259+2*metres+6*route.length}
  }
}

function perch(member,from,end,side,seed){
  // Step up in front of the seat, then lower the hips over the cushion.
  // The soles stay on the pavement throughout the weight transfer.
  member.until(end,'perch')
  // Already standing at the end of the rise. Don't blend in another
  // free-standing perch pose as the walk begins.
  member.during(end,end+1.12,p=>{if(p.from==='perch')p.from='idle'})
  member.during(from,end,(p,t)=>{
    const sit=min(ease((t-from)/1.68),ease((end-t)/1.61))
    p.x-=sin(p.yaw)*.448*sit
    p.z-=cos(p.yaw)*.448*sit
    p.bench=sit
    p.drop=.465
    const now=t+seed%279
    const reply=sin(now*.436+.88*sin(now*.123))*side
    const look=.21+.79*ease((sin(now*.251+side*.74)+.847)/.91)
    const speak=ease((reply+.12)/.64)
    const chuckle=ease((sin(now*.323)-.906)*11)
    p.gaze=side*look*sit*(.642+.069*sin(t*1.71))
    p.reply=(.764+.183*sin(now*3.16))*sit*speak
    p.chuckle=chuckle*sit
  })
}

// Two separate orders. The first to arrive can watch their friend catch
// up. Both have a clear path back to the presses when they finish.
export function goOut(ctx,order,a,b,helpers,seed,limit){
  const {ready,beat,converse}=helpers
  const {base,s,cafe:{stop,sign,points,reserve}}=ctx.pad
  const c=cos(base.yaw),m=sin(base.yaw)
  const change=PI/2
  const angle=yaw=>s*(yaw+stop.yaw-base.yaw)
  const log=(task,start,end)=>order.events.push({task,start,end})
  const walk=(p,q,y=0,action='walk')=>{
    const dx=q.x-base.x,dz=q.z-base.z
    p.walk(s*(dx*c-dz*m),dx*m+dz*c,action,y)
  }
  const stand=(p,x,z)=>walk(p,offset(stop,x,z),floor)
  const pair=sign*a.path.end.z>0?[a,b]:[b,a]
  const home=pair.map(p=>({...p.path.end}))
  const start=ready(a,b)
  beat(a,b,3.6,seed&1?'point':'chat',seed&1?'inspect':'greet')
  const stroll=limit-start>reserve+126&&!!(seed&64)
  const strollPace=stroll?'stroll':'walk'
  function orderAt(i,offer){
    const p=pair[i],x=house[i]
    stand(p,x,big(p)?1.638:1.404)
    p.face(angle(PI))
    if(offer){
      p.pause(3.83,'scan')
      p.pause(2.21,'inspect')
    }
    const get=p.age
    const at=get+(offer?2.97:1.26)
    const cup={...offset(stop,x+.222,.942),y:1.142}
    const tap=offset(stop,x+.222,.341)
    p.pause(4.2,'idle')
    reach(p,at,cup,-1,!offer)
    p.during(offer?get:at,offer?at:get+4.2,(_,t,kit)=>{
      const step=ease((offer?t-get:get+4.2-t)/1.513)
      kit?.put({kind:'cup',x:mix(tap.x,cup.x,step),y:cup.y,z:mix(tap.z,cup.z,step),yaw:cup.yaw})
    })
    stand(p,x,3.31)
    return {at,cup}
  }
  const served=[]
  for(const [i,p] of pair.entries()){
    if(i)p.pause(1.24,'inspect')
    for(const q of points)walk(p,q,0,strollPace)
    walk(p,offset(stop,-13.21,3.21),floor)
    stand(p,house[i],3.31)
    if(!i)log('walk to the tower',start,p.age)
    served.push(orderAt(i,true))
    p.face(angle(i?change:-change))
  }
  let at=ready(a,b)
  log('buy drinks',order.events.at(-1).end,at)
  const sit=pair.map((p,i)=>sitter(p)&&(seed&16||i===1))
  if(sit[0]&&!sit[1]){
    // A standing companion steps in toward the hatch before their
    // friend crosses behind them to reach the bench.
    stand(pair[1],house[1],1.807)
    pair[0].until(pair[1].age+.39)
  }
  for(const i of [1,0])if(sit[i]){
    const p=pair[i]
    stand(p,seats[i],3.31)
    stand(p,seats[i],1.998)
    p.face(angle(0))
    p.sat=p.age
    if(i)pair[0].until(p.age,'idle')
  }
  if(sit[1]&&!sit[0])stand(pair[0],-9.62,3.31)
  const both=max(a.age,b.age)
  const until=min(limit-reserve*.5,both+65+seed%193)
  if(sit.some(Boolean)){
    for(const [i,p] of pair.entries()){
      if(sit[i]){
        perch(p,p.sat,until+(i?3.37:0),i?1:-1,seed)
        p.pause(1.22,'idle')
      }else{
        p.face(angle(atan2(seats[1-i]-(i?house[i]:-9.62),i?-.247:-1.76)))
        while(until-p.age>.01){
          const part=seedOf(seed,'stories',p.age)
          p.pause(min(until-p.age,3.3+(part%64)*.075),['idle','chat','laugh','inspect','shrug'][part%5])
        }
      }
    }
    ready(a,b)
  }else converse(a,b,max(29,until-at),seed,{cups:true})
  const end=ready(a,b)
  log(sit.some(Boolean)?'take a seat':'drinks on the terrace',at,end)
  for(const [i,p] of pair.entries()){
    if(sit[i]){
      stand(p,seats[i],3.31)
      stand(p,house[i],3.31)
    }
    if(!sit[i]&&sit[1-i])stand(p,house[i],3.31)
    const q=orderAt(i,false)
    drink(p,served[i].at,q.at,served[i].cup,q.cup,both,end,seedOf(seed,i))
    if(!i)pair[1].until(p.age+1.84,'idle')
  }
  ready(a,b)
  log('return the cups',end,a.age)
  at=a.age
  const back=[...points].reverse()
  for(const i of [1,0]){
    const p=pair[i]
    if(!i)p.pause(2.72,'inspect')
    walk(p,offset(stop,-13.21,3.21),floor)
    for(const q of back)walk(p,q)
    p.walk(home[i].x,home[i].z)
    p.face(home[i].yaw)
  }
  log('walk back to the ship',at,ready(a,b))
}
