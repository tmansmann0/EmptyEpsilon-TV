import {seedOf} from '../../hangar-traffic.js'
import {plans} from './visitor-plans.js'
import {perch,shelf} from './visitor-wayfinder.js'
import {walk,wait,home,right,left,beat} from './visitor-routes.js'

// Both crews finish before the break. The lift landing and postcard
// stop stay in the covered lane at z=-1.69. Meet out in front, coming
// round the ends of that lane before turning towards each other.
const recess=77,front=1.19,corner=6.94,gap=1.46
const side=i=>i?1:-1

function approach(p,i,x,pace='walk'){
  walk(p,side(i)*corner,front,pace)
  walk(p,x+side(i)*gap,front,pace)
}

function leave(p,i){
  walk(p,side(i)*corner,front)
}

function rescue(map,cast,a,b,mark){
  const flight=map.detour=[]
  const fly=(at,x,y,z)=>flight.push({at,x,y,z})
  fly(recess,...shelf)
  mark('startle the guide',recess+2.1)
  fly(recess+2.1,...shelf)
  fly(recess+3.58,-28.53,2.69,-.38)
  fly(recess+5.71,-15.8,2.51,.28)
  fly(a.at-.53,.42,2.09,front+.64)
  mark('catch stray guide')
  const catchAt=b.at
  beat(a,b,3.22,'wave','receive')
  perch(flight,b,cast[1],1,catchAt)
  fly(a.at-.09,.56,1.95,front+.48)
  mark('return stray guide')
  const offer=b.at
  b.hold(3.18,'handoff',left)
  a.hold(1.33,'idle',right).hold(3.19,'receive',right)
  b.until(a.at,'greet',left)
  perch(flight,b,cast[1],1,offer)
  perch(flight,a,cast[0],0,offer+1.33)
  fly(a.at,-2.28,2.42,front+.64)
  fly(a.at+4.26,-16.05,2.56,.26)
  fly(a.at+6.5,-28.53,2.71,-.38)
  fly(a.at+7.82,...shelf)
  beat(a,b,2.95,'relief','laugh')
}

function outing(day,a,b,stage,mark){
  const {kind,activity,expected,priorBond,by}=day
  const pair=[a,b]
  if(kind==='late'||kind==='apology'){
    const sorry=pair[by],waiting=pair[1-by]
    mark(kind==='late'?'arrive out of breath':'ask forgiveness')
    beat(sorry,waiting,3.2,kind==='late'?'relief':'shrug',kind==='late'?'shrug':'show',
      -side(by)*right,side(by)*right)
    if(kind==='apology'){
      mark('try their signal again')
      beat(sorry,waiting,2.51,expected.signal,'idle',-side(by)*right,side(by)*right)
      beat(sorry,waiting,2.51,'greet',expected.signal,-side(by)*right,side(by)*right)
    }else beat(a,b,2.65,by?'greet':'laugh',by?'laugh':'greet')
    mark('make time for a selfie')
    beat(sorry,waiting,3.73,'selfie','cheer',side(by)*1.13,side(by)*1.42)
    return
  }
  if(!expected){
    mark('chance encounter')
    beat(a,b,2.68,by?'greet':'wave',by?'wave':'salute')
    if(by){
      beat(a,b,3.62,'chat','laugh')
      beat(a,b,3.17,'point','scan',-.56,-.77)
    }else{
      beat(a,b,3.62,'show','inspect')
      beat(a,b,2.79,'shrug','laugh')
    }
    return
  }
  mark('remember signal')
  beat(a,b,2.73,expected.signal,expected.signal,.41,-.41)
  if(priorBond>=2)beat(a,b,2.38,'laugh','greet')
  if(activity==='spotting'||activity==='portrait'){
    // Walk in the same direction for exactly the same distance.
    // The leading walker never cuts across their companion's path.
    mark('walk together')
    const x=(expected.x>0?-1:1)*(activity==='spotting'?3.61:2.27)
    walk(a,x-gap,front)
    walk(b,x+gap,front)
    if(activity==='spotting'){
      mark('watch departures')
      beat(a,b,3.24,'point','scan',.57,.29)
      beat(a,b,3.57,'wave','camera',-.11,-.38)
    }else{
      mark('trade portraits')
      beat(a,b,3.42,'pose','camera')
      beat(a,b,3.42,'camera','pose')
    }
  }else{
    // Once trusted, the spectator can bring the first dancer over from
    // the lesson. Walk in from the east and leave ahead of the spectator.
    const guest=activity==='encore'&&stage.tracks[0]
    if(guest){
      guest.hold(4.2,'inspect',left)
      walk(guest,7.54,front)
      walk(guest,expected.x+3*gap,front)
      const at=Math.max(a.at,guest.at)
      a.until(at,'idle',right)
      b.until(at,'idle',right)
      guest.until(at,'wave',left)
    }
    mark('rehearse together')
    beat(a,b,2.68,'idle',expected.signal,right,-.28)
    beat(a,b,3.47,expected.signal,'applaud',.3,left)
    if(guest){
      mark('shared encore')
      stage.encore=a.at
      guest.hold(2.68,'applaud',left).hold(3.47,'cheer',left).hold(4.16,'dance',-.51)
      beat(a,b,4.16,'dance','dance',.24,-.24)
      walk(guest,7.54,front)
    }
  }
}

// Return the people still on duty to their own groups. Their missed
// appointment has a visible cause at the other end of the same building.
function meeting(map,stage,cast,day){
  const a=map.tracks[1],b=stage.tracks[2],pair=[a,b]
  const {kind,seed,by,expected,promise}=day
  const mark=(name,at=a.at)=>{
    map.events.push({name,at})
    stage.events.push({name,at})
  }
  if(kind==='separate'){
    mark('stay with own crew')
    return pair
  }
  if(kind==='avoid'){
    const hurt=pair[1-by],other=pair[by]
    for(const [i,p] of pair.entries())approach(p,i,side(i)*2.02)
    const at=Math.max(a.at,b.at)
    a.until(at);b.until(at)
    mark('turn away')
    other.hold(2.6,'wave',-side(by)*right).hold(2.49,'shrug')
    hurt.hold(1.56,'idle',side(by)*right).hold(1.83,'inspect',-side(by)*right)
    for(const [i,p] of pair.entries())leave(p,i)
    return pair
  }
  for(const [i,p] of pair.entries()){
    if(i===by&&kind==='missed')continue
    const late=i===by&&kind==='late',chase=i===0&&kind==='rescue'
    if(late)p.hold(6.02,'scan',Math.PI).hold(5.59,'inspect',Math.PI)
    else if(chase)p.hold(2.45,'camera',left).hold(1.8,'panic',right)
    else p.hold(1.23+((seed>>>(i*5))%18)*.1,kind==='rescue'?'point':'inspect',i?left:right)
    const x=expected?.x??(kind==='chance'?side(by)*2.23:0)
    approach(p,i,x,late||chase?'hurry':'walk')
  }
  if(kind==='missed'){
    const alone=pair[1-by],toward=side(by)*right
    mark('wait in vain',alone.at)
    alone.hold(2.72,expected.signal,toward).hold(3.52,'scan',toward)
    alone.hold(4.14,'inspect',0).hold(2.36,'shrug',toward)
    mark('solo souvenir',alone.at)
    alone.hold(3.62,'selfie',.23).hold(2.16,'shrug',toward)
    leave(alone,1-by)
    return by?[null,b]:[a,null]
  }
  const at=Math.max(a.at,b.at)
  if(at-a.at<1.15)a.until(at,'idle',right)
  else wait(a,at,seed,right,['idle','scan','wave'])
  if(at-b.at<1.15)b.until(at,'idle',left)
  else wait(b,at,seed>>>4,left,['inspect','idle','greet'])
  if(kind==='rescue')rescue(map,cast,a,b,mark)
  else outing(day,a,b,stage,mark)
  if(promise){
    mark('arrange next outing')
    const {host,signal}=promise
    beat(a,b,2.87,host?'inspect':'show',host?'show':'inspect')
    beat(a,b,2.61,host?'salute':signal,host?signal:'salute')
  }else beat(a,b,2.65,'wave','greet')
  leave(a,0)
  leave(b,1)
  return [null,null]
}

function kiosk(map,regular,seed){
  const [reader,,clerk]=map.tracks
  const shift=(seed>>>7)%3*1.09
  clerk.hold(1.12+(seed>>>13)%3,'scan',Math.PI)
  reader.hold(1.41+(seed>>>10)%2,'inspect',Math.PI)
  walk(clerk,-28.53,-1.52)
  walk(clerk,-23.92+shift,-1.52)
  walk(reader,-20.94+shift,-1.52)
  if(regular)walk(regular,-17.92+shift,-1.52)
  const at=Math.max(clerk.at+1.32+seed%4,regular?.at??0)
  wait(reader,at,seed,left)
  wait(clerk,at,seed>>>3,right)
  if(regular){
    regular.until(at,at-regular.at<1.15?'idle':'scan',left)
    map.events.push({name:'check a second route',at})
    beat(reader,regular,3.61,'show','inspect')
    beat(reader,regular,3.15,'shrug','point')
    clerk.until(reader.at,'scan',right)
    regular.hold(4.29,'greet',left)
  }
  beat(clerk,reader,3.59,map.help?'chat':'show',map.help?'laugh':'scan')
  beat(clerk,reader,2.66,'point','salute')
  walk(clerk,-28.53,-1.52)
}

function rehearsal(stage,fan,seed){
  const [a,b,,lens]=stage.tracks
  const shift=(seed>>>17)%3*.82
  b.hold(1.51+(seed>>>21)%2,'stretch',left)
  lens.hold(1.55+(seed>>>9)%3,'scan',Math.PI)
  walk(b,17.34+shift,-.49)
  walk(lens,28.49,-1.53)
  walk(lens,20.62+shift,-.49)
  if(stage.encore){
    wait(b,stage.encore,seed,left)
    wait(lens,stage.encore,seed>>>4,left)
    beat(b,lens,4.16,'applaud','camera',left,left)
    walk(lens,28.49,-1.53)
    return
  }
  walk(a,14.26+shift,-.49)
  if(fan)walk(fan,11.21+shift,-.49)
  const at=Math.max(lens.at,fan?.at??0)+1.72+((seed>>>4)%4)
  wait(a,at,seed,right)
  wait(b,at,seed>>>3,left)
  lens.until(at,'inspect',left)
  const step=stage.routine.find(r=>r.reply!==r.cue)??stage.routine[0]
  if(fan){
    stage.events.push({name:'coach from the sidelines',at})
    fan.until(at,'wave',right).hold(3.07,step.cue,.5).hold(3.55,'applaud',right)
    beat(a,b,3.07,'idle','inspect',left,left)
    beat(a,b,3.55,step.cue,step.cue,-.3,-.3)
    lens.until(a.at,'scan',left)
  }
  beat(a,b,3.52,'pose',stage.score>1?'cheer':'pose',right,right)
  lens.hold(3.52,'camera',left)
  walk(lens,28.49,-1.53)
}

// Construct both halves together even on a projector that can see only
// one. Keep exactly one break in memory regardless of station uptime.
export function sharedBreaks(key,map,stage){
  const period=125+seedOf(key,'hours')%5,offset=seedOf(key,'open')%period
  let current
  function read(round,postcard){
    if(current?.round===round)return current
    const west=map.plan(round,map.cast,postcard,recess)
    const east=stage.plan(round,stage.cast,postcard,recess)
    const day=plans(key,round,map,stage)
    const [regular,fan]=meeting(west,east,[map.cast[1],stage.cast[2]],day)
    kiosk(west,regular,day.seed)
    rehearsal(east,fan,day.seed)
    const neighbour=postcard.shared?east.tracks[2]:west.tracks[1]
    for(const group of [west,east]){
      group.break=day
      for(const [i,p] of group.tracks.entries())home(p,period,day.seed>>>(i*4),'walk',
        p===neighbour&&{...postcard,events:group.events})
      group.events.sort((a,b)=>a.at-b.at)
    }
    return current={round,wayfinder:west,steps:east}
  }
  return [map,stage].map(story=>({...story,period,offset,
    plan:(round,cast,postcard)=>read(round,postcard)[story.kind]}))
}
