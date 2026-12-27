import {seedOf} from '../../hangar-traffic.js'
import {ease} from './choreography.js'
import {route,walk,wait,home,right,left,beat} from './visitor-routes.js'

const {PI,cos,sin}=Math
const pads=[15.17,19.84],front=-.18
const colors=[0x55ecff,0xffb548],green=0x91ff98,rose=0xf65b48
const cues=['pose','dance','salute','cheer','applaud']

// On each attempt a different sequence of gestures is demonstrated.
// A successful learner can lead next time. After a loss the next routine
// slows down and the two try again together.
function lesson(key,round){
  const seed=seedOf(key,'steps',round)
  const start=seed%cues.length,skip=1+(seed>>>9)%4
  const routine=[]
  const count=(seed>>>14)%4===0?2:3
  for(let i=0;i<count;i++){
    const n=(start+i*skip)%cues.length
    const copy=seedOf(seed,i,'copy')%5
    routine.push({cue:cues[n],reply:copy>1?cues[n]:copy?'shrug':cues[(n+1)%cues.length]})
  }
  return {routine,score:routine.filter(r=>r.cue===r.reply).length}
}

function practise(key,round,period,postcard){
  const seed=seedOf(key,'partners',round)
  const {routine,score}=lesson(key,round)
  const prior=lesson(key,round-1).score
  const lead=prior>=2?1:0,tempo=(prior>=2?2.28:2.91)+.07*((seed>>>12)%5)
  const a=route(11.73,-1.71,right),b=route(23.13,-1.71,left)
  const fan=route(7.54,-1.65,right),lens=route(28.49,-3.62,PI)
  const tracks=[a,b,fan,lens],events=[]
  const mark=name=>events.push({name,at:a.at})
  a.hold(3.27,'inspect',PI)
  b.hold(4.09,'scan',PI)
  walk(a,pads[0],front,'stroll')
  walk(b,pads[1],front)
  fan.hold(1.39,'inspect',right)
  walk(fan,10.49,-.65,'stroll')
  // Come out from under the stair before turning past the last column.
  walk(lens,28.49,-1.53)
  walk(lens,24.54,-.48)
  b.until(a.at,'stretch',left)
  mark(prior>=2?'teach the next step':'try a slower tempo')
  beat(a,b,2.3,'wave','greet')
  beat(a,b,3.81,'point',prior>=2?'salute':'shrug')
  wait(fan,a.at,seed,right)
  wait(lens,a.at,seed>>>4,left)
  const teacher=tracks[lead],learner=tracks[1-lead]
  const across=lead?left:right
  for(const step of routine){
    const matched=step.cue===step.reply
    step.start=a.at
    mark('demonstrate')
    teacher.hold(tempo,step.cue,.14*across)
    learner.hold(tempo,'idle',-across)
    fan.hold(tempo,'applaud',right)
    lens.hold(tempo,'camera',left)
    step.copy=a.at
    mark('copy')
    teacher.hold(tempo,'idle',across)
    learner.hold(tempo,step.reply,-.14*across)
    fan.hold(tempo,'idle',right)
    lens.hold(tempo,'inspect',left)
    step.result=a.at
    mark(matched?'match':'miss')
    beat(teacher,learner,1.93,matched?'cheer':'point',matched?'wave':'shrug',across,-across)
    beat(fan,lens,1.93,matched?'applaud':'shrug',matched?'greet':'point')
  }
  mark('invite spectator')
  beat(a,b,2.36,'greet','wave',left,left)
  beat(fan,lens,2.36,'shrug','applaud')
  const joins=score===routine.length||score>0&&(seed>>>14)%3!==0
  if(joins){
    // A hesitant spectator tries the move in the space beside the
    // dancers, keeping both light circles and the camera angle clear.
    walk(fan,12.35,front,'stroll')
    a.until(fan.at,'applaud',left)
    b.until(fan.at,'cheer',left)
    lens.until(fan.at,'inspect',left)
    mark('spectator joins')
    const signature=routine.find(r=>r.cue===r.reply).cue
    for(const move of ['pose',signature,'dance']){
      beat(a,b,3.38,move,move,.2,-.2)
      beat(fan,lens,3.38,move,move==='pose'?'camera':'applaud',.36,left)
    }
  }else{
    // No pressure to perform. The spectator stays behind the camera
    // while a missed move gets a side-by-side demonstration.
    mark('private rehearsal')
    const repeat=routine.find(s=>s.cue!==s.reply)?.cue??'dance'
    beat(a,b,3.59,repeat,repeat,.21,-.21)
    beat(fan,lens,3.59,'camera','applaud')
    beat(a,b,4.87,'dance','dance',.21,-.21)
    beat(fan,lens,4.87,'cheer','dance')
  }
  const finish=a.at
  mark('group photo')
  beat(a,b,3.62,'pose',score===3?'cheer':'pose',right,right)
  beat(fan,lens,3.62,joins?'pose':'wave','camera')
  if(joins)walk(fan,10.49,-.65)
  walk(a,13.42,-.65)
  walk(b,21.65,-.48)
  lens.until(b.at,'scan',left)
  mark('review shots')
  beat(a,fan,4.26,'laugh','show',left,right)
  beat(b,lens,4.51,score>1?'cheer':'laugh','show')
  beat(a,fan,2.35,'greet','salute',left,right)
  beat(b,lens,2.71,'wave','greet')
  walk(lens,28.49,-1.53)
  for(let i=0;i<4;i++)home(tracks[i],period,seed>>>(4*i),'stroll',
    i===2&&postcard.shared&&{...postcard,events})
  return {tracks,events,routine,finish,lead,score,joins,prior}
}

function floorLights(day,t,cast,kit){
  if(!kit)return
  const step=day.routine.findLast(r=>t>=r.start)
  const done=t>day.finish
  for(let side=0;side<2;side++){
    const x=pads[side],color=colors[side]
    const lit=step&&!done&&(t>step.result||(t<step.copy)===(side===day.lead))
    const pulse=lit?.5+.5*cos(2*PI*(t-step.start)/1.04):0
    kit.pool(color,x,.016,front,2.85,2.78,.12+.41*pulse)
    for(let i=0;i<6;i++){
      const a=PI*i/3
      kit.box(lit?color:0x386175,x+sin(a)*1.14,.009,front+cos(a)*1.14,.42,.016,.085,a)
    }
  }
  // All three housings stay in place on short, two-move lessons.
  for(let index=0;index<3;index++){
    const r=day.routine[index]
    const x=17.51+(index-1)*.39
    kit.box(0x243647,x,.041,front+.68,.36,.079,.34)
    if(!r)continue
    const glow=ease((t-r.result)/.28)*ease((day.finish+4-t)/1.8)
    if(glow){
      const color=r.cue===r.reply?green:rose
      kit.light(color,x,.089,front+.68,.285,.071,.28)
      kit.pool(color,x,.022,front+.68,1.2,1.2,.37*glow)
    }
  }
}

export function steps(slot,key){
  const period=83+key%13
  return {kind:'steps',x:12,radius:20,period,offset:key%period,lesson:round=>lesson(key,round),
    roles:['first dancer','second dancer','spectator','photographer'],
    plan:(round,cast,postcard,end=period)=>practise(key,round,end,postcard),play:floorLights}
}
