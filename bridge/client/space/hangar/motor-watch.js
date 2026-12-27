import * as T from 'three'
import {seedOf} from '../../hangar-traffic.js'
import {movement,cue,join,ease,mix} from './choreography.js'
import {named,go,point,facing,pose} from './porters.js'
import {relative} from './passengers.js'
import {localPoint} from './footways.js'
import {incident} from './incidents.js'
import {crowdAnchor} from './crowd.js'
import {plume} from './plume.js'
import {disposeAssembly} from './assembly.js'

const {floor,min,PI}=Math
// The service shutter occupies the middle of the craft. Workers approach
// from either side. Keep people away from the centre while the module is
// out on its rails, and return it before closing the shutter.
function workOrder(slot,key,period) {
  const bank={}
  const at=channel=>bank[channel]??=cue()
  const p=(x,z,yaw=0)=>relative(slot,x,z,0,yaw)
  const a=movement(point(p(-4.32,3,-.7)))
  const b=movement(point(p(4.06,2.87,.56)))
  const aim=p(0,0)
  const test=min(period-130,24+(key>>>7)%30)
  const fault=key%18
  const fire=fault===0,trip=fault<5,jacket=fire&&!!(key&32)
  const remove=trip||fault<10
  const out={job:{id:key},nozzle:'mate',read:(k,t)=>bank[k]?.at(t)??0,
    a,b,test,fire,jacket,trip,remove}
  a.hold(3.47,'scan').hold(4.1,'point',slot.yaw+1.68)
  go(a,p(-1.96,2.43)).hold(4.3,'diag',facing(a.end,aim))
  a.until(test,'inspect',facing(a.end,aim))
  b.hold(7.82,'stretch').hold(1.69,'greet',slot.yaw-1.71)
  go(b,p(2.71,1.58)).until(test-5.25,'diag',facing(b.end,aim))
  b.until(test,'point',facing(b.end,aim))
  at('open').set(9,1,2.74)
  at('power').pulse(test-4.62,4.62,trip?.29:1.1)
  if(trip) {
    at('sparks').pulse(test,fire?1.52:.74,.12)
    at('alarm').pulse(test,fire?17:5,.24)
    a.hold(.97,'panic').hold(.27,'help')
    b.hold(.59,'inspect').hold(.97,'panic')
    if(fire){
      go(a,p(-3.26,4.89),'run').hold(1.17,'help',slot.yaw+PI)
      go(a,p(-1.63,4.21),'hurry',1.65)
      go(b,p(4.77,3.05),'run').hold(1.12,'stoop',slot.yaw-.79)
      go(b,p(1.63,4.25),'run')
      const spray=out.spray=b.at+.64
      const hit=out.hit=spray+(jacket?2.16:0)
      const safe=hit+4.23
      a.until(hit+.32,'panic',facing(a.end,b.end)).until(safe,'help',facing(a.end,aim))
      b.hold(.42,'inspect',facing(b.end,jacket?a.end:aim))
      b.until(safe+.39,'spray',facing(b.end,aim))
      at('fire').pulse(test,hit-test+.46,1.36)
      at('spread').pulse(test+1.67,hit-test-1.67,1.4,.75)
      at('smoke').pulse(test+.91,safe-test,2.56,.74)
      at('foam').pulse(spray,safe-spray,.25)
      at('steam').pulse(hit+.12,5.78,1.29,.72)
      if(jacket)at('sleeve').pulse(test+.21,spray-test+.67,.72)
      a.hold(2.8,'relief')
      b.hold(2.14,'inspect')
    }else{
      a.hold(2.76,'shrug')
      b.hold(2.84,'point',facing(b.end,aim))
      at('steam').pulse(test+.66,2.63,.94,.42)
    }
  }
  if(remove) {
    go(a,p(-2.38,3)).hold(1.13,'guide',facing(a.end,aim))
    go(b,p(2.2,3.38)).hold(1.79,'scan',facing(b.end,aim))
    const lift=out.lift=join(a,b)
    at('lift').set(lift,1,13.68).set(lift+28,0,14.12)
    a.hold(5.12,'guide').hold(9.41,'inspect')
    b.hold(5.12,'scan').hold(9.41,'point')
    go(a,p(-.67,1.16)).hold(6.21,'repair',facing(a.end,aim))
    at('weld').pulse(a.at-5.63,4.76,.47)
    b.hold(6.71,'diag').hold(2.67,'inspect')
    go(a,p(-2.43,2.87)).until(lift+43,'guide',facing(a.end,aim))
    b.until(lift+43,'inspect')
  }
  const check=join(a,b)
  at('power').pulse(check+1.58,5.3,1.22)
  a.hold(4.47,'scan').hold(2.92,'relief')
  b.hold(4.47,'inspect').hold(3.1,trip?'cheer':'greet',facing(b.end,a.end))
  at('open').set(join(a,b)+.44,0,2.52)
  go(a,p(-.92,4.41))
  go(b,p(.92,4.38))
  a.hold(2.65,'show',slot.yaw+PI*.5).hold(3.84,'chat')
  b.hold(3.61,'chat',slot.yaw-PI*.5).hold(2.73,'laugh')
  if((key>>>4)%3===0) {
    join(a,b)
    a.hold(4.1,'pose',slot.yaw+.37)
    b.hold(4.1,'selfie',slot.yaw-.52)
  }
  go(a,p(-4.32,3)).hold(3.14,'idle',slot.yaw-.7)
  go(b,p(4.06,2.87)).hold(3.11,'idle',slot.yaw+.56)
  // A quieter interval with a walk-round, a second opinion and a break
  // while the neighbouring stands cycle at their own rates.
  const last=join(a,b)
  go(a,p(-5.56,.06),'stroll',.73).hold(10.23,'diag',slot.yaw+1.61)
  go(b,p(5.29,-.31)).hold(7.1,'inspect',slot.yaw-1.63)
  go(a,p(-3.11,3.26)).hold(12.4,'game',slot.yaw+.33)
  go(b,p(3.05,3.23)).hold(8,'stretch',slot.yaw-.36).hold(9,'scan')
  go(a,p(-4.32,3)).until(last+41,'idle',slot.yaw-.7)
  go(b,p(4.06,2.87)).until(last+41,'idle',slot.yaw+.56)
  if(period-last>78) {
    go(b,p(1.12,4.88),'stroll',.72).hold(3.1,'greet',slot.yaw-1.68)
    go(a,p(-1.1,4.63),'stroll',.72).hold(4.2,'chat',slot.yaw+1.48)
    join(a,b)
    const watch=period-last>99
    const rest=watch?29.61:10.32
    a.hold(rest,watch?'game':'show')
    b.hold(rest,watch?'inspect':'laugh')
    go(a,p(-4.32,3)).hold(2.36,'idle',slot.yaw-.7)
    go(b,p(4.06,2.87)).hold(2.12,'idle',slot.yaw+.56)
  }
  return out
}

export function motorWatch(slot,crew) {
  const seed=seedOf(crew.seed,'stand',slot.seed)
  const period=174+seed%38,offset=seedOf(seed,'start')%period
  const cast=[named(crew,seed),named(crew,seedOf(seed,'apprentice'))]
  for(const p of cast)p.role='mechanic'
  let shift,script
  function read(t){
    const n=floor((t+offset)/period)
    if(n!==shift) {
      script=workOrder(slot,seedOf(seed,n),period)
      shift=n
    }
    return script
  }
  function local(t){return t+offset-period*floor((t+offset)/period)}
  function craftState(t) {
    const s=read(t),u=local(t)
    return {open:s.read('open',u),lift:s.read('lift',u),alarm:s.read('alarm',u),power:s.read('power',u)}
  }
  function update(t,eye,fx){
    const s=read(t),u=local(t)
    const lead=pose(s.a,cast[0],u),mate=pose(s.b,cast[1],u)
    if(s.jacket&&u>=s.spray-.64&&u<s.hit){
      const f=ease((s.hit-u)/.73)*ease((u-s.spray+.64)/.47)
      mate.yaw=slot.yaw+mix(-2.77,-1.58,f)
    }
    if(!fx||!(s.remove||s.trip)||u<s.test||u>s.lift+28)return
    if(!(s.read('alarm',u)||s.read('weld',u)||s.read('steam',u)||s.read('smoke',u)))return
    const px=eye?eye.sample(slot.x,1.65,slot.z,6.5):0
    if(px>1.6){
      // Near actors refine these points from the animated joints after
      // posing. A distant or off-camera actor still supplies a valid jet.
      lead.socket??={point:new T.Vector3(),name:'hand'}
      mate.socket??={point:new T.Vector3(),name:'nozzle'}
      crowdAnchor(lead,'left',lead.socket.point)
      crowdAnchor(mate,'nozzle',mate.socket.point)
      fx.offer(slot,s,u,lead,mate,px)
    }
  }
  return {slot,read,local,period,offset,cast,craftState,update}
}

// Only allocate a particle set for an actual incident in this lens. Reuse
// it across stands and keep the number of shader/material variants fixed.
export function responsePool(parent){
  const slots=[],queue=[]
  let backend
  function newUnit() {
    const group=new T.Group()
    group.name='Stand response'
    parent.add(group)
    const draw=incident(group,backend,{lit:false,originX:0,originZ:0})
    const sleeve=new T.Group()
    group.add(sleeve)
    sleeve.scale.setScalar(.228)
    const flare=plume(sleeve,backend)
    return {group,draw,sleeve,flare}
  }
  function dispose(){
    for(const s of slots)disposeAssembly(s.group)
    slots.length=0
  }
  return {begin(gpu){
    if(backend!==gpu){dispose();backend=gpu}
    queue.length=0
    for(const s of slots)s.group.visible=false
  },offer(slot,script,local,lead,mate,px){queue.push({slot,script,local,lead,mate,px})},
  finish(){
    queue.sort((a,b)=>b.px-a.px)
    for(let i=0;i<min(queue.length,3);i++){
      const {slot,script,local,lead,mate}=queue[i]
      const {group,draw,sleeve,flare}=slots[i]??=newUnit()
      group.visible=true
      group.position.set(slot.x,0,slot.z)
      group.rotation.y=slot.yaw
      const source=localPoint(slot,mate.socket.point)
      const power=script.read('sleeve',local)
      const p=localPoint(slot,lead.socket.point)
      const f=script.jacket?ease((script.hit-local)/.73):0
      const target={x:p.x*f,y:mix(1.18,p.y,f),z:mix(.85,p.z,f)}
      draw({script,local},{mate:{source,target}})
      sleeve.position.set(p.x,p.y-.21,p.z)
      flare(0,0,local,power,0,power*.47,0,0)
    }
  },dispose}
}
