import {enter,converse} from './transfer-party.js'
import {handleCase} from './shift-gear.js'

const {PI,min,max}=Math
const half=PI/2
const wide=p=>p.species==='ktlitan'
const mark=(q,task,start,end)=>(q.events??=[]).push({task,start,end})

// The two parties have different lines, on a shared clock. At a relief
// watch both compare readings. A courier declares a package. A visitor
// can also arrange a passage just by recognising a friend on the quay.
const handover={
  'relief watch':[[2.4,'salute','salute'],[4.87,'scan','point'],[2.85,'inspect','scan']],
  'field survey':[[2.19,'greet','point'],[3.92,'camera','pose'],[3.32,'scan','inspect']],
  reunion:[[2.29,'greet','cheer'],[4.02,'chat','laugh'],[2.71,'laugh','greet']],
  sightseeing:[[3.75,'pose','camera'],[3.28,'inspect','show'],[2.19,'cheer','greet']],
  standby:[[2.91,'shrug','scan'],[2.17,'inspect','point'],[2.64,'cheer','greet']],
  courier:[[2.35,'point','inspect'],[4.43,'scan','scan'],[1.85,'salute','greet']],
  contract:[[3.82,'negotiate','shrug'],[3.43,'point','scan'],[2.61,'salute','salute']],
  connection:[[2.24,'inspect','guide'],[3.14,'scan','inspect'],[2.53,'greet','point']],
  return:[[3.42,'show','inspect'],[2.33,'laugh','laugh'],[2.79,'greet','greet']]
}

function wait(member,until,seed){
  const acts=['scan','idle','inspect','stretch','idle']
  let i=seed%acts.length
  while(until-member.age>.001){
    member.pause(min(until-member.age,3.42+((seed+i)%21)*.092),acts[i++%acts.length])
  }
}

// The traveller and the person seeing them off reach the steps on
// different lifts. The host gives the boarding passenger a clear run.
export function sendOff(ctx,order,escort,board){
  const {ticket,start,end}=order
  const {pad:{door},inside}=ctx
  const {seed,reason}=ticket
  const sign=seed&1?1:-1
  const lane=door+1.67
  const z=sign*(wide(escort)?2.641:2.024)
  const friend=enter(ctx,escort,start+.41)
  friend.walk(lane,0)
  friend.walk(lane,z)
  friend.face(sign>0?PI:0)
  ticket.escort=escort
  ticket.side=sign
  ticket.lane=lane
  ticket.lines=handover[reason]
  board()
  wait(friend,ticket.meet,seed)
  for(const [duration,,action] of ticket.lines)friend.pause(duration,action)
  mark(order,reason,ticket.meet,friend.age)
  friend.face(sign>0?PI-.572:.572)
  friend.pause(2.51,'greet')
  friend.walk(lane,0)
  friend.walk(inside,0)
  const departure=friend.leave()
  mark(order,'see off',ticket.meet,min(end,departure))
}

// The working face of a cargo launch is a real, sloping ramp. Both the
// people and their parcels use it. The case stays level while traversing
// the sill and passes out of sight with its carrier behind the hatch.
function down(ctx,who,start,loaded){
  const {rear,hatch,rampPass,pad:{door}}=ctx
  const member=enter(ctx,who,start,[rear+3.421,0,-half])
  member.path.start.y=.62
  const action=loaded?'serve':'walk'
  member.pause(2.56,loaded?'tray':'idle')
  member.walk(rear,0,action,.62)
  member.walk(rear-2.4,0,action,.02)
  member.walk(door+1.14,0,action)
  hatch(start,member.age+2.46)
  rampPass(member.trip,false,0,member.age-start)
  return member
}

function up(ctx,member,loaded,fromCar=true){
  const {rear,hatch,rampPass,pad:{door}}=ctx
  const action=loaded?'serve':'walk'
  member.walk(door+1.14,0,action)
  member.face(half,loaded?'tray':'idle')
  const enter=member.age
  member.walk(rear-2.4,0,action,.02)
  member.walk(rear,0,action,.62)
  member.walk(rear+3.421,0,action,.62)
  const safe=member.age
  member.pause(2.4,loaded?'tray':'idle')
  const out=member.leave(fromCar,false)
  hatch(enter-2.51,safe+2.21)
  rampPass(member.trip,true,enter,out)
  return out
}

// The person at the lift and the person in the hold negotiate a real
// change of custody. A failed inspection sends the stock back the way
// it came. On a later call a broker may bring the same lot out of bond.
export function contract(ctx,order){
  const {start,end,seed,deal}=order
  const {person,inside,world,pad:{door},connections}=ctx
  const {sell,accepted,result,broker,lot}=deal
  const shipper=person('factor','porter')
  const local=person('broker','porter',undefined,broker)
  const sign=seed&1?1:-1
  const u=door+1.14,z=sign*1.76
  const yaw=sign>0?PI:0
  // A broker with no knees cannot set a case down on the pavement.
  // Heavy or controlled goods go on the lift's retractable scale too.
  const scale=result==='appraisal'||result==='quarantine'||(seed&4)||
    [shipper,local].some(q=>['ghost','ktlitan','arlenian'].includes(q.species))
  const rest=world(u,z,yaw,scale?1.032:.168)
  const reach=m=>scale?(wide(m.who)?.815:.524):.666
  const action=scale?'tray':'stoop'
  function arrive(fromShip,t,loaded){
    if(fromShip)return down(ctx,shipper,t,loaded)
    const member=enter(ctx,local,t)
    member.walk(u,0,loaded?'serve':'walk')
    return member
  }
  function leave(member,toShip,loaded){
    if(toShip)return up(ctx,member,loaded,false)
    member.walk(u,0,loaded?'serve':'walk')
    member.walk(inside,0,loaded?'serve':'walk')
    return member.leave()
  }
  const a=arrive(sell,start+.17,true)
  a.walk(u,z+sign*reach(a),'serve')
  a.face(yaw,'tray')
  a.pause(.67,'tray')
  const place=a.age
  a.pause(2.39,action)
  a.walk(u,z+sign*1.146)
  a.face(yaw)
  const b=arrive(!sell,a.age-1.61,false)
  b.face(PI-yaw)
  wait(a,b.age,seed)
  const both=(n,l,r)=>{a.pause(n,l);b.pause(n,r)}
  const talk=b.age
  both(2.41,'greet','inspect')
  both(3.4,'point','scan')
  if(result==='appraisal'||result==='quarantine'){
    both(3.44,'idle','camera')
    both(3.37,'inspect',scale?'scan':'kneel')
  }
  if(result==='counteroffer'||result==='refused'){
    both(2.71,'negotiate','shrug')
    both(3.41,'protest','point')
  }
  converse(a,b,max(0,end-35.5-a.age),seed,{business:true})
  both(2.63,accepted?'salute':'protest',accepted?'scan':'shrug')
  const decision=b.age-2.63
  mark(order,result,talk,b.age)
  let out,take
  if(accepted){
    b.walk(u,z-sign*reach(b))
    b.face(PI-yaw)
    take=b.age
    b.pause(2.18,action)
    b.pause(.57,'tray')
    out=leave(b,!sell,true)
    wait(a,out-2.36,seed)
    leave(a,sell,false)
  }else{
    const clear=leave(b,!sell,false)
    wait(a,clear-2.38,seed)
    a.walk(u,z+sign*reach(a))
    a.face(yaw)
    take=a.age
    a.pause(2.18,action)
    a.pause(.57,'tray')
    out=leave(a,sell,true)
  }
  if(scale)order.scale={u,z,place,take,decision,accepted}
  const holder=(p,t,kit,gear)=>{
    const box=handleCase(p,rest,t,place,take+2.18,scale)
    if(box)gear?.parcel(box,lot)
  }
  a.during(start,accepted?take:out,holder)
  if(accepted)b.during(take,out,holder)
  const incoming=sell?shipper:local
  const toHold=accepted?!sell:sell
  const outgoing=toHold?shipper:local
  connections.push({board:false,at:place,who:incoming,haul:true,lot,local:!sell},
    {board:true,at:take,who:outgoing,haul:true,lot,local:!toHold})
  mark(order,accepted?(toHold?'dispatch':'release'):'send back',take,out)
}

// A launch can carry more than one passenger. Some hosts see a friend
// off, others board behind them. Everyone passes the same narrow sill
// one at a time. A confirmed berth is never used by a second person.
export function charter(ctx,order){
  const {ticket,start,end}=order
  const {pad:{door},inside,lead,connections}=ctx
  const {reason,who,seed}=ticket
  const escort=reason==='relief watch'?ctx.person('agent','attendant'):lead.role==='porter'?ctx.person('guide','guest'):lead
  const join=(reason==='reunion'||reason==='sightseeing'||reason==='field survey')&&!!(seed&2)
  const side=seed&1?1:-1
  const u=door+1.24
  const a=enter(ctx,escort,start+.453)
  a.walk(u,0)
  a.walk(u,side*2.633)
  a.face(side>0?PI:0)
  const call=a.age+3.7+seed%17
  const b=enter(ctx,who,call)
  b.walk(u,0,reason==='standby'?'hurry':'walk')
  b.walk(u,-side*1.08)
  b.face(side>0?0:PI)
  wait(a,b.age,seed)
  const meet=a.age
  for(const [d,visitor,host] of handover[reason]){
    a.pause(d,host)
    b.pause(d,visitor)
  }
  mark(order,reason,meet,a.age)
  if(reason==='field survey'||reason==='sightseeing'){
    a.face(half)
    b.face(half)
    a.pause(4.2,'point')
    b.pause(4.2,'camera')
    a.face(side>0?PI:0)
    b.face(side>0?0:PI)
  }
  converse(a,b,max(0,end-35-max(a.age,b.age)),seed,{business:reason==='contract'})
  a.pause(2.51,join?'guide':'greet')
  b.pause(2.51,join?'point':'greet')
  const gate=b.age
  const boarded=up(ctx,b,false)
  connections.push({board:true,at:call,who,ticket,step:gate})
  mark(order,'board',gate,boarded)
  a.face(side>0?PI-.866:.866)
  a.pause(3.67,'greet')
  a.until(boarded-3.91,'inspect')
  if(join){
    const second=a.age
    const on=up(ctx,a,false)
    connections.push({board:true,at:start+.453,who:escort,step:second,ticket})
    mark(order,'join aboard',second,on)
  }else{
    a.walk(u,0)
    a.walk(inside,0)
    a.leave()
  }
}
