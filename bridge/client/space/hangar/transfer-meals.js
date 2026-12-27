import {crowdAnchor} from './crowd.js'
import {ease,mix} from './choreography.js'
import {relative} from './passengers.js'
import {dine,heldTray} from './lunch.js'

const {PI,max}=Math
const canSit=p=>!['ktlitan','ghost','arlenian'].includes(p.species)

function move(from,to,u) {
  return {x:mix(from.x,to.x,u),y:mix(from.y,to.y,u),z:mix(from.z,to.z,u),
    yaw:from.yaw+Math.atan2(Math.sin(to.yaw-from.yaw),Math.cos(to.yaw-from.yaw))*u}
}

// Two takeaway trays. One trip to the galley, a meal consumed at different
// rates, and one trip back with both empties. The runner carries one on
// each palm. Tall or many-legged guests take the tray standing up.
export function supper(ctx,order,host,runner,collect,until,seed){
  const {pad:{door},inside,world}=ctx
  const floor=canSit(host.who)&&canSit(runner.who)
  const corner=door+1.27,lane=door+2.534
  const reach=floor?.731:.84
  host.walk(lane+.245,-reach)
  host.face(0)
  const pose=floor?['crossleg','crossleg']:[ 'idle','idle' ]
  const ready=max(collect,host.age+3)
  host.pause(1.86,'inspect')
  host.until(ready,pose[0])
  const guest=runner.start(ready)
  guest.walk(corner,0,'serve')
  guest.walk(corner,reach,'serve')
  guest.walk(lane,reach,'serve')
  guest.face(PI,'tray')
  guest.pause(.8,'tray')
  const set=guest.age
  guest.pause(2.14,floor?'stoop':'tray')
  const down=guest.age
  guest.pause(2.22,pose[1])
  const from=guest.age
  const end=max(until,from+38)
  guest.until(end,pose[1])
  host.until(end+4.2,pose[0])
  guest.pause(1.68,'idle')
  const clear=guest.age
  guest.pause(2.14,floor?'stoop':'tray')
  const lift=guest.age
  guest.pause(.61,'tray')
  guest.walk(corner,reach,'serve')
  guest.walk(corner,0,'serve')
  guest.walk(inside,0,'serve')
  const out=guest.leave()
  const dishes=[host,guest].map((p,i)=>{
    const place=world(lane+(i?0:.245),i?reach:-reach,i?PI:0)
    const tray=world(lane+(i?-.26:.26),0,PI,.018)
    const done=end-1.2-(i===(seed&1)?0:Math.min(28,(end-from)*.27))
    return {seed:seed+37*i,index:i,seat:pose[i],standing:!floor,tray,place,
      start:from-.42+i*.63,end:done}
  })
  for(const [i,member] of [host,guest].entries()){
    const dish=dishes[i]
    member.during(down,clear,(p,t,kit)=>{
      if(t>=dish.start&&t<dish.end)return dine(p,dish,t,kit)
      const tray=floor?dish.tray:heldTray(p)
      if(!floor){
        p.serving=true
        p.left=relative(tray,.088,0,-.023)
      }
      kit?.put({kind:'tray',...tray,amount:t<dish.start?1:0,seed:dish.seed})
    })
  }
  // Stage the set-down and pickup with the same moving sockets. The
  // destination on a standing companion's palm is in deck metres.
  const partner=heldTray({...host.who,...dishes[0].place,time:0,action:'idle'})
  function serve(p,t,kit){
    const setDown=t<down
    const part=setDown?t-set:lift-t
    const lower=ease((part-.14)/1.22)
    const reach=lower*ease((2.14-part)/.78)
    if(floor&&part>0){
      p.reach=reach
      p.fromReach=0
    }
    const centre={...crowdAnchor({...p,action:'tray'},'tray'),yaw:p.yaw}
    p.serving=true
    for(const [i,dish] of dishes.entries()){
      const sign=(i?1:-1)*ctx.pad.s
      const start=relative(centre,.254*sign,0)
      const target=floor?dish.tray:i?heldTray(p):partner
      const tray=move(start,target,lower)
      const hand=floor&&part>1.36?move(start,target,reach):tray
      p[sign<0?'right':'left']=relative(hand,0,0,-.012)
      kit?.put({kind:'tray',...tray,amount:setDown?1:0,seed:dish.seed})
    }
  }
  guest.during(ready,down,serve)
  guest.during(clear,out,serve)
  if(!floor)host.during(set,clear+2.14,(p,t)=>{
    const hold=Math.min(ease((t-set-.48)/.84),ease((clear+1.66-t)/.84))
    if(!hold)return
    p.serving=true
    p.left=move(relative(partner,.174,-.316,-.22),relative(partner,.088,0,-.023),hold)
  })
  order.events.push({task:'bring lunch',start:ready,end:down},{task:'eat together',start:down,end:clear},
    {task:'clear trays',start:clear,end:out})
  return out
}
