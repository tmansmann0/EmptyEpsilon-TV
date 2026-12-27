import {seedOf} from '../../hangar-traffic.js'
import {relative} from './passengers.js'
import {ease,mix,movement,clamp} from './choreography.js'
import {crowdAnchor} from './crowd.js'
import {point,go,named,facing,pose} from './porters.js'
import {rampAt} from './dock-walk.js'
import {holdMeal} from './food-grip.js'

const {PI,floor,min,max,sin,cos}=Math
const standOnly=new Set(['arlenian','ghost','ktlitan'])
const remarks=['chat','laugh','shrug','idle','show','chat','point','negotiate','chat','stretch']
const carried=(kit,p,amount,seed)=>kit.put({kind:'tray',...crowdAnchor(p,'tray'),yaw:p.yaw,amount,seed})
const gate=(path,lights,anchor,returning,loaded)=>{
  const action=loaded?'serve':'walk'
  const inner=relative(anchor,0,-3.11,.62),top=relative(anchor,0,0,.62)
  const foot=relative(anchor,0,2.4,.02),clear=relative(anchor,0,3.58)
  const start=path.at
  if(returning)go(path,clear,action)
  path.hold(1.48,loaded?'tray':'idle',anchor.yaw+(returning?PI:0))
  for(const p of returning?[foot,top,inner]:[top,foot,clear])go(path,p,action)
  lights.push([start,path.at+.24])
}

// The prop follows the same palm as the person. A food item leaves the
// plate only once. Each trip to the mouth removes a little more of it.
// Empty plates, paper and cups stay with the tray until it is cleared.
export function dine(p,guest,t,kit) {
  const {seed,place,start,end,seat,standing}=guest
  const elapsed=t-start
  const duration=end-start
  const bites=8+seed%6
  const progress=clamp((elapsed-2)/(duration-9))
  const cycle=progress*bites
  const pulse=(cycle-floor(cycle))*(duration-9)/bites
  const chewing=ease((pulse-.25)/.81)*ease((2.77-pulse)/.83)
  const remaining=clamp(1-(floor(cycle)+ease((pulse-1.38)/.44))/bites)
  const round=floor(elapsed/5.67)
  p.bite=progress>0&&progress<1?chewing:0
  const responds=(round+(guest.index?1:0))%2
  const talk=remarks[(round+seed)%remarks.length]
  if(seat==='idle'||seat==='lean'&&responds&&round%7===2) {
    p.action=responds&&!['show','point'].includes(talk)?talk:seat
  }
  p.yaw=place.yaw+.08*sin(elapsed*.37+guest.index)+.095*sin(elapsed*.98)
  p.gaze=responds?.12*sin(elapsed*3.18):-.065+.04*sin(elapsed*2.81)
  p.time=elapsed
  const tray=standing?heldTray(p):guest.tray
  const lift=ease((elapsed-.15)/.83)
  if(standing){
    p.serving=true
    p.left=relative(tray,.088,0,-.023)
  }
  const base=relative(tray,-.075,0,.027)
  kit?.put({kind:'tray',...tray,amount:0,seed})
  if(remaining>0)holdMeal(p,kit,seed,remaining,base,lift)
}

export function heldTray(p) {
  const hand=crowdAnchor(p,'tray')
  return relative({...hand,yaw:p.yaw},.122,.034,-.063)
}

function course(anchor,lights,person,index,seat,place,begin,finish,bin,leaving,seed,delivery){
  // A pickup uses the same clock as the kitchen and the door interlock.
  if(standOnly.has(person.species))seat='idle'
  const standing=seat==='idle'||seat==='lean'
  person.outfit='off-duty'
  person.role='guest'
  const path=movement(point(relative(anchor,0,-3.11,.62)))
  path.hold(begin,'idle')
  gate(path,lights,anchor,false,!delivery)
  let pick,counter
  if(delivery){
    // A tall plated Kraylor and a low, eight-legged courier have different
    // reaches. Let the telescoping platform meet the standing diner.
    const hand=crowdAnchor({...person,action:'tray'},'tray')
    const species=person.species
    const reach=species==='ghost'||species==='arlenian'?.504:
      species==='ktlitan'?.696:Math.max(.633,.363+hand.y*.297)
    counter=species==='arlenian'?Math.max(1.105,hand.y*.837):
      species==='ghost'?.935:species==='ktlitan'?.831:Math.max(.884,.058+hand.y*.711)
    const guest=relative(delivery.door,-.009,-reach)
    go(path,guest,'walk')
    path.hold(.94,'idle',guest.yaw).hold(2.11,'scan',guest.yaw)
    pick=path.at
    path.hold(2.5,'stoop',guest.yaw).hold(1,'tray',guest.yaw)
  }
  const corner=relative(anchor,1.78,3.21)
  if(!index)go(path,corner,'serve')
  go(path,place,'serve')
  path.hold(.93,'tray',place.yaw)
  const set=path.at
  path.hold(1.14,standing?'tray':'stoop',place.yaw)
  const start=path.at
  path.until(finish,seat,place.yaw)
  const end=path.at
  path.hold(.9,standing?'tray':'stoop',place.yaw)
  const lift=path.at
  path.hold(.57,'tray',place.yaw)
  let empty=Infinity
  if(leaving){
    if(!index)go(path,relative(anchor,2.5,1.81),'serve')
    go(path,relative(bin,0,.82,0,PI),'serve')
    path.hold(1.91,'tray',bin.yaw+PI)
    empty=path.at-.87
  }
  if(!index&&!leaving)go(path,corner,'serve')
  gate(path,lights,anchor,true,true)
  const tray=relative(place,seat==='lounge'?-.55:-.47,seat==='lounge'?.34:.47,.012)
  return {person,place,tray,index,seat,standing,begin,set,start,end,lift,path,empty,seed,pick,counter,delivery}
}

function meal(deck,crew,epoch,round) {
  const {anchor,slot,pilot}=deck
  const id=seedOf(crew.seed,slot.seed,'meal',round)
  const one=named(crew,seedOf(id,'cook')),two=named(crew,seedOf(id,'guest'))
  const back=one.species==='ktlitan'?1.24:standOnly.has(one.species)?.74:.39
  const a=relative(anchor,2.21,back),b=relative(anchor,2.53,3.66)
  a.yaw=facing(a,b);b.yaw=facing(b,a)
  const bin=relative(anchor,4.15,2.05,0,-PI*.48)
  const open=[]
  // Fast turnarounds and leisurely shared meals both occur. The same
  // neighbours come and go independently as each finishes.
  const long=id%6===0
  const length=long?453+(id>>>4)%39:96+(id>>>9)%174
  const part=id%3===1
  const guests=[
    course(anchor,open,one,0,id%2?'lean':'lounge',a,0,length+27,bin,part,seedOf('brunch',id)),
    course(anchor,open,two,1,['crossleg','idle','crossleg','lounge'][(id>>>4)%4],
      b,12.3,length+42,bin,id%3!==0,seedOf('supper',id),deck.delivery?.ordered(round)?deck.delivery:null),
  ]
  // The diners follow the pilot with their eyes as they walk past.
  const table=relative(anchor,.19,3.87,0,PI)
  const greet=(p,t)=>{
    if(t>34&&t<length+27&&p&&Math.hypot(p.x-table.x,p.z-table.z)<3.74&&p.speed>.1){
      for(const diner of [one,two])if(diner.gaze!=null)
        diner.gaze+=.44*sin(facing(diner,p)-diner.yaw)
    }
  }
  return {open,guests,bin,epoch,id,greet,period:guests[1].path.at,anchor,pilot}
}

// Exactly one owner on the handover frame. The palms close on the sides
// of the raised tray before it leaves the lift, then follow it to waist height.
function collect(p,guest,dt,kit){
  if(dt<0)return
  const run=guest.delivery
  const grasp=ease((dt-.19)/.79)
  const rise=ease((dt-run.transfer)/(2.45-run.transfer))
  p.reach=.45*grasp*(1-rise)
  p.fromReach=0
  const hand=crowdAnchor({...p,reach:0,action:'tray'},'tray')
  const pos=relative(run.door,-.009,0,guest.counter)
  const carry=1-grasp*(1-rise)
  const board={x:mix(pos.x,hand.x,carry),y:mix(pos.y,hand.y,carry),
    z:mix(pos.z,hand.z,carry),yaw:p.yaw}
  p.serving=true
  p.left=relative(board,.207,-.077,-.016)
  p.right=relative(board,-.207,-.077,-.016)
  if(dt>=run.transfer)kit?.put({kind:'tray',...board,seed:guest.seed,amount:1})
}

function serve(guest,t,kit,time,epoch){
  const {person:p,seat,path,begin,start,end,set,lift,tray,seed,empty}=guest
  if(t<begin+1.74||t>path.at-.35)return false
  pose(path,p,t)
  if(guest.delivery&&p.from==='stoop'&&t<guest.pick+3.5)p.fromReach=0
  if(guest.delivery&&t<guest.pick+2.5){
    collect(p,guest,time-(epoch+guest.pick),kit)
    return p
  }
  if(t>=start&&t<end) {
    dine(p,guest,t,kit)
    return p
  }
  if(t<set||t>=lift){
    if(!kit)return p
    if(t>=lift&&t>=empty){
      const u=ease((t-empty)/.78)
      const hand=crowdAnchor(p,'tray')
      kit.put({kind:'tray',...hand,yaw:p.yaw,pitch:.89*u*(1-ease((t-empty-.63)/.41)),amount:0,empty:u>.47,cup:u<=.47})
      if(u>.47&&u<1){
        const v=2*(u-.47)
        kit.put({kind:'wrapper',x:hand.x+sin(p.yaw)*(.12+.21*v),z:hand.z+cos(p.yaw)*(.12+.21*v),
          y:hand.y+.09-.29*v*v,roll:3*v,yaw:p.yaw})
      }
    }else carried(kit,p,t<set?1:0,seed)
  }else{
    const u=t<start?ease((t-set)/(start-set)):ease((lift-t)/(lift-end))
    p.reach=guest.standing?0:u
    const hand=crowdAnchor({...p,action:'tray'},'tray'),dest=guest.standing?heldTray(p):tray
    const board={x:mix(hand.x,dest.x,u),y:mix(hand.y,dest.y,u),z:mix(hand.z,dest.z,u),yaw:tray.yaw}
    p.serving=true
    p.left=relative(board,.222,0,-.009)
    p.right=relative(board,-.222,0,-.009)
    kit?.put({kind:'tray',...board,seed,amount:t<start?1:0})
  }
  return p
}

export function mess(deck,crew,clock){
  const {slot,anchor}=deck
  const period=604+(slot.seed>>>1)%178
  const phase=slot.seed%13===0?-44:seedOf('mealbreak',slot.seed)%period
  let round,batch,u
  const cast=[false,false]
  // A rover can leave the kitchen on the previous watch. Keep a second
  // order in the cache so looking ahead never resets an ongoing dinner.
  let preview
  function order(t){
    if(!deck.delivery)return
    const n=floor((t+phase-deck.delivery.load)/period)
    if(!preview||preview.n!==n){
      const upcoming=n===round?batch:meal(deck,crew,n*period-phase,n)
      const diner=upcoming.guests[1]
      preview={n,order:diner.delivery?{pick:upcoming.epoch+diner.pick,seed:diner.seed,counter:diner.counter}:null}
    }
    return preview.order
  }
  function seek(t){
    const n=floor((t+phase)/period)
    if(round!==n){round=n;batch=meal(deck,crew,n*period-phase,n)}
    u=t-batch.epoch
    return batch
  }
  function update(t,kit,eye,lead){
    const now=seek(t)
    const detail=!eye||eye.sample(anchor.x,.96,anchor.z,9.5)>1.73
    if(detail)kit.put({kind:'bin',...now.bin})
    for(const guest of now.guests)cast[guest.index]=serve(guest,u,detail?kit:null,t,now.epoch)
    if(lead)now.greet(lead,u)
  }
  return {seek,order,cast,period,update,gate(t){return rampAt(seek(t).open,u)}}
}
