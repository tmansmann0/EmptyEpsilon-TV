import {seedOf} from '../../hangar-traffic.js'
import {ease} from './choreography.js'
import {route,walk,wait,home,right,left,beat} from './visitor-routes.js'

const {PI,min}=Math
const deck=4.6,walkway=-1.69

// The displays on the two galleries look very much alike. An ambiguous
// invitation can send the traveller to the wrong one. The return journey
// uses their actual photograph and the amended address from the first.
function rendezvous(key,round,period,previous){
  const seed=seedOf(key,'meeting',round)
  const board=previous?.board??(seed%2?20.754:9.319)
  const wrong=!previous&&(seed>>>4)%4!==0
  const events=[]
  const guest=route(0,walkway,PI),friend=route(25.18,walkway,left),spotter=route(-25.23,walkway,right)
  const mark=(name,at=guest.at)=>events.push({name,at})
  const hour=period/5
  const top=2.14+3.5*hour,bottom=2.14+4*hour
  const gate=top-2.14
  // Both crossings straddle the centre of the actual open-gate interval.
  // The rider stands still in the car until it levels.
  guest.go(0,-5.03,'walk',1.32)
  guest.hold(2.23,'idle',0).until(hour/2+.96,'inspect',0)
  guest.go(0,walkway,'walk',1.32)
  const at=board-1.23
  friend.hold(3.07+(seed>>>9)%4,'scan',PI)
  walk(friend,board+1.23,walkway).hold(1.4,'idle',left)
  walk(spotter,-23.43,walkway,'stroll')
  const deadline=previous?gate:51+(seed>>>13)%33
  const lastChance=min(deadline,gate-at/1.65-12.5)
  if(previous) {
    mark(previous.met?'remember portrait':'remember empty frame')
    guest.hold(3.42,'show',.22)
  }
  if(wrong){
    mark('wrong gallery')
    walk(guest,-20.754,walkway).hold(3.26,'inspect',PI).hold(2.49,'shrug',left)
    wait(spotter,guest.at,seed,right,['camera','inspect','scan','idle','point'])
    mark('ask directions')
    beat(guest,spotter,3.14,'show','idle',left,right)
    beat(guest,spotter,3.36,'chat','point',left,right)
    beat(guest,spotter,2.11,'greet','salute',left,right)
  }else{
    // A spotter who didn't have to give directions follows an approach
    // across the other half of the balcony.
    walk(spotter,-10.05,walkway).hold(4.26,'camera',.18).hold(4.5,'scan',PI)
    walk(spotter,-21.81,walkway,'stroll').hold(4.4,'point',-.71)
  }
  const distance=at-guest.end.x
  const approach=distance/1.15+.19<lastChance-guest.at?'walk':
    distance/1.65+.19<lastChance-guest.at?'hurry':'run'
  const met=guest.at+distance/2.8+.14<=lastChance
  const picture=previous?.met?'retake':(seed>>>19)%3===1?'dance':'pose'
  let shutter
  if(met){
    mark(wrong?'follow directions':previous&&!previous.met?'try again':'seek friend')
    walk(guest,at,walkway,approach)
    wait(friend,guest.at,seed,left,['idle','inspect','scan','camera','idle','game'])
    mark('reunion')
    beat(guest,friend,2.03,wrong?'relief':'wave','greet')
    if(guest.at+at/1.65+18<gate){
      beat(guest,friend,3.27,'chat',previous?'laugh':'shrug')
      beat(guest,friend,2.66,'point','pose')
    }
    shutter=guest.at+2.1
    mark('portrait',shutter)
    beat(guest,friend,3.61,'camera',picture==='retake'?'cheer':picture)
    beat(guest,friend,3.16,'show','laugh')
    if(guest.at+at/1.65+25<gate){
      // Walk together to the other display. The two stay in order on
      // the narrow promenade even when both are large hive travellers.
      const dx=at>12?-9.41:9.41
      mark('change viewpoint')
      walk(guest,at+dx,walkway)
      walk(friend,friend.end.x+dx,walkway)
      beat(guest,friend,3.62,'pose','camera')
      beat(guest,friend,4.29,'applaud','show')
    }
    const ready=gate-guest.end.x/1.65-2.49
    const poses=[['point','idle'],['chat','laugh'],['pose','dance'],['applaud','cheer'],
      ['scan','inspect'],['idle','chat'],['laugh','shrug'],['dance','dance']]
    for(let i=0;guest.at<ready-.001;i++){
      const [a,b]=poses[(i+seed)%poses.length]
      const prep=a==='point'||a==='pose'||a==='dance'
      const duration=ready-guest.at
      beat(guest,friend,duration<6?duration:4.66,a,b,prep?.17:right,prep?-.17:left)
    }
    mark('goodbye')
    beat(guest,friend,1.73,'wave','salute')
    walk(guest,0,walkway,'hurry')
    friend.hold(4.21,'wave',left)
  }else{
    // Too late to get over there and back to the lift. Keep a picture
    // of the empty place and send it, then wait at the landing.
    mark('missed connection')
    shutter=guest.at+2.1
    mark('solo',shutter)
    beat(guest,spotter,3.7,'selfie','wave',.18,-.2)
    beat(guest,spotter,3.45,'show','shrug',left,right)
    spotter.hold(6.2,'scan',PI)
    wait(friend,deadline,seed,left)
    friend.hold(2.32,'shrug',left)
    walk(guest,-8.76,walkway).hold(3.32,'inspect',PI)
    walk(guest,0,walkway)
  }
  home(friend,period,seed)
  walk(spotter,-6.83,walkway).hold(6.1,'camera',.08)
  walk(spotter,-17.23,walkway,'stroll').hold(4.7,'scan',PI)
  home(spotter,period,seed>>>3)
  wait(guest,gate,seed,0)
  mark('board lift')
  guest.go(0,-5.03,'walk',1.32)
  guest.hold(2.32,'idle',0).until(bottom-1.18,'scan',0)
  guest.go(0,walkway,'walk',1.32)
  walk(guest,met?3.75:-3.75,walkway,'stroll')
  const review=guest.at
  mark('review picture')
  guest.hold(4.57,'show',met?right:left).hold(2.88,met?'laugh':'shrug')
  home(guest,period,seed)
  return {tracks:[guest,friend,spotter],met,board,wrong,events,shutter,review,picture:met?picture:'solo'}
}

// A thumb-sized projection above the slate shows whether the traveller
// has a companion in the picture, including on the subsequent visit.
function postcard(kit,p,picture,yaw){
  const {x:u,y:v,z:w}=kit.hand(p)
  const q=kit.hand(p,'left')
  const x=(u+q.x)/2,y=(v+q.y)/2,z=(w+q.z)/2
  if(p.blend>0){
    kit.box(0x173447,x,y,z,.207*p.blend,.133*p.blend,.05,yaw)
    kit.box(0x89ecff,x,y+.063*p.blend,z,.177*p.blend,.014,.044,yaw)
  }
  const size=ease((p.time-.27)/.49)*ease((3.12-p.time)/.53)
  if(!size)return
  const paired=picture&&picture!=='solo'
  const h=y+.21*size
  kit.pool(0x70e4ff,x,h,z,.81*size,.58*size,.22,true)
  for(let i=0;i<(paired?2:1);i++){
    const dance=picture==='dance'?Math.sin(p.time*6+i*PI):0
    const u=x+((paired?i*.18-.09:0)+.023*dance)*size
    const color=i?0xffc454:0x98faff
    kit.light(color,u,h+.13*size,z,.104*size)
    kit.light(color,u,h,z,.123*size,.16*size,.08*size)
    const arm=picture==='retake'?.118:.064+.076*dance
    kit.light(color,u+(i?.091:-.091)*size,h+arm*size,z,.053*size,.108*size,.055*size)
  }
}

export function gallery(slot,key){
  const id=seedOf('terminal','control',slot.seed)
  const trip=26+(id>>>4)%5
  const period=5*trip,offset=slot.seed%218+id%19+(key%5)*trip+2.14
  function plan(round){
    const prior=round%2?rendezvous(key,round-1,period):null
    const day=rendezvous(key,round,period,prior)
    if(prior)day.memory={board:prior.board,picture:prior.picture,met:prior.met}
    return day
  }
  function play(day,t,cast,kit){
    const [guest,friend,spotter]=cast
    const phase=(t+trip-2.14)%trip*24/trip
    const height=deck*ease((min(phase,24-phase)-3.65)/4.7)
    friend.y=spotter.y=deck
    const upstairs=t>2.14+trip*.25&&t<2.14+trip*3.75
    guest.y=day.tracks[0].pose(t,local).z<-3.98?
      height+.034*ease((-local.z-3.98)/.148):upstairs?deck:0
    if(kit&&guest.action==='show')
      postcard(kit,guest,t<day.shutter?day.memory?.picture:day.picture,guest.yaw-slot.face.yaw)
  }
  const local={}
  return {kind:'gallery',x:0,radius:31,roles:['traveller','friend','spotter'],period,offset,plan,play}
}
