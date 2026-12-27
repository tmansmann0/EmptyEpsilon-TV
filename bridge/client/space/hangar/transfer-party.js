import {seedOf,randomUnit} from '../../hangar-traffic.js'
import {refreshments} from './transfer-drinks.js'
import {goOut} from './coffee-break.js'
import {handleCase} from './shift-gear.js'
import {play} from './shore-leave.js'
import {volley} from './handball.js'
import {supper} from './transfer-meals.js'

const {min,max,sin,PI,floor,atan2}=Math
const half=PI/2
const wide=p=>p.species==='ktlitan'
const canSit=p=>!wide(p)&&p.species!=='ghost'&&p.species!=='arlenian'
const mark=(order,task,start,end)=>{(order.events??=[]).push({task,start,end})}

// A person can leave the pad, spend time downstairs, and come back in
// the same clothes with the next part of the order. Each outing uses
// its own clock so somebody else can carry on while they are away.
export function enter(ctx,who,start,origin){
  const {actor,inside,finish}=ctx
  const trip=actor(...(origin??[inside,0,half]),who)
  const {walk,face,path}=trip,actions=[]
  trip.act=(p,age,kit,gear)=>{
    for(const q of actions)if(age>=q.start&&age<q.end)q.sample(p,age,kit,gear)
  }
  return {
    who,trip,walk,face,path,
    get age(){return start+path.at},
    pause(n,action){path.hold(n,action)},
    until(t,action){path.until(t-start,action)},
    during(start,end,sample){actions.push({start,end,sample})},
    leave(fromCar=true,toCar=true){finish(trip,start,fromCar,toCar);return trip.until}
  }
}

function ready(a,b){
  const at=max(a.age,b.age)
  a.until(at)
  b.until(at)
  return at
}

function beat(a,b,duration,l,r){
  a.pause(duration,l)
  b.pause(duration,r)
}

// The agent and buyer approach opposite sides of the same case. One
// owner until set-down, one case on the floor, then one new owner.
// A dispute can end with the original courier taking it away again.
export function trade(ctx,order,reason){
  const {pad:{door},person,inside,world}=ctx
  const {start,end,seed}=order
  const supplier=person(reason==='part'?'stores':'vendor','porter')
  const customer=reason==='part'?person('inspector','technician'):ctx.lead
  const dispute=reason!=='part'&&seed%4===0
  const refused=dispute&&!!(seed&8)
  const u=door+2.381,corner=door+1.47
  const a=enter(ctx,supplier,start)
  const edge=.404
  const reach=who=>wide(who)?.954:.69
  const sideA=edge+reach(supplier),sideB=edge-reach(customer)
  const stock=world(u,edge,PI,.168)
  a.walk(u,0,'serve')
  a.walk(u,sideA,'serve')
  a.face(PI,'tray')
  a.pause(.65,'tray')
  const place=a.age
  a.pause(2.39,'stoop')
  a.walk(u,2.41)
  a.face(PI)
  const b=enter(ctx,customer,a.age+.27)
  b.walk(corner,0)
  b.walk(corner,-2.239)
  b.walk(u,-2.239)
  b.face(0)
  const talk=ready(a,b)
  beat(a,b,2.85,'greet','inspect')
  beat(a,b,4.67,'point','scan')
  if(end-start>63){
    b.walk(u,wide(customer)||wide(supplier)?-1.849:-1.122)
    b.pause(4.32,wide(customer)?'inspect':'kneel')
    a.until(b.age,'inspect')
    beat(a,b,3.17,'negotiate',dispute?'shrug':'chat')
  }
  if(dispute)beat(a,b,2.86,'shrug','protest')
  converse(a,b,max(0,end-34-a.age),seed,{business:true})
  beat(a,b,2.12,refused?'protest':'scan',refused?'shrug':'salute')
  const buyer=refused?a:b,other=refused?b:a
  buyer.walk(u,refused?sideA:sideB)
  buyer.face(refused?PI:0)
  const gone=buyer.age+2.18
  buyer.pause(2.18,'stoop')
  buyer.pause(.56,'tray')
  buyer.walk(u,refused?1.764:-1.764,'serve')
  buyer.walk(corner,refused?1.764:-1.764,'serve')
  buyer.walk(corner,0,'serve')
  buyer.walk(inside,0,'serve')
  const out=buyer.leave()
  other.until(out-3.13,refused?'inspect':'scan')
  other.walk(u,0)
  other.walk(inside,0)
  other.leave()
  const holder=(p,t,kit,gear)=>{
    const box=handleCase(p,stock,t,place,gone)
    if(box)gear?.parcel(box)
  }
  const change=refused?out:gone-2.18
  a.during(start,change,holder)
  if(!refused)b.during(change,out,holder)
  mark(order,'appraise',talk,gone)
  mark(order,refused?'return':reason==='part'?'collect part':'purchase',gone,out)
}

const exchanges=[
  ['chat','idle','inspect','chat'],['negotiate','inspect','idle','shrug'],
  ['chat','idle','laugh','laugh'],['show','inspect','idle','point'],
  ['inspect','chat','chat','idle'],['idle','idle','inspect','idle'],
  ['point','inspect','idle','chat'],['idle','stretch','chat','idle']
]

// Eyelines follow the partner. One speaker keeps the floor for a few
// turns. There are also lulls, and the listener can change posture.
export function converse(a,b,duration,seed,{lean=false,business=false,cups=false}={}){
  const at=ready(a,b)
  const until=at+duration
  const rng={seed}
  let left=duration,turn=seed&1
  let resting=lean&&canSit(a.who)?min(duration,16+seed%53):0
  while(left>.002){
    const row=exchanges[floor(randomUnit(rng)*(business?4:exchanges.length))]
    for(let j=0;j<4&&left>.002;j+=2){
      const span=min(left,2.71+randomUnit(rng)*4.14)
      const first=row[j+turn],second=row[j+1-turn]
      const line=action=>cups&&(action==='stretch'||action==='show'||action==='point')?'chat':action
      beat(a,b,span,resting>0?'lean':line(first),line(second))
      left-=span
      resting-=span
    }
    if(randomUnit(rng)<.65)turn^=1
  }
  for(const [i,visitor] of [a,b].entries())visitor.during(at,until,(p,t)=>{
    p.gaze=.11*sin(t*.93+seed%11+i)+.078*sin(t*1.41+i*2.36)
  })
}

// The same handball and ballistic solve as the courier crews. Its clock
// is shared by both players even when they arrived on different lifts.
function game(a,b,seed){
  const side=p=>({
    get at(){return p.age},
    hold(d,action){p.pause(d,action);return this},
    until(t,action){p.until(t,action);return this},
    pose(t,out){p.trip.pose(out,t);return out}
  })
  const tracks=[side(a),side(b)],rounds=[]
  play(...tracks,4+seed%8,rounds,seed&1)
  const cast=[{...a.who},{...b.who}]
  const job={cast,rounds,tracks}
  const store={ball(p,angle){this.point=p;this.angle=angle}}
  let last
  for(const [i,player] of [a,b].entries()){
    player.during(rounds[0].at,rounds.at(-1).end,(p,t,kit,gear)=>{
      if(t!==last){
        last=t
        for(const j of [0,1]){
          cast[j].ball=cast[j].right=null
          tracks[j].pose(t,cast[j])
        }
        volley(job,t,store)
      }
      const hand=cast[i]
      p.right=hand.right
      p.throw=hand.throw
      p.trackBall=hand.trackBall
      p.ball=hand.ball
      p.blend=hand.blend
      if(!i&&store.point)gear?.ball(store.point,store.angle)
    })
  }
  beat(a,b,2.86,'laugh','cheer')
}

function pastime(a,b,kind,seed){
  ready(a,b)
  const [lead,mate]=seed&2?[b,a]:[a,b]
  if(kind==='catch')return game(a,b,seed)
  if(kind==='photo'){
    beat(lead,mate,3.44,'point','stretch')
    beat(lead,mate,4.12,'camera','pose')
    if(seed&4){
      beat(lead,mate,2.47,'shrug','laugh')
      beat(lead,mate,4.11,'camera',seed&8?'dance':'cheer')
    }
    beat(lead,mate,4.3,'show','inspect')
    beat(lead,mate,1.97,'chat','laugh')
  }else if(kind==='teach'){
    beat(lead,mate,3.18,'guide','inspect')
    beat(lead,mate,4.15,'point','guide')
    beat(lead,mate,2.65,'guide','guide')
    if(seed&4)beat(lead,mate,3.65,'shrug','guide')
    beat(lead,mate,2.31,'salute','cheer')
  }else if(kind==='rehearse'){
    beat(lead,mate,3.33,'stretch','chat')
    beat(lead,mate,5.06,'dance','applaud')
    beat(lead,mate,4.76,'cheer','dance')
    beat(lead,mate,3.41,'dance','dance')
    beat(lead,mate,2.76,'laugh','shrug')
  }else if(kind==='compare'){
    beat(lead,mate,5.1,'scan','inspect')
    beat(lead,mate,3.7,'point','shrug')
    beat(lead,mate,4.4,'inspect','scan')
    beat(lead,mate,2.77,'negotiate','chat')
    beat(lead,mate,3.6,'greet','salute')
  }else{
    beat(lead,mate,3.4,'chat','stretch')
    beat(lead,mate,6.7,'stretch','inspect')
    beat(lead,mate,4.64,'inspect','stretch')
    beat(lead,mate,3.13,'laugh','shrug')
  }
}

// Start at an actual hull, stand clear of the doors, and use the
// inboard strip between the landing circle and the lift as open space.
export function offDuty(ctx,order) {
  const {pad:{door,distance,roof,s},v,lead,person,inside}=ctx
  const {start,end,seed,detail}=order
  const rng={seed},roll=()=>randomUnit(rng)
  const mate=ctx.mate??person('companion',detail==='relief'?'attendant':'guest')
  const a=enter(ctx,lead,start+1.11)
  const aisle=door+1.63,lane=door+2.44
  const pod=v.type==='launch',cab=v.type==='kite'
  const side=pod?(seed&1?1:-1):cab?-s:-1
  const sit=canSit(lead)
  const parallel=wide(lead)||wide(mate)
  const az=parallel?side*2.83:side*(pod?2.328:cab?2.082:1.296)
  const wall=distance-(pod?5.125:cab?3.472:5.174)
  const ax=parallel?lane:wall-(sit?0:.62)
  const bx=parallel?lane:aisle,bz=parallel?-az:az
  const yA=parallel?side>0?PI:0:-half,yB=parallel?side>0?0:PI:half
  const guestAt=t=>enter(ctx,mate,t)
  function approach(p,x,z,heading){
    p.walk(aisle,0)
    p.walk(aisle,z)
    if(x!==aisle)p.walk(x,z)
    p.face(heading)
  }
  function home(p){
    p.walk(aisle,p.path.end.z)
    p.walk(aisle,0)
    p.walk(inside,0)
    return p.leave()
  }
  function welcome(t){
    const b=guestAt(t)
    approach(b,bx,bz,yB)
    a.until(b.age,'inspect')
    ready(a,b)
    beat(a,b,2.74,'greet',detail==='relief'?'salute':'greet')
    return b
  }
  function yard(b){
    // The second walker clears the path before the first changes sides.
    if(!parallel){
      b.walk(aisle,-side*2.88)
      b.walk(lane,-side*2.88)
      b.face(yB===half?side>0?0:PI:yB)
      a.until(b.age,sit?'lean':'inspect')
      a.walk(lane,az)
      a.walk(lane,side*2.88)
      a.face(side>0?PI:0)
      b.until(a.age,'inspect')
    }
  }
  function returnToShip(b){
    if(!parallel){
      a.walk(lane,az)
      a.walk(ax,az)
      a.face(yA)
      b.until(a.age,'stretch')
      b.walk(aisle,-side*2.88)
      b.walk(aisle,bz)
      b.face(yB)
      a.until(b.age,sit?'lean':'idle')
    }
    ready(a,b)
  }
  approach(a,ax,az,yA)
  a.pause(3.23,detail==='waiting'?'scan':'inspect')
  let b=welcome(a.age+roll()*7)
  const appetite=detail==='visit'||roll()<.72
  let meal=appetite&&end-start>216
  let rendezvous=!parallel&&end-start>194&&roll()<.73
  const temptations=['catch','photo','teach','rehearse','compare','stretch']
  if(detail==='fans'||detail==='visit')temptations.unshift('photo')
  const invite=seedOf(seed,lead.seed,mate.seed,'thirst')
  let drinks=invite%7!==0
  let outing=ctx.pad.cafe&&end-start>ctx.pad.cafe.reserve+79&&invite%3===2
  let turn=0
  while(end-a.age>80){
    const key=seedOf(seed,'topic',turn++)
    const t=a.age
    const remain=end-t
    const talk=min(remain-64,8+roll()*min(196,remain*.21))
    converse(a,b,talk,key,{lean:!parallel})
    mark(order,'talk',t,a.age)
    const left=end-a.age
    if(meal&&left>164&&(turn>1||left<400||key%3===0)){
      meal=false
      beat(a,b,3.11,'point','scan')
      const sent=b.age
      const downstairs=home(b)
      const due=downstairs+min(left*.23,35+roll()*96)
      mark(order,'order',sent,due)
      a.pause(4.31,'scan')
      a.until(downstairs+1.3,sit&&!parallel?'lean':'idle')
      const last=min(end-54,due+64+roll()*355)
      const out=supper(ctx,order,a,{who:mate,start:guestAt},due,last,key)
      a.until(out+1.62,sit?'crossleg':'idle')
      a.pause(2.64,'stretch')
      a.walk(aisle,a.path.end.z)
      a.walk(aisle,az)
      if(ax!==aisle)a.walk(ax,az)
      a.face(yA)
      if(end-a.age<52){home(a);return}
      b=welcome(a.age+min((end-a.age)*.22,5+roll()*33))
    }else if(rendezvous&&left>99){
      rendezvous=false
      const guest=person('friend','guest')
      const c=enter(ctx,guest,a.age+1)
      approach(c,lane,-side*1.842,side>0?0:PI)
      const angle=p=>atan2(lane-p.path.end.x,-side*1.842-p.path.end.z)
      a.face(angle(a))
      b.face(angle(b))
      a.until(c.age,'inspect')
      b.until(c.age,'idle')
      const at=ready(a,b)
      c.until(at)
      beat(a,b,3.04,'greet','point')
      c.pause(3.04,'greet')
      for(let j=0;j<3+key%4;j++){
        const speaker=(key+j)%3
        for(const [i,g] of [a,b,c].entries())g.pause(4.15,i===speaker?'chat':i===(speaker+1)%3?'inspect':'idle')
      }
      c.pause(3.62,'camera')
      beat(a,b,3.62,'pose','pose')
      c.pause(2.48,'greet')
      const gone=home(c)
      mark(order,'meet a friend',at,gone)
      a.until(gone,'greet');b.until(gone,'laugh')
      a.face(yA);b.face(yB)
      ready(a,b)
    }else if(outing&&left>ctx.pad.cafe.reserve&&(turn>1||left<666)){
      outing=drinks=false
      yard(b)
      goOut(ctx,order,a,b,{beat,ready,converse},invite,end)
      returnToShip(b)
    }else if(drinks&&left>(roof?237:192)&&(turn>=2+invite%3||left<569)){
      drinks=false
      yard(b)
      refreshments(ctx,order,a,b,{beat,converse,ready,enter},invite,end)
      returnToShip(b)
    }else if(left>115&&turn>1&&key%3===2){
      // Different obligations. One stays behind and watches a departure
      // or checks the other side of the ship, the other goes downstairs.
      const away=home(b)
      a.until(away+1.4,'inspect')
      const from=a.age
      const far=roof?3.57:6.478
      a.walk(lane,az)
      a.walk(lane,-side*far,'stroll')
      a.face(half)
      a.pause(4.62,'scan')
      a.pause(5.24,'camera')
      if(sit)a.pause(min(43+roll()*58,end-a.age-55),key&1?'crossleg':'lounge')
      a.pause(2.62,'stretch')
      a.walk(lane,az)
      a.walk(ax,az)
      a.face(yA)
      mark(order,'step away',from,a.age)
      b=welcome(a.age+2.11)
    }else if(left>87&&temptations.length){
      const choice=detail==='fans'&&turn===1?0:floor(roll()*temptations.length)
      const [kind]=temptations.splice(choice,1)
      yard(b)
      const from=ready(a,b)
      pastime(a,b,kind,key)
      mark(order,kind,from,a.age)
      returnToShip(b)
    }else if(left>110){
      // A quiet stretch in a long conversation. They need not agree
      // about sitting down, or get up again at the same instant.
      const duration=min(left-48,42+roll()*109)
      const from=ready(a,b)
      a.pause(duration,sit?key&1?'lounge':'crossleg':'inspect')
      b.pause(4.82,'chat')
      b.pause(duration-10,canSit(mate)?'crossleg':'idle')
      b.pause(5.18,'stretch')
      mark(order,'rest',from,a.age)
    }else break
  }
  converse(a,b,max(0,end-29-a.age),seedOf(seed,'parting'),{lean:!parallel})
  beat(a,b,2.58,'greet','salute')
  const out=home(b)
  a.until(out+1.61,'inspect')
  home(a)
}
