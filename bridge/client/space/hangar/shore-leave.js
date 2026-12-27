import {seedOf} from '../../hangar-traffic.js'
import {movement,join} from './choreography.js'
import {relative} from './passengers.js'
import {point,facing,go,named,pose} from './porters.js'
import {leaveShip,reboard,rampAt} from './dock-walk.js'
import {localPoint} from './footways.js'
import {volley} from './handball.js'
import {rota,clearAt} from './courier-watch.js'

const {PI,sin,cos,min}=Math
const returnTime=24.61
const pairAction=(a,b,d,l,r)=>{a.hold(d,l);b.hold(d,r)}

// Alternate hands on a single ball. At either endpoint the trajectory is
// sampled from that player's actual throw or catch cue, including stature.
export function play(a,b,n,rounds,serve=0,rematch=false) {
  for(let i=0;i<n;i++){
    const g=(i+serve)%2,h=1-g,roles=[a,b]
    const at=join(a,b),span=1.32,release=at+.62*span
    const air=.71+.087*(i%3)
    const received=release+air,end=received+.52*span
    roles[g].hold(span,'throw').until(end,'idle')
    roles[h].until(received-.48*span,'idle').hold(span,'catch')
    const reaction=rematch&&i%3===2?'applaud':'laugh'
    pairAction(roles[g],roles[h],i%3===2?2.16:.51,reaction,'catch')
    rounds.push({g,h,at,span,release,received,end,air})
  }
}

const games=['volley','portrait','dance','signals','inspection','exercise','spotting','story']
const wide=person=>person.species==='ktlitan'
function pastime(seed,shift){
  const original=(seedOf(seed,'shore leave',0)>>>9)%4
  const initial=games[original===3?0:original]
  return rota(seed,'off watch',shift.day,games,initial)
}

function meet(a,b,d,left,right) {
  join(a,b)
  a.hold(d,left,facing(a.end,b.end))
  b.hold(d,right,facing(b.end,a.end))
}

// These are two coordinated tracks. Actors finish a move or turn before
// a partner reacts. Every drill stays on the port side of the meal run.
function offWatch(a,b,activity,deck,shift,mate,remaining,rounds) {
  const {anchor,pilot}=deck,{key,report,check}=shift
  const p=(x,z)=>relative(anchor,x,z)
  const change=!!(key&2048)
  const large=wide(pilot)||wide(mate)
  const [lead,follow]=change?[b,a]:[a,b]
  const flustered=report.near!=null||shift.events.some(e=>e.kind==='wait behind the line')
  if(activity==='volley'){
    // Set the court before the first serve. Both feet and both palms
    // stay on these marks for the entire gravity-driven rally.
    if(change){
      go(a,p(-3.91,2.2))
      go(b,p(-1.57,4.73))
    }
    meet(a,b,2.96,change?'applaud':'point',change?'pose':'shrug')
    play(a,b,remaining>137?7+(key>>>7)%6:4,rounds,change?1:0,true)
    pairAction(lead,follow,3.61,'applaud',key%2?'cheer':'laugh')
  }else if(activity==='portrait'){
    const camera=change?a:b,subject=change?b:a
    pairAction(camera,subject,2.12,'point','greet')
    go(camera,p(change?-3.92:-1.48,4.85))
    subject.until(camera.at,'stretch')
    go(subject,p(change?-2.29:-3.33,large?1.71:1.12))
    meet(camera,subject,3.71,'camera','pose')
    if(key%2){
      pairAction(camera,subject,2.28,'shrug','laugh')
      pairAction(camera,subject,2.17,'guide','salute')
    }
    pairAction(camera,subject,3.41,'camera',change?'cheer':'dance')
    pairAction(camera,subject,3.32,'show','applaud')
  }else if(activity==='dance'){
    meet(lead,follow,2.67,'greet','shrug')
    pairAction(lead,follow,5.43,'dance','applaud')
    pairAction(lead,follow,4.23,'cheer','dance')
    go(a,p(-3.77,3.33))
    go(b,p(-1.63,3.96))
    join(a,b)
    a.hold(5.12,'dance',anchor.yaw)
    b.hold(5.12,'dance',anchor.yaw)
    meet(a,b,2.32,'laugh','applaud')
  }else if(activity==='signals'){
    // A pilot who had to back away from traffic demonstrates the stop.
    const coach=flustered?a:lead,pupil=coach===a?b:a
    meet(coach,pupil,3.12,flustered?'protest':'point','inspect')
    pairAction(coach,pupil,4.72,'guide','idle')
    pairAction(coach,pupil,4.33,'salute','guide')
    if(flustered||key%3===0){
      pairAction(coach,pupil,2.23,'point','shrug')
      pairAction(coach,pupil,4.34,'guide','guide')
    }
    pairAction(coach,pupil,2.72,'applaud','salute')
  }else if(activity==='inspection'){
    const repair=shift.fault||check==='seal'||check==='trip'
    const pod=p(-2.49,0)
    go(a,p(-2.49,wide(pilot)?1.4:.83))
    go(b,p(-3.96,3.81))
    join(a,b)
    a.hold(3.38,'kneel',facing(a.end,pod))
    b.hold(3.38,'point',facing(b.end,pod))
    pairAction(a,b,5.52,repair?'repair':'diag',repair?'inspect':'camera')
    pairAction(a,b,2.25,'scan','show')
    meet(a,b,3.14,shift.fault?'shrug':'relief',shift.fault?'negotiate':'cheer')
  }else if(activity==='exercise'){
    meet(lead,follow,3.25,'stretch','inspect')
    pairAction(lead,follow,3.14,'kneel','stretch')
    pairAction(lead,follow,3.33,'stretch','kneel')
    pairAction(lead,follow,3.15,'stretch','stretch')
    if(key%2)pairAction(lead,follow,2.72,'shrug','laugh')
    pairAction(lead,follow,3.11,'relief','applaud')
  }else if(activity==='spotting'){
    go(a,p(-3.89,3.92))
    go(b,p(-1.55,4.36))
    join(a,b)
    const look=deck.crossing?facing(deck.foot,deck.crossing.near):anchor.yaw
    for(const offset of change?[-.75,-.25,.43,.85]:[.85,.49,-.22,-.75]){
      lead.hold(3.11,'camera',look+offset)
      follow.hold(3.11,Math.abs(offset)>.5?'point':'greet',look+offset*.84)
    }
    meet(lead,follow,3.22,'show','laugh')
  }else{
    go(a,p(-3.62,2.31))
    go(b,p(-1.65,3.89))
    meet(a,b,3.36,'chat','shrug')
    if(flustered||report.busy){
      pairAction(a,b,3.41,'point','panic')
      pairAction(a,b,2.18,'protest','negotiate')
      pairAction(a,b,3.77,'relief','chat')
    }else{
      pairAction(lead,follow,3.14,'show','inspect')
      pairAction(lead,follow,2.74,'pose','laugh')
      pairAction(lead,follow,3.47,'selfie','cheer')
    }
    pairAction(a,b,2.44,'laugh','laugh')
  }
}

// On the late watch they compare what happened, including a missed
// visit or a recurring problem on the launch. Do not loop a canned chat.
const remarks={
  delay:['point','protest','chat','shrug','negotiate','show','relief'],
  machine:['diag','point','inspect','shrug','chat','scan','negotiate'],
  visit:['greet','show','laugh','chat','salute','point','shrug'],
  quiet:['chat','scan','stretch','show','laugh','game','greet'],
}
function discussion(shift,i){
  const {report,key,check}=shift
  const topic=report.near!=null||report.busy?'delay':check==='trip'||check==='replace fuse'?'machine':
    report.met?'visit':'quiet'
  const line=remarks[topic]
  return i<line.length?line[i]:remarks.quiet[(key+3*i)%line.length]
}

function session(deck,crew,shift,clock,lunch) {
  const {anchor,pilot}=deck,{key,epoch}=shift
  const start=clearAt(shift.windows,shift.pilot.at+17+key%31,16.52)
  const remaining=clock.period-start
  if(remaining<73)return
  const open=[],rounds=[]
  const mate=named(crew,seedOf('off watch',deck.slot.seed,crew.seed))
  mate.role='guest'
  mate.outfit='off-duty'
  const inside=point(relative(anchor,0,-3.69,.62))
  const a=movement(inside),b=movement(inside)
  a.hold(start,'idle')
  leaveShip(a,anchor,open)
  b.hold(start+6.58,'idle')
  leaveShip(b,anchor,open)
  const activity=pastime(deck.slot.seed,shift)
  const first=relative(anchor,-3.55,wide(pilot)?1.64:shift.day?1.14:.77)
  const second=shift.day?relative(anchor,-1.63,4.61):relative(anchor,-.89,3.98)
  go(a,relative(anchor,-1.81,3.22))
  go(a,first).hold(3.11,shift.day&&key%2?'scan':'stretch',facing(first,second))
  go(b,second).until(a.at,'inspect',facing(second,first)).hold(1.88,'greet',facing(second,first))
  a.until(b.at,'greet',facing(first,second))
  join(a,b)
  const greeting=a.at
  const game=shift.day?games.indexOf(activity):(key>>>9)%4
  const outer=relative(anchor,shift.day?-3.71:-3.08,4.04)
  if(shift.day){
    offWatch(a,b,activity,deck,shift,mate,remaining,rounds)
  }else if(game===0 || game===3) {
    pairAction(a,b,3.42,'chat','shrug')
    play(a,b,remaining>137?8+key%7:4,rounds)
    pairAction(a,b,3.12,key%2?'cheer':'laugh',key%2?'applaud':'cheer')
  }else if(game===1) {
    pairAction(a,b,3.31,'chat','point')
    go(a,relative(anchor,-1.96,2.16)).hold(1.4,'pose',anchor.yaw+.24)
    go(b,relative(anchor,-1.08,4.83)).until(a.at,'camera',anchor.yaw+PI+.3)
    join(a,b)
    pairAction(a,b,4.36,'pose','camera')
    pairAction(a,b,4.73,'dance','camera')
    pairAction(a,b,1.85,'laugh','cheer')
    go(b,relative(anchor,-1.05,2.46)).hold(4.41,'selfie',anchor.yaw)
    a.until(b.at,'pose',anchor.yaw)
    pairAction(a,b,2.9,'chat','show')
  }else{
    pairAction(a,b,3.2,'greet','point')
    pairAction(a,b,1.72,'shrug','laugh')
    pairAction(a,b,6.73,'applaud','dance')
    pairAction(a,b,5.84,'dance','cheer')
    pairAction(a,b,4.22,'dance','dance')
    pairAction(a,b,3.41,'laugh','laugh')
  }
  const after=a.at
  if(shift.day&&activity==='inspection'){
    go(b,second)
    a.until(b.at,'inspect')
  }
  // Don't occupy the ramp during another crew's meal run.
  const table=lunch.seek(epoch+after)
  // Leave room for both workers to board even if a fresh meal comes
  // through in the last seconds of the watch. The lip adds a short walk.
  let last=clock.period-25
  for(let i=shift.windows.length-1;i>=0;i--){
    const [from,to]=shift.windows[i]
    if(last<to&&last+returnTime>from)last=from-25
  }
  const until=min(after+37+(key>>>3)%61,last-(shift.day?2.31:0))
  const short=shift.day&&(key>>>13)%4===0
  const lip=!short&&!['arlenian','ghost','ktlitan'].includes(mate.species) &&
    until-after>14 && table.epoch+table.guests[1].start+2<epoch+after &&
    table.epoch+table.guests[0].end-6>epoch+until
  if(short){
    meet(a,b,3.14,'salute','wave')
    go(b,second)
    go(a,outer).hold(4.85,'scan',facing(outer,anchor))
  }else if(until-after>14) {
    const seat=lip?relative(anchor,-.44,.49,.498):relative(anchor,-1.9,shift.day&&wide(mate)?1.74:1.22)
    go(a,outer).hold(1.39,'show',facing(outer,seat))
    if(lip){
      open.push([b.at,until+6])
      go(b,relative(anchor,-.44,2.4,.02))
    }
    if(shift.day&&(wide(mate)||wide(pilot)))b.until(a.at,'inspect')
    go(b,seat).hold(.7,'idle',facing(seat,outer))
    const rest=lip?'perch':['arlenian','ghost','ktlitan'].includes(mate.species)?'idle':'crossleg'
    let i=0
    while(a.at<until-1.4) {
      const action=shift.day?discussion(shift,i):['scan','show','chat','shrug','laugh','point','chat','game','greet'][(key+i)%9]
      a.hold(min(3.5+((key>>>i)%56)/10,until-a.at),action)
      i++
    }
    b.until(a.at,rest)
    if(lip)go(b,relative(anchor,-.44,2.4,.02))
  }
  join(a,b)
  const ready=clearAt(shift.windows,a.at,returnTime)
  if(ready>a.at){
    go(a,outer)
    go(b,relative(anchor,-1.74,2.76))
    meet(a,b,2.54,'chat','shrug')
    const free=clearAt(shift.windows,a.at,returnTime)
    a.until(free,'scan')
    b.until(free,'inspect')
  }
  pairAction(a,b,1.92,'salute','greet')
  reboard(b,anchor,open)
  a.hold(6.83,'inspect',anchor.yaw+PI)
  reboard(a,anchor,open)
  if(a.at>clock.period||b.at>clock.period)return
  return {start,greeting,after,open,rounds,tracks:[a,b],cast:[pilot,mate],game,activity,lip}
}

export function shoreLeave(deck,crew,clock,lunch){
  clock.reserve(lunch)
  let last,current
  const cast=[false,false]
  function read(t){
    const shift=clock.read(t)
    if(last!==shift){
      last=shift
      current=session(deck,crew,shift,clock,lunch)
    }
    return current
  }
  function update(t,gear) {
    const u=clock.local(t),job=read(t)
    cast.fill(false)
    if(!job||u<job.start||u>job.tracks[0].at)return
    for(let i=0;i<2;i++){
      const path=job.tracks[i],p=pose(path,job.cast[i],u)
      if(p.action==='perch')p.drop=.126
      if(['perch','crossleg'].includes(p.action))p.gaze=.24*sin(u*1.19)+.06*cos(u*.52)
      if(localPoint(deck.anchor,p).z>=-2.86)cast[i]=p
    }
    if(gear)volley(job,u,gear)
  }
  return {cast,read,update,gate(t){const job=read(t);return job?rampAt(job.open,clock.local(t)):0}}
}
