import {seedOf} from '../../hangar-traffic.js'

// Only a Kite has the little starboard seat. The launch has a full-height
// pressure lock beyond the cargo hold. Neither racer can carry guests.
const cabFits=new Set(['human','osari','exuari','kraylor'])
const reasons=['reunion','field survey','relief watch','sightseeing','standby','courier','contract']
const maxLayover=45*60

// Matching happens in timetable order, independent of which pictures a
// window has seen. Each passenger and each lot can be claimed only once.
// The immutable visit keys survive a change of lens or a backwards seek.
export function connectionsFor(clock,crew){
  const seats=crew.species.filter(s=>cabFits.has(s))
  const people=new Map(),lots=new Map()
  if(!clock.period||!crew.species.length)return {seats,people,lots}
  const arrivals=[],stock=[],contracts=[],departures=[]
  for(const v of clock.visits){
    const {id,type,job}=v
    if(type!=='kite'&&type!=='launch')continue
    const cab=type==='kite'
    if(cab&&!seats.length)continue
    if(cab?job!=='family'&&job!=='excursion':canCharter(v))departures.push(v)
    if(cab?(job==='family'||job==='connection'||job==='crew change'):
      job==='bags'&&seedOf(id,'express transfer')%3===0){
      const seed=seedOf(id,'roster',cab?'traveller':'hold')
      const from=cab?seats:crew.species
      arrivals.push({origin:id,at:v.up,who:{seed,species:from[seed%from.length],
        role:cab?'guest':'porter',form:'full',faction:crew.faction}})
    }
    if(!v.card?.counter)continue
    const sale=deal(v,v.card.counter)
    if(sale.sell&&sale.accepted){
      stock.push({origin:id,at:v.up,lot:sale.lot,broker:seedOf(v.id,'roster','broker')})
    }else if(!sale.sell)contracts.push({v,sale})
  }
  // A later arrival can feed the first call of the next rotation. Match
  // around that seam exactly once. Refused stock can seek another buyer.
  function eligible(v,p,limit){
    const age=v.down-p.at
    return v.id!==p.origin&&(age<0?age+clock.period:age)<=limit
  }
  for(const v of departures){
    const i=arrivals.findIndex(p=>eligible(v,p,maxLayover)&&
      (v.type!=='kite'||cabFits.has(p.who.species)))
    if(i>=0)people.set(v.id,arrivals.splice(i,1)[0])
  }
  for(const {v,sale} of contracts){
    const i=stock.findIndex(p=>eligible(v,p,75*60))
    if(i<0)continue
    lots.set(v.id,stock[i])
    if(sale.accepted||sale.result==='quarantine')stock.splice(i,1)
  }
  return {seats,people,lots}
}

function canCharter(v){
  return v.card&&v.card.end-v.card.start>325
}

// The same interval is used to quote shipping time and to issue a ticket.
// Leave enough time for the meeting ashore and the rest of the work list.
export function passageTime(v,links){
  if(!canCharter(v))return 0
  const key=seedOf(v.id,'destination')
  if(!links.people.has(v.id)&&key%5<2)return 0
  return Math.min(128+(key>>>10)%34,v.card.end-v.card.start-195)
}

export function deal(v,order,stock){
  const key=seedOf(v.id,order.seed,'terms')
  const sell=v.job==='bags'||v.job==='provisions'||(v.job!=='collect'&&!!(key&1))
  const result=['signed','counteroffer','signed','refused','appraisal','counteroffer','signed','quarantine'][key%8]
  return {sell,result,accepted:result!=='refused'&&result!=='quarantine',
    lot:stock?.lot??seedOf(v.id,'lot'),origin:stock?.origin,broker:stock?.broker}
}

// A ticket is resolved before the visit plays. A travelling companion is
// consequently the same person at lunch, at the gate and on the next leg.
export function bookings(v,orders,links){
  const {type,id,job}=v
  if(type!=='launch'&&type!=='kite')return
  const cab=type==='kite'
  const key=seedOf(id,'destination')
  const through=links.people.get(id)
  if(!cab){
    const counter=orders.find(q=>q.kind==='trade')
    if(counter){
      counter.kind='contract'
      counter.deal=deal(v,counter,links.lots.get(id))
    }
    if(!passageTime(v,links))return
  }else if(job==='family'||!links.seats.length)return
  const reason=through?'connection':job==='excursion'?'return':
    job==='crew change'?'relief watch':reasons[(key>>>4)%reasons.length]
  const ticket={reason,through,seed:key}
  const release=orders.at(-1)
  if(!cab){
    const index=orders.findIndex(q=>q.kind==='liberty')
    const leave=orders[index]
    const duration=passageTime(v,links)
    leave.end-=duration
    for(let i=index+1;i<orders.length-1;i++){
      orders[i].start-=duration
      orders[i].end-=duration
    }
    orders.splice(-1,0,{kind:'charter',start:release.start-duration,end:release.start,seed:key,ticket})
  }else release.ticket=ticket
  return ticket
}
