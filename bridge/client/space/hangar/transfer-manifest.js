import {randomUnit,seedOf} from '../../hangar-traffic.js'

// A visit gets one work list. The host only needs the time the pilot can
// clear the pad. A window materializes the same list for the *current*
// visit to stage the people, cargo and ground equipment.
export function transferManifest({id,type,job,layover},orders,card){
  const rng={seed:seedOf(id,'turnaround')}
  const roll=()=>randomUnit(rng)
  const between=(lo,hi)=>lo+(hi-lo)*roll()
  const freight=type==='launch',cab=type==='kite',sport=!cab&&!freight
  const probability=job==='express'||job==='pickup'?.43:cab?.19:sport?.062:.047
  const urgency=roll()
  const through=urgency<probability
  const overnight=urgency>(cab?.937:freight?.858:.89)
  const shore=overnight||urgency>.607
  const needsFuel=!through&&(job==='cooldown'||roll()<(sport?.72:freight?.59:.38))
  const defect=!through&&roll()<(sport?.281:freight?.204:.103)
  const unload=freight&&job!=='collect'&&job!=='express'
  const load=freight&&(job==='collect'||job==='exchange')
  let time=0,index=0
  function book(kind,duration,detail){
    const start=time
    time+=duration
    if(card&&kind==='liberty'){card.start=start;card.end=time}
    if(card&&kind==='trade'&&!card.counter)card.counter={seed:seedOf(id,index,kind)}
    index++
    if(orders)orders.push({kind,start,end:time,detail,seed:seedOf(id,orders.length,kind)})
  }
  // A through ticket, priority bag run or qualifying check can be brief.
  // Normal service includes the requested dwell and actual work time.
  book('arrive',sport?between(95,104):between(41,53))
  if(!through){
    if(unload&&(shore||roll()<.47))book('unload',between(43,59)+(shore?30:0),shore?2:1)
    if(!sport&&roll()<.43)book('survey',between(66,81))
    if(defect)book('diagnose',between(75,109))
    if(needsFuel&&!defect)book('fuel',between(83,sport?199:166))
    if(freight&&roll()<.53)book('trade',between(78,128),'bill')
    if(defect)book('parts',between(94,237))
    const reason=job==='family'||job==='excursion'?'visit':
      job==='crew change'?'relief':defect?'waiting':job==='autograph'?'fans':'friends'
    // Leave the ship in place for the appointment, meal or off-duty
    // watch. The party can split, run errands and meet back up within it.
    const free=overnight?between(1680,2820):shore?between(411,949):between(95,331)
    if(shore||roll()<.82)book('liberty',free,reason)
    else book(sport?'photo':'trade',between(76,106),'parcel')
    if(defect){
      book('fit',between(83,152))
      if(needsFuel)book('fuel',between(83,131))
    }
    if(load&&(shore||roll()<.52))book('load',between(41,59)+(shore?30:0),shore?2:1)
  }
  book('clearance',layover+between(44,58))
  return time
}
